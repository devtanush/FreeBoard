import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'

async function launch(){
 const executable=process.argv[2]
 const host=spawn(executable||'dotnet',[
  ...(executable?[]:['bin/Debug/net10.0/FreeBoard.dll']),
  '--test-browser-handoff'
 ],{windowsHide:true,stdio:['ignore','pipe','inherit']})
 const closed=once(host,'exit')
 const timeout=setTimeout(()=>host.kill(),15000)
 try{
  const url=String((await once(host.stdout,'data'))[0]).trim()
  // The launcher already exited. Loading the page later should still work.
  await delay(800)
  assert.equal((await fetch(url)).status,200)
  const send=(id,close=false)=>fetch(url+'session/'+id+(close?'?closed=true':''),{
   method:'POST',headers:{'X-Board':'1'}
  })
  const id=crypto.randomUUID()
  assert.equal((await send(id)).status,204)
  assert.equal((await fetch(url+'restore')).status,204)
  assert.equal((await send(id,true)).status,204)
  // Reopening before cleanup cancels the old window's shutdown timer.
  await delay(500)
  const reopened=crypto.randomUUID()
  assert.equal((await send(reopened)).status,204)
  await delay(3200)
  assert.equal((await fetch(url)).status,200)
  assert.equal((await send(reopened,true)).status,204)
  const [code,signal]=await closed
  assert.equal(signal,null)
  assert.equal(code,0)
 }finally{
  clearTimeout(timeout)
  if(host.exitCode===null)host.kill()
 }
}
await launch()
console.log('Launch handoff, quick reopen and clean shutdown passed')
