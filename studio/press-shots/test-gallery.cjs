const {chromium}=require('playwright')
const { once }=require('node:events')
const http=require('node:http')
const {createHash}=require('node:crypto')
const {temp}=require('./presentation.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=temp+'/checks'
const source=path.resolve(process.argv[2]||dir+'/layout.html')
// Web tests serve only the provided gallery and the exact photos in its manifest.
const checksum=d=>createHash('sha256').update(d).digest('hex')
async function localSet(page,source){
 const paths=new Map([['/',source]])
 const shots=JSON.parse(fs.readFileSync(source,'utf8').match(/const shots=(\[.*\]);\r?\n/)[1])
 for(let s of shots){
  if(s.src.startsWith('data:image/jpeg;base64,'))continue
  assert.match(s.src,/^Meridian_[0-9]{2}_[A-Za-z0-9_]+\.jpg$/)
  assert.equal(s.name,s.src)
  paths.set('/'+s.src,path.resolve(path.dirname(source),s.src))
 }
 const local=http.createServer((req,res)=>{
  const pathname=req.url.split('?')[0],file=paths.get(pathname)
  if(!file||req.method!=='GET'){res.writeHead(404);res.end();return}
  const type=pathname==='/'?'text/html; charset=utf-8':'image/jpeg'
  res.writeHead(200,{
   'Content-Type':type,'Cache-Control':pathname==='/'?'no-store':'private, max-age=3600',
   'Content-Length':fs.statSync(file).size,
   'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:;"
  })
  const stream=fs.createReadStream(file)
  stream.on('error',()=>res.destroy())
  res.on('close',()=>stream.destroy())
  stream.pipe(res)
 })
 local.listen(0,'127.0.0.1')
 await once(local,'listening')
 local.unref()
 page.once('close',()=>local.close())
 const root='http://127.0.0.1:'+local.address().port+'/'
 const allowed=new Set(Array.from(paths.keys()).map(k=>new URL(k,root).href))
 return {root,allowed,shots}
}
;(async()=>{
 const test=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-first-run','--disable-extensions','--disk-cache-size=4000000']})
 const err=[]
 try{
  const context=await test.newContext({viewport:{width:1440,height:900},acceptDownloads:true,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const page=await context.newPage()
  const {root:url,allowed,shots:descriptions}=await localSet(page,source)
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>err.push(e.message))
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')err.push((r.failure()?.errorText||'request')+' '+r.url().slice(0,97))})
  page.on('request',r=>{if(!allowed.has(r.url())&&!/^(data|blob):/.test(r.url()))err.push('external request')})
  const shot=async n=>{await page.screenshot({path:dir+'/'+n+'.jpg',quality:91,animations:'disabled'})}
  const ready=async()=>{await page.waitForFunction(()=>document.querySelector('#photo img')?.naturalWidth>100);await page.locator('#photo img').evaluate(e=>e.decode())}
  await page.goto(url);await ready()
  let count=await page.evaluate(()=>shots.length)
  assert.equal(count,descriptions.length)
  assert.equal(new Set(descriptions.map(s=>s.alt)).size,count)
  assert.equal(new Set(descriptions.map(s=>s.title)).size,count)
  const modes=[[1440,900],[1920,1080],[1366,768],[834,1194],[393,852],[320,568],[844,390],[667,375],[2560,1080]]
  for(let [width,height] of modes){
   await page.setViewportSize({width,height})
   const result=await page.evaluate(()=>{
    const bounds=s=>{const {x,y,width,height,bottom,right}=document.querySelector(s).getBoundingClientRect();return [x,y,width,height,right,bottom].map(Math.round)}
    return {overflow:[document.body.scrollWidth-innerWidth,document.body.scrollHeight-innerHeight],photo:bounds('#photo'),bar:bounds('#bar'),head:bounds('header')}
   })
   console.log(width,result.photo.slice(2,4).join('x'),result.overflow.join(','))
   assert(Math.abs(result.photo[2]/result.photo[3]-16/9)<.015)
   assert(result.photo[0]>-1 && result.photo[4]<=width+1 && result.photo[5]<=height+1)
   assert(result.head[0]>=-1 && result.head[4]<=width+1)
   assert(result.bar[0]>=-1 && result.bar[4]<=width+1)
   assert(result.overflow[0]<2 && result.overflow[1]<6)
   if([1440,393,844,320,1920].includes(width)) await shot('gallery'+width)
  }
  await page.setViewportSize({width:1440,height:900})
  const index=async i=>{await page.waitForFunction(i=>document.querySelector('#ordinal').textContent===('0'+i).slice(-2)&&document.querySelector('#photo img').alt===shots[i-1].alt,i);await ready()}
  await page.click('#next');await index(2);await page.keyboard.press('ArrowLeft');await index(1)
  await page.click('#prev');await index(count)
  await page.keyboard.press('ArrowRight');await index(1)
  await page.keyboard.press('End');await index(count)
  await page.keyboard.press('Home');await index(1)
  await page.click('#switch');assert.equal(await page.locator('.thumb').count(),count)
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('.thumb img')].map(el=>{el.loading='eager';return el.decode()})))
  await shot('grid1440')
  await page.locator('.thumb').nth(2).click();await index(3)
  await page.click('#photo');await page.waitForSelector('.zoom')
  await page.mouse.move(701,424);await page.mouse.down();await page.mouse.move(348,253,{steps:5});await page.mouse.up()
  assert(await page.locator('body.zoom').count());await page.keyboard.press('Escape');assert(!(await page.locator('body.zoom').count()))
  await page.click('#expand');await page.waitForSelector('.still');await page.keyboard.press('ArrowRight');await index(4);
  await page.click('#collapse');await page.waitForSelector('body:not(.still)')
  const checkCurrent=async()=>assert(await page.evaluate(()=>{
    const rail=document.getElementById('rail').getBoundingClientRect()
    const thumb=document.querySelector('#rail [aria-current=true]').getBoundingClientRect()
    return rail.height>0&&thumb.top>=rail.top-1&&thumb.bottom<=rail.bottom+1
  }))
  await page.setViewportSize({width:360,height:640})
  await page.click('#switch')
  await page.locator('.thumb').last().tap()
  await index(count)
  await checkCurrent()
  await page.reload();await index(count);await checkCurrent()
  await page.setViewportSize({width:393,height:852})
  await page.click('#switch');await shot('gridmobile')
  await page.locator('.thumb').nth(0).click();await index(1);await checkCurrent()
  const box=await page.locator('#photo').boundingBox(), y0=box.y+box.height*.52
  const touch=await context.newCDPSession(page)
  for(let [type,x] of [['touchStart',302],['touchMove',250],['touchMove',61],['touchEnd',0]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:y0}]:[]})
  await index(2)
  await page.getByRole('button',{name:'Next screenshot'}).tap();await shot('aftertap');console.log('Tapped',await page.evaluate(()=>[n,location.hash,document.body.className]));await index(3)
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
  const expectDL=await page.evaluate(()=>shots[n].name)
  assert.equal(download.suggestedFilename(),expectDL)
  const dp=await download.path()
  let size=fs.statSync(dp).size
  assert(size>10000)
  const photo=descriptions[2]
  const actual=checksum(fs.readFileSync(dp))
  const expected=checksum(photo.src.startsWith('data:')?Buffer.from(photo.src.split(',')[1],'base64'):fs.readFileSync(path.resolve(path.dirname(source),photo.src)))
  assert.equal(actual,expected)
  console.log('download',expectDL,size)
  await page.reload();await index(3)
  const detailed=await page.evaluate(async()=>{
   const report=[];for(let s of shots){let img=new Image;img.src=s.src;await img.decode();report.push([img.naturalWidth,img.naturalHeight].join('x'))}return [...new Set(report)]
  })
  console.log('screens',count,detailed,err)
  assert.equal(detailed.length,1);assert.deepEqual(err,[])
  const standalone=descriptions.every(shot=>shot.src.startsWith('data:'))
  if(standalone)await context.setOffline(true)
  for(let i=1;i<=count;i++){
   await page.keyboard.press('ArrowRight');await index((i+2)%count+1)
   const result=await page.evaluate(()=>({
    correct:document.getElementById('title').textContent===shots[n].title&&document.getElementById('region').textContent===shots[n].place,
    current:document.querySelectorAll('#rail [aria-current=true]').length,
    off:document.body.scrollWidth>innerWidth+1,
    matched:document.querySelector('#save').download===shots[n].name&&document.querySelector('#save').getAttribute('href')===shots[n].src,
   }))
   assert(result.correct&&result.current===1&&!result.off&&result.matched)
  }
  assert.deepEqual(err,[])
  if(standalone)console.log('Embedded gallery passed offline navigation')
  await context.close()
  const passive=await test.newContext({viewport:{width:390,height:844},javaScriptEnabled:false})
  const still=await passive.newPage()
  const local=await localSet(still,source)
  await still.goto(local.root)
  assert.equal(await still.locator('#static-photo-set img').count(),count)
  assert(await still.locator('#static-photo-set figure').first().isVisible())
  assert(!await still.locator('#player').isVisible())
  await still.screenshot({path:dir+'/passive.jpg',quality:93})
  await passive.close()
  console.log('Captions, downloads, fallback and navigation verified')
 }finally{await test.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
