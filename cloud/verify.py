import json
import sys
import time
from pathlib import Path
from urllib.request import urlopen

site = 'https://liujianyu0824.github.io/papersignal/'
latest = json.loads(Path('pages/latest.json').read_text())
files = ['index.html', 'latest.json'] + [paper['figure'] for paper in latest['papers'] if paper.get('figure')]
for filename in files:
    expected = Path('pages', filename).read_bytes()
    for attempt in range(1 if '--once' in sys.argv else 15):
        try:
            url = site + ('' if filename == 'index.html' else filename) + '?check=' + str(time.time_ns())
            with urlopen(url, timeout=20) as response:
                if response.read() == expected:
                    print('Verified', filename)
                    break
        except OSError as error:
            print(error)
        if '--once' not in sys.argv:
            time.sleep(10)
    else:
        raise RuntimeError('未确认线上版本 ' + filename)
print('PaperSignal', latest['date'], site)
