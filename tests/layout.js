function check(condition,message){
 if(!condition)throw Error(message)
}

async function checkLayout(width){
 const frame=document.createElement('iframe')
 frame.style.cssText='display:block;border:0;width:'+width+'px;height:700px'
 frame.src='./board'
 document.body.append(frame)
 await new Promise(resolve=>frame.addEventListener('load',resolve,{once:true}))
 const view=frame.contentWindow,doc=view.document
 await doc.fonts.ready
 if(doc.body.inert)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{
   if(!doc.body.inert){observer.disconnect();resolve()}
  })
  observer.observe(doc.body,{attributes:true,attributeFilter:['inert']})
 })
 const tools=doc.getElementById('tools'),box=tools.getBoundingClientRect()
 const top=doc.getElementById('top-bar')
 check(top.contains(doc.getElementById('menu'))&&top.contains(doc.getElementById('view')),width+': lesson and view share one bar')
 const topBounds=top.getBoundingClientRect()
 check(Math.abs(topBounds.left)<1&&Math.abs(topBounds.right-width)<1,width+': top bar spans the viewport')
 check(topBounds.height<=42,width+': compact top bar')
 check(view.getComputedStyle(top).boxShadow.includes('inset'),width+': top bar has a layered rim')
 const style=view.getComputedStyle(tools)
 check(style.position==='relative',width+': toolbar anchors its own glass layer')
 for(const id of ['tools','top-bar','navigation','pages']){
  const material=view.getComputedStyle(doc.getElementById(id))
  check(material.backdropFilter.includes('blur('),width+': '+id+' blurs the board directly')
  check(material.backgroundImage.includes('rgba('),width+': '+id+' lets the board show through')
 }
 check(box.width<width-16,width+': toolbar remains compact (width '+box.width+', viewport '+view.innerWidth+')')
 check(Math.abs(box.left+box.width/2-width/2)<4,width+': toolbar is centered')
 for(const id of ['select','lasso','text','pen','erase','shapes','undo','redo','clear']){
  const button=doc.getElementById(id),svg=button.querySelector('svg')
  const icon=svg.getBoundingClientRect()
  check(icon.width>=18&&icon.height>=18,width+': '+id+' has visible icon geometry')
  check(icon.left>=box.left&&icon.right<=box.right&&icon.bottom<=box.bottom,width+': '+id+' fits inside toolbar')
  check(view.getComputedStyle(svg.querySelector('path')).stroke!=='none',width+': '+id+' uses a visible stroke')
  if(!button.disabled){
   const target=doc.elementFromPoint(icon.left+icon.width/2,icon.top+icon.height/2)
   check(button.contains(target),width+': '+id+' is clickable (hit '+target?.tagName+' '+target?.id+')')
  }
 }
 for(const element of [doc.body,doc.getElementById('name'),doc.getElementById('pen')]){
  check(view.getComputedStyle(element).fontFamily.includes('FreeBoard Inter'),width+': app controls share the requested font stack')
 }
 const faces=await doc.fonts.load('600 14px "FreeBoard Inter"')
 check(faces.length===1&&faces[0].status==='loaded',width+': installed Inter resolved')
 frame.remove()
}

try{
 for(const width of [360,640,900,1280])await checkLayout(width)
 document.title='LAYOUT PASSED (360, 640, 900 and 1280 px; Inter loaded)'
}catch(error){document.title=String(error)}
