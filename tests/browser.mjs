import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {fixture} from './fixture.mjs'
import {once} from 'node:events'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const host=spawn(process.argv[2]||'dotnet',process.argv[2]?['--test-server']:['bin/Debug/net10.0/FreeBoard.dll','--test-server'],{windowsHide:true,stdio:['ignore','pipe','inherit']})
const browser=process.env.FREEBOARD_TEST_BROWSER||join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
let edge,server
let windowReports=0
const timeout=setTimeout(()=>{console.error('Test timed out');edge?.kill();host.kill();process.exit(1)},55000)
try{
 const url=String((await once(host.stdout,'data'))[0]).trim()
 const r=await fetch(url+'pdf',{method:'POST',headers:{'X-Board':'1'},body:fixture()})
 assert.equal(r.status,200)
 const sheets=await r.json();assert.equal(sheets.length,2);assert.ok(sheets[0].startsWith('data:image/png;base64,iVBOR'))
 const html=await (await fetch(url)).text()
 assert.ok(html.includes('href="freeboard-icon.png"'),html)
 const logo=await fetch(url+'freeboard-icon.png')
 assert.equal(logo.headers.get('content-type'),'image/png')
 assert.equal(Buffer.from(await logo.arrayBuffer()).subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 console.log('Desktop host and PDF conversion passed')
 // Inject a deterministic lesson only in the test proxy.
 server=createServer(async(req,res)=>{
  const u=req.url.slice(1)
  if(u===''){res.setHeader('Content-Type','text/html');res.end(html.replace('src="app.js"','src="test.js"'));return}
  if(u==='layout'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Layout tests</title><script type="module" src="layout.js"></script>');return}
  if(u==='layout.js'){res.setHeader('Content-Type','text/javascript');res.end(readFileSync('tests/layout.js'));return}
  if(u==='test.js'){res.setHeader('Content-Type','text/javascript');res.end(readFileSync('tests/workflows.js'));return}
  if(u==='board'){res.setHeader('Content-Type','text/html');res.end(html);return}
  if(u==='fixture'){res.end(fixture());return}
  if(u==='pdf'){res.end(JSON.stringify(sheets));return}
  if(u.startsWith('session/')&&req.method==='POST')windowReports++
  const response=await fetch(url+u,{method:req.method,headers:{'X-Board':'1'},body:req.method==='POST'?req:undefined,duplex:'half'})
  res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'text/plain'})
  res.end(await response.text())
 }).listen(0,'127.0.0.1')
 await once(server,'listening')
 edge=spawn(browser,['--headless','--disable-gpu','--no-first-run','--user-data-dir='+mkdtempSync(join(tmpdir(),'BoardEdge-')),'--window-size=1280,850','--dump-dom','--virtual-time-budget=12000','http://127.0.0.1:'+server.address().port+'/'],{windowsHide:true})
 let output='',err=''
 edge.stdout.on('data',b=>output+=b);edge.stderr.on('data',b=>err+=b)
 const [edgeCode]=await once(edge,'close')
 console.log(output.match(/<title>(.*?)<\/title>/s)?.[1]||('Browser exit '+edgeCode+' '+err.slice(-1800)))
 assert.ok(output.includes('WORKFLOWS PASSED'))
 assert.ok(windowReports>0,'the app window registered with the desktop host')
 const restored=await (await fetch(url+'restore')).json()
 assert.equal(restored.pages[0].marks.length,6)
 assert.equal(restored.pages[0].background,5)
 console.log('Recovery readback passed')
 const layoutProfile=mkdtempSync(join(tmpdir(),'BoardLayout-'))
 edge=spawn(browser,['--headless','--disable-gpu','--no-first-run','--user-data-dir='+layoutProfile,'--window-size=1280,850','--dump-dom','--virtual-time-budget=5000','http://127.0.0.1:'+server.address().port+'/layout'],{windowsHide:true})
 let layoutOutput=''
 edge.stdout.on('data',b=>layoutOutput+=b)
 await once(edge,'close')
 const title=layoutOutput.match(/<title>(.*?)<\/title>/s)?.[1]
 console.log(title)
 assert.ok(title?.includes('LAYOUT PASSED'))
}finally{clearTimeout(timeout);server?.close();host.kill()}
