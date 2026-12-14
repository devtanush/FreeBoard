// Camera x,y are world coordinates of the viewport origin. DPR is rendering-only.
export const world=(v,x,y)=>[v.x+x/v.z,v.y+y/v.z]
export function zoom(v,x,y,z){
 const [a,b]=world(v,x,y)
 v.z=Math.max(.005,Math.min(12,z))
 v.x=a-x/v.z; v.y=b-y/v.z
}
export function sample(v,e){
 return [...world(v,e.clientX,e.clientY),e.pointerType==='pen' && e.pressure>0?e.pressure:.5,e.tiltX||0,e.tiltY||0]
}
// Use a sample on each side to damp sideways motion without pulling the
// stroke backward. The first and last samples are kept as captured.
export class PenSamples {
 constructor(points,zoom,strength){
  this.points=points
  this.zoom=zoom
  this.strength=strength
  this.previous=points[0]
 }
 push(point){
  const last=this.pending??this.previous
  if(Math.hypot(point[0]-last[0],point[1]-last[1])*this.zoom<.45)return
  if(this.pending){
   this.points.push(this.smooth(this.previous,this.pending,point))
   this.previous=this.pending
  }
  this.pending=point
 }
 smooth(previous,point,next){
  const [a,b]=previous,[x,y,pressure,tiltX,tiltY]=point,[u,v]=next
  const dx=u-a,dy=v-b
  const incoming=Math.hypot(x-a,y-b),outgoing=Math.hypot(u-x,v-y)
  const turn=(x-a)*(u-x)+(y-b)*(v-y)
  // Keep deliberate corners when there is enough travel on both sides.
  if(turn<.4*incoming*outgoing&&Math.min(incoming,outgoing)*this.zoom>3.5)return point
  const chord=dx*dx+dy*dy
  if(chord<1e-12)return point
  const projection=((x-a)*dx+(y-b)*dy)/chord
  if(projection<=0||projection>=1)return point
  const offsetX=a+projection*dx-x,offsetY=b+projection*dy-y
  const offset=Math.hypot(offsetX,offsetY)*this.zoom
  const correction=this.strength*Math.min(1,2/Math.max(offset,.001))
  const neighborPressure=previous[2]+projection*(next[2]-previous[2])
  const pressureNudge=Math.max(-.065,Math.min(.065,(neighborPressure-pressure)*this.strength*.32))
  return [x+offsetX*correction,y+offsetY*correction,pressure+pressureNudge,tiltX,tiltY]
 }
 finish(point){
  if(point)this.push(point)
  if(!this.pending)return
  this.points.push(this.pending)
  this.previous=this.pending
  this.pending=null
 }
 get lastPressure(){return (this.pending??this.previous)[2]}
}
// Correct only long, almost-straight strokes with small deviations on
// both sides of their chord. Consistent one-sided bend is intentional.
export function straightenInk(points,zoom){
 if(points.length<5)return null
 const first=points[0],last=points.at(-1)
 const dx=last[0]-first[0],dy=last[1]-first[1],length=Math.hypot(dx,dy)
 if(length*zoom<100)return null
 const ux=dx/length,uy=dy/length
 const limit=Math.min(2.5,length*zoom*.017)
 let previous=0,signed=0,absolute=0
 const offsets=[]
 for(const [x,y] of points){
  const a=x-first[0],b=y-first[1]
  const along=a*ux+b*uy
  const offset=b*ux-a*uy,screen=offset*zoom
  if(Math.abs(screen)>limit||along<previous-.8/zoom)return null
  previous=Math.max(along,previous)
  signed+=screen;absolute+=Math.abs(screen);offsets.push(offset)
 }
 if(absolute<.3||Math.abs(signed)>absolute*.55)return null
 return points.map(([x,y,...rest],i)=>[x+uy*offsets[i]*.72,y-ux*offsets[i]*.72,...rest])
}
export const weight=(p,c)=>c ? .15+1.6*Math.pow(p,c):1
// Midpoint quadratics share position and tangent. Smooth the pressure independently.
// Render only newly resolved segments into the transparent live layer.
export function ink(ctx,m,start=0,finish=true){
 const a=m.points,n=a.length
 if(m.opacity!==undefined){
  // Composite one path so sections of the same stroke do not darken on overlap.
  ctx.save()
  ctx.globalAlpha*=m.opacity
  ctx.fillStyle=ctx.strokeStyle=m.color
  ctx.lineWidth=m.width;ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  if(n===1){
   ctx.arc(a[0][0],a[0][1],m.width/2,0,Math.PI*2);ctx.fill()
  }else{
   ctx.moveTo(a[0][0],a[0][1])
   for(let i=1;i<n-1;i++){
    const p=a[i],next=a[i+1]
    ctx.quadraticCurveTo(p[0],p[1],(p[0]+next[0])/2,(p[1]+next[1])/2)
   }
   ctx.lineTo(a[n-1][0],a[n-1][1]);ctx.stroke()
  }
  ctx.restore()
  return 0
 }
 ctx.strokeStyle=ctx.fillStyle=m.color
 ctx.lineCap=ctx.lineJoin='round'
 if(n===1 && finish){
  ctx.beginPath();ctx.arc(...a[0].slice(0,2),m.width*weight(a[0][2],m.curve)/2,0,Math.PI*2);ctx.fill()
 }
 for(let i=start;i<(finish?n:n-1);i++){
  const p=a[i],l=a[i-1]||p,r=a[i+1]||p
  const x=(p[0]+l[0])/2,y=(p[1]+l[1])/2
  const X=(p[0]+r[0])/2,Y=(p[1]+r[1])/2
  const w=weight((l[2]+p[2])/2,m.curve),end=weight((p[2]+r[2])/2,m.curve)
  const steps=Math.min(24,1+Math.floor(Math.abs(end-w)*m.width*2))
  let u=x,v=y
  for(let j=1;j<=steps;j++){
   const t=j/steps,s=1-t,start=(j-1)/steps
   // Each pressure step follows the original quadratic, including its tangent.
   const controlX=u+((1-start)*(p[0]-x)+start*(X-p[0]))/steps
   const controlY=v+((1-start)*(p[1]-y)+start*(Y-p[1]))/steps
   ctx.beginPath();ctx.moveTo(u,v)
   u=s*s*x+2*s*t*p[0]+t*t*X;v=s*s*y+2*s*t*p[1]+t*t*Y
   ctx.lineWidth=m.width*(w+(end-w)*(j-.5)/steps)
   ctx.quadraticCurveTo(controlX,controlY,u,v);ctx.stroke()
  }
 }
 return Math.max(0,n-1)
}
