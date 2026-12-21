import {oneFile} from '../isolated.js'
import {launchOptions} from '../chromium.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export async function launch({root=process.env.MERIDIAN_BUILD || 'dist',query='still&look=court',width=1024,height=576,isMobile=false,hasTouch=false,extra=[]}={}) {
 process.env.MERIDIAN_MESA ??= '1'
 const flags=launchOptions(extra)
 flags.args=flags.args.filter(a=>!['--no-sandbox','--disable-dev-shm-usage'].includes(a))
 flags.args.push('--disk-cache-size=8000000','--disable-background-timer-throttling')
 if (flags.env) flags.env.MESA_SHADER_CACHE_MAX_SIZE='120M'
 const browser=await chromium.launch(flags)
 const page=await browser.newPage({viewport:{width,height},isMobile,hasTouch})
 const errors=[],warnings=[],outside=[]
 const file=root+'/index.html'
 const hash=createHash('sha256').update(readFileSync(file)).digest('hex')
 const {root:url}=await oneFile(page,file)
 page.setDefaultTimeout(360000)
 page.on('pageerror',e=>{errors.push(e.message+' '+e.stack?.slice(0,1200));console.error(errors.at(-1))})
 page.on('console',m=>{
  const t=m.text()
  if(m.type()==='error'||t.includes('VALIDATE_STATUS false')){errors.push(t);console.error(t.slice(0,2500))}
  else if(m.type()==='warning'&&!/GPU stall|willReadFrequently/.test(t))warnings.push(t.slice(0,400))
 })
 page.on('crash',()=>errors.push('Renderer crashed'))
 page.on('request',r=>{if(![url,'data:','blob:'].some(prefix=>r.url().startsWith(prefix)))outside.push(r.url().slice(0,120))})
 try{
 const start=performance.now()
 await page.goto(url+'?'+query,{waitUntil:'commit'})
 const ready=async()=>{
 await page.waitForFunction(()=>window.ready || window.__valleyFailed)
 await page.context().setOffline(true)
 const load=(performance.now()-start)*0.001
 console.log('ready',load.toFixed(2),'s',hash.slice(0,12),query)
 return load
 }
 const finish=async()=>{
 await browser.close()
 assert.equal(errors.length,0,'Error '+errors[0]?.slice(0,200))
 assert.deepEqual(outside,[])
 }
 return {page,ready,browser,finish,errors,warnings,outside,url,hash}
 }catch(e){await browser.close();throw e}
}
