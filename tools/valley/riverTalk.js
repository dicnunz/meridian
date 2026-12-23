import {build} from 'esbuild'
import {launchOptions} from '../chromium.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const common={bundle:true,write:false,minify:true,target:'es2020'}
const worker=(await build({...common,entryPoints:['src/valley/audio/make.js']})).outputFiles[0].text
const {outputFiles}=await build({...common,banner:{js:'const OUTDOOR_SOURCE='+JSON.stringify(worker)+';'},
 stdin:{resolveDir:process.cwd(),contents:`
 import {waterEar} from './src/valley/audio/shore.js'
 import {aviaryEar} from './src/valley/audio/canopy.js'
 import {stock} from './src/valley/audio/stock.js'
 import {fleetNear} from './src/valley/keel/traffic.js'
 window.river=async({rate,workers})=>{
   if(!workers){
     window.Worker=undefined
     window.requestIdleCallback=f=>setTimeout(f,1)
   }
   const ctx=new OfflineAudioContext(2,Math.round(rate*33),rate)
   const start=performance.now(),kit=await stock(ctx),ready=performance.now()
   const marks=[]
   const paint=waterEar(ctx,ctx.destination,kit,a=>marks.push(a))
   const lark=aviaryEar(ctx,ctx.destination,kit,a=>marks.push(a))
   // A resident watches the tide, turns, then takes a launch near the
   // sloop, makes a hard contact, shuts down and leaves the water.
   const climate={water:.763,bank:.997,quay:1,open:1,grass:.784}
   const p={mode:'walk',x:24.1,z:-25861.24,y:4.621,yaw:.174,storm:0}
   const step=1/40
   for(let k=0;k<22/step;k++){
      const t=k*step,time=23+t
      if(k===120)p.yaw+=Math.PI
      if(k===240){p.yaw-=Math.PI;p.mode='boat';p.boat={};p.y=1.71;climate.bank=0;climate.quay=0}
      if(t>=6&&t<16){
        fleetNear(74,-25971,time,241,o=>{
          if(o.id!==0)return
          p.x=o.x+o.dz*10
          p.z=o.z-o.dx*10
          p.yaw=o.heading-Math.PI/2
        })
        if(k===420)p.boat.fender={x:p.x+1.7,z:p.z,t:time,speed:13.7,side:1}
      }
      if(k===87)p.flightNoise={x:p.x-1,y:p.y,z:p.z+1.6,key:31,type:0,at:time}
      if(t>=16){p.y=219;climate.grass=0}
      lark(t,time,p,p,climate,t<8?1:0,t>=16)
      paint(t,time,p,p,climate)
   }
   paint(22,45,null)
   lark(22,45,null)
   // Hear insects under trees, away from the open water. Move the
   // listener back to the planted quay after the boat has gone.
   for(let i=0;i<7*40;i++){
     const t=22+i/40
     const post={x:24.34,y:4.72,z:-25861.677,yaw:.43,mode:'walk'}
     lark(t,t+23,post,post,{water:.62,grass:.61,open:1},0,false)
   }
   lark(29,52,null)
   const out=await ctx.startRendering()
   const readings=[[0,2.8],[3.2,5.91],[6.5,9],[10.5,11.54],[13.94,15.86],[22,29],[31,33]].map(([a,b])=>{
     let energy=0,peak=0,diff=0,count=0
     for(let i=0;i<=1;i++){
        const x=out.getChannelData(i)
        for(let j=Math.floor(a*rate);j<Math.floor(b*rate);j++){
          energy+=x[j]*x[j]
          peak=Math.max(peak,Math.abs(x[j]))
          if(j)diff=Math.max(diff,Math.abs(x[j]-x[j-1]))
          count++
        }
     }
     return {rms:Math.sqrt(energy/count),peak,diff}
   })
   const times={}
   for(const e of marks) times[e.type]=(times[e.type]||0)+1
   return {readings,times,mix:performance.now()-ready,prep:ready-start}
 }
 `}})
const browser=await chromium.launch(launchOptions(['--disable-gpu']))
try{
 for(let [rate,workers] of [[48000,true],[32000,false],[96000,true]]){
  const page=await browser.newPage()
  let spawned=0
  page.on('worker',()=>spawned++)
  page.on('pageerror',e=>console.error(e))
  await page.addScriptTag({content:outputFiles[0].text})
  const {readings:m,times,mix,prep}=await page.evaluate(o=>river(o),{rate,workers})
  console.log({rate,spawned,times,rms:m.map(v=>v.rms.toFixed(5)),peak:m.map(v=>v.peak.toFixed(4)),mix,prep})
  assert.equal(spawned,+workers)
  assert.equal(times.bumper,1)
  assert.equal(times.wing,1)
  assert(times.song>=1&&times.gull>=1&&times.insect>=1)
  assert(times.bow>0&&times.swash>0&&times.tackle>0)
  assert(m.at(-1).peak===0)
  assert(m.slice(0,5).every(v=>v.rms>.0014&&v.peak<.882&&v.diff<.34))
  // The nocturnal window contains a short phrase with a long pause.
  assert(m[5].peak>.007&&m[5].peak<.071&&m[5].rms>.0003&&m[5].rms<m[0].rms*.25)
  assert(m[3].peak>m[2].peak)
  await page.close()
 }
}finally{await browser.close()}
