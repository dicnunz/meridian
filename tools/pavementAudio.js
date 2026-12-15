import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const crowd = fs.readFileSync('assets/court.mp3').toString('base64')
const js = await build({
  stdin: {
    contents: `
  import { streetVoices,hear,clearHearing } from './src/borough/footways/ears.js'
  import { loudspeaker } from './src/bell/walla.js'
  import { bell } from './src/bell/survey.js'
  window.sidewalk=async (ctx,bus)=>{
    const f=streetVoices(ctx,bus)
    if(!await loudspeaker.loops)throw Error('No voices')
    const p={x:bell.x-296,y:bell.top+1.72,z:bell.z+35,yaw:0,mode:'walk'}
    const q=Array.from({length:24},(_,i)=>({actor:499+i,base:bell.top}))
    let hits=0,loudest=0
    const steps=[]
    for(let i=0;i<30*30;i++){
       const t=i/30
       p.now=t*1.02
       p.mode=t>=12&&t<18?'drive':'walk'
       clearHearing()
       if(t<18){
         for(let k=0;k<4;k++){
           const x=-296+(t>=6&&t<12?1:-1)*(.974+k*.641)
           hear(q[k],p.now+53*k,x,33.91+1.508*Math.sin(t*1.32+k),1.42,k,k<2,k===3)
         }
       }else if(t<24){
          for(let k=0;k<24;k++){
             hear(q[k],p.now+5.41*k,-296+(k%4-1.5)*.831,33.13+Math.floor(k/4)*.81,1.542,k,true,k===5)
          }
       }
       const n=f(p,t,t>=18?3:0)||0
       hits+=n
       loudest=Math.max(n,loudest)
       if((i+1)%180===0){steps.push(hits);hits=0}
    }
    return {steps,loudest}
  }
`,
    resolveDir: process.cwd(),
  },
  define: { courtData: JSON.stringify(crowd) },
  bundle: true,
  write: false,
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: js.outputFiles[0].text })
  const res = await page.evaluate(async () => {
    const hz = 32000
    const ctx = new OfflineAudioContext(2, 30 * hz, hz)
    const log = await sidewalk(ctx, ctx.destination)
    const wave = await ctx.startRendering()
    const a = wave.getChannelData(0),
      b = wave.getChannelData(1)
    let peak = 0
    const sites = []
    for (let i = 0; i < 5; i++) {
      let l = 0,
        r = 0,
        w = 0
      for (let j = hz * i * 6; j < hz * (i + 1) * 6; j++) {
        peak = Math.max(peak, Math.abs(a[j]), Math.abs(b[j]))
        if (j < hz * (i * 6 + 1)) continue
        l += a[j] * a[j]
        r += b[j] * b[j]
        w += (a[j] - b[j]) ** 2
      }
      const rms = (u) => Math.sqrt(u / (hz * 5))
      sites.push({ left: rms(l), right: rms(r), stereo: rms(w) })
    }
    return { ...log, peak, sites }
  })
  console.log(res)
  const [left, right, car, market, distant] = res.sites
  assert(left.left > left.right * 1.39)
  assert(right.right > right.left * 1.39)
  assert(car.left < left.left * 0.4)
  assert(market.stereo > 0.001)
  assert(distant.left < 0.00002 && distant.right < 0.00002)
  assert(res.peak < 0.791 && res.peak > 0.027 && res.loudest <= 8)
  assert(res.steps[4] === 0 && res.steps[3] > 167)
} finally {
  await browser.close()
}
