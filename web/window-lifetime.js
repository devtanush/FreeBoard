export function reportWindowLifetime(){
 let id,interval
 const report=(closed=false)=>fetch('session/'+id+(closed?'?closed=true':''),{
  method:'POST',headers:{'X-Board':'1'},keepalive:true
 }).catch(()=>{})
 function start(){
  if(interval!==undefined)return
  id=crypto.randomUUID()
  report()
  interval=setInterval(report,20000)
 }
 window.addEventListener('pageshow',start)
 window.addEventListener('pagehide',()=>{
  if(interval===undefined)return
  clearInterval(interval)
  interval=undefined
  report(true)
 })
 start()
}
