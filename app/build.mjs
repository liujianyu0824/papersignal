import {readFileSync, readdirSync, writeFileSync, renameSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read = path => readFileSync(path,'utf8')
const issues = readdirSync('issues').filter(name=>/^\d{4}-\d\d-\d\d\.json$/.test(name)).sort().reverse().map(name=>JSON.parse(read('issues/'+name)))
const ids = new Set()
const topics=JSON.parse(read('topics.json'))
const topicIds=new Set()
for(const topic of topics){
  assert(/^[a-z][a-z0-9-]*$/.test(topic.id)&&!topicIds.has(topic.id),'专题标识无效或重复 '+topic.id)
  for(const key of ['title','question','summary','experiment','followup'])assert(topic[key]?.trim(),topic.id+' 缺少 '+key)
  topicIds.add(topic.id)
}
const figures = {}
const webFigures = {}
export const publicFiles = new Map()
function figureMarkdown(paper){
  const figure=paper.figure
  if(!figure){
    assert(figure===null && paper.figureNote?.trim(),paper.name+' 请核对原文主图或说明缺图原因')
    return []
  }
  const {number,anchor,title,guide}=figure
  assert(Number.isInteger(number)&&number>0&&title?.trim()&&guide?.trim(),paper.name+' 主图信息不完整')
  const pdf=/^page=[1-9]\d*$/.test(anchor)
  assert(pdf||(/^[A-Za-z0-9.]+$/.test(anchor)&&anchor.endsWith('.F'+number)),paper.name+' 原文图号与定位不一致')
  figure.url=pdf?paper.links[1][1]+'#'+anchor:`https://arxiv.org/html/${paper.id}${paper.version}#${anchor}`
  figure.file=`figures/${paper.id}${paper.version}-fig${number}.png`
  const png=readFileSync('../'+figure.file)
  assert(png.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&png.subarray(-8,-4).toString()==='IEND',figure.file+' 不是完整的 PNG')
  figures[paper.id]='data:image/png;base64,'+png.toString('base64')
  webFigures[paper.id]=figure.file
  publicFiles.set(figure.file,png)
  return [`![${title}](${figure.file})`,`[原文图 ${number}](${figure.url}) · **${title}**\n\n${guide}`]
}
for(const [index,issue] of issues.entries()){
  issue.number = String(issues.length-index).padStart(3,'0')
  assert(issue.papers.length && issue.papers.length<=10 && issue.intro.length && issue.questions.length)
  const markdown = [`# 搜广推论文周报 · VOL. ${issue.number} · ${issue.edition}`,`${issue.period} ｜ ${issue.papers.length} 篇精读 ｜ ${issue.date} 发布`,`## ${issue.headline}`,issue.summary,...issue.intro.map(([heading,text])=>`### ${heading}\n\n${text}`)]
  for(const paper of issue.papers){
    for(const key of 'id date name company authors title subtitle tags stage brief flow result trial cost limit refs codeNote sections'.split(' '))assert(paper[key]?.length,`${paper.name}: ${key}`)
    assert(/^\d{4}\.\d{5}$/.test(paper.id) && !ids.has(paper.id),paper.id)
    ids.add(paper.id)
    assert(Object.keys(paper.topics||{}).length,paper.name+' 未归入专题')
    for(const [topicId,entry] of Object.entries(paper.topics)){
      assert(topicIds.has(topicId),paper.name+' 引用了未知专题 '+topicId)
      assert(Array.isArray(entry)&&entry.length===2&&entry.every(text=>text.trim()),paper.name+' 缺少专题场景或选型依据')
    }
    paper.version ||= 'v1'
    assert(/^v\d+$/.test(paper.version))
    paper.size=paper.sections.flat().join('').replace(/\s/g,'').length
    assert(paper.size>=1500 && paper.size<=2000, `${paper.name}: ${paper.size} 字`)
    const base=`https://arxiv.org/`
    paper.links=[['arXiv',base+'abs/'+paper.id],['PDF',base+'pdf/'+paper.id+paper.version],...paper.refs.map(([label,anchor])=>[label,base+(anchor.startsWith('page=')?'pdf/':'html/')+paper.id+paper.version+'#'+anchor])]
    if(paper.code)paper.links.push(['官方代码',paper.code])
    if(paper.archive)paper.links.push(['代码归档',paper.archive])
    for(const [,address] of paper.links)assert(new URL(address).protocol==='https:')
    console.log(paper.name,paper.size,'字')
    markdown.push(`## ${paper.name}：${paper.subtitle}`,`${paper.title}\n\n${paper.company} · ${paper.authors} · ${paper.date} · ${paper.version} · ${paper.stage}`,`> ${paper.brief}`,
      ...figureMarkdown(paper),paper.flow.join(' → '),`**${paper.result}** ｜ ${paper.trial}\n\n${paper.cost}。${paper.limit}`,
      ...paper.sections.map(([heading,...body])=>`### ${heading}\n\n${body.join('\n\n')}`),`### 原文与代码\n\n${paper.codeNote}\n\n`+paper.links.map(([label,address])=>`[${label}](${address})`).join(' · '))
  }
  if(issue.answers){
    assert.equal(issue.answers.length,issue.questions.length)
    markdown.push('## 本期研究问答')
    issue.answers.forEach(({text,evidence},index)=>{
      const sources=evidence.map(([id,section,paragraph])=>{
        const paper=issue.papers.find(item=>item.id===id)
        assert(paper?.sections[section]?.[paragraph],`无效的解读引用：${id}`)
        return `[${paper.name}](${paper.links[0][1]})`
      })
      markdown.push('### '+issue.questions[index],text,'参考：'+[...new Set(sources)].join(' · '))
    })
  }
  issue.markdown=markdown.join('\n\n')+'\n'
}
const script=read('ui.js')
new Function(script)
function page(publicSite){
  const policy=publicSite?`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="referrer" content="no-referrer">`:''
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8">${policy}<meta name="viewport" content="width=device-width,initial-scale=1"><title>PaperSignal · 搜广推论文工作台</title><meta name="description" content="按研究专题阅读工业界搜索、广告和推荐论文，对比模型架构、实验条件与线上效果。"><style>${read('style.css')}</style></head>
<body><header></header><main></main><dialog></dialog><div id="toast" role="status"></div>
<script>const publicSite=${publicSite};\nconst figures=${JSON.stringify(publicSite?webFigures:figures)};\nconst topics=${JSON.stringify(topics).replaceAll('<','\\u003c')};\nconst issues=${JSON.stringify(issues).replaceAll('<','\\u003c')};\n${script}</script></body></html>`
}
function publish(name,contents){
  writeFileSync(name+'.tmp',contents)
  renameSync(name+'.tmp',name)
}
for(const issue of issues)publish(`../周报-${issue.date}.md`,issue.markdown)
if(!process.argv.includes('--pages'))publish('../offline.html',page(false))
export function buildPages(){
  mkdirSync('../pages/figures',{recursive:true})
  const site=page(true)
  assert(!/(\/Users\/|file:\/\/|github_pat_|gh[pousr]_[a-zA-Z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i.test(site),'公开版本含有本机路径或敏感字段，请核查')
  publicFiles.set('index.html',Buffer.from(site))
  publish('../index.html',site)
  const latest=issues[0]
  const digest={date:latest.date,number:latest.number,headline:latest.headline,summary:latest.summary,intro:latest.intro,papers:latest.papers.map(({id,name,company,title,brief,trial,result,limit,topics,figure})=>({id,name,company,title,brief,trial,result,limit,topics:Object.keys(topics),figure:figure?.file}))}
  publicFiles.set('latest.json',Buffer.from(JSON.stringify(digest,null,2)+'\n'))
  for(const [file,contents] of publicFiles)publish('../pages/'+file,contents)
  return issues[0]
}
if(process.argv.includes('--pages'))buildPages()
