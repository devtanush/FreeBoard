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
// Dampen tiny shifts in screen space so the filter feels the same at any
// zoom. Cap the correction to preserve intended corners and fast movements.
export function stabilizedPoint(point,previous,zoom){
 const distance=Math.hypot(point[0]-previous[0],point[1]-previous[1])*zoom
 if(distance<.55)return null
 const correction=Math.min(.52*distance,1.45)
 const fraction=correction/distance
 return [point[0]+(previous[0]-point[0])*fraction,
         point[1]+(previous[1]-point[1])*fraction,...point.slice(2)]
}
export const weight=(p,c)=>c ? .15+1.6*Math.pow(p,c):1
// Midpoint quadratics share position and tangent. Smooth the pressure independently.
// Render only newly resolved segments into the transparent live layer.
export function ink(ctx,m,start=0,finish=true){
 const a=m.points,n=a.length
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
