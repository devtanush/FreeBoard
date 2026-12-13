import {el,drawThumbnail} from './render.js'
import {icon} from './icons.js'
export function setupWorkspace({docRef,busy,go,slide,button,openMenu,view,docs,paperOptions}){
 const sidebar=el('page-sidebar'),search=el('page-search'),cards=el('sidebar-pages')
 const title=el('name'),status=el('status-title')
 const left=el('left-actions')
 const toggle=button(left,'',()=>setSidebar(sidebar.inert),'sidebar','Toggle page navigator')
 toggle.setAttribute('aria-controls',sidebar.id)
 const prev=button(left,'',()=>go(docRef().index-1),'prev','Previous page')
 const next=button(left,'',()=>go(docRef().index+1),'next','Next page')
 el('file-symbol').innerHTML=icon('file');el('page-search-icon').innerHTML=icon('search')
 const share=button(view,'',()=>docs.save(true),'share','Save a lesson copy to share')
 const find=button(view,'',()=>{setSidebar(true);search.focus()},'search','Search pages')
 const format=button(view,'',b=>paperOptions(b,true),'format','Paper and grid settings')
 const menu=el('menu')
 for(const action of [share,find,format,menu])view.append(action)
 for(const id of ['document-status','document-options'])el(id).onclick=()=>openMenu(el(id))
 el('sidebar-add').onclick=()=>{if(!busy())slide('add')}
 let previousPages,previousIndex=-1,previousQuery,scheduled=0
 const entries=new Map()
 function setSidebar(open){
  sidebar.inert=!open
  document.body.classList.toggle('sidebar-open',open)
  toggle.setAttribute('aria-expanded',String(open))
  update()
 }
 function refresh(){
  scheduled=0
  if(sidebar.inert)return
  const d=docRef(),query=search.value.trim().toLowerCase()
  const remaining=new Set(d.pages)
  for(const [page,entry] of entries)if(!remaining.has(page)){entry.tile.remove();entries.delete(page)}
  let visible=0
  d.pages.forEach((page,index)=>{
   const label=(page.pdf?'PDF page ':'Page ')+(index+1)
   const show=label.toLowerCase().includes(query)||page.marks.some(mark=>mark.kind==='Text'&&mark.text.toLowerCase().includes(query))
   let entry=entries.get(page)
   if(!entry){
    const tile=button(cards,'',()=>go(docRef().pages.indexOf(page)))
    tile.className='sidebar-card'
    const preview=document.createElement('canvas');preview.width=332;preview.height=168
    preview.setAttribute('aria-hidden','true')
    const name=document.createElement('span');tile.append(preview,name)
    entry={tile,preview,name};entries.set(page,entry)
   }
   entry.tile.hidden=!show
   entry.tile.setAttribute('aria-label',label)
   if(d.index===index)entry.tile.setAttribute('aria-current','page')
   else entry.tile.removeAttribute('aria-current')
   entry.name.textContent=label
   if(cards.children[index]!==entry.tile)cards.insertBefore(entry.tile,cards.children[index]??null)
   if(show){
    visible++
    if(entry.count!==page.marks.length||entry.last!==page.marks.at(-1)||entry.background!==page.background||entry.pdf!==page.pdf||entry.theme!==document.documentElement.dataset.theme){
     drawThumbnail(entry.preview,page)
     Object.assign(entry,{count:page.marks.length,last:page.marks.at(-1),background:page.background,pdf:page.pdf,theme:document.documentElement.dataset.theme})
    }
   }
  })
  cards.dataset.empty=String(!visible)
  previousPages=d.pages;previousIndex=d.index;previousQuery=query
 }
 function update(){
  const d=docRef()
  status.textContent=d.name||'Untitled lesson'
  title.style.width=Math.min(178,Math.max(60,(d.name||'Untitled lesson').length*7+10))+'px'
  prev.disabled=d.index===0;next.disabled=d.index===d.pages.length-1
  const current=d.pages[d.index],entry=entries.get(current)
  if(!sidebar.inert&&!scheduled&&(previousPages!==d.pages||previousIndex!==d.index||previousQuery!==search.value.trim().toLowerCase()||entry?.count!==current.marks.length||entry?.last!==current.marks.at(-1)||entry?.background!==current.background||entry?.pdf!==current.pdf||entry?.theme!==document.documentElement.dataset.theme)){
   scheduled=requestAnimationFrame(refresh)
  }
 }
 search.oninput=update
 setSidebar(innerWidth>=1050)
 return {update}
}
