import {bounds,paths} from './geometry.js'

// Record the same centerlines used by the renderer. Curves are sampled as
// short segments so a loop can catch an edge even if neither endpoint is inside.
class Outline {
 lines=[]
 moveTo(x,y){this.current=[[x,y]];this.lines.push(this.current)}
 lineTo(x,y){this.current.push([x,y])}
 closePath(){this.current.push(this.current[0])}
 rect(x,y,w,h){
  this.moveTo(x,y)
  this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h)
  this.closePath()
 }
 ellipse(x,y,rx,ry,rotation,start,end){
  const steps=Math.max(1,Math.ceil(Math.abs(end-start)*16))
  for(let i=0;i<=steps;i++){
   const angle=start+(end-start)*i/steps
   this.lineTo(x+rx*Math.cos(angle),y+ry*Math.sin(angle))
  }
 }
}

const orientation=([ax,ay],[bx,by],[x,y])=>(bx-ax)*(y-ay)-(by-ay)*(x-ax)
const overlaps=(a,b,c,d)=>Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d))
function crosses(a,b,c,d){
 return overlaps(a[0],b[0],c[0],d[0])&&overlaps(a[1],b[1],c[1],d[1])&&
  orientation(a,b,c)*orientation(a,b,d)<=0&&orientation(c,d,a)*orientation(c,d,b)<=0
}
function inside([x,y],loop){
 let included=false
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [a,b]=loop[j], [c,d]=loop[i]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)included=!included
 }
 return included
}

export function lassoSelection(marks,loop){
 if(loop.length<3)return new Set()
 const [x,y,X,Y]=bounds({points:loop})
 return new Set(marks.filter(mark=>{
  const [l,t,r,b]=bounds(mark),pad=(mark.width??0)+18
  if(r+pad<x||l-pad>X||b+pad<y||t-pad>Y)return false
  if((mark.kind==='Image'||mark.kind==='Text')&&loop.some(([u,v])=>u>=l&&u<=r&&v>=t&&v<=b))return true
  const lines=mark.kind==='Pen'?[mark.points]:paths(mark,()=>new Outline()).flatMap(p=>p.lines)
  return lines.some(line=>line.some((point,i)=>inside(point,loop)||i>0&&loop.some((c,j)=>crosses(line[i-1],point,c,loop[(j+1)%loop.length]))))
 }))
}
