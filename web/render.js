import {defaultSpacing} from './model.js'
import {ink} from './ink.js'
import {picture} from './images.js'
import {applyEraser} from './manual-eraser.js'
import {drawText} from './text-box.js'
import {bounds,paths} from './geometry.js'
export const el=id=>document.getElementById(id)
export const live=el('live'), overlay=live.getContext('2d'), base=el('marks').getContext('2d'), paper=el('paper').getContext('2d')
const probe=document.createElement('canvas').getContext('2d')
let image,source,refresh
export function layer(c,v,clear=true){
 const d=devicePixelRatio,a=c.canvas
 if(a.width!==Math.round(innerWidth*d)||a.height!==Math.round(innerHeight*d)){
  a.width=Math.round(innerWidth*d);a.height=Math.round(innerHeight*d)
 }
 c.resetTransform()
 if(clear)c.clearRect(0,0,a.width,a.height)
 c.setTransform(v.z*d,0,0,v.z*d,-v.x*v.z*d,-v.y*v.z*d)
}
const observedPictures=new WeakSet()
const scratch=document.createElement('canvas')
export function draw(c,m){
 if(!m.erasures?.length){drawMark(c,m);return}
 const transform=c.getTransform()
 const [left,top,right,bottom]=bounds(m),pad=(m.width??0)*2+18
 const low=new DOMPoint(left-pad,top-pad).matrixTransform(transform)
 const high=new DOMPoint(right+pad,bottom+pad).matrixTransform(transform)
 const x=Math.max(0,Math.floor(low.x)),y=Math.max(0,Math.floor(low.y))
 const width=Math.min(c.canvas.width,Math.ceil(high.x))-x
 const height=Math.min(c.canvas.height,Math.ceil(high.y))-y
 if(width<=0||height<=0)return
 if(scratch.width!==width||scratch.height!==height){scratch.width=width;scratch.height=height}
 const buffer=scratch.getContext('2d')
 buffer.resetTransform();buffer.clearRect(0,0,width,height)
 buffer.setTransform(transform.a,transform.b,transform.c,transform.d,transform.e-x,transform.f-y)
 drawMark(buffer,m)
 for(const erasure of m.erasures)applyEraser(buffer,erasure)
 c.save();c.resetTransform();c.drawImage(scratch,x,y);c.restore()
}
function drawMark(c,m){
 if(m.kind==='Image'){
  const asset=picture(m.image)
  if(!observedPictures.has(asset)){
   observedPictures.add(asset)
   if(!asset.bitmap.complete)asset.ready.then(bitmap=>{if(bitmap)refresh?.()})
  }
  if(asset.bitmap.naturalWidth){
   const [x,y,X,Y]=bounds(m)
   c.drawImage(asset.bitmap,x,y,X-x,Y-y)
  }
  return
 }
 if(m.kind==='Pen')return ink(c,m)
 if(m.kind==='Text')return drawText(c,m)
 const [s,h]=paths(m)
 c.lineJoin=c.lineCap='round';c.strokeStyle=m.color;c.lineWidth=m.width
 if(m.kind==='Dotted line')c.setLineDash([.01,m.width*2.7])
 c.stroke(s);c.setLineDash([m.width*2.5,m.width*2]);c.stroke(h);c.setLineDash([])
}
export function nearby(m,x,y,r){
 const [l,t,u,b]=bounds(m),d=r+(m.width??0)*2
 return l-d<=x&&u+d>=x&&t-d<=y&&b+d>=y
}
export function hit(m,x,y,r){
 if(!nearby(m,x,y,r))return false
 if(m.kind==='Image'||m.kind==='Text'||m.points.length===1)return true
 probe.lineWidth=m.width+2*r;probe.lineCap=probe.lineJoin='round'
 return paths(m).some(p=>probe.isPointInStroke(p,x,y))
}
export function resizeHandle(m,z){
 const [,top,right,bottom]=bounds(m),padding=6/z
 return [right+padding,m.kind==='Text'?(top+bottom)/2:bottom+padding]
}
export function handles(m,z,showResize=true){
 const [x,y,X,Y]=bounds(m),c=overlay,d=6/z
 c.lineWidth=1.5/z;c.strokeStyle='#1679ff';c.fillStyle='white'
 c.setLineDash([4/z,3/z]);c.strokeRect(x-d,y-d,X-x+2*d,Y-y+2*d);c.setLineDash([])
 if(!showResize)return
 const [handleX,handleY]=resizeHandle(m,z)
 c.beginPath()
 if(m.kind==='Text')c.roundRect(handleX-3/z,handleY-8/z,6/z,16/z,3/z)
 else c.arc(handleX,handleY,d,0,7)
 c.fill();c.stroke()
}
export function paperStyle(p){
 return p.background===-1?(document.documentElement.dataset.theme==='dark'?3:0):p.background
}
export function inkForPage(mark,p){
 if(!mark.automaticInk)return mark
 const color=paperStyle(p)>=3&&!p.pdf?'#ffffff':'#182334'
 return mark.color===color?mark:{...mark,color}
}
function drawPaper(c,p,x,y,W,H,scale){
 const style=paperStyle(p)
 c.fillStyle=style>=3?'#252525':'#ffffff';c.fillRect(x,y,W,H)
 if(style%3){
  let step=p.spacing??defaultSpacing
  while(step*scale<5)step*=2
  const snap=(value,origin)=>origin+(Math.floor((value-origin)*scale)+.5)/scale
  c.strokeStyle=style>=3?'#555555':'#6681a4';c.lineWidth=1/scale;c.beginPath()
  for(let i=Math.floor(y/step)*step;i<y+H;i+=step){
   const line=snap(i,y)
   c.moveTo(x,line);c.lineTo(x+W,line)
  }
  if(style%3===2)for(let i=Math.floor(x/step)*step;i<x+W;i+=step){
   const line=snap(i,x)
   c.moveTo(line,y);c.lineTo(line,y+H)
  }
  c.stroke()
 }
}
export function paint(p,skip){
 const v=p.view,{x,y,z}=v,W=innerWidth/z,H=innerHeight/z,c=paper
 layer(c,v);layer(base,v);layer(overlay,v)
 drawPaper(c,p,x,y,W,H,z*devicePixelRatio)
 if(p.pdf){
  if(source!==p.pdf){source=p.pdf;image=new Image();image.onload=()=>refresh();image.src=source}
  if(image.naturalWidth)c.drawImage(image,0,0,image.naturalWidth/2,image.naturalHeight/2)
 }
 for(const m of p.marks){
  const [a,b,A,B]=bounds(m),r=(m.width??0)*2+18
  if(m!==skip&&!(skip instanceof Set&&skip.has(m))&&A+r>=x&&a-r<=x+W&&B+r>=y&&b-r<=y+H)draw(base,inkForPage(m,p))
 }
}
export function onImage(fn){refresh=fn}

