const get=id=>document.getElementById(id),click=id=>get(id).click()
const find=(label,id='popup')=>[...get(id).querySelectorAll('button')].find(b=>b.textContent===label)
function check(ok,reason){if(!ok)throw Error(reason)}
try{
 await import('./app.js')
 const live=get('live'),ctx=get('marks').getContext('2d')
 live.setPointerCapture=()=>{}
 function stroke(x,y,u,v,pointerType='mouse'){
  for(const [name,a,b,pressure] of [['pointerdown',x,y,.1],['pointermove',(x+u)/2,(y+v)/2,.8],['pointerup',u,v,0]]){
   live.dispatchEvent(new PointerEvent(name,{clientX:a,clientY:b,pointerId:9,pointerType,pressure}))
  }
 }
 const pixel=(x,y)=>ctx.getImageData(x,y,1,1).data
 window.confirm=()=>true
 stroke(100,110,200,110)
 check(pixel(150,110)[3],'mouse')
 click('pen');get('popup').querySelector('[title="#ee3545"]').click();get('popup').querySelector('[title="10 px"]').click()
 stroke(100,180,200,180,'pen')
 check(pixel(150,180)[0]>200&&pixel(150,182)[3],'pressure and color')
 stroke(100,240,200,240,'touch');check(pixel(140,240)[3],'touch')
 click('shapes');check(get('popup').querySelectorAll('canvas').length===44,'shape menu')
 find('Rectangle').click();stroke(300,200,500,400)
 click('select');stroke(300,250,320,250);stroke(526,406,576,456)
 check(pixel(570,300)[3],'resize')
 click('clear');check(!pixel(150,110)[3],'clear')
 click('undo');check(pixel(150,110)[3],'undo')
 click('redo');check(!pixel(150,110)[3],'redo')
 click('undo');click('erase');stroke(150,110,150,110);check(!pixel(150,110)[3],'erase')
 click('undo');get('mode').firstChild.click();find('New','pages').click()
 get('pages').querySelector('[title="Slide list and order"]').click();find('Delete').click()
 find('Paper','tools').click();find('Night grid').click()
 const {verify}=await import('./model.js')
 const sheets=await (await fetch('fixture')).json()
 const image=new Image();image.src=sheets[0];await image.decode()
 check(image.width>0,'PDF decode')
 await new Promise(r=>setTimeout(r,1200))
 const doc=await (await fetch('restore')).json()
 doc.pages[1].pdf=sheets[0];doc.pages[1].size=[image.width/2,image.height/2];doc.pages[1].marks=[doc.pages[0].marks[1]]
 await fetch('save',{method:'POST',body:JSON.stringify(doc)})
 const again=verify(await (await fetch('restore')).json())
 check(again.pages[1].pdf===sheets[0]&&again.pages[1].marks[0].points[1][2]>.7,'annotation reload')
 document.title='WORKFLOWS PASSED'
}catch(e){document.title=String(e)+' '+e.stack}
