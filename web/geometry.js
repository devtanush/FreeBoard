export const groups={
 'Lines & planes':'Line|Dotted line|Arrow|Double arrow|Rectangle|Square|Circle|Ellipse|Triangle|Right triangle|Isosceles|Equilateral|Scalene|Parallelogram|Rhombus|Trapezium|Pentagon|Hexagon|Heptagon|Octagon|Regular polygon|Arc|Sector|Semicircle|Quarter circle|Free polygon',
 'Instruments':'X-axis|Y-axis|Axes|Coordinate grid|Number line|Angle|Right angle|Ruler|Protractor',
 'Solids':'Cube|Cuboid|Cylinder|Cone|Sphere|Hemisphere|Triangular prism|Square pyramid|Rectangular pyramid|Tetrahedron'
}
export const kinds=Object.values(groups).flatMap(s=>s.split('|'))
const cache=new WeakMap()
export function bounds(m){
 if(cache.has(m))return cache.get(m)
 let x=Infinity,y=x,X=-x,Y=-x
 for(const [a,b] of m.points){x=Math.min(x,a);X=Math.max(X,a);y=Math.min(y,b);Y=Math.max(Y,b)}
 const b=[x,y,X,Y];cache.set(m,b);return b
}
export const locked=['Square','Circle','Cube','Sphere','Equilateral','Pentagon','Hexagon','Heptagon','Octagon','Regular polygon','Quarter circle','Semicircle','Protractor','Hemisphere','Sector','Arc']
export function constrain(k,a,b){
 if(!locked.includes(k))return b
 const ratio=['Semicircle','Protractor'].includes(k)?.5:k==='Equilateral'?Math.sqrt(3)/2:k==='Hemisphere'?.65:1
 const w=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])/ratio)
 return [a[0]+w*(Math.sign(b[0]-a[0])||1),a[1]+ratio*w*(Math.sign(b[1]-a[1])||1)]
}
// Normalized geometry is converted to world coordinates before stroking, so width
// and hidden-edge dashes are independent of the aspect ratio.
export function paths(m,createPath=()=>new Path2D()){
 const [x,y,X,Y]=bounds(m),w=X-x,h=Y-y,k=m.kind,P=Math.PI
 const solid=createPath(),hidden=createPath()
 function chain(path,...a){
  path.moveTo(x+w*a[0],y+h*a[1])
  for(let i=2;i<a.length;i+=2)path.lineTo(x+w*a[i],y+h*a[i+1])
 }
 const line=(...a)=>chain(solid,...a),dash=(...a)=>chain(hidden,...a)
 function oval(cx,cy,rx,ry,from=0,to=2,path=solid){
  const a=x+w*cx,b=y+h*cy
  path.moveTo(a+w*rx*Math.cos(P*from),b+h*ry*Math.sin(P*from))
  path.ellipse(a,b,w*rx,h*ry,0,from*P,to*P)
 }
 const poly=(...a)=>{line(...a);solid.closePath()}
 function head([a,b],[c,d]){
  const t=Math.atan2(b-d,a-c),r=Math.min(12+m.width,Math.hypot(a-c,b-d)*.28)
  for(const s of [-.48,.48]){solid.moveTo(a,b);solid.lineTo(a-r*Math.cos(t+s),b-r*Math.sin(t+s))}
 }
 const [a,b]=m.points
 switch(k){
 case 'Pen':case 'Free polygon':
  solid.moveTo(a[0],a[1]);for(const p of m.points)solid.lineTo(p[0],p[1])
  if(k!=='Pen')solid.closePath();break
 case 'Line':case 'Dotted line':case 'Arrow':case 'Double arrow':
  solid.moveTo(a[0],a[1]);solid.lineTo(b[0],b[1])
  if(k==='Arrow'||k==='Double arrow')head(b,a)
  if(k==='Double arrow')head(a,b)
  break
 case 'Text':case 'Image':case 'Square':case 'Rectangle':solid.rect(x,y,w,h);break
 case 'Circle':case 'Ellipse':oval(.5,.5,.5,.5);break
 case 'Triangle':poly(.38,0,1,1,0,1);break
 case 'Equilateral':case 'Isosceles':poly(.5,0,1,1,0,1);break
 case 'Right triangle':poly(0,0,0,1,1,1);break
 case 'Scalene':poly(.16,0,1,.8,0,1);break
 case 'Parallelogram':poly(.25,0,1,0,.75,1,0,1);break
 case 'Rhombus':poly(.5,0,1,.5,.5,1,0,.5);break
 case 'Trapezium':poly(.2,0,.8,0,1,1,0,1);break
 case 'Arc':case 'Sector':oval(.5,.5,.5,.5,1,1.75)
  if(k==='Sector')line(0,.5,.5,.5,.5+Math.SQRT1_2/2,.5-Math.SQRT1_2/2);break
 case 'Quarter circle':oval(0,1,1,1,1.5,2);line(0,0,0,1,1,1);break
 case 'Protractor':case 'Semicircle':
  oval(.5,1,.5,1,1,2);line(0,1,1,1)
  if(k==='Protractor')for(let i=1;i<36;i++){
   const t=i*P/36,r=i%2?.94:.84
   line(.5+.5*Math.cos(t),1-Math.sin(t),.5+.5*r*Math.cos(t),1-r*Math.sin(t))
  }break
 case 'Ruler':solid.rect(x,y,w,h)
  for(let i=1;i<50;i++)line(i/50,0,i/50,i%5?.25:.55);break
 case 'Angle':line(1,0,0,1,1,1);oval(0,1,.28,.28,1.75,2);break
 case 'Right angle':line(0,0,0,1,1,1);line(0,.75,.25,.75,.25,1);break
 case 'Coordinate grid':case 'Axes':case 'Number line':case 'X-axis':case 'Y-axis':
  if(k==='Coordinate grid')for(let i=0;i<=10;i++){line(i/10,0,i/10,1);line(0,i/10,1,i/10)}
  if(k!=='Y-axis'){line(0,.5,1,.5);head([X,y+h/2],[x,y+h/2])}
  if(!['Number line','X-axis'].includes(k)){line(.5,1,.5,0);head([x+w/2,y],[x+w/2,Y])}
  if(k==='Number line')for(let i=1;i<10;i++)line(i/10,.36,i/10,.64)
  break
 case 'Cube':case 'Cuboid':
  solid.rect(x,y+.25*h,.75*w,.75*h)
  line(0,.25,.25,0,1,0,1,.75,.75,1);line(.75,.25,1,0)
  dash(.25,0,.25,.75,0,1);dash(.25,.75,1,.75);break
 case 'Cone':case 'Cylinder':
  oval(.5,.87,.5,.13,0,1);oval(.5,.87,.5,.13,1,2,hidden)
  if(k==='Cone')line(0,.87,.5,0,1,.87)
  else{oval(.5,.13,.5,.13);line(0,.13,0,.87);line(1,.13,1,.87)}break
 case 'Sphere':case 'Hemisphere':{
  const c=k==='Sphere'?.5:.77
  oval(.5,c,.5,c,1,k==='Sphere'?3:2);oval(.5,c,.5,.15,0,1);oval(.5,c,.5,.15,1,2,hidden);break}
 case 'Triangular prism':
  poly(0,1,.3,.25,.6,1);line(.3,.25,.7,0,1,.75,.6,1)
  dash(0,1,.4,.75,1,.75);dash(.4,.75,.7,0);break
 case 'Tetrahedron':poly(0,.78,.5,0,1,.78,.38,1);line(.5,0,.38,1);dash(0,.78,1,.78);break
 case 'Square pyramid':case 'Rectangular pyramid':{
  const d=k==='Square pyramid'?.5:.24
  poly(.5,0,0,.78,1-d,1,1,.78);line(.5,0,1-d,1)
  dash(0,.78,d,.56,1,.78);dash(d,.56,.5,0);break}
 default:{
  const n=({Pentagon:5,Hexagon:6,Heptagon:7,Octagon:8})[k]||m.sides
  const pts=[]
  for(let i=0;i<n;i++)pts.push(.5+.5*Math.sin(2*P*i/n),.5-.5*Math.cos(2*P*i/n))
  poly(...pts)
 }}
 return [solid,hidden]
}
