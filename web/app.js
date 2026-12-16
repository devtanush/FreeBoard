import {readClipboardMarks,markGroupCenter} from './mark-clipboard.js'
import {fresh,History,page,moveSlide} from './model.js'
import {applyEraser,maskErasedObjects,transformMark} from './manual-eraser.js'
import {lassoSelection} from './lasso.js'
import {imageAsset,clipboardPicture} from './images.js'
import {bindTextEditor,textPlacement,textRightEdgeContains} from './text-box.js'
import {bounds,constrain} from './geometry.js'
import {sample,world,zoom,ink,PenSamples,straightenInk} from './ink.js'
import {live,overlay,base,paint,layer,handles,resizeHandle,draw,hit,onImage,el,paperStyle,inkForPage} from './render.js'
import {toolbar} from './toolbar.js'
import {documents} from './documents.js'
import {reportWindowLifetime} from './window-lifetime.js'

let doc=fresh(),history=new History(),drag,selected,polygon=[],frame,timer
let selection=new Set(),slideMotion,toolBeforeMove='lasso'
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const p=()=>doc.pages[doc.index],v=()=>p().view
const prefs={automaticInk:true,tool:'pen',color:'#182334',width:4,highlightColor:'#ffd54f',highlightWidth:28,highlightOpacity:30,smoothing:80,straighten:true,curve:1,pressure:true,shape:'Line',sides:9,radius:20,objects:false,manualErase:false}
function notice(message){
 const t=el('toast');t.textContent=message;t.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2700)
}
function syncDefaultInk(){
 if(prefs.automaticInk)prefs.color=paperStyle(p())>=3&&!p().pdf?'#ffffff':'#182334'
}
function render(){
 frame=0
 paint(p(),drag?.group??drag?.original)
 if(drag?.group)previewGroup(drag)
 else{
  if(selected)handles(selected,v().z)
  for(const item of selection)handles(item,v().z,false)
 }
 if(drag?.manual)applyEraser(base,drag.manual)
 if(drag?.outline)drawLasso(drag.outline)
 if(drag?.mark){
  if(drag.tool==='pen'&&drag.mark.points.length>1)drag.cursor=ink(overlay,drag.mark,0,false)
  else draw(overlay,inkForPage(drag.mark,p()))
 }
 if(polygon.length)draw(overlay,mark('Free polygon',polygon))
 ui.update()
}
function request(){if(!frame)frame=requestAnimationFrame(render)}
function changed(){docs.dirty();render()}
function reset(closePopup=true){drag=null;polygon=[];selected=null;selection.clear();if(prefs.tool==='move-selection')prefs.tool=toolBeforeMove;delete live.dataset.resize;if(closePopup)ui.hide()}
function animateSlide(){
 slideMotion?.cancel()
 if(!reduceMotion.matches)slideMotion=base.canvas.animate([{opacity:.76},{opacity:1}],{duration:110,easing:'ease-out'})
}
function choose(tool){
 if(drag)return
 reset();prefs.tool=tool
 render()
}
function go(i){
 if(!doc.pages[i]||drag)return
 const moved=doc.index!==i
 reset();doc.index=i;syncDefaultInk();changed()
 if(moved)animateSlide()
}
function pages(next,i,keepDrawer=false){
 const before=doc.pages,j=doc.index
 reset(!keepDrawer)
 history.run(()=>{doc.pages=next;doc.index=i},()=>{doc.pages=before;doc.index=j})
 syncDefaultInk();changed()
}
function slide(action){
 const i=doc.index,list=[...doc.pages]
 if(action==='add'){list.splice(i+1,0,page(p().background,p().spacing));pages(list,i+1)}
 if(action==='delete'&&list.length>1&&confirm('Delete this slide, including its paper?')){
  list.splice(i,1);pages(list,Math.min(i,list.length-1),true)
  return true
 }
 if(action==='delete-all'&&confirm('Delete all slides and start with one blank slide? You can undo this.')){
  pages([page(p().background,p().spacing)],0,true)
  return true
 }
 if(action==='left'||action==='right'){
  const moved=moveSlide(list,i,action==='left'?-1:1)
  if(moved){pages(moved.pages,moved.index,true);return true}
 }
 return false
}
function setPaper(n){
 const a=p(),old=a.background
 if(old===n)return
 history.run(()=>a.background=n,()=>a.background=old)
 syncDefaultInk()
 changed()
}
function setSpacing(value,commitFrom){
 const a=p()
 if(commitFrom!==undefined&&value!==commitFrom){
  history.run(()=>a.spacing=value,()=>a.spacing=commitFrom)
 }else a.spacing=value
 changed()
}
function edit(k){
 if(drag)return
 const a=p(),marks=a.marks
 if(k==='copy-selected'){
  try{
   if(document.execCommand('copy'))return
  }catch{}
  const marks=selectedMarks()
  if(marks.length)rememberCopy(JSON.stringify(marks),'Selection copied in FreeBoard')
  return
 }
 if(k==='paste-selected'){
  if(copiedFrom)pasteMarks(copiedFrom.payload)
  return
 }
 if(k==='move-selected'){
  if(!selected&&!selection.size)return
  if(prefs.tool!=='move-selection')toolBeforeMove=prefs.tool
  prefs.tool='move-selection';ui.hide();render();return
 }
 if(k==='clear'&&(marks.length||a.pdf)){
  const {pdf,size}=a
  history.run(()=>{a.marks=[];delete a.pdf;delete a.size},()=>{
   a.marks=marks
   if(pdf){a.pdf=pdf;a.size=size}
  })
 }
 if(k==='delete'||k==='keep-selected'){
  const isSelected=mark=>mark===selected||selection.has(mark)
  if(!marks.some(isSelected))return
  const keep=k==='keep-selected'
  const remaining=marks.filter(mark=>isSelected(mark)===keep)
  if(remaining.length===marks.length)return
  history.run(()=>a.marks=remaining,()=>a.marks=marks)
  if(keep){changed();return}
 }
 reset()
 if(k==='undo')history.back()
 if(k==='redo')history.forward()
 if(k==='undo'||k==='redo')syncDefaultInk()
 changed()
}
let motion=0
function navigate(k){
 if(drag)return
 const a=v(),end={...a},w=innerWidth,h=innerHeight
 if(k==='top'){end.x=0;end.y=0}
 else if(k==='last'||k==='fit'){
  let x=Infinity,y=x,X=-x,Y=-x
  for(const m of k==='last'?p().marks.slice(-1):p().marks){
   const [l,t,r,b]=bounds(m)
   x=Math.min(x,l);y=Math.min(y,t);X=Math.max(X,r);Y=Math.max(Y,b)
  }
  if(p().pdf&&(k==='fit'||!isFinite(x))){
   const [W,H]=p().size;x=Math.min(0,x);y=Math.min(0,y);X=Math.max(X,W);Y=Math.max(Y,H)
  }
  if(!isFinite(x)){x=y=X=Y=0}
  if(k==='fit')end.z=Math.max(.005,Math.min(2,(w-72)/(X-x+1),(h-195)/(Y-y+1)))
  end.x=(x+X-w/end.z)/2;end.y=(y+Y-(h-25)/end.z)/2
 }else zoom(end,w/2,h/2,k==='reset'?1:a.z*k)
 const start={...a},now=performance.now(),id=++motion
 function tick(t){
  if(id!==motion||a!==v())return
  const f=1-(1-Math.min(1,(t-now)/145))**3
  for(const key of ['x','y','z'])a[key]=start[key]+f*(end[key]-start[key])
  render();if(f<1)requestAnimationFrame(tick);else docs.dirty()
 }
 requestAnimationFrame(tick)
}
const docRef=()=>doc
const docs=documents(docRef,(d)=>{
 reset();doc=d;history=new History();el('name').value=d.name;syncDefaultInk();render()
},async sheets=>{
 const imported=[]
 for(const pdf of sheets){
  const img=new Image();img.src=pdf;await img.decode()
  const a=page(),size=[img.width/2,img.height/2]
  const z=Math.max(.005,Math.min(12,(innerWidth-64)/size[0],(innerHeight-190)/size[1]))
  a.view={x:(size[0]-innerWidth/z)/2,y:-78/z,z}
  imported.push({...a,pdf,size})
 }
 pages(doc.pages.concat(imported),doc.pages.length)
},notice,insertImage)
const ui=toolbar({docRef,prefs,choose,edit,navigate,slide,go,setPaper,setSpacing,docs,history:()=>history,
 appearanceChanged:()=>{syncDefaultInk();render()},hasSelection:()=>Boolean(selected||selection.size),canPaste:()=>copiedFrom!==null,busy:()=>!!drag})
