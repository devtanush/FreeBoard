import {kinds} from './geometry.js'
import {embeddedImagePattern} from './images.js'
export const defaultSpacing=36, minSpacing=12, maxSpacing=120
export const page=(background=-1,spacing=defaultSpacing)=>({background,spacing,view:{x:0,y:0,z:1},marks:[]})
export function moveSlide(pages,index,direction){
 const nextIndex=index+direction
 if(nextIndex<0||nextIndex>=pages.length)return null
 const next=[...pages]
 ;[next[index],next[nextIndex]]=[next[nextIndex],next[index]]
 return {pages:next,index:nextIndex}
}
export const fresh=()=>({version:2,name:'Untitled lesson',pages:[page()],index:0})
export function verify(d){
 const valid=n=>Number.isFinite(n)&&Math.abs(n)<1e10
 if(!d||![1,2].includes(d.version)||typeof d.name!=='string'||!Array.isArray(d.pages)||d.pages.length<(d.version===1?2:1)||!Number.isInteger(d.index)||!d.pages[d.index])throw Error('Invalid FreeBoard file')
 for(const p of d.pages){
  if(p.spacing!==undefined&&(!Number.isInteger(p.spacing)||p.spacing<minSpacing||p.spacing>maxSpacing))throw Error('Invalid paper spacing')
  if(!Number.isInteger(p.background)||p.background< -1||p.background>5||![p.view.x,p.view.y,p.view.z].every(valid)||p.view.z<.0049||p.view.z>12.01||p.pdf&&(!Array.isArray(p.size)||p.size.length!==2||!p.size.every(n=>valid(n)&&n>0))||!Array.isArray(p.marks)||p.pdf&&!/^data:image\/png;base64,/.test(p.pdf))throw Error('Invalid page')
  for(const m of p.marks){
   if(m.erasures!==undefined&&(!Array.isArray(m.erasures)||!m.erasures.every(e=>valid(e.radius)&&e.radius>0&&Array.isArray(e.points)&&e.points.length&&e.points.every(point=>Array.isArray(point)&&point.length===2&&point.every(valid)))))throw Error('Invalid erased areas')
   if(m.kind==='Image'||m.kind==='Text'){
    const rectangle=Array.isArray(m.points)&&m.points.length===2&&m.points.every(a=>Array.isArray(a)&&a.length===2&&a.every(valid))&&m.points[0][0]<m.points[1][0]&&m.points[0][1]<m.points[1][1]
    if(!rectangle)throw Error('Invalid object placement')
    if(m.kind==='Image'&&(typeof m.image?.src!=='string'||!embeddedImagePattern.test(m.image.src)))throw Error('Invalid embedded image')
    if(m.kind==='Text'&&(typeof m.text!=='string'||m.lines!==undefined&&(!Array.isArray(m.lines)||!m.lines.every(line=>typeof line==='string'))||m.wrapWidth!==undefined&&(!valid(m.wrapWidth)||m.wrapWidth<=0)||!valid(m.size)||m.size<=0||!/^#[0-9a-f]{6}$/i.test(m.color)))throw Error('Invalid text box')
    continue
   }
   if(m.opacity!==undefined&&(m.kind!=='Pen'||!Number.isFinite(m.opacity)||m.opacity<=0||m.opacity>=1))throw Error('Invalid highlighter opacity')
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
