import {fresh,History,page} from './model.js'
import {bounds,constrain} from './geometry.js'
import {sample,world,zoom,ink} from './ink.js'
import {live,overlay,base,paint,layer,handles,draw,hit,onImage,el} from './render.js'
import {toolbar} from './toolbar.js'
import {documents} from './documents.js'

let doc=fresh(),history=new History(),drag,selected,polygon=[],frame,timer,last=1
const p=()=>doc.pages[doc.index],v=()=>p().view
const prefs={tool:'pen',color:'#182334',width:4,curve:1,pressure:true,shape:'Line',sides:9,radius:20,objects:false}
function notice(message){
 const t=el('toast');t.textContent=message;t.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2700)
}
function render(){
 frame=0
 paint(p(),drag?.original)
 if(selected)handles(selected,v().z)
 if(drag?.mark){
  if(drag.tool==='pen'&&drag.mark.points.length>1)drag.cursor=ink(overlay,drag.mark,0,false)
  else draw(overlay,drag.mark)
 }
 if(polygon.length)draw(overlay,mark('Free polygon',polygon))
 ui.update()
}
function request(){if(!frame)frame=requestAnimationFrame(render)}
function changed(){docs.dirty();render()}
function reset(){drag=null;polygon=[];selected=null;ui.hide()}
function choose(tool){
 if(drag)return
 reset();prefs.tool=tool
 const dark=p().background>=3
 if(dark&&prefs.color==='#182334')prefs.color='#ffffff'
 if(!dark&&prefs.color==='#ffffff')prefs.color='#182334';render()
}
function go(i){
 if(!doc.pages[i]||drag)return
 reset();doc.index=i;if(i)last=i;changed()
}
function pages(next,i){
 const before=doc.pages,j=doc.index
 reset()
 history.run(()=>{doc.pages=next;doc.index=i},()=>{doc.pages=before;doc.index=j})
 changed()
}
function slide(action){
 const i=doc.index,list=[...doc.pages]
 if(action==='add'){list.splice(i+1,0,page(p().background));pages(list,i+1)}
 if(action==='delete'&&i&&confirm('Delete this slide, including its paper?')){
  list.splice(i,1);if(list.length===1)list.push(page());pages(list,Math.min(i,list.length-1))
 }
 if(action==='left'||action==='right'){
  const j=i+(action==='left'?-1:1)
  if(j>0&&list[j]){[list[i],list[j]]=[list[j],list[i]];pages(list,j)}
 }
}
function setPaper(n){
 const a=p(),old=a.background
 if(old===n)return
 history.run(()=>a.background=n,()=>a.background=old)
 if(n>=3&&prefs.color==='#182334')prefs.color='#ffffff'
 if(n<3&&prefs.color==='#ffffff')prefs.color='#182334'
 ui.hide();changed()
}
function edit(k){
 if(drag)return
 const a=p(),marks=a.marks
 if(k==='clear'&&(marks.length||a.pdf)&&confirm('Remove all writing, shapes and imported paper from this page?')){
  const pdf=a.pdf
  history.run(()=>{a.marks=[];delete a.pdf},()=>{a.marks=marks;a.pdf=pdf})
 }
 if(k==='delete'&&selected)history.splice(marks,marks.indexOf(selected),1)
 reset()
 if(k==='undo')history.back()
 if(k==='redo')history.forward()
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
 reset();doc=d;history=new History();last=1;el('name').value=d.name;render()
},async sheets=>{
 const imported=[]
 for(const pdf of sheets){
  const img=new Image();img.src=pdf;await img.decode()
  const a=page(),size=[img.width/2,img.height/2]
  const z=Math.min((innerWidth-64)/size[0],(innerHeight-190)/size[1])
  a.view={x:(size[0]-innerWidth/z)/2,y:-78/z,z}
  imported.push({...a,pdf,size})
 }
 pages(doc.pages.concat(imported),doc.pages.length)
},notice)
const ui=toolbar({docRef,prefs,choose,edit,navigate,slide,go,setPaper,docs,history:()=>history,
 toggle:()=>go(doc.index?0:Math.min(last,doc.pages.length-1)),busy:()=>!!drag})
