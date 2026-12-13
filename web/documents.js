import {fresh,verify} from './model.js'
import {imageFileTypes,picture} from './images.js'
import {el,draw,inkForPage} from './render.js'
export function documents(get,load,importPages,notice,insertImage){
 let handle,timer,revision=0,pending=false,writing=false
 const dot=el('status')
 function state(title,color){dot.title=title;dot.style.background=color}
 async function flush(){
  if(!pending||writing)return
  const n=revision;writing=true
  try{
   const r=await fetch('save',{method:'POST',headers:{'X-Board':'1'},body:JSON.stringify(get())})
   if(!r.ok)throw Error()
   if(n===revision){pending=false;state('Recovery saved locally','#32ad88')}
  }catch{state('Recovery failed. Save a copy.','#ec4646');notice('Recovery failed. Save a copy with Ctrl S.')}
  finally{writing=false;if(n!==revision)flush()}
 }
 function dirty(){
  revision++;pending=true;state('Saving recovery.','#eea528')
  clearTimeout(timer);timer=setTimeout(flush,650)
 }
 window.addEventListener('beforeunload',e=>{if(pending){flush();e.preventDefault();e.returnValue=true}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 async function restore(){
  const n=revision
  try{
   const r=await fetch('restore',{cache:'no-store'})
   if(r.status===204)return
   const d=verify(await r.json())
   if(n===revision)load(d)
  }catch{notice('Could not restore the last lesson. Open a saved copy.')}
 }
 const types=[{description:'FreeBoard lesson',accept:{'application/json':['.freeboard','.json']}}]
 function wrap(fn){return async(...args)=>{try{await fn(...args)}catch(e){if(e.name!=='AbortError')notice(e.message)}}}
 const save=wrap(async(as=false)=>{
  const target=(!as&&handle)||await showSaveFilePicker({types,suggestedName:(get().name||'Lesson').replace(/[^\p{L}\p{N} _-]/gu,'_')+'.freeboard'})
  const stream=await target.createWritable()
  await stream.write(JSON.stringify(get()));await stream.close()
  handle=target;notice('Saved '+target.name)
 })
 function replace(d,h){
  if(!confirm('Replace the current lesson and its recovery copy? Save any work you want to keep first.'))return
  load(d);handle=h;dirty()
 }
 const open=wrap(async()=>{
  const [h]=await showOpenFilePicker({types})
  replace(verify(JSON.parse(await (await h.getFile()).text())),h)
 })
 const image=wrap(async()=>{
  const [h]=await showOpenFilePicker({types:[{description:'Pictures',accept:imageFileTypes}]})
  await insertImage(await h.getFile())
 })
 const pdf=wrap(async()=>{
  const [h]=await showOpenFilePicker({types:[{description:'PDF',accept:{'application/pdf':['.pdf']}}]})
  const original=get()
  notice('Reading PDF pages.')
  const r=await fetch('pdf',{method:'POST',headers:{'X-Board':'1'},body:await h.getFile()})
  if(!r.ok)throw Error('Cannot import PDF. Check the file and its size.')
  const pages=await r.json()
  if(original!==get())return
  document.body.inert=true
  try{await importPages(pages)}finally{document.body.inert=false}
  notice('Imported '+pages.length+' slides')
 })
 const print=wrap(async()=>{
  const d=get(),p=d.pages[d.index]
  await Promise.all(p.marks.filter(mark=>mark.kind==='Image').map(mark=>picture(mark.image).ready))
  if(!p.pdf){window.print();return}
  const img=new Image();img.src=p.pdf;await img.decode()
  const a=document.createElement('canvas');a.id='print';a.width=img.width;a.height=img.height
  const c=a.getContext('2d');c.drawImage(img,0,0);c.scale(2,2)
  for(const m of p.marks)draw(c,inkForPage(m,p))
  document.body.append(a)
  try{window.print()}finally{a.remove()}
 })
 return {restore,save,open,pdf,image,print,dirty,newDoc:()=>replace(fresh(),null)}
}
