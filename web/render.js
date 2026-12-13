import {ink} from './ink.js'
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
export function draw(c,m){
 if(m.kind==='Pen')return ink(c,m)
 const [s,h]=paths(m)
 c.lineJoin=c.lineCap='round';c.strokeStyle=m.color;c.lineWidth=m.width
 c.stroke(s);c.setLineDash([m.width*2.5,m.width*2]);c.stroke(h);c.setLineDash([])
}
export function nearby(m,x,y,r){
 const [l,t,u,b]=bounds(m),d=r+m.width*2
 return l-d<=x&&u+d>=x&&t-d<=y&&b+d>=y
}
export function hit(m,x,y,r){
 if(!nearby(m,x,y,r))return false
 if(m.points.length===1)return true
 probe.lineWidth=m.width+2*r;probe.lineCap=probe.lineJoin='round'
 return paths(m).some(p=>probe.isPointInStroke(p,x,y))
}
export function handles(m,z){
 const [x,y,X,Y]=bounds(m),c=overlay,d=6/z
 c.lineWidth=1.5/z;c.strokeStyle='#1679ff';c.fillStyle='white'
 c.setLineDash([4/z,3/z]);c.strokeRect(x-d,y-d,X-x+2*d,Y-y+2*d);c.setLineDash([])
 c.beginPath();c.arc(X+d,Y+d,d,0,7);c.fill();c.stroke()
}
export function paint(p,skip){
 const v=p.view,{x,y,z}=v,W=innerWidth/z,H=innerHeight/z,c=paper
 layer(c,v);layer(base,v);layer(overlay,v)
 c.fillStyle=p.background>=3?'#182332':'#ffffff';c.fillRect(x,y,W,H)
 if(p.background%3){
  let step=36
  while(step*z<10)step*=5
  c.strokeStyle=p.background>=3?'#314051':'#dae5ee';c.lineWidth=1/z;c.beginPath()
  for(let i=Math.floor(y/step)*step;i<y+H;i+=step){c.moveTo(x,i);c.lineTo(x+W,i)}
  if(p.background%3===2)for(let i=Math.floor(x/step)*step;i<x+W;i+=step){c.moveTo(i,y);c.lineTo(i,y+H)}
  c.stroke()
 }
 if(p.pdf){
  if(source!==p.pdf){source=p.pdf;image=new Image();image.onload=()=>refresh();image.src=source}
  if(image.naturalWidth)c.drawImage(image,0,0,image.naturalWidth/2,image.naturalHeight/2)
 }
 for(const m of p.marks){
  const [a,b,A,B]=bounds(m),r=m.width*2+18
  if(m!==skip&&A+r>=x&&a-r<=x+W&&B+r>=y&&b-r<=y+H)draw(base,m)
 }
}
export function onImage(fn){refresh=fn}
