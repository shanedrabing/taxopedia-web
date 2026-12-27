// Browser adaptation of Shane Drabing's taxopedia.py WikiTree.to_html.
// Original default tree and dynamic styles from shanedrabing/taxopedia/css.py.
const treeStyle=`/* Credits */

/* Ilya Pestov: Original, https://codepen.io/Pestov/pen/BLpgm */
/* Paul Smirnov: Horizontal, https://codepen.io/paulsmirnov/pen/dyyOLwa */
/* Background pattern, https://projects.verou.me/css3patterns/ */
/* Shane Drabing: Changed styling, added image hover effects */

/* Variables */

:root {
    --border-radius: 3px;
    --border-width: 2px;
    --border-padding: 10px;
    --transition-speed: 0.5s;
    --bg-color1: hsl(210, 10%, 50%);
    --bg-color2: hsl(210, 10%, 52%);
    --box-color: hsl(0, 0%, 75%);
    --border-color: hsl(0, 0%, 75%);
    --text-color: hsl(0, 0%, 25%);
    --box-color-hover: hsl(0, 0%, 100%);
    --border-color-hover: hsl(0, 0%, 100%);
    --text-color-hover: hsl(0, 0%, 0%);
}

/* Now the CSS */

* {
    margin: 0;
    padding: 0;
}

body {
    background:
    radial-gradient(circle at 40px 20px, transparent 10px, var(--bg-color1) 10px, var(--bg-color1), 20px, transparent 20px, transparent) 0px 0px,
    radial-gradient(circle at 0px 20px, transparent 10px, var(--bg-color1) 10px, var(--bg-color1), 20px, transparent 20px, transparent) 0px 30px;
    background-color: var(--bg-color2);
    background-size: 40px 60px;
}

.tree {
    display: -webkit-box;
    display: -ms-flexbox;
    display: flex;
    -webkit-box-pack: start;
    -ms-flex-pack: start;
    justify-content: flex-start;
    padding-top: 50px;
    padding-left: 25px;
    padding-right: 25px;
    padding-bottom: 250px;
}

.tree ul {
    padding-left: var(--border-padding);
    position: relative;
    transition: all var(--transition-speed);
    -webkit-transition: all var(--transition-speed);
    -moz-transition: all var(--transition-speed);
    display: -webkit-box;
    display: -ms-flexbox;
    display: flex;
    -webkit-box-orient: vertical;
    -webkit-box-direction: normal;
    -ms-flex-direction: column;
    flex-direction: column;
    -webkit-box-pack: center;
    -ms-flex-pack: center;
    justify-content: center;
}

.tree li {
    text-align: center;
    list-style-type: none;
    position: relative;
    padding: var(--border-radius) 0 var(--border-radius) var(--border-padding);
    display: -webkit-box;
    display: -ms-flexbox;
    display: flex;
    transition: all var(--transition-speed);
    -webkit-transition: all var(--transition-speed);
    -moz-transition: all var(--transition-speed);
}

/* We will use ::before and ::after to draw the connectors */

.tree li::before, .tree li::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: 50%;
    border-left: var(--border-width) solid var(--border-color);
    width: var(--border-padding);
    height: 50%;
}

.tree li::after {
    bottom: auto;
    top: 50%;
    border-top: var(--border-width) solid var(--border-color);
}

/* We need to remove left-right connectors from elements without 
any siblings */

.tree li:only-child::after, .tree li:only-child::before {
    display: none;
}

/* Remove space from the top of single children */

.tree li:only-child {
    padding-left: 0;
}

/* Remove left connector from first child and 
right connector from last child */

.tree li:first-child::before, .tree li:last-child::after {
    border: 0 none;
}

/* Adding back the vertical connector to the last nodes */

.tree li:last-child::before {
    border-bottom: var(--border-width) solid var(--border-color);
    border-radius: 0 0 var(--border-radius) 0;
    -webkit-border-radius: 0 0 var(--border-radius) 0;
    -moz-border-radius: 0 0 var(--border-radius) 0;
}

.tree li:first-child::after {
    border-radius: 0 0 0 var(--border-radius);
    -webkit-border-radius: 0 0 0 var(--border-radius);
    -moz-border-radius: 0 0 0 var(--border-radius);
}

/* Time to add downward connectors from parents */

.tree ul ul::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    border-top: var(--border-width) solid var(--border-color);
    width: var(--border-padding);
    height: 0;
}

/* Box styles */

.tree li div {
    cursor: pointer;
    border: var(--border-width) solid var(--border-color);
    padding: 4px 8px;
    text-decoration: none;
    color: var(--text-color);
    background-color: var(--box-color);
    font-family: arial, verdana, tahoma;
    font-size: 12px;
    display: flex-end;
    -ms-flex-item-align: center;
    -ms-grid-row-align: center;
    align-self: center;
    border-radius: var(--border-radius);
    -webkit-border-radius: var(--border-radius);
    -moz-border-radius: var(--border-radius);
    transition: all var(--transition-speed);
    -webkit-transition: all var(--transition-speed);
    -moz-transition: all var(--transition-speed);
}

/* Time for some hover effects */

/* We will apply the hover effect the the lineage of the element also */

.tree li div:hover, .tree li div:hover+ul li div {
    background: var(--box-color-hover);
    color: var(--text-color-hover);
    border: var(--border-width) solid var(--border-color-hover);
}

/* Connector styles on hover */

.tree li div:hover+ul li::after, .tree li div:hover+ul li::before, .tree li div:hover+ul::before, .tree li div:hover+ul ul::before {
    border-color: var(--border-color-hover);
}

/* Image hover effects */

a {
  color: inherit;
  text-decoration: none;
}

img {
    transition: all 0.75s;
    -webkit-transition: all 0.75s;
    -moz-transition: all 0.75s;
    transition-timing-function: ease-out;
    transition-delay: 75ms;

    width: auto;
    height: auto;
    max-width: 0px;
    max-height: 0px;
    display: block;
    visibility: hidden;
}

div.parent:hover img {
    transition: all 0.5s;
    transition-delay: 15ms;
    max-width: 75vw;
    max-height: 50vh;
    visibility: visible;
}

/* Keep the original hover interaction accessible by keyboard and touch. */
.tree {width:max-content}
.tree li div {white-space:nowrap}
.tree li div:focus, .tree li div:focus-within {background:var(--box-color-hover)}
.tree li div.parent:focus img, .tree li div.parent:focus-within img {
  max-width:75vw;max-height:50vh;visibility:visible
}
@media (prefers-reduced-motion:reduce){.tree *{transition:none!important}}
`