syncDefaultInk()
async function insertImage(file){
 const lesson=doc,target=p()
 const [cx,cy]=world(v(),innerWidth/2,innerHeight/2)
 const scaleAtInsert=v().z
 const {image,width,height}=await imageAsset(file)
 if(lesson!==doc||!doc.pages.includes(target)){notice('The destination slide is no longer open.');return}
 const scale=Math.min(1,innerWidth*.72/width,innerHeight*.65/height)/scaleAtInsert
 const halfW=width*scale/2,halfH=height*scale/2
 const placed={kind:'Image',image,points:[[cx-halfW,cy-halfH],[cx+halfW,cy+halfH]]}
 history.splice(target.marks,target.marks.length,0,placed)
 if(target===p()&&!drag){
  choose('select')
  selected=placed
 }
 changed()
}
const textEditor=bindTextEditor(el)
function openText(x,y,existing=null,initial=''){
 const target=p()
 ui.hide()
 textEditor.open(existing?.text??initial,Math.max(1,Math.min(500,Math.round((existing?.size??24/v().z)*v().z))), (text,px)=>{
  const size=px/v().z
  const style=existing??mark('Text',[])
  const wrap=existing?existing.points[1][0]-existing.points[0][0]-size*.4:Math.min(520,innerWidth*.72)/v().z
  const layout=textPlacement(x,y,text,size,wrap,Boolean(existing))
  const box={kind:'Text',color:style.color,automaticInk:style.automaticInk,text,size,...layout}
  const index=existing?target.marks.indexOf(existing):target.marks.length
  history.splice(target.marks,index,existing?1:0,box)
  choose('select')
  selected=box
  changed()
 },Boolean(existing))
}
const markClipboardType='application/x-freeboard-marks'
let copiedFrom=null,lastPaste=null
function selectedMarks(){
 return p().marks.filter(mark=>mark===selected||selection.has(mark))
}
function rememberCopy(payload,message){
 copiedFrom={page:p(),payload}
 lastPaste=null
 ui.update()
 notice(message)
}
function clipboardBlocked(event){
 return document.body.inert||drag||textEditor.isOpen()||
  event.target.isContentEditable||event.target.closest?.('input,textarea,select')
}
window.addEventListener('copy',event=>{
 if(clipboardBlocked(event)||!event.clipboardData)return
 const marks=selectedMarks()
 if(!marks.length)return
 const payload=JSON.stringify(marks)
 event.clipboardData.setData(markClipboardType,payload)
 if(marks.every(mark=>mark.kind==='Text')){
  event.clipboardData.setData('text/plain',marks.map(mark=>mark.text).join('\n'))
 }
 event.preventDefault()
 rememberCopy(payload,'Selection copied')
})
function pasteMarks(payload){
 let marks
 try{
  marks=readClipboardMarks(payload)
  if(!marks.length)return
 }catch{
  notice('Could not paste the FreeBoard selection.')
  return
 }

 const target=p(),zoomLevel=v().z
 let dx=0,dy=0
 if(lastPaste?.page===target&&lastPaste.payload===payload){
  dx=lastPaste.dx;dy=lastPaste.dy
 }else if(copiedFrom?.page!==target||copiedFrom.payload!==payload){
  const [centerX,centerY]=markGroupCenter(marks)
  const [x,y]=world(v(),innerWidth/2,innerHeight/2)
  dx=x-centerX;dy=y-centerY
 }else{
  dx=18/zoomLevel;dy=18/zoomLevel
 }
 const pasted=marks.map(mark=>transformMark(mark,(x,y)=>[x+dx,y+dy]))
 const before=target.marks,after=before.concat(pasted)
 history.run(()=>target.marks=after,()=>target.marks=before)
 lastPaste={page:target,payload,dx:dx+18/zoomLevel,dy:dy+18/zoomLevel}
 reset()
 selection=new Set(pasted)
 toolBeforeMove=prefs.tool
 prefs.tool='move-selection'
 changed()
}
window.addEventListener('paste',event=>{
 if(clipboardBlocked(event))return
 const payload=event.clipboardData?.getData(markClipboardType)
 if(payload){
  event.preventDefault()
  pasteMarks(payload)
  return
 }
 const file=clipboardPicture(event.clipboardData)
 if(file){
  event.preventDefault()
  insertImage(file).catch(error=>notice(error.message))
 }else{
  const text=event.clipboardData?.getData('text/plain')
  if(!text?.trim()||drag||textEditor.isOpen())return
  event.preventDefault()
  openText(...world(v(),innerWidth*.25,innerHeight*.3),null,text)
 }
})