function mark(kind,points){
 return {kind,points,width:prefs.width,color:prefs.color,curve:prefs.pressure?prefs.curve:0,sides:prefs.sides}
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
function erase(x,y){
 const r=prefs.radius/v().z
 const a=p().marks.filter(m=>(!prefs.objects&&m.kind!=='Pen')||!hit(m,x,y,r))
 if(a.length!==p().marks.length){p().marks=a;paint(p())}
 layer(overlay,v());overlay.beginPath();overlay.arc(x,y,r,0,7)
 overlay.lineWidth=1.5/v().z;overlay.strokeStyle='#5791db';overlay.stroke()
}
live.onpointerdown=e=>{
 if(drag||e.button===2||document.body.inert)return
 ++motion
 if(frame){cancelAnimationFrame(frame);render()}
 ui.hide()
 if(document.activeElement instanceof HTMLInputElement)document.activeElement.blur()
 const a=sample(v(),e),[x,y]=a
 const tool=e.button===5?'erase':e.button===1?'hand':prefs.tool
 if(tool==='shapes'&&prefs.shape==='Free polygon'){
  if(polygon.length>=3&&Math.hypot(x-polygon[0][0],y-polygon[0][1])<15/v().z)closePolygon()
  else{polygon.push(a);render()}return
 }
 live.setPointerCapture(e.pointerId)
 const d=drag={id:e.pointerId,a,tool,sx:e.clientX,sy:e.clientY,view:{...v()}}
 if(tool==='pen'){
  d.mark=mark('Pen',[a]);d.cursor=0;draw(overlay,d.mark)
 }else if(tool==='erase'){d.before=p().marks;erase(x,y)}
 else if(tool==='select'){
  if(selected){
   const [,,X,Y]=bounds(selected)
   d.resize=Math.hypot(x-X-6/v().z,y-Y-6/v().z)<17/v().z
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
  const pts=d.mark.points
  let events=e.getCoalescedEvents?.()
  if(!events?.length)events=[e]
  for(const s of events){
   const q=sample(v(),s),l=pts.at(-1)
   if(q[0]===l[0]&&q[1]===l[1])continue
   if(!s.pressure&&s.pointerType==='pen')q[2]=l[2]
   pts.push(q)
  }
  if(!d.cursor&&pts.length>1)layer(overlay,v())
  d.cursor=ink(overlay,d.mark,d.cursor,false)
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
   const [X,Y]=constrain(m.kind,[l,t],[Math.max(l+1,r+dx),Math.max(t+1,h+dy)])
   const points=m.points.map(([u,w,...rest])=>d.resize?
    [l+(u-l)*(X-l)/(r-l||1),t+(w-t)*(Y-t)/(h-t||1),...rest]:[u+dx,w+dy,...rest])
   selected=d.mark={...m,points}
  }
  layer(overlay,v());if(d.mark)draw(overlay,d.mark);if(selected)handles(selected,v().z)
 }
}
live.onpointermove=move
function end(e){
 const d=drag
 if(!d||e.pointerId!==d.id)return
 if(e.type==='pointerup')move(e)
 drag=null
 if(d.tool==='pen'){
  // Commit only the stroke's bounding rectangle from the live canvas.
  const m=d.mark,z=v().z*devicePixelRatio
  if(m.points.length>1)ink(overlay,m,d.cursor,true)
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
 if(drag||document.body.inert||e.target.matches('input,textarea,select')||e.key==='Enter'&&e.target.matches('button'))return
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 const actions=ctrl?{z:()=>edit(e.shiftKey?'redo':'undo'),y:()=>edit('redo'),s:()=>docs.save(e.shiftKey),o:docs.open,n:docs.newDoc}:
 {delete:()=>edit('delete'),escape:()=>choose('pen'),enter:closePolygon,'+':()=>navigate(1.25),'=':()=>navigate(1.25),'-':()=>navigate(.8),p:()=>choose('pen'),e:()=>choose('erase'),v:()=>choose('select'),h:()=>choose('hand')}
 if(Object.hasOwn(actions,k)){e.preventDefault();actions[k]()}
}
window.onresize=request;onImage(request)
el('name').value=doc.name
el('name').oninput=e=>{doc.name=e.target.value;docs.dirty()}
document.body.inert=true
render();docs.restore().finally(()=>document.body.inert=false)
