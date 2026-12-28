const $=s=>document.querySelector(s), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>',fork=icon('M5 4v14q0 2 2 2h5M5 8h7M5 14h7M13 6h6v4h-6zM13 12h6v4h-6zM13 18h6v4h-6z'),chev=icon('M9 6l6 6-6 6')
$('#tree').insertAdjacentHTML('afterbegin',fork)
$('#tableBtn').insertAdjacentHTML('afterbegin',icon('M3 4h18v16H3zM3 10h18M3 15h18M10 4v16'))
$('#exportBtn').insertAdjacentHTML('afterbegin',icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'))
let rows,ranks,root,sel,openSet,tab=false,all=false
const common=x=>x['Common Name'], nameOf=x=>common(x)||x.Label
function latin(x){
 const label=x.Label.replace(/^([†‡]\s*)?([A-Z])\. /,(_,mark,a)=>(mark||'')+(x.Genus||a+'.')+' ')
 if(x.Rank!=='Subspecies'||!x.Species)return label
 const species=x.Species.split(' ').at(-1)
 return label.replace(/ ([a-z])\. /,(_,letter)=>species.startsWith(letter)?' '+species+' ':_)
}
function pic(x,large=false){
 const fallback='<span class="node">'+fork+'</span>'
 const raw=x.THUMB||x.IMAGE
 if(!raw)return fallback
 const u=new URL(raw,'https://en.wikipedia.org')
 if(!['https://upload.wikimedia.org','https://thumb.wikimedia.org'].includes(u.origin))return fallback
 u.search=""
 const url=u.href.replace("https://thumb.","https://upload."), thumb=url.replace(/\/\d+px-/,large?'/500px-':'/120px-')
 const original=x.IMAGE||url.replace('/thumb/','/').replace(/\/\d+px-[^/]+$/,'')
 const file=original.split('/').pop()
 const link=(original.includes('/commons/')?'https://commons.wikimedia.org':'https://en.wikipedia.org')+'/wiki/File:'+file
 const img='<img class="pic" loading="'+(large?'eager':'lazy')+'" alt="'+(large?esc(nameOf(x)):'')+'" src="'+esc(thumb)+'" data-backup="'+esc(JSON.stringify([...new Set([u.href,url,original])].filter(t=>t!==thumb)))+'">'
 return large?'<a class="source" href="'+esc(link)+'" target="_blank" rel="noopener">'+img+'<span>Image credits &amp; license</span></a>':img
}
document.addEventListener('error',e=>{
 const img=e.target
 if(!img.matches?.('img.pic'))return
 const queue=JSON.parse(img.dataset.backup)
 if(queue.length){const url=queue.shift();img.dataset.backup=JSON.stringify(queue);img.src=url}
 else (img.closest('.source')||img).outerHTML='<span class="node">'+fork+'</span>'
},true)
const visits=[]
function rememberVisit(next){
 if(!root||identity(root)===identity(next))return
 const pane=$('.scroll')
 visits.push({rows,ranks,root,tab,autoOpen,openSet:new Set(openSet),
  top:pane.scrollTop,left:pane.scrollLeft})
}
function goBack(){
 const previous=visits.pop()
 if(!previous)return
 lookup?.abort()
 closeResults()
 cancel()
 rows=previous.rows
 ranks=previous.ranks
 root=sel=previous.root
 tab=previous.tab
 autoOpen=previous.autoOpen
 openSet=previous.openSet
 render()
 const pane=$('.scroll')
 pane.scrollTop=previous.top
 pane.scrollLeft=previous.left
 scrollTo(0,0)
 if(canGrow(root)&&!root.scanned)discover(root)
}
function load(data){
rememberVisit(data.at(-1))
cancel();autoOpen=false
rows=data;ranks=Object.keys(data[0]).slice(3,Object.keys(data[0]).indexOf('URL'))
rows.forEach((x,i)=>{x.id=i;x.kids=[];x.parent=null})
for(let x of rows){
for(let r of ranks.slice(0,ranks.indexOf(x.Rank)).reverse()){
if(x[r]){let p=rows.find(t=>t.Rank===r&&t.Label===x[r]);if(p){p.kids.push(x);x.parent=p;break}}
}}
$('.layout').hidden=false
$('#exportBtn').disabled=false
focusBranch(data.at(-1),false)
}
function reset(){all=false;openSet=new Set([root,...parents(sel)]);render();$('.scroll').scrollTop=0}
function parents(x){let a=[];while(x.parent){x=x.parent;a.unshift(x)}return a}
function descendants(x){return [x,...x.kids.flatMap(descendants)]}
function branch(x){
let show=openSet.has(x),kids=expandable(x)
return '<div class="row '+(sel===x?'selected':'')+'" data-id="'+x.id+'">'+(kids?'<button class="toggle" aria-expanded="'+show+'" aria-label="Toggle '+esc(nameOf(x))+'">'+(show?'−':'+')+'</button>':'<span class="dot"></span>')+'<button class="name">'+pic(x)+'<span class="label"><b>'+esc(nameOf(x))+'</b>'+(common(x)&&key(common(x))!==key(latin(x))?'<i>'+esc(latin(x))+'</i>':'')+'</span><span class="rank">'+esc(x.Rank)+'</span></button></div>'+(show&&kids?'<div class="kids">'+x.kids.map(k=>'<div class="branch">'+branch(k)+'</div>').join('')+'</div>':'')
}
function wikiURL(x){
 const prefix='https://en.wikipedia.org/wiki/'
 if(x.URL?.startsWith(prefix))return x.URL.replace(/%20/g,'_')
 const title=x.pageTitle||latin(x)
 return prefix+encodeURIComponent(title.replace(/[†‡?]/g,'').trim().replace(/\s+/g,'_'))
}
function taxonButton(x,label){
 return '<button type="button" class="taxon" data-taxon="'+x.id+'">'+esc(label)+'</button>'
}
$('aside').addEventListener('click',e=>{
 const button=e.target.closest('[data-taxon]')
 if(button)focusBranch(rows[button.dataset.taxon])
})
function detail(){
let x=sel
let url=wikiURL(x)
const current=$('aside .info')
const previous=$('aside .reading')
if(previous?.taxon===x&&current?.dataset.key===JSON.stringify([x.id,parents(x).map(p=>[p.id,p.Label]),url,x.THUMB,!!x.kids.length,x===root,common(x),x.Label])){if(x.kids.length)current.querySelector('.childCount').textContent=x.kids.length;return}
$('aside').innerHTML='<div class="plate">'+pic(x,true)+'</div><div class="info"><div class="eyebrow">'+esc(x.Rank)+'</div><h2>'+(x===root?esc(nameOf(x)):taxonButton(x,nameOf(x)))+'</h2>'+(common(x)?'<div class="latin">'+(x===root?esc(latin(x)):taxonButton(x,latin(x)))+'</div>':'')+'<div class="reading">Loading Wikipedia text…</div><dl>'+parents(x).map(p=>'<div><dt>'+esc(p.Rank)+'</dt><dd>'+taxonButton(p,p.Label)+'</dd></div>').join('')+(x.kids.length?'<div><dt>Direct descendants</dt><dd class="childCount">'+x.kids.length+'</dd></div>':'')+'</dl><div class="wikiActions"><a class="btn" href="'+esc(url)+'">View on Wikipedia</a><button id="copyWiki" aria-label="Copy Wikipedia link" title="Copy Wikipedia link">'+icon('M9 9h12v12H9zM5 15H3V3h12v2')+'</button></div><div id="linkStatus" role="status"></div>'+((x.kids.length||canGrow(x))&&x!==root?'<button style="width:100%;margin-top:10px" id="focus">Focus on this branch</button>':'')+'</div>'
$('aside .info').dataset.key=JSON.stringify([x.id,parents(x).map(p=>[p.id,p.Label]),url,x.THUMB,!!x.kids.length,x===root,common(x),x.Label])
const panel=$('aside .reading')
if(previous?.taxon===x)panel.replaceWith(previous)
else{panel.taxon=x;readTaxon(x,panel)}
$('#copyWiki').onclick=async()=>{
 const status=$('#linkStatus')
 try{
  await navigator.clipboard.writeText(url)
  status.textContent='Wikipedia link copied'
 }catch{
  const field=document.createElement('input')
  field.readOnly=true;field.value=url;field.setAttribute('aria-label','Wikipedia article URL')
  status.replaceChildren('Select and copy this link',field)
  field.focus();field.select()
 }
}
if($('#focus'))$('#focus').onclick=()=>{focusBranch(x)}
}
// Keep the parent outside the moving rows and outside the exported subtree.
const parentButton=$('#parentTaxon')
parentButton.onclick=()=>{if(root.parent)focusBranch(root.parent)}
function renderParent(){
 const p=root.parent
 parentButton.hidden=!p
 $('.scroll').classList.toggle('hasParent',!!p&&!tab)
 if(!p){parentButton.replaceChildren();return}
 const label=latin(p)
 const extra=common(p)&&key(common(p))!==key(label)?'<em>'+esc(common(p))+'</em>':''
 parentButton.innerHTML=fork+'<span class="parentLabel">Parent</span><strong>'+esc(label)+'</strong>'+extra+'<span class="rank">'+esc(p.Rank)+'</span>'
 parentButton.setAttribute('aria-label','Parent '+p.Rank.toLowerCase()+', '+label)
}
function render(){
renderParent()
let list=descendants(root);$('footer span:last-child a').href=wikiURL(sel)
$('.crumb').innerHTML=[...parents(root),root].map(x=>'<button data-id="'+x.id+'">'+esc(x.Label)+'</button>').join(chev)
$('h1').innerHTML=esc(root.Label)+'<span>'+esc(common(root)||root.Rank)+'</span>'
$('.tools').innerHTML='<span style="font-size:14px;color:#52685b">'+list.length+(list.length===1?' taxon · ':' taxa · ')+list.filter(x=>x.Rank==='Species').length+' species</span>'+(visits.length?'<button id="back" style="max-width:100%;overflow-wrap:anywhere">← Back to '+esc(nameOf(visits.at(-1).root))+'</button>':'')
if($('#back'))$('#back').onclick=goBack
$('#tree').className=tab?'':'active';$('#tableBtn').className=tab?'active':''
$('#expand').style.display=tab&&!job?'none':''
all=(!job||autoOpen)&&list.every(x=>!expandable(x)||openSet.has(x))
$('#expand').textContent=all?'Collapse all':'Expand all'
const scrollBox=$('.scroll'),anchor=[...scrollBox.querySelectorAll('[data-id]')].find(el=>el.getBoundingClientRect().bottom>scrollBox.getBoundingClientRect().top)
const y=anchor?.getBoundingClientRect().top
$('.scroll').innerHTML=tab?'<table><thead><tr><th>Scientific name</th><th>Common name</th><th>Rank</th></tr></thead><tbody>'+list.map(x=>'<tr class="'+(x===sel?'sel':'')+'" data-id="'+x.id+'"><td><button>'+esc(latin(x))+'</button></td><td>'+(common(x)?taxonButton(x,common(x)):'—')+'</td><td>'+esc(x.Rank)+'</td></tr>').join('')+'</tbody></table>':branch(root)
if(anchor){
 const replacement=scrollBox.querySelector('[data-id="'+anchor.dataset.id+'"]')
 if(replacement)scrollBox.scrollTop+=replacement.getBoundingClientRect().top-y
}
detail()
}
$('.crumb').onclick=e=>{let b=e.target.closest('button');if(b){focusBranch(rows[b.dataset.id])}}
$('.scroll').onclick=e=>{let b=e.target.closest('[data-id]');if(!b)return;let x=rows[b.dataset.id];if(e.target.closest('.toggle')){openSet.has(x)?openSet.delete(x):openSet.add(x);expansionChanged()}else{focusBranch(x)}}
$('#expand').onclick=()=>{autoOpen=!all;openSet=new Set(all?[]:rows);expansionChanged()}
$('#tree').onclick=()=>{tab=false;expansionChanged()}
$('#tableBtn').onclick=()=>{tab=true;render()}
const input=$('input'),results=$('#results')
let timer,suggestions
function closeResults(){
 clearTimeout(timer);suggestions?.abort();results.replaceChildren()
}
document.addEventListener('click',e=>{if(!e.composedPath().includes($('form')))closeResults()})
input.onkeydown=e=>{if(e.key==='Escape')closeResults()}
input.oninput=input.onfocus=()=>{
 closeResults()
 const q=input.value.trim()
 if(!q)return
 results.innerHTML='<button type="submit">Look up “'+esc(q)+'” on Wikipedia</button>'
 if(q.length<2)return
 const {signal}=suggestions=new AbortController()
 timer=setTimeout(async()=>{
  try{
   const res=await fetch('https://en.wikipedia.org/w/api.php?origin=*&format=json&action=query&list=prefixsearch&pslimit=6&pssearch='+encodeURIComponent(q),{signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])})
   const hits=(await res.json()).query?.prefixsearch||[]
   if(signal.aborted)return
   for(const {title} of hits){
    if(key(title)===key(q))continue
    const button=document.createElement('button')
    button.type='button';button.textContent=title
    button.onclick=()=>openArticle(title)
    results.append(button)
   }
  }catch{} // Direct article lookup remains available.
 },300)
}
const api='https://en.wikipedia.org/w/api.php?origin=*&format=json&action=parse&prop=text&redirects=1&page='
const cache=new Map()
const key=s=>String(s||'').replace(/[†‡?]/g,'').replace(/\s+/g,' ').trim().toLowerCase()
function titleOf(a){
 const href=a?.getAttribute('href')||''
 if(!/^(?:\/wiki\/|\.\/)/.test(href))return ''
 try{return decodeURIComponent(href.replace(/^(?:\/wiki\/|\.\/)/,'').split('#')[0]).replaceAll('_',' ')}catch{return ''}
}
function candidates(doc,box,path){
 const rank=Object.keys(path).at(-1), label=key(path[rank]), names=new Set()
 const add=s=>{s=s.trim();if(s&&!s.includes(':')&&!s.includes('?')&&s.length<110&&!Object.values(path).some(v=>key(v)===key(s)))names.add(s)}
 for(const tr of box.rows){
  if(tr.cells.length!==1)continue
  for(const a of tr.querySelectorAll('td a[href]')){
   if(a.closest('sup,small,.image,.mw-file-description')||a.querySelector('img'))continue
   const t=titleOf(a)
   if(!/^(?:list of|taxonomy |type species|species|genus|synonym |conservation |iucn|extinction|binomial |subspecies|fossil |geologic |holocene|pleistocene|miocene|pliocene|late |early |middle |present |trinomial |range )/i.test(t))add(t)
  }
 }
 if(rank==='Genus'||rank==='Species'){
  const stem=rank==='Genus'?label:key(path.Genus)+' '+label.split(' ').at(-1)
  const short=stem.split(' ').map(w=>w[0]+'.').join(' ')
  const match=s=>[stem,short].some(p=>key(s).startsWith(p+' ')&&/^[a-z-]+$/.test(key(s).slice(p.length+1)))
  for(const el of doc.querySelectorAll('i,em')){
   if(el.closest('.reflist,.navbox,.metadata,sup,small'))continue
   const text=el.textContent.trim()
   if(!match(text))continue
   const t=titleOf(el.closest('a')||el.querySelector('a'))
   if(t)add(t)
   else if(key(text).startsWith(stem+' '))add(text.replace(/[†‡?]/g,'').trim())
  }
 }
 return [...names]
}
async function fetchWikiDocument(title,signal){
 const res=await fetch(api+encodeURIComponent(title),{signal:AbortSignal.any([signal,AbortSignal.timeout(16000)])})
 if(!res.ok)throw Error(String(res.status))
 const json=await res.json(),data=json.parse
 if(!data)throw Error(json.error?.code==='missingtitle'?'page':'api')
 const template=document.createElement('template')
 template.innerHTML=data.text['*']
 return {doc:template.content,data}
}
async function article(title,signal){
 if(cache.has(key(title)))return cache.get(key(title))
 const request=fetchWikiDocument(title,signal)
 const reading=request.then(({doc,data})=>extractReading(doc,data.title))
 const k=key(title)
 readingRequests.set(k,reading)
 const release=()=>{if(readingRequests.get(k)===reading)readingRequests.delete(k)}
 reading.then(release,release)
 const {doc,data}=await request
 const box=doc.querySelector('table.biota,table.taxobox')
 if(!box)throw Error('page')
 box.querySelectorAll('small,sup,style').forEach(n=>n.remove())
 const path={},links={}
 for(const tr of box.rows){
  const [a,b]=tr.cells;if(!b)continue
  const rank=a.textContent.trim().replace(/:$/,'').trim(),label=b.textContent.trim().replace(/\s+/g,' ')
  if(allowed.includes(rank)&&label&&label.length<100){path[rank]=label;links[rank]=titleOf(b.querySelector('a[href]'))}
 }
 const keys=Object.keys(path)
 if(keys.length<2)throw Error('page')
 const photo=[...box.querySelectorAll('img')].find(img=>Number(img.getAttribute('width'))>=100&&/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/(commons|en)\//.test(img.getAttribute('src')))
 const d=keys.map((r,i)=>({Rank:r,Label:path[r],'Common Name':i===keys.length-1&&key(data.title)!==key(path[r])?data.title:'',...Object.fromEntries(keys.map((k,j)=>[k,j<=i?path[k]:''])),URL:'https://en.wikipedia.org/wiki/'+encodeURIComponent(i===keys.length-1?data.title:links[r]||path[r]),pageTitle:i===keys.length-1?data.title:links[r]||path[r]}))
 if(photo)d.at(-1).THUMB=new URL(photo.getAttribute('src'),'https://en.wikipedia.org').href
 const result={d,links:candidates(doc,box,path),title:data.title,reading:await reading.catch(()=>null)}
 cache.set(key(title),result);cache.set(key(data.title),result)
 return result
}
let job,lookup
const statusBar=document.createElement('div')
statusBar.id='progress';statusBar.setAttribute('role','status')
$('.bar').after(statusBar)
function cancel(){job?.abort();job=null;statusBar.replaceChildren()}
function status(text,action,handler){
 statusBar.textContent=text
 if(action){let b=document.createElement('button');b.textContent=action;b.onclick=handler;statusBar.append(b)}
}
function canGrow(x){return !['Subspecies','Form','Subform','Variety','Hybrid'].includes(x.Rank)}
function full(x){
 let name=key(x.Label).replace(/^([a-z])\. /,(_,l)=>key(x.Genus).startsWith(l)?key(x.Genus)+' ':l+'. ')
 if(x.Rank==='Subspecies'&&x.Species){
  const epithet=key(x.Species).split(' ').at(-1)
  name=name.replace(/ ([a-z])\. /,(_,l)=>epithet.startsWith(l)?' '+epithet+' ':_)
 }
 return name
}
const identity=t=>t.Rank+'|'+full(t)
const pageName=t=>t.pageTitle||decodeURIComponent(wikiURL(t).split('/wiki/')[1]).replaceAll('_',' ')
let autoOpen=false
function mergeBranch(scope,page,index){
 const path=page.d
 // Taxoboxes often omit intermediate ranks. Join at the deepest verified
 // ancestor, rejecting explicit conflicts anywhere along its parental path.
 let start=path.findLastIndex(t=>index.has(identity(t)))
 if(start<0)return null
 let parent=index.get(identity(path[start]))
 for(const ancestor of [...parents(parent),parent]){
  const stated=path.find(t=>t.Rank===ancestor.Rank)
  if(stated&&identity(stated)!==identity(ancestor))return null
 }
 for(const item of path.slice(start+1)){
  const id=identity(item)
  let node=index.get(id)
  if(!node){
   node={...Object.fromEntries(ranks.filter(r=>parent[r]).map(r=>[r,parent[r]])),...item,id:rows.length,kids:[],parent}
   if(autoOpen)openSet.add(node)
   rows.push(node);parent.kids.push(node);index.set(id,node)
   if(!ranks.includes(node.Rank)){ranks.push(node.Rank);ranks.sort((a,b)=>allowed.indexOf(a)-allowed.indexOf(b))}
  }
  parent=node
 }
 const subject=path.at(-1)
 if(subject.THUMB)parent.THUMB=subject.THUMB
 parent.URL=subject.URL;parent.pageTitle=page.title
 if(!common(parent))parent['Common Name']=common(subject)
 return parent
}
function focusBranch(x,record=true){
 if(record)rememberVisit(x)
 lookup?.abort()
 cancel();root=sel=x;autoOpen=false;reset();$('.scroll').scrollLeft=0;scrollTo(0,0)
 if(canGrow(x)&&!x.scanned)discover(x)
}
// Depth is relative to the focus, even when the tree was already partly built.
// A link without a verified taxon is provisionally one edge below its source.
function expandable(node){return node.kids.length||job?.queue?.parents.has(node)}
function expansionChanged(){job?.change?.();render()}
function discoveryQueue(scope){
 const pending=new Map(),checked=new Set(),parents=new Set()
 const normalize=t=>key(t.replaceAll('_',' '))
 function depth(node){
  let d=0
  while(node!==scope){node=node.parent;d++}
  return d
 }
 function visible(parent){
  for(let p=parent;p;p=p.parent){
   if(!openSet.has(p))return false
   if(p===scope)return true
  }
  return false
 }
 function enqueue(title,parent,d,known=false){
  const k=normalize(title)
  if(!k||checked.has(k))return
  const prev=pending.get(k)
  if(prev&&(prev.known&&!known||prev.known===known&&prev.depth<=d))return
  pending.set(k,{title,parent,depth:d,known})
  parents.add(parent)
 }
 function mark(title){
  const k=normalize(title)
  checked.add(k);pending.delete(k)
 }
 function scheduleKnown(node){
  if(canGrow(node))enqueue(pageName(node),node===scope?scope:node.parent,depth(node),true)
 }
 function scheduleLinks(node,links){
  const d=depth(node)+1
  for(const title of links)enqueue(title,node,d)
 }
 function take(){
  // Park hidden branches without marking their articles as visited.
  const group=[],visibility=new Map()
  let level=Infinity,paused=0
  parents.clear()
  for(const entry of pending.values()){
   parents.add(entry.parent)
   if(!visibility.has(entry.parent))visibility.set(entry.parent,visible(entry.parent))
   if(!visibility.get(entry.parent)){paused++;continue}
   if(entry.depth<level){group.length=0;level=entry.depth}
   if(entry.depth===level&&group.length<3)group.push(entry)
  }
  return {depth:level,group,paused}
 }
 function defer(entry,parent){
  pending.delete(normalize(entry.title))
  enqueue(entry.title,parent,depth(parent)+1,true)
 }
 return {scheduleKnown,scheduleLinks,mark,take,visible,defer,parents,get size(){return pending.size}}
}

async function discover(scope){
 cancel()
 const ctrl=job=new AbortController(),signal=ctrl.signal
 const initialRowCount=rows.length
 const seed=descendants(scope),index=new Map(seed.map(t=>[identity(t),t]))
 const queue=ctrl.queue=discoveryQueue(scope),expanded=new Set(),failed=new Set()
 let checked=0,matched=false,lastRender=0,lastLevel=-1,wake
 const running=new Map()
 ctrl.change=()=>{
  for(const [entry,request] of running)if(!queue.visible(entry.parent))request.abort()
  wake?.()
 }
 signal.addEventListener('abort',()=>wake?.(),{once:true})
 seed.forEach(queue.scheduleKnown)
 const retry=()=>discover(scope)
 const stop=()=>{cancel();render();status('Stopped. The tree keeps the descendants already loaded.','Resume',retry)}
 try{
  while(queue.size){
   const {depth,group,paused}=queue.take()
   if(!group.length){
    render()
    status(checked+' checked · '+paused+' paused. Expand a branch to continue.','Stop',stop)
    await new Promise(resolve=>{wake=resolve})
    wake=null
    if(signal.aborted)return
    continue
   }
   if(depth!==lastLevel){render();lastRender=performance.now();lastLevel=depth}
   status('Exploring '+scope.Label+' · '+(depth===0?'Starting taxon':'Level '+depth)+' · '+checked+' checked · '+(queue.size-paused)+' pending'+(paused?' · '+paused+' paused':''),'Stop',stop)
   const cached=group.every(e=>cache.has(key(e.title)))
   const batch=await Promise.allSettled(group.map(entry=>{
    const request=new AbortController()
    running.set(entry,request)
    return article(entry.title,AbortSignal.any([signal,request.signal]))
   }))
   if(signal.aborted)return
   for(const [i,result] of batch.entries()){
    const entry=group[i]
    if(running.get(entry).signal.aborted||!queue.visible(entry.parent))continue
    if(result.status==='rejected'){
     if(result.reason.message!=='page')failed.add(entry.title)
     checked++;queue.mark(entry.title);continue
    }
    const page=result.value,canonical=key(page.title)
    // Links sometimes skip a rank. Check the verified attachment point too.
    const anchor=page.d.findLast(t=>index.has(identity(t)))
    const existing=anchor&&index.get(identity(anchor))
    const parent=existing===scope?scope:anchor===page.d.at(-1)?existing?.parent:existing
    if(parent&&!queue.visible(parent)){queue.defer(entry,parent);continue}
    checked++;queue.mark(entry.title)
    if(expanded.has(canonical))continue
    const node=mergeBranch(scope,page,index)
    if(!node)continue
    if(node===scope)matched=true
    expanded.add(canonical);queue.mark(page.title)
    if(canGrow(node))queue.scheduleLinks(node,page.links)
    for(let p=node.parent;p&&p!==scope&&node!==scope;p=p.parent)queue.scheduleKnown(p)
   }
   running.clear()
   if(performance.now()-lastRender>500){render();lastRender=performance.now()}
   if(batch.some(r=>r.reason?.message==='429'))throw Error('429')
   if(queue.size){
    await new Promise(resolve=>setTimeout(resolve,cached?0:300))
    if(signal.aborted)return
   }
  }
  job=null;render()
  scope.scanned=matched&&!failed.size
  const summary=(seed.length-1+rows.length-initialRowCount)+' descendants of '+scope.Label+' · '+scope.kids.length+' direct children'
  if(failed.size)status(summary+' · '+failed.size+' articles unavailable','Retry',retry)
  else if(!matched)status('No matching Wikipedia classification for '+scope.Label+'. Showing available descendants.','Retry',retry)
  else status(summary,'Dismiss',cancel)
 }catch(e){
  if(!signal.aborted){job=null;render()}
  if(!signal.aborted)status(e.message==='429'?'Wikipedia rate limit reached. Try again later.':'Could not finish exploring this branch.','Retry',retry)
 }
}
async function openArticle(title){
 closeResults()
 lookup?.abort()
 const {signal}=lookup=new AbortController()
 const original=input.value
 if(!root)$('h1').textContent='Taxopedia'
 cancel()
 status('Loading '+title+' from Wikipedia…')
 try{
  const page=await article(title,signal)
  if(signal.aborted)return
  if(input.value===original)input.value=''
  load(page.d.map(t=>({...t})))
 }catch(err){
  if(signal.aborted)return
  const msg=err.message==='page'?'No classification found. Try another English Wikipedia title.':
   err.message==='429'?'Wikipedia is limiting requests. Please try again shortly.':'Could not load Wikipedia. Check your connection and retry.'
  status(msg,'Retry',()=>openArticle(title))
 }
}
$('form').onsubmit=e=>{
 e.preventDefault()
 const q=input.value.trim()
 if(q)openArticle(/^fossa$/i.test(q)?'Fossa (animal)':q)
}
const allowed=["Domain","Subdomain","Realm","Subrealm","Hyperkingdom","Superkingdom","Kingdom","Subkingdom","Infrakingdom","Parvkingdom","Superphylum","Phylum","Subphylum","Infraphylum","Microphylum","Superclass","Class","Subclass","Infraclass","Parvclass","Superdivision","Division","Subdivision","Infradivision","Superlegion","Legion","Sublegion","Infralegion","Supercohort","Cohort","Subcohort","Infracohort","Gigaorder","Magnorder","Grandorder","Mirorder","Superorder","Series","Order","Parvorder","Nanorder","Hypoorder","Minorder","Suborder","Infraorder","Parvorder","Section","Subsection","Gigafamily","Megafamily","Grandfamily","Hyperfamily","Superfamily","Epifamily","Series","Group","Family","Subfamily","Infrafamily","Supertribe","Tribe","Subtribe","Infratribe","Genus","Subgenus","Section","Subsection","Series","Subseries","Superspecies","Species","Subspecies","Hybrid","Variety","Subvariety","Form","Subform"]
const dlg=$('dialog')
$('#exportBtn').onclick=()=>{$('dialog p').textContent=root.Label+' · '+descendants(root).length+(descendants(root).length===1?' taxon':' taxa')+' including collapsed branches';dlg.showModal()}
dlg.onclick=e=>{
let type=e.target.dataset.type;if(!type)return
let list=descendants(root),keys=['Rank','Label','Common Name',...ranks,'URL','IMAGE','THUMB']
function pretty(x,prefix='',edge=''){return prefix+edge+x.Rank+': '+x.Label+(common(x)?' ('+common(x)+')':'')+'\n'+x.kids.map((k,i)=>pretty(k,prefix+(edge?edge.startsWith('├')?'│   ':'    ':''),i===x.kids.length-1?'└── ':'├── ')).join('')}
let content=type==='txt'?pretty(root):type==='html'?taxopediaHTML(root):[keys,...list.map(x=>keys.map(k=>x[k]))].map(a=>a.map(v=>'"'+String(v||'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:({csv:'text/csv',txt:'text/plain',html:'text/html'})[type]+';charset=utf-8'}));a.download=(type==='html'?'page_':'Taxopedia-')+root.Label.replace(/[\\/:*?"<>|]/g,'_')+'.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dlg.close()
}
openArticle('Bear')
