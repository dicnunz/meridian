const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const {once}=require('node:events')
const {temp}=require('./presentation.cjs')
const http=require('node:http')
;(async()=>{
 const folder=path.resolve(temp+'/checks/partial')
 const server=http.createServer((req,res)=>{
  let file=req.url==="/"?"index.html":req.url.slice(1)
  if(!fs.readdirSync(folder).includes(file)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':'image/jpeg','Cache-Control':'private, max-age=3600'})
  fs.createReadStream(path.join(folder,file)).pipe(res)
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening');server.unref()
 const test=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--disable-extensions','--disk-cache-size=4000000']})
 try{
 const page=await test.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 await page.goto('http://127.0.0.1:'+server.address().port+'/')
 await page.locator('#photo img').evaluate(el=>el.decode())
 await page.evaluate(()=>{
  window.clickLog=[]
  for(let name of ['touchstart','touchend','pointerdown','pointerup','pointercancel','click']){
    window.addEventListener(name,e=>{clickLog.push((performance.now()|0)+' '+name+' '+(e.target.closest('button')?.id??e.target.nodeName))},true)
  }
 })
 const touch=await page.context().newCDPSession(page)
 const y0=196
 for(let cycle of [0,1,2,3,4,5,6]){
  await page.evaluate(cycle=>{show(0,false);clickLog.length=0;if(cycle===4)document.getElementById('next').style.touchAction='none'},cycle)
  await page.waitForFunction(()=>document.querySelector('#photo img')?.alt===shots[0].alt)
  for(let [type,x] of [['touchStart',302],['touchMove',250],['touchMove',61],['touchEnd',0]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:y0}]:[]})
  await page.waitForFunction(()=>document.querySelector('#photo img')?.alt===shots[1].alt)
  const waitFrames=[0,0,4,12,0,1,0][cycle]
  await page.evaluate(i=>new Promise(resolve=>{const step=()=>{if(i--)requestAnimationFrame(step);else resolve()};step()}),waitFrames)
  await page.getByRole('button',{name:'Next screenshot'}).tap()
  console.log(await page.evaluate(()=>[n+1,clickLog.join(' ') ]))
 }
 }finally{await test.close();server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
