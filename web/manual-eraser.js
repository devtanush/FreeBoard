import {bounds} from './geometry.js'

export function applyEraser(context,{points,radius}){
 context.save()
 context.globalCompositeOperation='destination-out'
 context.globalAlpha=1
 context.fillStyle=context.strokeStyle='#000'
 context.lineWidth=radius*2
 context.lineCap=context.lineJoin='round'
 context.beginPath()
 const [x,y]=points[0]
 if(points.length===1){
  context.arc(x,y,radius,0,Math.PI*2);context.fill()
 }else{
  context.moveTo(x,y)
  for(let i=1;i<points.length;i++)context.lineTo(...points[i])
  context.stroke()
 }
 context.restore()
}

// Attach only the pieces of the brush path that cross the object's bounds.
export function maskErasedObjects(marks,eraser){
 const {points,radius}=eraser
 let changed=false
 const result=marks.map(mark=>{
  const [l,t,r,b]=bounds(mark),padding=radius+(mark.width??0)*2
  const paths=[]
  let path=[]
  for(let i=0;i<points.length;i++){
   const a=points[Math.max(0,i-1)],c=points[i]
   if(Math.max(a[0],c[0])>=l-padding&&Math.min(a[0],c[0])<=r+padding&&
      Math.max(a[1],c[1])>=t-padding&&Math.min(a[1],c[1])<=b+padding){
    if(!path.length)path.push(a)
    if(i)path.push(c)
   }else if(path.length){paths.push({points:path,radius});path=[]}
  }
  if(path.length)paths.push({points:path,radius})
  if(!paths.length)return mark
  changed=true
  return {...mark,erasures:[...(mark.erasures??[]),...paths]}
 })
 return changed?result:marks
}

export function transformMark(mark,transform,radiusScale=1){
 const points=mark.points.map(([x,y,...rest])=>[...transform(x,y),...rest])
 if(!mark.erasures)return {...mark,points}
 const erasures=mark.erasures.map(e=>({
  radius:e.radius*radiusScale,points:e.points.map(([x,y])=>transform(x,y))
 }))
 return {...mark,points,erasures}
}
