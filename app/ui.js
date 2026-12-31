'use strict'
const find = selector=>document.querySelector(selector)
const main=find('main'), dialog=find('dialog')
const icons={
  topics:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  home:'M3 5h18v15H3z M7 3v4m10-4v4M3 10h18M7 14h4m-4 3h8',
  library:'M4 4v16M8 4v16m4-15v15m3-15 5 14',
  save:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  ask:'M10 3c0 6 3 9 8 9-5 0-8 3-8 9 0-6-3-9-8-9 5 0 8-3 8-9ZM19 2v6m-3-3h6m-3 11v5m-2.5-2.5h5',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  arrow:'M4 12h16m-6-6 6 6-6 6',up:'M12 20V4m-7 7 7-7 7 7',back:'M20 12H4m6-6-6 6 6 6',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',out:'M6 18 18 6M6 6h12v12',
  close:'M6 6l12 12m0-12L6 18',next:'M9 5l7 7-7 7',trend:'M2 17l7-7 4 4 8-9m-6 0h6v6',
  list:'M4 5h16M4 12h16M4 19h16',cards:'M3 4h18v6H3zM3 14h18v6H3z',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  check:'m4 12 5 5L20 6',compare:'M3 4h7v16H3zM14 4h7v16h-7z',
  bell:'M5 11a7 7 0 0 1 14 0l2 6H3ZM10 20q2 2 4 0',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
}
const icon=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const esc=value=>String(value??'').replace(/[&<>"']/g,letter=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[letter]))
const button=(action,content,style='btn',label='')=>`<button class="${style}" data-action="${esc(action)}" ${label?`title="${esc(label)}" aria-label="${esc(label)}"`:''}>${content}</button>`
const link=([text,url])=>`<a class="ref" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(text)}${icon('out',13)}</a>`
const pages={home:'每周精选',topics:'研究专题',library:'论文库',ask:'研究助手',save:'我的收藏'}
const papers=issues.flatMap(issue=>issue.papers)
const directions=topics.map(topic=>{
  const members=papers.filter(paper=>paper.topics[topic.id]).sort((first,second)=>second.date.localeCompare(first.date))
  return {...topic,members,companies:[...new Set(members.map(paper=>paper.company))]}
}).filter(topic=>topic.members.length)
const directionById=id=>directions.find(topic=>topic.id===id)
let currentTopic=null
const lookup=id=>papers.find(paper=>paper.id===id)
const online=!publicSite&&location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.port==='49321'
const stateKey=publicSite?'paperSignal.pages.v1':'paperSignal.v1'
let state={read:{},saved:{},notes:{},history:[],compact:false}
try{Object.assign(state,JSON.parse(localStorage.getItem(stateKey)||'{}'))}catch{}
let messageTimer
function toast(text){
  clearTimeout(messageTimer)
  find('#toast').textContent=text
  messageTimer=setTimeout(()=>find('#toast').textContent='',2600)
}
function persist(){
  try{localStorage.setItem(stateKey,JSON.stringify(state))}catch{toast('浏览器未允许存储，本次记录仅在当前页面有效')}
}
const logo=`<svg width="33" height="33" viewBox="0 0 34 34" fill="#f1592c"><path d="M1 26 7 8h7L8 26zm10 0L19 2h7l-8 24zm10 0 5-15h7l-5 15z"/></svg>`
let issue=issues[0],page='home',tab='全部',company='',statusFilter='',query='',sort='精选排序'
let question='',chosen=[],report=null,loading=false
const terms=['全部','Agentic 推荐','生成式搜广推','广告','搜索','排序','有代码']
function header(){
  find('header').innerHTML=`<div class="bar">${button('home',logo+'PaperSignal','brand')}<nav>${Object.entries(pages).map(([name,title])=>button(name,icon(name)+title,page===name?'active':'')).join('')}</nav><div class="tools row">${button('search',`${icon('search')}<span>搜索论文、公司…</span><kbd>⌘ K</kbd>`,'search','搜索全部论文')}${button('settings',icon('settings',21),'icon','推送与阅读设置')}</div></div>`
}
function wave(){
  const canvas=find('canvas')
  if(!canvas)return
  const context=canvas.getContext('2d')
  const width=canvas.clientWidth,height=canvas.clientHeight,scale=Math.min(devicePixelRatio,2.5)
  canvas.width=width*scale
  canvas.height=height*scale
  context.scale(canvas.width/800,canvas.height/300)
  const fade=context.createLinearGradient(0,0,800,0)
  fade.addColorStop(0,'#fff0')
  fade.addColorStop(.24,'#c561270f')
  fade.addColorStop(1,'#d75b2620')
  context.fillStyle=fade
  for(let pos=0;pos<800;pos+=36)context.fillRect(pos,0,1,300)
  for(let pos=6;pos<300;pos+=36)context.fillRect(0,pos,800,1)
  const point=(pos,depth)=>{
    const ridge=(center,sigma)=>Math.exp(-(((pos-center)/sigma)**2))
    return 257+depth*70-(102+45*depth)*ridge(245+depth*168,126)-(225-58*depth)*ridge(622+depth*165,120)-100*ridge(870-depth*140,90)+Math.sin(pos/63+depth*3)*18
  }
  for(let strand=0;strand<=105;strand++){
    const depth=strand/105
    const shade=context.createLinearGradient(0,0,800,0)
    const hue=strand<45?8+strand*.25:21-(strand-45)*.26
    for(const [offset,opacity] of [[0,0],[.12,.035],[.31,.48],[.52,.92],[1,.9]])shade.addColorStop(offset,`hsla(${hue},95%,${48+depth*10}%,${opacity})`)
    context.strokeStyle=shade
    context.fillStyle=shade
    context.lineWidth=strand%8===0?1.1:.65
    context.beginPath()
    for(let pos=0;pos<=804;pos+=3){
      const value=point(pos,depth)
      if(strand%3===0 && pos%9===0)context.fillRect(pos,value,1.6,1.6)
      if(strand%4===0 || strand%4===1)context.lineTo(pos,value)
    }
    context.stroke()
  }
  for(let pos=114;pos<810;pos+=9){
    context.beginPath()
    for(let strand=0;strand<=54;strand++){
      const depth=strand/54
      context.lineTo(pos+depth*64,point(pos+depth*64,depth))
    }
    context.strokeStyle=`rgba(248,87,19,${Math.min(.38,(pos-114)/670)})`
    context.lineWidth=.65
    context.stroke()
  }
  for(const [pos,depth] of [[219,.15],[389,.33],[535,.06],[663,.36],[766,.84],[489,.68]]){
    const value=point(pos,depth)
    context.fillStyle='#e64c1b'
    context.strokeStyle='#f8612899'
    context.setLineDash([3,4]);context.beginPath();context.moveTo(pos,value-38);context.lineTo(pos,310);context.stroke()
    context.setLineDash([])
    context.beginPath();context.arc(pos,value,5,0,Math.PI*2);context.fill();context.strokeStyle='#fff4de';context.lineWidth=2;context.stroke()
    context.beginPath();context.arc(pos,value,10,0,Math.PI*2);context.strokeStyle='#ff6e3059';context.lineWidth=1;context.stroke()
  }
  for(const [pos,top] of [[252,83],[400,41],[720,24],[449,132],[586,67],[159,220]]){
    context.fillStyle='#eb7747';context.fillRect(pos-4,top,9,1);context.fillRect(pos,top-4,1,9)
  }
}
window.addEventListener('resize',wave)
function art(paper){
  const index=papers.indexOf(paper)%6
  const [bg,ink]=[['#ffebdc','#e44c16'],['#efebff','#7561c5'],['#e1f2fc','#2677b1'],['#def4e9','#138367'],['#fff2cf','#bc7e1d'],['#fbe7e9','#b54a60']][index]
  let curves=''
  for(let step=0;step<40;step++){
    const angle=step*9,phase=step*Math.PI/20
    const paths=[
      `<ellipse cx="85" cy="70" rx="29" ry="16" transform="rotate(${angle} 65 70) rotate(45 85 70)"/>`,
      `<rect x="30" y="35" width="70" height="70" rx="13" transform="rotate(${step*3} 65 70) scale(${1-step*.014}) translate(${step*1.15} ${step*1.25})"/>`,
      `<ellipse cx="65" cy="${33+step*1.9}" rx="${41+5*Math.sin(phase)}" ry="14" transform="rotate(-23 65 70)"/>`,
      `<ellipse cx="65" cy="70" rx="48" ry="${7+step*.78}" transform="rotate(${angle/2} 65 70)"/>`,
      `<path d="M15 ${40+step*1.72}Q45 ${65+step*2.2} 64 ${51+step*1.4}T115 ${29+step*1.75}"/>`,
      `<rect x="37" y="42" width="56" height="56" transform="rotate(${angle} 65 70) translate(15 0)"/>`
    ]
    curves+=paths[index]
  }
  return `<div class="tile" aria-hidden="true" style="background:${bg}"><svg viewBox="0 0 130 140" stroke="${ink}" fill="none" stroke-width=".85">${curves}</svg></div>`
}
function labels(paper){
  return paper.tags.map(label=>`<span class="tag ${label==='广告'?'ad':label.startsWith('Agentic')?'agent':label.startsWith('生成')?'gen':''}">${esc(label)}</span>`).join('')
}
const bookmark=paper=>button('bookmark:'+paper.id,icon('save',20),'icon bookmark '+(state.saved[paper.id]?'saved':''),state.saved[paper.id]?'取消收藏':'收藏论文')
function card(paper){
  return `<article class="card" data-id="${paper.id}">${art(paper)}<div class="copy">
  <div class="row wrap meta"><b>${esc(paper.company)}</b><span class="divider"></span>${paper.date.replaceAll('-','.')}<span>·</span>${Math.ceil(paper.size/340)} 分钟${paper.code?'<span class="tick">已开源</span>':''}${state.read[paper.id]?'<span class="tick">已读</span>':''}</div>
  <h3>${button('read:'+paper.id,esc(paper.name)+'：'+esc(paper.subtitle),'')}</h3><p>${esc(paper.brief)}</p>
  <div class="labels">${labels(paper)}<span class="stat inline">${icon('trend',15)}${esc(paper.result)}</span></div></div>${bookmark(paper)}</article>`
}
function filtered(){
  const collection=page==='home'?issue.papers:papers
  const found=collection.filter(paper=>(page!=='save'||state.saved[paper.id])&&
    (tab==='全部'||paper.tags.includes(tab)||(tab==='有代码'&&paper.code))&&
    (!company||paper.company===company)&&(!statusFilter||(statusFilter==='已读'?state.read[paper.id]:statusFilter==='有笔记'?state.notes[paper.id]:!state.read[paper.id]))&&
    match(paper,query))
  if(sort==='最新优先')found.sort((first,second)=>second.date.localeCompare(first.date))
  if(sort==='未读优先')found.sort((first,second)=>Number(Boolean(state.read[first.id]))-Number(Boolean(state.read[second.id])))
  return found
}
const match=(paper,text)=>text.toLowerCase().trim().split(/\s+/).every(part=>(JSON.stringify(paper)+' '+(state.notes[paper.id]||'')).toLowerCase().includes(part))
function showCards(){
  const result=filtered()
  find('.count').textContent=String(result.length).padStart(2,'0')
  find('#cards').className=state.compact?'compact':''
  find('#cards').innerHTML=result.map(card).join('')||`<div class="empty"><p>${page==='save'&&!papers.some(paper=>state.saved[paper.id])?'点击论文右上角的书签，保存稍后想读的文章。':'没有匹配的论文'}</p>${button(page==='save'?'library':'clear',page==='save'?'浏览论文库':'重置筛选')}</div>`
}
const select=(id,options,selected,placeholder)=>`<select id="${id}" aria-label="${placeholder}" class="${id==='sort'?'sort':''}">${options.map(option=>`<option value="${esc(option)}" ${option===selected?'selected':''}>${esc(option||placeholder)}</option>`).join('')}</select>`
function listing(){
  return `<div class="row between heading"><div class="row"><h2>${page==='home'?'本期论文':pages[page]}</h2><span class="count"></span></div>
  <div class="row">${select('sort',['精选排序','最新优先','未读优先'],sort,'排序方式')}<span class="divider"></span>${button('compact',icon(state.compact?'cards':'list',19),'icon',state.compact?'卡片视图':'紧凑视图')}</div></div>
  ${page!=='home'?`<div class="filters"><input id="filter" placeholder="搜索标题、作者、正文、笔记…" value="${esc(query)}">${select('company',['',...new Set(papers.map(paper=>paper.company))],company,'全部机构')}${select('status',['','未读','已读','有笔记'],statusFilter,'阅读状态')}</div>`:''}
  <div class="tabs">${terms.map((term,index)=>button('filter:'+index,term,tab===term?'active':'')).join('')}</div><div id="cards"></div>`
}
function askbox(full=false){
  return `<div class="askbox"><textarea id="question" maxlength="1800" rows="${full?4:2}" aria-label="研究问题" placeholder="围绕${full?'论文库':'本期论文'}提问，或比较技术路线…">${full?esc(question):''}</textarea><div class="row between"><small>${full?'⌘ / Ctrl + Enter 提取证据':'本地论文检索'}</small>${button('evidence',icon('up',19),'send orange','提取相关证据')}</div></div>`
}
function suggestions(){
  return issue.questions.map((text,index)=>button('suggest:'+index,esc(text)+icon('out',15),'suggest')).join('')
}
function side(){
  const read=issue.papers.filter(paper=>state.read[paper.id]).length
  return `<aside><div class="panel ask"><h3>${icon('ask',22)}研究助手</h3>${askbox()}<small>试试这些问题</small>${suggestions()}</div>
  <div class="panel"><div class="row between"><h3>${icon('book',20)}阅读进度</h3><span class="muted">${read} / ${issue.papers.length} 篇</span></div>
  <div class="progress"><div style="width:${100*read/issue.papers.length}%"></div></div>
  <div class="row between"><span class="muted">本期约 ${issue.papers.reduce((sum,paper)=>sum+Math.ceil(paper.size/340),0)} 分钟</span>${button('unread',(read===issue.papers.length?'重读本期':'继续阅读')+icon('arrow',15),'plain accent')}</div>
  <hr><div class="row">${icon(publicSite?'clock':'bell')}<div>${publicSite?`最近更新<br><small>${issues[0].date} · 共 ${issues.length} 期</small>`:'每周一 09:00 推送<br><small>北京时间 · Codex 会话</small>'}</div></div></div>
  <div class="panel"><h3>周报归档</h3>${issues.map((entry,index)=>button('issue:'+index,`<span class="mono">VOL.${entry.number}</span>${entry.date} ${entry===issue?icon('check',15):icon('next',15)}`,'archive '+(entry===issue?'accent':'plain'))).join('')}</div></aside>`
}
function topicArt(topic){
  const index=directions.indexOf(topic)%6
  const colors=['#e75324','#7954c0','#108773','#2a79b8','#b57512','#b24870']
  const lines=Array.from({length:14},(_,step)=>{
    const delta=step*3
    return [
      `<path d="M10 ${12+delta*1.6} C52 ${6+delta},45 49,84 49 S129 ${10+delta*2},164 ${13+delta*1.8}"/>`,
      `<rect x="${16+step*7}" y="22" width="44" height="54" rx="9" transform="rotate(${step*4-26} ${38+step*7} 49)"/>`,
      `<path d="M12 ${14+delta*1.8} Q80 ${112-delta*2.2} 160 ${12+delta*.6}"/>`,
      `<path d="M${15+delta} 20l35 28-35 28m44-56 35 28-35 28m44-56 35 28-35 28"/>`,
      `<ellipse cx="${38+step*7}" cy="48" rx="25" ry="34" transform="rotate(${step*7-45} ${38+step*7} 48)"/>`,
      `<ellipse cx="85" cy="48" rx="${71-step*2}" ry="${13+step*1.4}" transform="rotate(${step*3-20} 85 48)"/>`
    ][index]
  }).join('')
  return `<svg class="topic-art" aria-hidden="true" viewBox="0 0 180 98" fill="none" stroke="${colors[index]}" stroke-width="1.4">${lines}</svg>`
}
function topicDirectory(){
  main.innerHTML=`<section class="page topic-index">
    <div class="row between wrap"><div><h1>研究专题</h1><p class="muted">按研究问题串联历期论文，比较不同团队的做法。</p></div>
    <span class="muted">${directions.length} 个方向 · ${papers.length} 篇论文 · 更新于 ${issues[0].date}</span></div>
    <div class="topic-grid">${directions.map(topic=>{
      const {members,companies}=topic
      const first=members.at(-1).date.slice(0,7).replace('-','.'),last=members[0].date.slice(0,7).replace('-','.')
      const span=first===last?first:first+' – '+last
      return `<a class="topic-card" href="#topics/${topic.id}">
        <div class="row between"><span class="mono muted">${span}</span><span class="tag">${members.length} 篇 · ${companies.length} 家机构</span></div>
        <div class="row between"><div><h2>${esc(topic.title)}</h2><p>${esc(topic.question)}</p></div>${topicArt(topic)}</div>
        <div class="row between"><span class="orgs">${companies.slice(0,4).map(esc).join(' · ')}${companies.length>4?' 等':''}</span><span class="inline accent">查看专题 ${icon('arrow',16)}</span></div>
      </a>`
    }).join('')}</div></section>`
}
function topicPage(topic){
  const {id,title,members,companies}=topic
  document.title=title+' · 研究专题 · PaperSignal'
  const related=directions.filter(other=>other!==topic&&other.members.some(paper=>paper.topics[id]))
  main.innerHTML=`<section class="topic-detail">
    <div class="row between wrap topic-nav">${button('topics',icon('back')+'全部专题','plain')}${button('investigate:'+id,icon('ask')+'研究这个专题','btn dark')}</div>
    <section class="topic-banner"><div class="mono accent">${members.length} 篇精读 · ${companies.length} 家机构</div><h1>${esc(title)}</h1><h3>${esc(topic.question)}</h3><p>${esc(topic.summary)}</p>${topicArt(topic)}</section>
    <div class="topic-columns"><div class="panel choices"><h2>什么情况下选哪种方案</h2>
      ${members.map(paper=>{
        const [scenario,approach]=paper.topics[id]
        return `<section><h3>${esc(scenario)}</h3><p>${esc(approach)}</p>
        <div class="row wrap">${button('read:'+paper.id,esc(paper.company)+' · '+esc(paper.name)+icon('arrow',15),'plain accent')}${link(['论文原文',paper.links[0][1]])}</div></section>`
      }).join('')}</div>
      <div><div class="panel"><h3>${icon('clock')}论文时间线</h3><small>按首次提交日期排列</small><div class="timeline">${members.map(paper=>`<div><small>${paper.date} · ${esc(paper.company)}</small>${button('read:'+paper.id,esc(paper.name)+icon('next',14),'plain')}<span>${esc(paper.stage)}</span></div>`).join('')}</div></div>
      <section class="panel ask"><h3>${icon('trend')}建议先做的广告实验</h3><p>${esc(topic.experiment)}</p></section></div>
    </div>
    <section class="panel"><h2>实验与部署对照</h2><p class="muted">各论文的指标、分流和对照组不同，增幅仅适用于各自场景。</p>${compare(members)}</section>
    <section class="panel next-question"><div><h3>值得追问</h3><p>${esc(topic.followup)}</p>${members.length>10?'<small>默认选取最新 10 篇，可在研究助手中调整。</small>':''}</div>${button('investigate:'+id,'带入研究助手'+icon('arrow',16),'btn dark')}</section>
    ${related.length?`<div class="row wrap">相关专题 ${related.map(other=>`<a class="btn" href="#topics/${other.id}">${esc(other.title)}</a>`).join('')}</div>`:''}
  </section>`
}
function render(){
  header()
  document.title=`${pages[page]} · PaperSignal`
  if(page==='topics'){if(currentTopic)topicPage(currentTopic);else topicDirectory();return}
  if(page==='ask'){study();return}
  if(page==='home'){
    main.innerHTML=`<section class="hero"><canvas aria-hidden="true"></canvas><div class="cover">
    <div class="row kicker"><span class="vol">VOL. ${issue.number}</span> ${esc(issue.edition)} <span class="mono">${esc(issue.period)}</span></div>
    <h1>搜广推论文周报</h1><p>${esc(issue.summary)}</p><div class="row">${button('guide',icon('book')+'阅读本期导读','btn dark')}${button('export',icon('export',16)+'导出周报')}</div></div></section>
    <section class="grid"><div>${listing()}</div>${side()}</section>`
    wave()
  }else main.innerHTML=`<section class="page">${listing()}</section>`
  showCards()
  main.insertAdjacentHTML('beforeend',`<footer>PaperSignal &nbsp; / &nbsp; 搜索 · 广告 · 推荐 &nbsp; / &nbsp; ${publicSite?'收藏和笔记仅保存在当前浏览器':'本地研究工作台'}</footer>`)
}
function resetFilters(){
  tab='全部';query='';company='';statusFilter=''
}
function go(next){
  if(!pages[next])return
  if(page!==next)resetFilters()
  page=next
  render()
  window.scrollTo(0,0)
}
function reader(content,title){
  header()
  main.innerHTML=`<div class="row between readbar">${button('return',icon('back')+'返回'+pages[page],'plain')}<div class="row">${button('export',icon('export',16)+'导出本期')}${button('print','打印 / PDF')}</div></div><article class="reader">${content}</article>`
  document.title=title+' · PaperSignal'
  window.scrollTo(0,0)
}
function guide(){
  reader(`<small class="accent mono">VOL. ${issue.number} &nbsp; / &nbsp; ${esc(issue.edition)} · ${issue.date}</small><h1>${esc(issue.headline)}</h1>
    ${issue.intro.map(([title,body])=>`<h2>${esc(title)}</h2><p>${esc(body)}</p>`).join('')}<h2>本期路线对照</h2>${compare(issue.papers)}<div class="readingNav">${button('read:'+issue.papers[0].id,'开始精读 '+icon('arrow'),'btn dark')}</div>`,issue.headline)
}
function modelFigure(paper){
  if(!paper.figure)return ''
  const {number,title,guide,url}=paper.figure
  return `<figure class="model">
    <div class="row between wrap"><strong>${esc(title)}</strong>${button('figure:'+paper.id,icon('expand',15)+'放大查看','plain muted small')}</div>
    <img tabindex="0" role="button" aria-label="放大${esc(title)}" data-figure="${paper.id}" alt="${esc(title)}" src="${figures[paper.id]}">
    <figcaption>${link(['原文图 '+number,url])}${esc(guide)}</figcaption>
  </figure>`
}
function enlarge(id){
  const {number,title,url,guide}=lookup(id).figure
  modal(title,`<div class="zoom-view" tabindex="0"><img src="${figures[id]}" alt="${esc(title)}"></div>
    <div class="row between">${link(['原文图 '+number,url])}${button('zoom','放大细节','btn')}</div><p>${esc(guide)}</p>`)
}
function read(id){
  const paper=lookup(id)
  if(!paper)return
  issue=issues.find(entry=>entry.papers.includes(paper))
  const collection=currentTopic?.members||issue.papers
  const next=collection[collection.indexOf(paper)+1]
  reader(`<div class="row between"><div class="labels">${labels(paper)}</div>${bookmark(paper)}</div><h1>${esc(paper.name)}：${esc(paper.subtitle)}</h1>
    <p class="small">${esc(paper.title)}</p><div class="muted">${esc(paper.company)} · ${esc(paper.authors)} · ${paper.date} · arXiv ${paper.version} · ${paper.size} 字</div>
    <div class="refs">${paper.links.filter(([label])=>['arXiv','PDF','官方代码'].includes(label)).map(link).join('')}${button('study:'+id,icon('ask',15)+'研究这篇','ref')}</div>
    <div class="lead"><p>${esc(paper.brief)}</p><span>${esc(paper.stage)} ｜ ${esc(paper.trial)}</span><span><b>${esc(paper.result)}</b> · ${esc(paper.cost)}</span><span>解读边界：${esc(paper.limit)}</span></div>
    ${modelFigure(paper)}
    <div class="flow">${paper.flow.map(esc).join('<span>→</span>')}</div>
    <div class="row wrap paper-topics">所属专题 ${directions.filter(topic=>paper.topics[topic.id]).map(topic=>`<a href="#topics/${topic.id}">${esc(topic.title)}${icon('next',13)}</a>`).join('')}</div>
    ${paper.sections.map(([title,...blocks])=>`<h2>${esc(title)}</h2>${blocks.map(text=>`<p>${esc(text)}</p>`).join('')}`).join('')}
    <h2>原文定位与代码</h2><p class="small">${esc(paper.codeNote)}</p><div class="refs">${paper.links.map(link).join('')}</div>
    <small>核对日期 ${issue.date} · 业务建议为编辑推演，不代表论文已验证。</small>
    <h2>我的笔记</h2><textarea id="note" data-paper="${id}" rows="3" placeholder="记录想法，自动保存在当前浏览器…">${esc(state.notes[id])}</textarea>
    <div class="row between readingNav wrap">${button('done:'+id,(state.read[id]?icon('check')+'已读 · 取消':'标记已读'),'btn '+(state.read[id]?'selected':''))}${button(next?'read:'+next.id:currentTopic?'return':'home',(next?'下一篇 · '+esc(next.name):currentTopic?'返回专题':'返回周报')+icon('arrow',16),'btn dark')}</div>`,paper.name)
}
function compare(list){
  return `<div class="tablebox"><table><thead><tr><th>论文</th><th>决策位置</th><th>线上结果与范围</th><th>服务成本与边界</th></tr></thead><tbody>${list.map(paper=>`<tr><td>${button('read:'+paper.id,esc(paper.name),'accent')}</td><td>${esc(paper.stage)}</td><td>${esc(paper.result)}<br><small>${esc(paper.trial)}</small></td><td>${esc(paper.cost)}<br><small>${esc(paper.limit)}</small></td></tr>`).join('')}</tbody></table></div>`
}
function study(){
  const list=chosen.length?chosen.map(lookup).filter(Boolean):issue.papers
  main.innerHTML=`<section class="page study"><div class="row between"><h1>研究助手</h1>${button('history',icon('clock',16)+'研究记录')}</div>
  <div class="panel ask"><h3>${icon('ask',22)}研究问题</h3>${askbox(true)}
  <div class="row wrap between"><small>${publicSite?'在浏览器中检索论文，或复制研究任务到自己的 Codex 会话。':'先在本地找原文证据，或交给 Codex 补充检索。'}</small>${button('research',icon('ask')+(publicSite?'生成研究任务':loading?'研究进行中…':'Codex 联网研究'),'btn dark')}</div></div>
  <div class="panel"><div class="row between wrap"><h3>研究范围</h3>${button('range','选择论文 · '+list.length+' 篇','plain accent')}</div>
  <div class="labels" style="margin:12px 0">${list.map(paper=>button('read:'+paper.id,esc(paper.name),'tag')).join('')}</div>
  <details><summary style="cursor:pointer">展开横向对比</summary>${compare(list)}</details></div>
  <div id="result"></div><div class="panel"><h3>本期研究问题</h3>${suggestions()}</div></section>`
  showReport()
}
function scoreEvidence(){
  const scope=chosen.length?chosen.map(lookup).filter(Boolean):issue.papers
  const normalized=question.toLowerCase()
  const words=normalized.match(/[a-z0-9-]{2,}|[\u4e00-\u9fff]{2,}/g)||[]
  const tokens=[...new Set(words.flatMap(word=>/^[a-z0-9]/.test(word)?[word]:Array.from({length:word.length-1},(_,index)=>word.slice(index,index+2))))]
  for(const [pattern,extra] of [[/成本|延迟|时延|在线调用|部署|上线/,['近线','毫秒','延迟','部署','在线','开销']],[/收入|收益|实验|效果|指标/,['对照','分桶','收入','提升','相对']],[/区别|不同|对比|决策/,['配置','规划','候选','动作','决策']],[/召回预算|兼顾|多目标/,['配额','目标','预算']]])if(pattern.test(question))tokens.push(...extra)
  const named=scope.filter(paper=>normalized.includes(paper.name.toLowerCase()))
  const score=text=>tokens.reduce((total,term)=>total+Number(text.toLowerCase().includes(term)),0)
  return (named.length?named:scope).map(paper=>{
    const blocks=paper.sections.flatMap(([title,...texts])=>texts.map(text=>({title,text,score:score(text)*2+score(title)})))
    const best=blocks.sort((first,second)=>second.score-first.score)[0]
    return {...best,id:paper.id,score:best.score+score(paper.company+paper.brief+paper.cost+paper.tags.join(' '))}
  }).filter(block=>named.length||block.score>0).sort((first,second)=>second.score-first.score).slice(0,6)
}
function showReport(){
  const target=find('#result')
  if(!target)return
  if(loading){target.innerHTML='<div class="panel">Codex 正在核对原文和补充资料，请保持页面打开…</div>';return}
  if(!report){target.innerHTML='';return}
  const contents=report.blocks?report.blocks.map(block=>{
    const paper=lookup(block.id)
    if(!paper)return ''
    return `<div class="evidence"><h3>${button('read:'+paper.id,esc(paper.name),'accent')} · ${esc(block.title)}</h3><p>${esc(block.text)}</p><div class="muted">${esc(paper.limit)}</div><div class="refs">${paper.links.slice(0,6).map(link).join('')}</div></div>`
  }).join('')||'<p>暂无匹配，试试更具体的技术词或联网研究。</p>':`<div class="answer">${esc(report.text).replace(/https?:\/\/[a-zA-Z0-9./_#?%:~+=-]+/g,url=>`<a target="_blank" rel="noreferrer" href="${url}">${url}</a>`)}</div>`
  const kind=report.summary?'本期专题解答 · 编辑分析与原文证据':report.blocks?'本地精读摘录 · 按关键词匹配，非模型回答':'Codex 研究 · 请复核所引来源'
  target.innerHTML=`<div class="panel"><small>${kind}</small><h2 style="margin:12px 0 18px">${esc(report.question)}</h2>${report.summary?`<div class="answer" style="margin-bottom:20px">${esc(report.summary)}</div>`:''}${contents}</div>`
}
function remember(entry){
  report=entry
  state.history=[entry,...state.history.filter(old=>old.question!==entry.question)].slice(0,20)
  persist()
}
function modal(title,html){
  dialog.innerHTML=`<div class="row between"><h2>${esc(title)}</h2>${button('close',icon('close',20),'icon','关闭')}</div>${html}`
  if(!dialog.open)dialog.showModal()
}
function research(){
  if(loading)return
  if(!question.trim()){find('#question').focus();toast('请先填写研究问题');return}
  const list=chosen.length?chosen.map(lookup):issue.papers
  const prompt=`请面向广告算法工程师，用中文研究以下问题：${question}\n请结合这些原文并联网补充一手证据，列明对照、局限、来源链接和可证伪的实验方案：\n`+list.map(paper=>`${paper.name} ${paper.links[0][1]}`).join('\n')
  const intro=publicSite?'复制下方问题和论文来源，粘贴到自己的 Codex 会话中继续研究。网页不会自动提交问题。':online?'将问题、所选论文的公开解读和来源交给已登录的 Codex CLI，使用账户额度。不会附带笔记或阅读记录。请勿输入业务机密。':'当前是离线版。双击同目录的「启动研究台.command」可直接联网研究，或将下面的任务复制到 Codex 会话。'
  modal(publicSite?'研究任务':'Codex 联网研究',`<p>${intro}</p><textarea id="prompt" rows="7" readonly style="margin:16px 0">${esc(prompt)}</textarea><div class="row wrap">${button('copy','复制研究任务')}${online?button('confirm','确认并开始','btn dark'):''}</div>`)
}
async function runResearch(){
  if(!online||loading)return
  dialog.close()
  const task=question,ids=chosen.length?[...chosen]:issue.papers.map(paper=>paper.id)
  loading=true
  study()
  find('#result').scrollIntoView({block:'center'})
  try{
    const response=await fetch('/research',{method:'POST',headers:{'Content-Type':'application/json','X-PaperSignal':'research'},body:JSON.stringify({question:task,ids})})
    const data=await response.json()
    if(!response.ok)throw new Error(data.error)
    remember({question:task,text:data.answer,ids})
  }catch(error){report={question:task,text:`研究未完成：${error.message}。可检查本地服务或复制研究任务到 Codex。`}}
  finally{loading=false;if(find('#result')){study();find('#result').scrollIntoView({block:'start'})}else toast('研究任务已结束，请返回研究助手查看')}
}
function search(){
  modal('搜索论文库','<input id="search" placeholder="输入技术词、论文、公司或笔记内容…"><div id="hits"></div>')
  find('#search').focus()
  hits('')
}
function hits(text){
  find('#hits').innerHTML=papers.filter(paper=>match(paper,text)).slice(0,30).map(paper=>button('read:'+paper.id,`${esc(paper.name)} · ${esc(paper.subtitle)}<br><small>${esc(paper.company)} · ${paper.date}</small>`,'hit')).join('')||'<p>没有匹配的论文</p>'
}
function openRoute(){
  dialog.close()
  const [route,id,source]=location.hash.slice(1).split('/')
  currentTopic=route==='topics'?directionById(id):route==='paper'&&lookup(id)?.topics[source]?directionById(source):null
  if(currentTopic)page='topics'
  if(route==='paper'&&lookup(id))read(id)
  else if(route==='guide')guide()
  else go(Object.hasOwn(pages,route)?route:'home')
}
function navigate(route){
  if(location.hash==='#'+route)openRoute()
  else location.hash=route
}
window.addEventListener('hashchange',openRoute)
document.addEventListener('input',event=>{
  const input=event.target
  if(input.id==='note'){state.notes[input.dataset.paper]=input.value;persist()}
  if(input.id==='question')question=input.value
  if(input.id==='filter'){query=input.value;showCards()}
  if(input.id==='search')hits(input.value)
})
document.addEventListener('change',event=>{
  const {id,value}=event.target
  if(id==='company')company=value
  if(id==='status')statusFilter=value
  if(id==='sort')sort=value
  if(['company','status','sort'].includes(id))showCards()
})
document.addEventListener('keydown',event=>{
  if(event.target.dataset?.figure&&['Enter',' '].includes(event.key)){
    event.preventDefault()
    enlarge(event.target.dataset.figure)
    return
  }
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();search()}
  if(event.key==='Enter'&&event.target.id==='search')find('#hits button')?.click()
  if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)&&event.target.id==='question')find('[data-action=evidence]').click()
})
document.addEventListener('click',async event=>{
  if(event.target.dataset.figure){enlarge(event.target.dataset.figure);return}
  if(event.target.closest('.zoom-view img')){dialog.querySelector('[data-action="zoom"]').click();return}
  const target=event.target.closest('button')
  if(!target){
    const card=event.target.closest('[data-id]')
    if(card&&!window.getSelection().toString())navigate('paper/'+card.dataset.id)
    return
  }
  const [action,arg]=target.dataset.action.split(':')
  if(Object.hasOwn(pages,action)){navigate(action);return}
  switch(action){
    case 'close':dialog.close();break
    case 'figure':enlarge(arg);break
    case 'zoom':{
      const view=dialog.querySelector('.zoom-view')
      const expanded=view.classList.toggle('expanded')
      target.textContent=expanded?'适应窗口':'放大细节'
      if(!expanded)view.scrollTo(0,0)
      break
    }
    case 'search':search();break
    case 'read':navigate('paper/'+arg+(currentTopic&&lookup(arg).topics[currentTopic.id]?'/'+currentTopic.id:''));break
    case 'return':navigate(currentTopic?'topics/'+currentTopic.id:page);break
    case 'investigate':{
      const topic=directionById(arg)
      chosen=topic.members.slice(0,10).map(paper=>paper.id)
      question=topic.followup
      report=null
      navigate('ask')
      break
    }
    case 'guide':navigate('guide');break
    case 'issue':issue=issues[Number(arg)];resetFilters();chosen=[];go('home');break
    case 'clear':resetFilters();render();break
    case 'compact':state.compact=!state.compact;persist();render();break
    case 'unread':navigate('paper/'+(issue.papers.find(paper=>!state.read[paper.id])||issue.papers[0]).id);break
    case 'filter':tab=terms[Number(arg)];render();break
    case 'bookmark':state.saved[arg]=!state.saved[arg];persist();target.outerHTML=bookmark(lookup(arg));if(find('#cards')&&page==='save')showCards();toast(state.saved[arg]?'已加入我的收藏':'已取消收藏');break
    case 'done':state.read[arg]=!state.read[arg];persist();target.classList.toggle('selected',state.read[arg]);target.innerHTML=state.read[arg]?icon('check')+'已读 · 取消':'标记已读';toast(state.read[arg]?'已标记为已读':'已恢复未读');break
    case 'print':window.print();break
    case 'export':{
      const anchor=document.createElement('a')
      let markdown=issue.markdown
      for(const paper of issue.papers){
        if(!paper.figure)continue
        const key='fig-'+paper.id
        const image=publicSite?new URL(figures[paper.id],location.href).href:figures[paper.id]
        markdown=markdown.replace(']('+paper.figure.file+')',']['+key+']')+'\n['+key+']: '+image+'\n'
      }
      anchor.href=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}))
      anchor.download='周报-'+issue.date+'.md';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),2000);break
    }
    case 'settings':{
      const description=publicSite?'<h3>在线阅读版</h3><p>每个访客的收藏、笔记、阅读进度和最近 20 条研究记录只保存在当前浏览器，不跨设备同步。请勿在共享设备中记录敏感内容。</p>':`<h3>周一 09:00 · 北京时间</h3><p>半年回顾不限篇数，常规周报精选 5–10 篇，每篇 1,500–2,000 字。广告额外加权，重点跟踪 Agentic 推荐和生成式搜广推。推送时间由 Codex 自动化管理，网页不负责定时。</p><h3>工作台模式</h3><p>${online?'本地服务版 · 可发起 Codex 联网研究':'离线版 · 联网研究请使用同目录的「启动研究台.command」'}。收藏、笔记、已读和最近 20 条研究记录保存在当前浏览器，离线版与服务版不互通。</p>`
      modal(publicSite?'阅读设置':'推送与阅读设置',`${description}<h3>显示偏好</h3><p>${button('toggle',state.compact?'切换为卡片视图':'切换为紧凑视图')}</p>`)
      break
    }
    case 'toggle':dialog.close();state.compact=!state.compact;persist();if(find('#cards'))render();break
    case 'study':chosen=[arg];question=`${lookup(arg).name} 应如何在广告业务中设计对照实验？`;report=null;navigate('ask');break
    case 'suggest':question=issue.questions[Number(arg)];chosen=[];performSearch();break
    case 'evidence':if(page==='home')chosen=[];question=find('#question').value;performSearch();break
    case 'research':research();break
    case 'confirm':await runResearch();break
    case 'copy':{
      const prompt=find('#prompt');prompt.select()
      try{await navigator.clipboard.writeText(prompt.value);target.textContent='已复制'}catch{target.textContent='已选中，请按 ⌘ C'}
      break
    }
    case 'range':modal('选择参与研究的论文',`<p>最多选择 10 篇，清空选择则使用当前期。</p><div style="margin:14px 0">${papers.map(paper=>`<label class="check" style="margin:6px 0"><input type="checkbox" value="${paper.id}" ${chosen.includes(paper.id)?'checked':''}>${esc(paper.name)} · ${esc(paper.company)} · ${paper.date}</label>`).join('')}</div>${button('apply','确认范围','btn dark')} ${button('resetRange','恢复本期')}`);break
    case 'apply':{
      const selected=[...dialog.querySelectorAll('input:checked')].map(input=>input.value)
      if(selected.length>10){dialog.querySelector('p').textContent='超过 10 篇，请减少选择';break}
      chosen=selected;report=null;dialog.close();study();break
    }
    case 'resetRange':chosen=[];report=null;dialog.close();study();break
    case 'history':modal('研究记录',state.history.map((item,index)=>button('recall:'+index,`${esc(item.question)}<br><small>${item.blocks?'本地精读摘录':'Codex 联网研究'}</small>`,'hit')).join('')||'<p>还没有研究记录。</p>');break
    case 'recall':report=state.history[Number(arg)];question=report.question;chosen=report.ids||[];dialog.close();study();break
  }
})
function performSearch(){
  if(!question.trim()){toast('请先填写研究问题');find('#question').focus();return}
  const featured=!chosen.length&&issue.answers?.[issue.questions.indexOf(question.trim())]
  const blocks=featured?featured.evidence.map(([id,section,paragraph])=>{
    const body=lookup(id).sections[section]
    return {id,title:body[0],text:body[paragraph]}
  }):scoreEvidence()
  remember({question,blocks,summary:featured?.text,ids:chosen.length?[...chosen]:issue.papers.map(paper=>paper.id)})
  if(page!=='ask')navigate('ask')
  else{study();find('#result').scrollIntoView({block:'start'})}
}
openRoute()
