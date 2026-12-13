export function textRightEdgeContains(mark,x,y,tolerance){
 if(mark?.kind!=='Text')return false
 const [[,top],[right,bottom]]=mark.points
 return Math.abs(x-right)<=tolerance&&y>=top-tolerance&&y<=bottom+tolerance
}
let metrics
function setFont(context,size){
 const family=getComputedStyle(document.documentElement).getPropertyValue('--ui-font').trim()
 context.font=size+'px '+family
 context.textBaseline='top'
}
export function textPlacement(x,y,text,size,wrapWidth,fixedWidth=false){
 metrics??=document.createElement('canvas').getContext('2d')
 setFont(metrics,size)
 const lines=[]
 const widthOf=line=>metrics.measureText(line).width
 wrapWidth=Math.max(size*2,wrapWidth)
 for(const paragraph of text.split('\n')){
  const start=lines.length
  let line=''
  for(const token of paragraph.split(/(\s+)/)){
   if(widthOf(line+token)<=wrapWidth){line+=token;continue}
   if(line){lines.push(line.trimEnd());line=''}
   if(!token.trim())continue
   if(widthOf(token)<=wrapWidth){line=token;continue}
   for(const character of token){
    if(line&&widthOf(line+character)>wrapWidth){lines.push(line);line=''}
    line+=character
   }
  }
  if(line||lines.length===start)lines.push(line.trimEnd())
 }
 const width=fixedWidth?wrapWidth:lines.reduce((max,line)=>Math.max(max,widthOf(line)),size*2)
 const points=[[x,y],[x+width+size*.4,y+lines.length*size*1.25+size*.3]]
 return {points,lines,wrapWidth:width}
}
export function drawText(context,mark){
 const [x,y]=mark.points[0], size=mark.size
 setFont(context,size)
 context.fillStyle=mark.color
 const lines=mark.lines??mark.text.split('\n')
 lines.forEach((line,i)=>context.fillText(line,x+size*.2,y+size*.15+i*size*1.25))
}
export function bindTextEditor(find){
 const dialog=find('text-editor'),form=find('text-form')
 const text=find('text-value'),size=find('text-size')
 const down=find('text-size-down'),up=find('text-size-up')
 let onCommit,initialSize=24
 function syncStepper(){
  down.disabled=size.valueAsNumber<=Number(size.min)
  up.disabled=size.valueAsNumber>=Number(size.max)
 }
 function step(delta){
  if(!Number.isFinite(size.valueAsNumber))size.value=initialSize
  if(delta<0)size.stepDown()
  else size.stepUp()
  syncStepper()
 }
 size.oninput=syncStepper
 down.onclick=()=>step(-1)
 up.onclick=()=>step(1)
 form.onsubmit=event=>{
  event.preventDefault()
  if(!text.value.trim()||!form.reportValidity())return
  dialog.close()
  onCommit(text.value,size.valueAsNumber)
 }
 find('text-cancel').onclick=()=>dialog.close()
 text.onkeydown=event=>{
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){
   event.preventDefault()
   form.requestSubmit()
  }
 }
 return {
  isOpen:()=>dialog.open,
  open:(value,px,commit,editing)=>{
   if(dialog.open)return
   find('text-editor-title').textContent=editing?'Edit text box':'Add text box'
   initialSize=px
   text.value=value;size.value=px;onCommit=commit;syncStepper()
   dialog.showModal()
   text.focus();text.setSelectionRange(value.length,value.length)
  }
 }
}