function mark(kind,points){
 return {kind,points,automaticInk:prefs.automaticInk,width:prefs.width,color:prefs.color,curve:prefs.pressure?prefs.curve:0,sides:prefs.sides}
}
function add(m){
 const a=p().marks
 history.splice(a,a.length,0,m)
 draw(base,m);layer(overlay,v());docs.dirty();ui.update()
}
function closePolygon(){
 if(polygon.length>=3)add(mark('Free polygon',polygon))
 polygon=[];render()
}
function drawLasso(points){
 overlay.save()
 overlay.beginPath()
 overlay.moveTo(...points[0].slice(0,2))
 for(const [x,y] of points.slice(1))overlay.lineTo(x,y)
 overlay.closePath()
 overlay.fillStyle='#1679ff26'
 overlay.fill()
 overlay.strokeStyle='#1679ff'
 overlay.lineWidth=1.5/v().z
 overlay.setLineDash([5/v().z,4/v().z])
 overlay.stroke()
 overlay.restore()
}
function textEdgeAt(x,y){
 const tolerance=8/v().z
 const onRightEdge=mark=>textRightEdgeContains(mark,x,y,tolerance)
 if(onRightEdge(selected))return selected
 return p().marks.findLast(onRightEdge)??null
}
function updateResizeCursor(e){
 if(prefs.tool==='select'&&(!drag||drag.original?.kind==='Text'&&drag.resize)){
  const active=drag?drag.resize:textEdgeAt(...world(v(),e.clientX,e.clientY))
  if(active){live.dataset.resize='text';return}
 }
 delete live.dataset.resize
}
function previewGroup(d){
 layer(overlay,v())
 overlay.save();overlay.translate(d.dx??0,d.dy??0)
 for(const item of d.group){draw(overlay,inkForPage(item,p()));handles(item,v().z,false)}
 overlay.restore()
}
function eraserCursor(x,y,r){
 layer(overlay,v());overlay.beginPath();overlay.arc(x,y,r,0,7)
 overlay.lineWidth=1.5/v().z;overlay.strokeStyle='#5791db';overlay.stroke()
}
function erase(x,y){
 const r=prefs.radius/v().z
 const a=p().marks.filter(m=>(!prefs.objects&&m.kind!=='Pen')||!hit(m,x,y,r))
 if(a.length!==p().marks.length){p().marks=a;paint(p())}
 eraserCursor(x,y,r)
}
live.onpointerdown=e=>{
 if(drag||e.button===2||document.body.inert)return
 ++motion
 if(frame){cancelAnimationFrame(frame);render()}
 ui.hide()
 if(document.activeElement instanceof HTMLInputElement)document.activeElement.blur()
 const a=sample(v(),e),[x,y]=a
 const tool=e.button===5?'erase':e.button===1?'hand':prefs.tool
 if(tool==='text'){
  const existing=p().marks.findLast(m=>m.kind==='Text'&&hit(m,x,y,0))
  if(existing)openText(...existing.points[0],existing)
  else openText(x,y)
  return
 }
 if(tool==='shapes'&&prefs.shape==='Free polygon'){
  if(polygon.length>=3&&Math.hypot(x-polygon[0][0],y-polygon[0][1])<15/v().z)closePolygon()
  else{polygon.push(a);render()}return
 }
 live.setPointerCapture(e.pointerId)
 const d=drag={id:e.pointerId,a,tool,sx:e.clientX,sy:e.clientY,view:{...v()}}
 if(tool==='pen'||tool==='highlighter'){
  d.tool='pen'
  d.mark=mark('Pen',[a]);d.cursor=0
  if(tool==='highlighter')Object.assign(d.mark,{
   automaticInk:false,color:prefs.highlightColor,width:prefs.highlightWidth,
   opacity:prefs.highlightOpacity/100,curve:0
  })
  d.samples=new PenSamples(d.mark.points,v().z,prefs.smoothing/100)
  draw(overlay,d.mark)
 }else if(tool==='lasso'){
  selection.clear();d.outline=[a];render()
 }else if(tool==='erase'){
  d.before=p().marks
  if(prefs.manualErase){
   d.manual={radius:prefs.radius/v().z,points:[[x,y]]}
   applyEraser(base,d.manual);eraserCursor(x,y,d.manual.radius)
  }else erase(x,y)
 }else if(tool==='move-selection'){
  d.group=new Set([...selection,...(selected?[selected]:[])])
  render()
 }
 else if(tool==='select'){
  const edge=textEdgeAt(x,y)
  if(edge){selected=edge;d.resize=true;live.dataset.resize='text'}
  else if(selected){
   const [handleX,handleY]=resizeHandle(selected,v().z)
   d.resize=Math.hypot(x-handleX,y-handleY)<17/v().z
  }
  if(!d.resize)selected=p().marks.findLast(m=>hit(m,x,y,9/v().z))
  d.original=selected;d.mark=selected;render()
 }
}
function move(e){
 const d=drag
 if(!d||e.pointerId!==d.id)return
 const b=sample(v(),e),[x,y]=b
 if(d.tool==='pen'){
  if(e.type==='pointerup'){
   if(!e.pressure&&e.pointerType==='pen')b[2]=d.samples.lastPressure
   d.samples.finish(b)
  }else{
   const events=e.getCoalescedEvents?.()
   for(const event of events?.length?events:[e]){
    const point=event===e?b:sample(v(),event)
    if(!event.pressure&&event.pointerType==='pen')point[2]=d.samples.lastPressure
    d.samples.push(point)
   }
  }
  if(d.mark.opacity!==undefined){
   if(!d.previewFrame)d.previewFrame=requestAnimationFrame(()=>{
    d.previewFrame=0
    if(drag!==d)return
    layer(overlay,v());draw(overlay,d.mark)
   })
  }else{
   if(!d.cursor&&d.mark.points.length>1)layer(overlay,v())
   d.cursor=ink(overlay,d.mark,d.cursor,false)
  }
 }else if(d.tool==='lasso'){
  const [u,w]=d.outline.at(-1)
  if(Math.hypot(x-u,y-w)*v().z>=2||e.type==='pointerup')d.outline.push(b)
  layer(overlay,v());drawLasso(d.outline)
 }else if(d.manual){
  const previous=d.manual.points.at(-1)
  if(previous[0]!==x||previous[1]!==y){
   d.manual.points.push([x,y])
   applyEraser(base,{radius:d.manual.radius,points:[previous,[x,y]]})
  }
  eraserCursor(x,y,d.manual.radius)
 }else if(d.group){
  d.dx=x-d.a[0];d.dy=y-d.a[1];previewGroup(d)
 }else if(d.tool==='erase'){
  const [u,w]=d.last||d.a,n=Math.max(1,Math.ceil(Math.hypot(x-u,y-w)*v().z/prefs.radius))
  for(let i=1;i<=n;i++)erase(u+(x-u)*i/n,w+(y-w)*i/n)
  d.last=b
 }else if(d.tool==='hand'){
  v().x=d.view.x-(e.clientX-d.sx)/v().z;v().y=d.view.y-(e.clientY-d.sy)/v().z;request()
 }else{
  if(d.tool==='shapes')d.mark=mark(prefs.shape,[d.a,constrain(prefs.shape,d.a,b)])
  else if(d.original){
   const m=d.original,[l,t,r,h]=bounds(m)
   const dx=x-d.a[0],dy=y-d.a[1]
   if(!d.resize){
    d.mark=transformMark(m,(u,w)=>[u+dx,w+dy])
   }else if(m.kind==='Text'){
    const wrap=r-l-m.size*.4+dx
    d.mark={...m,...textPlacement(l,t,m.text,m.size,wrap,true)}
   }else{
    const requested=[Math.max(l+1,r+dx),Math.max(t+1,h+dy)]
    const width=r-l,height=h-t
    const ratio=m.kind==='Image'?Math.max(1/Math.min(width,height),1+(width*dx+height*dy)/(width*width+height*height)):null
    const [X,Y]=ratio===null?constrain(m.kind,[l,t],requested):[l+width*ratio,t+height*ratio]
    const sx=width?(X-l)/width:1,sy=height?(Y-t)/height:1
    d.mark=transformMark(m,(u,w)=>[l+(u-l)*sx,t+(w-t)*sy],Math.max(.01,Math.min(sx,sy)))
   }
   selected=d.mark
  }
  layer(overlay,v());if(d.mark)draw(overlay,inkForPage(d.mark,p()));if(selected)handles(selected,v().z)
 }
}
live.onpointermove=event=>{
 updateResizeCursor(event)
 move(event)
}
live.onpointerleave=()=>{if(!drag)delete live.dataset.resize}
live.ondblclick=event=>{
 if(prefs.tool==='select'&&selected?.kind==='Text'){
  const [x,y]=world(v(),event.clientX,event.clientY)
  if(hit(selected,x,y,0))openText(...selected.points[0],selected)
 }
}
function end(e){
 const d=drag
 if(!d||e.pointerId!==d.id)return
 if(e.type==='pointerup')move(e)
 drag=null
 delete live.dataset.resize
 if(d.tool==='lasso'){
  if(e.type==='pointerup')selection=lassoSelection(p().marks,d.outline)
  render();return
 }
 if(d.manual){
  const page=p(),before=page.marks
  const after=maskErasedObjects(before,d.manual)
  if(after!==before)history.run(()=>page.marks=after,()=>page.marks=before)
  changed();return
 }
 if(d.group){
  if(e.type==='pointerup'&&(d.dx||d.dy)){
   const page=p(),before=page.marks,moved=new Set()
   const after=before.map(mark=>{
    if(!d.group.has(mark))return mark
    const shifted=transformMark(mark,(x,y)=>[x+d.dx,y+d.dy])
    moved.add(shifted)
    return shifted
   })
   history.run(()=>page.marks=after,()=>page.marks=before)
   selected=null;selection=moved
   changed()
  }else render()
  return
 }
 if(d.tool==='pen'){
  // Commit only the stroke's bounding rectangle from the live canvas.
  const m=d.mark,z=v().z*devicePixelRatio
  d.samples.finish()
  if(d.previewFrame)cancelAnimationFrame(d.previewFrame)
  const corrected=m.opacity===undefined&&prefs.straighten&&e.type==='pointerup'?straightenInk(m.points,v().z):null
  if(corrected){m.points=corrected;d.cursor=0}
  if(m.opacity!==undefined||m.points.length>1){
   if(!d.cursor)layer(overlay,v())
   ink(overlay,m,d.cursor,true)
  }
  const [l,t,r,b]=bounds(m),pad=m.width*2+2/z
  const x=Math.max(0,Math.floor((l-v().x-pad)*z)),y=Math.max(0,Math.floor((t-v().y-pad)*z))
  const w=Math.min(live.width,Math.ceil((r-v().x+pad)*z))-x,h=Math.min(live.height,Math.ceil((b-v().y+pad)*z))-y
  base.save();base.resetTransform()
  if(w>0&&h>0)base.drawImage(live,x,y,w,h,x,y,w,h)
  base.restore();layer(overlay,v())
  history.splice(p().marks,p().marks.length,0,m);docs.dirty();ui.update();return
 }
 if(d.tool==='shapes'&&d.mark&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>2){add(d.mark);return}
 const a=p(),after=a.marks
 if(d.before&&after!==d.before)history.run(()=>a.marks=after,()=>a.marks=d.before)
 if(d.original&&d.mark&&(e.clientX!==d.sx||e.clientY!==d.sy))history.splice(after,after.indexOf(d.original),1,d.mark)
 else if(d.original)selected=d.original
 changed()
 if(e.type==='pointerup')updateResizeCursor(e)
}
live.onpointerup=live.onpointercancel=live.onlostpointercapture=end
live.oncontextmenu=e=>e.preventDefault()
live.onwheel=e=>{
 e.preventDefault();if(drag)return
 ++motion
 const scale=e.deltaMode?32:1
 if(e.ctrlKey)zoom(v(),e.clientX,e.clientY,v().z*Math.exp(-e.deltaY*scale*.002))
 else{v().y+=e.deltaY*scale/v().z;v().x+=e.deltaX*scale/v().z}
 request();docs.dirty()
}
window.onkeydown=e=>{
 if(drag||document.body.inert||textEditor.isOpen()||e.target.matches('input:not([type=range]),textarea,select')||e.key==='Enter'&&e.target.matches('button'))return
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 if(k==='escape'&&ui.closeSlidePicker()){e.preventDefault();return}
 const actions=ctrl?{z:()=>edit(e.shiftKey?'redo':'undo'),y:()=>edit('redo'),s:()=>docs.save(e.shiftKey),o:docs.open,n:docs.newDoc}:
 {delete:()=>edit('delete'),escape:()=>choose('pen'),enter:closePolygon,'+':()=>navigate(1.25),'=':()=>navigate(1.25),'-':()=>navigate(.8),p:()=>choose('pen'),m:()=>choose('highlighter'),e:()=>choose('erase'),v:()=>choose('select'),t:()=>choose('text'),l:()=>choose('lasso'),h:()=>choose('hand')}
 if(Object.hasOwn(actions,k)){e.preventDefault();actions[k]()}
}
window.onresize=request;onImage(request)
el('name').value=doc.name
el('name').oninput=e=>{doc.name=e.target.value;docs.dirty()}
document.body.inert=true
render();reportWindowLifetime();docs.restore().finally(()=>document.body.inert=false)
