// End-to-end playback of the exported file on the local loopback server.
import {createRequire} from 'node:module'
import {serve} from './stream.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../meridian2/package.json',import.meta.url))('playwright')
const r=JSON.parse(readFileSync('proof/reel-review.json'))
const file='Clips/'+r.name
assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),r.sha256)
const root='work/run-through.html'
writeFileSync(root,'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Meridian</title><style>html,body{background:black;margin:0}video{width:100%;height:100vh;display:block}</style></head><body><video muted playsinline preload="auto"></video></body></html>')
const server=await serve(root,[file])
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'})
try{
 const bad=[]
 const page=await browser.newPage({viewport:{width:880,height:495}})
 page.on('pageerror',e=>bad.push(String(e)))
 page.on('request',req=>{if(!req.url().startsWith(server.base))bad.push('Non-local URL')})
 await page.goto(server.base)
 const report=await page.evaluate(async url=>{
   const v=document.querySelector('video')
   const issues=[]
   const log=[]
   let t0=performance.now()
   const watch=new Promise((resolve,reject)=>{
     const deadline=setTimeout(()=>reject(Error('No end event')),117000)
     v.addEventListener('ended',()=>{clearTimeout(deadline);resolve()},{once:true})
     v.addEventListener('error',()=>reject(Error(v.error?.message||'Video error')),{once:true})
   })
   for(const event of ['error','stalled','waiting','pause','playing','canplay','loadstart','ended']){
     v.addEventListener(event,()=>{
       if(v.currentTime>0&&v.currentTime<v.duration && ['error','stalled','waiting','pause'].includes(event))issues.push([event,v.currentTime])
       log.push([event,v.currentTime])
     })
   }
   let last=-1,gap=0,seen=0
   const audit=(now,frame)=>{
      if(last>frame.mediaTime)issues.push(['time regression',frame.mediaTime])
      if(last>=0)gap=Math.max(gap,frame.mediaTime-last)
      last=frame.mediaTime
      seen++
      if(!v.ended)v.requestVideoFrameCallback(audit)
   }
   v.requestVideoFrameCallback(audit)
   v.src=url
   v.load()
   await v.play()
   t0=performance.now()
   await watch
   const q=v.getVideoPlaybackQuality()
   return {seconds:v.duration,dimensions:[v.videoWidth,v.videoHeight],time:v.currentTime,wall:(performance.now()-t0)/1000,
    decoded:v.webkitDecodedFrameCount,audioBytes:v.webkitAudioDecodedByteCount,seen,last,gap,
    corrupted:q.corruptedVideoFrames,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,ended:v.ended,range:[v.played.start(0),v.played.end(0)],log,issues}
 },server.base+'clip0.mp4')
 console.log(JSON.stringify(report))
 assert(!bad.length)
 assert(report.ended&&report.time===60&&report.seconds===60&&report.decoded>=3599&&report.audioBytes>0)
 assert(report.range[0]<.01&&report.range[1]>59.95&&report.corrupted===0&&report.last>59.6)
 assert.deepEqual(report.dimensions,[1920,1080])
 writeFileSync('proof/screening.json',JSON.stringify({...report,sha256:r.sha256,browser:browser.version()},null,2))
} finally{await browser.close();server.close()}
