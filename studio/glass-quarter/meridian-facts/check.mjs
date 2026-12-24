import {createRequire} from 'node:module'
import {writeFileSync, readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../meridian2/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-background-networking','--disable-extensions']})
try{
 const page=await browser.newPage({viewport:{width:1270,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error') errors.push(e.text())})
 page.setDefaultTimeout(9000)
 await page.setContent(readFileSync("Meridian-Secrets.html","utf8"))
 await page.waitForFunction(()=>document.querySelector('#t0')&&Array.from(document.querySelectorAll('audio')).every(a=>a.readyState>=1))
 console.log(await page.evaluate(()=>[...document.querySelectorAll('audio')].map(x=>x.duration)))
 for(const w of [1270,950,768,560,390,350,320]){
  await page.setViewportSize({width:w,height:820})
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const m=await page.evaluate(()=>{
   const box=document.getElementById('plot').getBoundingClientRect()
   const bad=[...document.querySelectorAll('#plot text')].filter(x=>{const b=x.getBoundingClientRect();return b.left<box.left-3||b.right>box.right+3||b.top<box.top-4||b.bottom>box.bottom+3}).map(x=>x.textContent)
   return [document.documentElement.scrollWidth,document.body.scrollHeight,bad,document.getElementById('read').textContent,[...document.images].filter(i=>!i.naturalWidth).length]
  })
  console.log(w,m)
  assert.equal(m[0],w)
  assert.equal(m[4],0)
  if([1270,390,320].includes(w))await page.screenshot({path:'layout-'+w+'.jpg',fullPage:true,quality:86})
 }
 await page.click('a[href="#ball"]')
 await page.click('#go')
 await page.waitForFunction(()=>parseFloat(document.querySelector('output').textContent)>.3&&parseFloat(document.querySelector('output').textContent)<2)
 await page.click('#go')
 assert.equal(await page.innerText('#go span'),'Play')
 await page.focus('#scrub');await page.keyboard.press('End')
 assert.equal(await page.innerText('#read'),'4.45 s')
 await page.keyboard.press('Home')
 assert.equal(await page.innerText('#read'),'0.00 s')
 await page.click('#go')
 await page.click('#solo')
 await page.waitForFunction(()=>document.querySelector('.notes .on')?.textContent==='A')
 await page.waitForFunction(()=>document.querySelector('#music').paused&&document.querySelector('#music').currentTime>4.3)
 await page.waitForFunction(()=>document.querySelector('#go span').textContent==='Replay')
 await page.click('#signal')
 await page.waitForFunction(()=>document.querySelector('.notes .on')?.textContent==='G')
 await page.waitForFunction(()=>document.getElementById('listening').textContent==='Second gong')
 await page.locator('#sky').evaluate(x=>x.play())
 assert(await page.locator('#music').evaluate(x=>x.paused))
 await page.click('#compare')
 await page.waitForFunction(()=>document.querySelector('.notes .on')?.textContent==='B')
 assert(await page.locator('#sky').evaluate(x=>x.paused))
 assert.deepEqual(errors,[])
 console.log('Success')
} finally{await browser.close()}
