export async function connectWindow(){
 const token=new URLSearchParams(location.search).get('window')
 if(!/^[A-F0-9]{12}$/.test(token??''))return
 document.title='FreeBoard ['+token+']'
 const controls=document.getElementById('window-controls')
 const send=command=>fetch('chrome/'+command,{method:'POST',headers:{'X-Board':'1'}}).catch(()=>{})
 for(let attempt=0;attempt<30;attempt++){
  try{
   const response=await fetch('chrome',{cache:'no-store'})
   if(response.ok&&(await response.json()).ready){
    document.title='FreeBoard'
    controls.hidden=false
    controls.onclick=event=>{
     const button=event.target.closest('[data-window]')
     if(button)send(button.dataset.window)
    }
    const title=document.getElementById('workspace-header')
    title.addEventListener('pointerdown',event=>{
     if(event.button===0&&!event.target.closest('button,input'))send('drag')
    })
    title.addEventListener('dblclick',event=>{
     if(!event.target.closest('button,input'))send('maximize')
    })
    return
   }
  }catch{}
  await new Promise(resolve=>setTimeout(resolve,170))
 }
 document.title='FreeBoard'
}
