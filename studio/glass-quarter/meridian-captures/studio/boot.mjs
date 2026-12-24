
// Reproducible game recording. No build changes, no remote page or scripts.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {oneFile} from '../../meridian2/tools/isolated.js'
import {launchOptions} from '../../meridian2/tools/chromium.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const {chromium}=createRequire(new URL('../../meridian2/package.json', import.meta.url))('playwright')
const filename='../meridian2/Meridian.html'
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const build=hash(readFileSync(filename))
assert.equal(build,'0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990')
process.env.MERIDIAN_MESA='1'
const options=launchOptions()
options.args=options.args.filter(a=>!a.startsWith('--no-sandbox')&&!a.startsWith('--disable-dev-shm-usage'))
options.args.push('--disk-cache-size=8000000','--disable-background-timer-throttling')
options.env.MESA_SHADER_CACHE_MAX_SIZE='150M'
const browser=await chromium.launch(options)
const now=()=> Math.round(performance.now()/1000)
let page,local,errors,outsiders
async function load(url='site=0',w=640,h=360){
 if(page)await page.context().close()
 page=await browser.newPage({viewport:{width:w,height:h}})
 local=await oneFile(page,filename)
 errors=[]; outsiders=[]
 page.on('pageerror',e=>{console.error('page',e.message.slice(0,450),e.stack?.slice(0,300));errors.push(e.message.slice(0,200))})
 page.on('console',e=>{if(e.type()==='error'||e.text().startsWith('REC:'))console.log(e.type(),e.text().slice(0,350))})
 page.on('request',r=>{if(![local.root,'data:','blob:'].some(prefix=>r.url().startsWith(prefix))) outsiders.push(r.url().slice(0,180))})
 page.setDefaultTimeout(240000)
 console.log('Opening',url,now())
 await page.goto(local.root+'?still&'+url,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.ready)
 await page.context().setOffline(true)
 const data=await page.evaluate(init)
 console.log('Ready',now(),data)
 return data
}
function init(){
 const c=window.check, {p,settings:s,frame,keys,renderer:r,move}=c
 const gl=r.getContext(),cv=r.domElement
 const originalKeys=new Set()
 const key=x=>x.length===1?(/\d/.test(x)?'Digit':'Key')+x.toUpperCase():x
 function event(x,on){
  const k=key(x), type=on?'keydown':'keyup'
  const e=new KeyboardEvent(type,{bubbles:true,cancelable:true,key:x==='Space'?' ':x.toLowerCase(),code:k,shiftKey:originalKeys.has('ShiftLeft')})
  if(on)originalKeys.add(k);else originalKeys.delete(k)
  document.body.dispatchEvent(e)
 }
 const tap=x=>{event(x,true);event(x,false)}
 function tick(n,dt=1/60,cb){for(let i=0;i<n;i++){if(cb)cb(i*dt,i); move(dt)}}
 const norm=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
 const ease=(a,b,t)=>{let u=norm((t-a)/(b-a));return u*u*(3-2*u)}
 const ramp=(a,b,t)=>{let u=norm((t-a)/(b-a));return u*u*u*(10-15*u+6*u*u)}
 const lerp=(a,b,t)=>a+(b-a)*t
 const rnd=x=>Math.round(x*1e4)/1e4
 const detail=q=>Object.fromEntries(Object.entries(q||{}).filter(([k,v])=>!['object','function','undefined'].includes(typeof v)).map(([k,v])=>[k,typeof v==='number'?rnd(v):v]))
 const state=()=>[p.mode,p.deck?.name||'',...[p.x,p.y,p.z,p.yaw,p.pitch,p.roll,p.v,p.now,s.hour,s.fov].map(rnd),p.pastime?.name||'',document.querySelector('#liftlabel')?.textContent||'']
 function draw(t=p.now){
  s.scale='1';s.cycle=0
  frame(performance.now(),undefined,t)
 }
 function shot(quality=.94){
  const data=quality===0?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',quality)
  if(gl.isContextLost()||gl.getError())throw Error('GPU error')
  return {image:data.split(',')[1],size:[cv.width,cv.height],state:state()}
 }
 const hold=(x,on=true)=>on?keys.add(key(x)):keys.delete(key(x))
 const seek=(i,extra={})=>c.visit({...c.places[i],...extra})
 const pos=(o)=>Object.assign(p,o)
 const light=(hour,weather=0,fov=65)=>Object.assign(s,{cycle:0,hour,fov,weather,scale:'1',lamp:false})
 function recording(duration,rate=48000){
  const ctx=new OfflineAudioContext(2,Math.ceil(duration*rate),rate)
  // Pause at the start of every simulation step. All the game's sound
  // generators, filters and panning follow their native Web Audio clock.
  const resume=ctx.resume.bind(ctx), suspend=ctx.suspend.bind(ctx)
  ctx.resume=async()=>{};ctx.suspend=async()=>{}
  let result, t=0
  window.AudioContext=function(){return ctx}
  document.getElementById('audio').click()
  if(document.querySelector('#audio').getAttribute('aria-pressed')!=='true')throw Error('Audio off')
  async function march(instant) {
   if(instant-t<.002)return
   const wait=suspend(instant)
   if(!result)result=ctx.startRendering()
   else await resume()
   await wait;t=instant
  }
  async function sound(){
   if(result)await resume()
   else result=ctx.startRendering()
   const a=await result, l=a.getChannelData(0),r=a.getChannelData(1)
   const out=new Float32Array(l.length*2)
   for(let i=0;i<l.length;i++){out[2*i]=l[i];out[2*i+1]=r[i]}
   const bytes=new Uint8Array(out.buffer)
   let text=''
   for(let i=0;i<bytes.length;i+=12288)text+=btoa(String.fromCharCode(...bytes.subarray(i,i+12288)))
   return text
  }
  return {ctx,march,sound}
 }
 Object.assign(window,{c,p,s,r,keys,move,tick,tap,event,hold,seek,draw,shot,norm,ramp,ease,lerp,state,detail,pos,light,recording})
 s.scale='1';s.cycle=0
 const deb=gl.getExtension('WEBGL_debug_renderer_info')
 return [state(),gl.getParameter(deb.UNMASKED_RENDERER_WEBGL),navigator.onLine]
}
async function snap(label,fn,quality=.94){
 const at=performance.now()
 if(fn)await page.evaluate(fn)
 const {image,size,state}=await page.evaluate(q=>{draw();return shot(q)},quality)
 const img=Buffer.from(image,'base64')
 writeFileSync('work/'+label+(quality===0?'.png':'.jpg'),img)
 console.log(label,state.join(' '),Math.round(performance.now()-at)+'ms',Math.round(img.length/1024)+'K')
}
const size=(width,height=Math.round(width*9/16))=>page.setViewportSize({width,height})
const ev=async (fn,param)=>page.evaluate(fn,param)
const helper=()=>({get page(){return page},load,size,ev,snap,now,get errors(){return errors},get outsiders(){return outsiders},get local(){return local},build,hash})
async function job(file,...args){
 const mod=await import('./'+file+'.mjs?v='+Date.now())
 return mod.default(helper(),...args)
}
async function exec(line){
 if(!line||line.trim().startsWith('#'))return
 if(line==='quit')return true
 if(line.startsWith('job '))await job(...line.split(' ').slice(1))
 else if(line.startsWith('load '))await load(line.slice(5))
 else if(line.startsWith('run ')) console.log(await page.evaluate(line.slice(4)))
 else if(line.startsWith('size '))await size(+line.slice(5))
 else if(line.startsWith('snap '))await snap(line.slice(5))
 else if(line.startsWith('shot '))await snap(line.split(' ')[1],line.split(' ').slice(2).join(' '))
 else console.log('Unknown',line.slice(0,80))
 console.log('OK',now());return false
}
try{
 if(process.argv[2]==='job'){
   await job(...process.argv.slice(3))
 }else{
   if(process.argv[2])await load(process.argv[2])
   const rl=createInterface({input:process.stdin,terminal:false})
   for await(const line of rl){
    try{if(await exec(line))break}catch(e){console.log('ERROR',e.stack?.slice(0,1290))}
   }
 }
}finally{await browser.close()}