function taxopediaHTML(focus){
 // Root the exported tree at the selection, keeping its lineage as one
 // reversed path, as in docs/page_Ursidae.html. Never change the live tree.
 const lineage=[...parents(focus)].reverse()
 const counts=new Map()
 function count(x){
  const n=x.kids.reduce((sum,k)=>sum+1+count(k),0)
  counts.set(x,n)
  return n
 }
 count(focus)
 lineage.forEach((x,i)=>counts.set(x,lineage.length-i-1))
 const label=x=>x.Rank+': '+x.Label+(common(x)?' ('+common(x)+')':'')
 function compare(a,b){
  return allowed.indexOf(b.Rank)-allowed.indexOf(a.Rank)||counts.get(b)-counts.get(a)||
   (label(a)<label(b)?-1:label(a)>label(b)?1:0)
 }
 function thumb(x){
  const raw=x.THUMB||x.IMAGE
  if(!raw)return ''
  try{
   const u=new URL(raw,'https://en.wikipedia.org')
   if(!['https://upload.wikimedia.org','https://thumb.wikimedia.org'].includes(u.origin))return ''
   u.hostname='upload.wikimedia.org'
   u.search=''
   return u.href.replace(/\/\d+px-/,'/500px-')
  }catch{return ''}
 }
 function node(x,up=-1){
  const img=thumb(x)
  const href=x.URL?.startsWith('https://en.wikipedia.org/wiki/')?x.URL:''
  const link=href?' href="'+esc(href)+'" target="_blank" rel="noopener noreferrer"':''
  let text='<b>'+esc(x.Rank)+'</b> <i>'+esc(x.Label)+'</i>'
  if(common(x))text+=' <small>('+esc(common(x).replace(/^\(+|\)+$/g,'').split(', ').slice(0,3).join(', '))+')</small>'
  if(img||href)text+=(img?' 👁':'')+(href?' ⛓':'')+'<br>'
  const card=img?'<div class="parent" tabindex="0" onclick="">'+text+'<a'+link+'><img loading="lazy" alt="'+esc(nameOf(x))+'" src="'+esc(img)+'"></a></div>':'<div><a'+link+'>'+text+'</a></div>'
  let nested=''
  if(up>=0){
   if(up+1<lineage.length)nested=node(lineage[up+1],up+1)
  }else{
   const children=x.kids.slice()
   if(x===focus&&lineage.length)children.push(lineage[0])
   nested=children.sort(compare).map(k=>node(k,k===lineage[0]?0:-1)).join('\n')
  }
  return '<li>'+card+(nested?'\n<ul>\n'+nested+'\n</ul>':'')+'</li>'
 }
 return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Taxopedia · '+esc(focus.Label)+'</title>\n<style>\n'+treeStyle+'\n</style></head>\n<body><div class="tree"><ul>\n'+node(focus)+'\n</ul></div></body></html>\n'
}
