const get=id=>document.getElementById(id),click=id=>get(id).click()
const find=(label,id='popup')=>[...get(id).querySelectorAll('button')].find(b=>b.firstChild?.textContent===label||b.textContent===label)
function check(ok,reason){if(!ok)throw Error(reason)}
try{
 await import('./app.js')
 await new Promise(r=>setTimeout(r,200))
 const live=get('live'),ctx=get('marks').getContext('2d')
 live.setPointerCapture=()=>{}
 function stroke(x,y,u,v,pointerType='mouse'){
  for(const [name,a,b,pressure] of [['pointerdown',x,y,.1],['pointermove',(x+u)/2,(y+v)/2,.8],['pointerup',u,v,0]]){
   live.dispatchEvent(new PointerEvent(name,{clientX:a,clientY:b,pointerId:9,pointerType,pressure}))
  }
 }
 const pixel=(x,y)=>ctx.getImageData(x,y,1,1).data
 let confirmations=0
 window.confirm=()=>{confirmations++;return true}
 stroke(100,110,200,110)
 check(pixel(150,110)[3],'mouse')
 click('pen');get('popup').querySelector('[title="#ee3545"]').click();get('popup').querySelector('[title="10 px"]').click()
 stroke(100,180,200,180,'pen')
 check(pixel(150,180)[0]>200&&pixel(150,182)[3],'pressure and color')
 stroke(100,240,200,240,'touch');check(pixel(140,240)[3],'touch')
 live.dispatchEvent(new WheelEvent('wheel',{deltaY:80}))
 click('select');check(pixel(150,30)[3],'scroll')
 live.dispatchEvent(new WheelEvent('wheel',{deltaY:-80}))
 click('shapes');check(get('popup').querySelectorAll('canvas').length===44,'shape menu')
 find('Rectangle').click();stroke(300,200,500,400)
 click('select');stroke(300,250,320,250);stroke(526,406,576,456)
 check(pixel(570,300)[3],'resize')
 click('lasso')
 const loop=[[80,90],[230,90],[230,206],[80,206],[80,90]]
 loop.forEach(([x,y],i)=>{
  live.dispatchEvent(new PointerEvent(i===0?'pointerdown':i===loop.length-1?'pointerup':'pointermove',{clientX:x,clientY:y,pointerId:9}))
 })
 get('tools').querySelector('[title="Delete selected marks (Delete)"]').click()
 check(!pixel(150,110)[3]&&!pixel(150,180)[3]&&pixel(140,240)[3],'lasso multi-delete')
 click('undo')
 check(pixel(150,110)[3]&&pixel(150,180)[3],'lasso undo')
 click('clear');check(!pixel(150,110)[3]&&confirmations===0,'clear without confirmation')
 click('undo');check(pixel(150,110)[3],'undo')
 click('redo');check(!pixel(150,110)[3],'redo')
 click('undo');click('erase');stroke(150,110,150,110);check(!pixel(150,110)[3],'erase')
 click('undo')
 find('New','pages').click()
 check(!pixel(150,110)[3],'new slide')
 find('Back','pages').click();check(pixel(150,110)[3],'previous slide keeps ink')
 find('Next','pages').click()
 live.dispatchEvent(new WheelEvent('wheel',{deltaY:1400}))
 click('pen');stroke(120,150,220,150)
 find('Back','pages').click();find('Next','pages').click()
 check(pixel(170,150)[3],'second slide has its own infinite scroll')
 get('pages').querySelector('[title="Slide list and order"]').click();find('Delete').click()
 check(confirmations===1,'slide delete confirmation')
 const theme=get('view').querySelector('[title^="Switch to"]')
 const original=document.documentElement.dataset.theme
 theme.click()
 check(document.documentElement.dataset.theme!==original,'appearance toggle')
 check(getComputedStyle(get('view')).backdropFilter.includes('blur'),'glass surface')
 check(pixel(150,110)[3]&&pixel(150,110)[0]===(original==='dark'?24:255),'automatic ink stays visible')
 theme.click()
 check(getComputedStyle(live).cursor.includes('data:image/svg+xml'),'pen cursor')
 find('Paper','tools').click();find('Grid').click()
 const paper=get('paper').getContext('2d').getImageData(36,15,1,1).data
 check(paper[0]<140&&paper[2]>paper[0],'blue grid')
 find('Paper','tools').click();find('Night grid').click()
 const {verify}=await import('./model.js')
 let file=await (await fetch('fixture')).blob()
 window.showOpenFilePicker=async()=>[{getFile:async()=>file}]
 window.showSaveFilePicker=async()=>({name:'test.freeboard',createWritable:async()=>({write:async data=>file=new Blob([data]),close:async()=>{}})})
 click('menu');find('Import PDF').click()
 await new Promise(r=>setTimeout(r,900))
 check(get('toast').textContent==='Imported 2 slides','PDF import '+get('toast').textContent)
 click('pen');stroke(540,260,640,300,'pen')
 click('menu');find('Save').click()
 await new Promise(r=>setTimeout(r,50))
 const saved=verify(JSON.parse(await file.text()))
 check(saved.pages[1].pdf.length>300&&saved.pages[1].marks.length===1,'save PDF slide')
 click('clear');click('menu');find('Open lesson').click()
 await new Promise(r=>setTimeout(r,1200))
 const again=verify(await (await fetch('restore')).json())
 check(again.pages[1].pdf===saved.pages[1].pdf&&again.pages[1].marks[0].points[1][2]>.7,'annotation reload')
 document.title='WORKFLOWS PASSED'
}catch(e){document.title=String(e)+' '+e.stack}
