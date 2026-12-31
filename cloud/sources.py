import io
import re
import time
from datetime import date, timedelta
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import pymupdf
from bs4 import BeautifulSoup
from PIL import Image


companies = {
    '快手': r'kuaishou|kwai\b', '阿里巴巴': r'alibaba|taobao|alimama|alipay|ant group',
    '美团': r'meituan', '字节跳动': r'bytedance|tiktok|douyin', '百度': r'baidu',
    '腾讯': r'tencent|wechat', '京东': r'jd\.com|jingdong', '小红书': r'xiaohongshu|rednote',
    '华为': r'huawei', '小米': r'xiaomi', 'Google': r'google|youtube|deepmind',
    'Amazon': r'amazon', 'Meta': r'meta platforms|meta ai|facebook|@meta\.com',
    'Microsoft': r'microsoft|linkedin', 'Pinterest': r'pinterest', 'Netflix': r'netflix',
    'Spotify': r'spotify', 'Apple': r'apple inc|@apple\.com', 'eBay': r'ebay',
    'Uber': r'uber technologies|@uber\.com', 'Shopee': r'shopee', '携程': r'trip\.com|ctrip',
    '哔哩哔哩': r'bilibili', '滴滴': r'didi chuxing|didiglobal', 'Snap': r'snap inc|snapchat',
    'Walmart': r'walmart', 'Adobe': r'adobe', 'Salesforce': r'salesforce',
}
patterns = {
    'ads': r'advertis|sponsored|\bads?\b|click.through|conversion rate|\bctr\b|\bcvr\b|bidding',
    'agentic': r'agent|tool.use|planning|reasoning',
    'generative': r'generative|autoregressive|diffusion|semantic id|tokeniz|generat.+retrieval',
    'semantic-id': r'semantic (id|identifier)|quantization|tokenization|codebook',
    'rl': r'reinforcement learning|reward|policy optimization|preference optimization',
    'evolution': r'self.improv|self.evol|self.reflect|continual learning',
}
area = r'recommend|recsys|ranking|re-ranking|e.commerce|product search|web search|industrial search|personalized search|search engine|retrieval system'
last_request = 0


def fetch(path):
    global last_request
    for attempt in range(3):
        time.sleep(max(0, last_request + 3.1 - time.monotonic()))
        last_request = time.monotonic()
        try:
            req = Request('https://arxiv.org/' + path, headers={'User-Agent': 'PaperSignal/1.0 (+https://github.com/liujianyu0824/papersignal)'})
            with urlopen(req, timeout=45) as response:
                data = response.read(32 * 1024 * 1024)
                if len(data) == 32 * 1024 * 1024:
                    raise ValueError('source too large')
                return data
        except OSError as error:
            if attempt == 2 or isinstance(error, HTTPError) and error.code in (403, 404):
                raise
            time.sleep(12 * (attempt + 1))


def html(path):
    return BeautifulSoup(fetch(path), 'html.parser', from_encoding='utf-8')


def clean(text):
    return ' '.join(text.split())


def text_of(element):
    return clean(element.get_text(' ', strip=True)) if element else ''


def shortlist(today, seen):
    found = set(seen)
    pools = ['cs.IR/recent', 'cs.LG/recent', 'cs.AI/recent', 'cs.CL/recent']
    month = today.replace(day=1)
    for offset in range(7):
        pools.append('cs.IR/' + month.strftime('%Y-%m'))
        month = (month - timedelta(days=1)).replace(day=1)
    ranked = []
    for index, pool in enumerate(pools):
        try:
            listing = html('list/' + pool + '?show=2000')
        except OSError as error:
            print(pool, error)
            continue
        for entry in listing.select('dt a[title="Abstract"]'):
            paper_id = entry.get('id', '')
            if not re.fullmatch(r'\d{4}\.\d{5}', paper_id) or paper_id in found:
                continue
            found.add(paper_id)
            title = text_of(entry.find_next('dd').select_one('.list-title')).lower()
            matches = {key for key, pattern in patterns.items() if re.search(pattern, title)}
            if 'ads' not in matches and not re.search(area, title):
                continue
            score = 8 * ('ads' in matches) + 6 * ('agentic' in matches) + 5 * ('generative' in matches)
            score += 5 * bool(re.search(r'industrial|production|real.time|large.scale|online|e.commerce', title))
            ranked.append((score, paper_id))
        if index < 3:
            continue
        print('Ranked', len(ranked), pool, flush=True)
        for _, paper_id in sorted(ranked, reverse=True)[:45]:
            yield paper_id
        ranked.clear()


def image_from_html(document, key):
    choices = []
    for node in document.select('figure.ltx_figure[id]'):
        caption = text_of(node.find('figcaption'))
        match = re.fullmatch(r'[A-Za-z0-9.]+\.F(\d+)', node['id'])
        source = node.find('img')
        if not match or not source or not caption or len(node.find_all('img')) != 1:
            continue
        path = source.get('src', '')
        if not re.fullmatch(re.escape(key) + r'/[\w./-]+\.(?:png|jpe?g)', path, re.I) or '..' in path:
            continue
        number = int(match[1])
        score = int(bool(re.search(r'architecture|framework|overview|pipeline|overall|workflow|illustration of (our|the proposed)', caption, re.I))) * 10
        score -= 8 * bool(re.search(r'comparison|distribution|curve|impact of|sensitivity|effect of|performance|ablation', caption[:80], re.I))
        if score > 0:
            choices.append((score - number / 100, number, node['id'], caption, path))
    for _, number, anchor, caption, path in sorted(choices, reverse=True):
        try:
            image = Image.open(io.BytesIO(fetch('html/' + path)))
            if image.width * image.height > 25000000 or image.width < 260:
                continue
            stream = io.BytesIO()
            image.save(stream, format='PNG')
            return number, anchor, caption, stream.getvalue()
        except (OSError, ValueError):
            continue
    return None


