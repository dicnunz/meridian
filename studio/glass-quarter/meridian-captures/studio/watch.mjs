import {createRequire} from 'node:module'
import {resolve,basename} from 'node:path'
import {serve} from './stream.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../meridian2/package.json',import.meta.url))('playwright')
const files=process.argv.slice(2)
assert(files.length)
const root='work/media-audit.html'
writeFileSync(root,'<!doctype html><html><head><meta charset="utf-8"><title>Meridian playback QA</title><style>*{margin:0;background:#111}video{display:block;width:100vw;height:100vh;object-fit:contain}</style></head><body><video muted playsinline preload="auto"></video></body></html>')
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'})
const page=await browser.newPage({viewport:{width:480,height:270}})
const local=await serve(root,files)
const unexpected=[]
page.on('request',r=>{if(!r.url().startsWith(local.base))unexpected.push(r.url().slice(0,120))})
page.on('pageerror',e=>{unexpected.push('page error '+e.message)})
try{
  await page.goto(local.base)
  const results=[]
  for(const file of files){
   const label=basename(file).slice(0,-4)
   assert(existsSync(file))
   let result=await page.evaluate(async src=>{
    const v=document.querySelector('video')
    const read=(type)=>new Promise((ok,bad)=>{
      const timer=setTimeout(()=>bad(Error('timeout '+type+' '+v.readyState+' '+(v.error?.message||''))),22000)
      const reject=()=>{clearTimeout(timer);bad(Error(v.error?.message||type))}
      v.addEventListener('error',reject,{once:true})
      v.addEventListener(type,()=>{clearTimeout(timer);v.removeEventListener('error',reject);ok()},{once:true})
    })
    const frame=()=>new Promise((resolve,reject)=>{
      const tid=setTimeout(()=>reject(Error('frame wait')),15000)
      v.requestVideoFrameCallback((t,meta)=>{clearTimeout(tid);resolve([meta.mediaTime,meta.width,meta.height])})
    })
    const loaded=read('loadeddata')
    v.src=src;v.load()
    await loaded
    const level=v.videoWidth>1920?'34':'2A'
    const result={dimensions:[v.videoWidth,v.videoHeight],codec:v.canPlayType('video/mp4; codecs="avc1.6400'+level+', mp4a.40.2"'),duration:v.duration,seeks:[]}
    await v.play()
    const one=await frame(),two=await frame()
    v.pause();result.start=one[0];result.played=two[0]
    for(const frac of [.86,.17,.985,.50]){
      const target=v.duration*frac,ready=read('seeked')
      v.currentTime=target;await ready
      result.seeks.push([target,v.currentTime,v.readyState])
    }
    await v.play()
    result.restart=(await frame())[0]
    v.pause()
    result.decoded=[v.webkitDecodedFrameCount,v.webkitVideoDecodedByteCount,v.webkitAudioDecodedByteCount]
    return result
   },local.base+'clip'+files.indexOf(file)+'.mp4')
   console.log(label,JSON.stringify(result))
   assert(result.codec && result.played>result.start && result.duration>0)
   assert(Math.abs(result.restart-result.duration*.50)<.22)
   assert(result.dimensions[0]>=1080&&result.dimensions[1]>=1080)
   assert(result.decoded.every(n=>Number.isFinite(n)&&n>0),'Empty decoded audio or video')
   assert(result.seeks.every(([to,at,ready])=>Math.abs(to-at)<.033&&ready>1))
   assert(!unexpected.length,'External request or page error')
   await page.screenshot({path:'work/seek-'+label+'.jpg',quality:92})
   writeFileSync('proof/browser-'+label+'.json',JSON.stringify({...result,version:browser.version(),file,externalRequests:unexpected.length},null,2))
   results.push(label)
  }
  console.log('Browser verified',results.length,'via local files')
}finally{await browser.close();local.close()}
