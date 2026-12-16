import {bounds} from './geometry.js'
import {fresh,verify} from './model.js'

export function readClipboardMarks(payload){
 const lesson=fresh()
 lesson.pages[0].marks=JSON.parse(payload)
 return verify(lesson).pages[0].marks
}

export function markGroupCenter(marks){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 for(const mark of marks){
  const [l,t,r,b]=bounds(mark)
  left=Math.min(left,l);top=Math.min(top,t)
  right=Math.max(right,r);bottom=Math.max(bottom,b)
 }
 return [(left+right)/2,(top+bottom)/2]
}