def pdf_data(key):
    with pymupdf.open(stream=fetch('pdf/' + key), filetype='pdf') as document:
        pages = [clean(page.get_text()) for page in list(document)[:25]]
        for page in list(document)[:8]:
            blocks = sorted(page.get_text('blocks'), key=lambda block: block[1])
            for left, top, right, _, caption, *_ in blocks:
                match = re.match(r'Fig(?:ure|\.)?\s*(\d+)\s*[:.]', caption.strip(), re.I)
                if not match or not re.search(r'architecture|framework|overview|workflow|pipeline|overall', caption, re.I):
                    continue
                side = page.rect.width / 2
                x0, x1 = (0, page.rect.width) if left < side < right else ((0, side) if left < side else (side, page.rect.width))
                previous = [block[3] for block in blocks if block[3] < top and block[0] < x1 and block[2] > x0 and len(block[4]) > 170]
                start = max(previous, default=30)
                if top - start < 95:
                    continue
                clip = pymupdf.Rect(x0, start, x1, top)
                png = page.get_pixmap(matrix=pymupdf.Matrix(2.5, 2.5), clip=clip).tobytes('png')
                return pages, (int(match[1]), 'page=' + str(page.number + 1), clean(caption), png)
        return pages, None


def source(paper_id, today):
    record = html('abs/' + paper_id)
    def meta(field):
        return record.find('meta', attrs={'name': 'citation_' + field})['content']
    if meta('arxiv_id') != paper_id:
        raise ValueError('identifier mismatch')
    history = text_of(record.select_one('.submission-history'))
    published = date.fromisoformat(meta('date').replace('/', '-'))
    updated = date.fromisoformat(meta('online_date').replace('/', '-'))
    if not 0 <= (today - max(updated, published)).days <= 183:
        return None
    version = 'v' + re.findall(r'\[v(\d+)\]', history)[-1]
    authors = [node['content'] for node in record.select('meta[name=citation_author]')]
    key = paper_id + version
    try:
        document = html('html/' + key)
    except OSError:
        document = BeautifulSoup('', 'html.parser')
    for node in document.select('math'):
        node.replace_with(node.get('alttext', '')[:90])
    header = text_of(document.select_one('.ltx_authors'))[:1800]
    header += ' '.join(text_of(node) for node in document.select('.ltx_p.ltx_align_center, .ltx_role_affiliation')[:5] if len(text_of(node)) < 280)
    figure = image_from_html(document, key)
    paragraphs = [text_of(node) for node in document.select('section .ltx_p, figure.ltx_table') if not node.find_parent(class_='ltx_bibliography')]
    if not figure or len(' '.join(paragraphs)) < 4000 or not any(re.search(pattern,header,re.I) for pattern in companies.values()):
        pages, crop = pdf_data(key)
        header += ' ' + pages[0].split('Abstract')[0][:1500]
        figure = figure or crop
        if not figure:
            return None
        paragraphs = [part for page in pages for part in re.split(r'(?<=\.)\s+(?=[A-Z])', page)] + paragraphs
    company = next((name for name, pattern in companies.items() if re.search(pattern, header, re.I)), None)
    if not company:
        return None
    number, anchor, caption, png = figure
    evidence = [part for part in paragraphs if re.search(r'\d[.%]|table \d|A/B|online (?:test|experiment)|latency|baseline', part, re.I)]
    facts = dict(id=paper_id, title=meta('title'), company=company, version=version, date=published.isoformat(),
                 authors='、'.join(authors[:4]) + (' 等' if len(authors) > 4 else ''))
    abstract = text_of(document.select_one('.ltx_abstract')) or meta('abstract')
    context = abstract[:3000] + '\n图注 ' + caption[:750] + '\n' + '\n'.join(paragraphs)[:6200] + '\n实验\n' + '\n'.join(evidence)[:9700]
    refs = [['原文图 ' + str(number), anchor]]
    for node in document.select('figure.ltx_table[id]')[:5]:
        label = re.match(r'Table\s+(\d+)', text_of(node.find('figcaption')))
        if label and re.fullmatch(r'[A-Za-z0-9.]+', node['id']):
            refs.append(['表 ' + label[1], node['id']])
    facts['refs'] = refs
    for link in document.select('a[href^="https://github.com/"]'):
        url = link['href'].rstrip('/')
        if re.fullmatch(r'https://github.com/[\w.-]+/[\w.-]+', url) and re.search(r'our code|code (?:is |and data )?available|we release', text_of(link.find_parent('p')), re.I):
            facts['archive'] = url
            break
    return facts, context, (number, anchor, caption, png)