// Fade only the old board pixels. The live canvas and controls remain usable.
export function fadeBoardAppearance(){
 el('appearance-fade')?.remove()
 const snapshot=document.createElement('canvas')
 snapshot.id='appearance-fade'
 snapshot.setAttribute('aria-hidden','true')
 snapshot.width=paper.canvas.width;snapshot.height=paper.canvas.height
 if(!snapshot.width||!snapshot.height)return
 const context=snapshot.getContext('2d')
 for(const source of [paper.canvas,base.canvas,overlay.canvas])context.drawImage(source,0,0)
 live.before(snapshot)
 snapshot.addEventListener('animationend',()=>snapshot.remove(),{once:true})
 // Hidden windows can defer CSS animation events.
 setTimeout(()=>snapshot.remove(),400)
}

export function drawThumbnail(canvas,page){
 const context=canvas.getContext('2d')
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 function include(x,y,X,Y){
  left=Math.min(left,x);top=Math.min(top,y)
  right=Math.max(right,X);bottom=Math.max(bottom,Y)
 }
 if(page.pdf)include(0,0,...page.size)
 for(const mark of page.marks){
  const [x,y,X,Y]=bounds(mark),pad=(mark.width??0)/2+6
  include(x-pad,y-pad,X+pad,Y+pad)
 }
 if(left===Infinity)include(0,0,0,0)

 const width=canvas.width,height=canvas.height
 const margin=16
 const scale=Math.min(width/340,
  (width-margin*2)/Math.max(1,right-left),
  (height-margin*2)/Math.max(1,bottom-top))
 const x=(left+right-width/scale)/2,y=(top+bottom-height/scale)/2
 function paintPreview(pdf){
  context.setTransform(scale,0,0,scale,-x*scale,-y*scale)
  drawPaper(context,page,x,y,width/scale,height/scale,scale)
  if(pdf)context.drawImage(pdf,0,0,...page.size)
  for(const mark of page.marks)draw(context,inkForPage(mark,page))
 }
 paintPreview()
 const pending=page.marks.filter(mark=>mark.kind==='Image').map(mark=>picture(mark.image).ready)
 const cover=page.pdf?picture({src:page.pdf}).ready:null
 if(cover||pending.length)Promise.all([cover,...pending]).then(([pdf])=>{if(canvas.isConnected)paintPreview(pdf)})
}
