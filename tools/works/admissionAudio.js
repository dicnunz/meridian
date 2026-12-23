// Run the real soundstage at the gauge bank. Check that the mechanical
// contacts run out as steam decays, remain silent and restart without
// replaying missed beats. Inspect audio energy at the delivery outlet.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {launchOptions} from '../chromium.js'
import assert from 'node:assert/strict'
const {outputFiles}=await build({bundle:true,write:false,stdin:{resolveDir:process.cwd(),contents:`
import {acoustics} from './src/works/acoustics.js'
import {admissions} from './src/works/admission.js'
import {shoreline} from './src/works/bounds.js'
import {snapshots} from './src/works/resonance.js'
window.run=async (rate)=>{
 const ctx=new OfflineAudioContext(2,rate*27,rate)
 const master=ctx.createGain(),steps=ctx.createGain()
 master.connect(ctx.destination)
 const render=await acoustics(ctx,master,steps,snapshots(rate))
 const ear={x:shoreline.x+1.764,y:shoreline.y+1.533,z:shoreline.z+18.097}
 const hits=[]
 for(let n=0;n<27*45;n++){
    const t=n/45
    if(n===180||n===675)admissions[3].set(t)
    const count=render(t,t,ear,0)
    if(n%45===0)hits.push(count.slice())
 }
 const buf=await ctx.startRendering()
 const waves=[0,1].map(ch=>{
   const a=buf.getChannelData(ch)
   return [[.9,3.87],[4,5.29],[8,9],[11.78,14.98],[15,16.33],[19.3,20.7],[21.7,26.3]].map(([s,t])=>{
      let rms=0,peak=0,derivative=0
      const first=Math.floor(s*rate),last=Math.floor(t*rate)
      for(let i=first;i<last;i++){
         rms+=a[i]*a[i]
         peak=Math.max(peak,Math.abs(a[i]))
         derivative=Math.max(derivative,Math.abs(a[i]-a[i-1]))
      }
      return {db:10*Math.log10(rms/(last-first)),peak,derivative}
   })
 })
 return {hits,waves}
}
`}})
const browser=await chromium.launch(launchOptions())
try{
  for(let rate of [44100,48000]){
    const page=await browser.newPage()
    await page.addScriptTag({content:outputFiles[0].text})
    const {hits,waves}=await page.evaluate(rate=>window.run(rate),rate)
    console.log({rate,hits:hits.map(a=>a[3]),db:waves.map(k=>k.map(w=>w.db.toFixed(2))),peak:Math.max(...waves.flat().map(w=>w.peak))})
    assert(hits[4][3]>0&&hits[11][3]>hits[4][3]&&hits[15][3]===hits[11][3]&&hits[26][3]>hits[15][3])
    assert(hits[15][0]>hits[11][0]&&hits.every(m=>m[2]===0))
    assert(waves.flat().every(w=>w.peak<.74&&w.derivative<.228&&Number.isFinite(w.db)))
    for(const w of waves)assert(Math.min(w[0].db,w[6].db)>w[3].db+3.)
    await page.close()
  }
}finally{await browser.close()}
