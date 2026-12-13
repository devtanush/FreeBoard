import {kinds} from './geometry.js'
export const defaultSpacing=36, minSpacing=12, maxSpacing=120
export const page=(background=-1,spacing=defaultSpacing)=>({background,spacing,view:{x:0,y:0,z:1},marks:[]})
export const fresh=()=>({version:2,name:'Untitled lesson',pages:[page()],index:0})
export function verify(d){
 const valid=n=>Number.isFinite(n)&&Math.abs(n)<1e10
 if(!d||![1,2].includes(d.version)||typeof d.name!=='string'||!Array.isArray(d.pages)||d.pages.length<(d.version===1?2:1)||!Number.isInteger(d.index)||!d.pages[d.index])throw Error('Invalid FreeBoard file')
 for(const p of d.pages){
  if(p.spacing!==undefined&&(!Number.isInteger(p.spacing)||p.spacing<minSpacing||p.spacing>maxSpacing))throw Error('Invalid paper spacing')
  if(!Number.isInteger(p.background)||p.background< -1||p.background>5||![p.view.x,p.view.y,p.view.z].every(valid)||p.view.z<.0049||p.view.z>12.01||p.pdf&&(!Array.isArray(p.size)||p.size.length!==2||!p.size.every(n=>valid(n)&&n>0))||!Array.isArray(p.marks)||p.pdf&&!/^data:image\/png;base64,/.test(p.pdf))throw Error('Invalid page')
  for(const m of p.marks){
   if(!['Pen',...kinds].includes(m.kind)||!/^#[0-9a-f]{6}$/i.test(m.color)||!valid(m.width)||m.width<=0||m.width>1000||!valid(m.curve)||m.curve<0||m.curve>4||!Number.isInteger(m.sides)||m.sides<3||m.sides>64||!Array.isArray(m.points)||m.points.length<(m.kind==='Pen'?1:2)||!m.points.every(a=>Array.isArray(a)&&a.length>=2&&a.every(valid)&&(m.kind!=='Pen'||a.length>=3&&a[2]>=0&&a[2]<=1)))throw Error('Invalid ink or geometry')
  }
 }
 // The old infinite canvas becomes the first slide, with its view and ink intact.
 return d.version===1?{...d,version:2}:d
}
// Keep shared objects immutable. Each action only retains its changed objects.
export class History{
 past=[];future=[]
 run(doIt,reverse){
  doIt();this.past.push([doIt,reverse]);this.future=[]
  if(this.past.length>500)this.past.shift()
 }
 splice(items,i,count,...insert){
  const removed=items.slice(i,i+count)
  this.run(()=>items.splice(i,count,...insert),()=>items.splice(i,insert.length,...removed))
 }
 back(){const a=this.past.pop();if(a){a[1]();this.future.push(a)}}
 forward(){const a=this.future.pop();if(a){a[0]();this.past.push(a)}}
}
