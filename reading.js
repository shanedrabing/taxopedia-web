// Extract prose only. Do not mount Wikipedia markup in the application.
function extractReading(doc,title){
 const sections=[],lead={name:'Summary',blocks:[]}
 let active=lead,level=1,subheading=''
 for(const el of doc.querySelectorAll('h2,h3,h4,h5,h6,p')){
  if(el.closest('table,aside,figure,nav,.hatnote,.thumb,.navbox,.metadata,.infobox,.toc,.reflist,.sidebar,.shortdescription,.mw-editsection,.ambox,.noprint,[hidden]'))continue
  const copy=el.cloneNode(true)
  copy.querySelectorAll('style,script,.mw-editsection,.reference,.mw-ref,.noprint,.mw-cite-backlink,.error,.Inline-Template,.mw-empty-elt,[hidden],sup[id^="cite"]').forEach(n=>n.remove())
  const text=copy.textContent.replace(/\s+/g,' ').replace(/ +([,.;:])/g,'$1').trim()
  if(el.tagName!=='P'){
   const n=Number(el.tagName[1])
   if(active&&n>level&&active!==lead){subheading=text;continue}
   active=null;subheading='';level=n
   if(/^(summary|overview|(?:physical |general |species |morphological )?description(?: and .*)?|(?:physical |distinctive |external )?characteristics|physical appearance|appearance|morphology|anatomy(?: and .*)?|size and appearance|size|body size|measurements|lifespan|life span|longevity|diagnosis)$/i.test(text)){
    active={name:text,blocks:[]};sections.push(active)
   }
  }else if(active&&text&&/[a-z]/i.test(text)){
   active.blocks.push({heading:subheading,text});subheading=''
  }
 }
 const available=sections.filter(s=>s.blocks.length)
 const summary=available.find(s=>/^summary$/i.test(s.name))||(lead.blocks.length?lead:available.find(s=>/^overview$/i.test(s.name)))
 const description=available.find(s=>/^description$/i.test(s.name))||available.find(s=>!/^(summary|overview)$/i.test(s.name))
 const extra=available.filter(s=>s!==description&&s!==summary&&/^(size|body size|measurements|life ?span|longevity)$/i.test(s.name))
 return {title,summary,description,extra}
}
function readingSection(section){
 if(!section)return ''
 const blocks=section.blocks.map(b=>(b.heading?'<h4>'+esc(b.heading)+'</h4>':'')+'<p>'+esc(b.text)+'</p>').join('')
 const first=section.blocks[0].text
 const label=esc(section.name)
 if(section.blocks.length===1&&first.length<=300)return '<section><h3>'+label+'</h3>'+blocks+'</section>'
 let preview=first
 if(first.length>300){
  const end=first.slice(0,300).match(/^.{90,}[.!?](?=\s)/u)
  preview=end?end[0]:first.slice(0,280).replace(/\s+\S*$/,'')+'…'
 }
 return '<section><h3>'+label+'</h3><details><summary><span class="excerpt">'+esc(preview)+'</span><span class="more">Read more</span><span class="less">Show less</span></summary>'+blocks+'</details></section>'
}
function readingHTML(info){
 const url='https://en.wikipedia.org/wiki/'+encodeURIComponent(info.title.replaceAll(' ','_'))
 const sections=readingSection(info.summary)+readingSection(info.description)+info.extra.map(readingSection).join('')
 if(!sections)return '<p>No summary or description was found. <a href="'+esc(url)+'">Read the article</a></p>'
 return sections+'<div class="credit">Adapted from <a href="'+esc(url)+'">'+esc(info.title)+'</a> by Wikipedia contributors · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></div>'
}
const readingRequests=new Map()
async function readTaxon(x,panel){
 const title=pageName(x),k=key(title)
 const apply=info=>{
  if(panel.isConnected&&sel===x)panel.innerHTML=readingHTML(info)
 }
 try{
  // Give foreground tree discovery the first chance to provide this article.
  await Promise.resolve()
  if(!panel.isConnected||sel!==x)return
  const record=cache.get(k)
  if(record?.reading)return apply(record.reading)
  const active=readingRequests.get(k)
  if(active){
   try{return apply(await active)}catch(err){if(err.name!=='AbortError')throw err}
  }
  if(!panel.isConnected||sel!==x)return
  const reading=await fetchWikiDocument(title,AbortSignal.timeout(16000)).then(({doc,data})=>extractReading(doc,data.title))
  if(record)record.reading=reading
  apply(reading)
 }catch(err){
  if(!panel.isConnected||sel!==x)return
  panel.innerHTML='<p>Wikipedia text could not be loaded. <button>Retry</button></p>'
  panel.querySelector('button').onclick=()=>{panel.textContent='Loading Wikipedia text…';readTaxon(x,panel)}
 }
}
