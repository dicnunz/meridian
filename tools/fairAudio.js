// Render with Chromium's own Web Audio implementation. The three
// instruments share the same mixer, gain stages and filters as play.
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { launchOptions } from './chromium.js'
const data = fs.readFileSync('src/sound.js', 'utf8')
const audio = data.slice(data.indexOf('function oscillator('), data.indexOf('export function holdAudio('))
assert(audio.includes('function noise('))
const browser = await chromium.launch(launchOptions())
try {
  const source = await build({
    stdin: {
      contents: `
   import {opticalSounds} from './src/borough/gardens/focalBell.js'
   import {regattaSound} from './src/borough/gardens/coachHorn.js'
   import {induction} from './src/borough/gardens/armature.js'
   import {boatRace,raceStep} from './src/borough/gardens/channel.js'
   window.fairAudio=(ctx,master,bursts)=>{
     ${audio}
     const cup=regattaSound(ctx,master,noise,oscillator)
     const shutter=opticalSounds(ctx,master,noise,oscillator)
     for(let [i,key] of ['switch','record','focus','tick','rare','shutter'].entries())shutter([[key,i]],48+i*1.34)
     let r=boatRace(0)
     const motor=induction(ctx,master,noise,oscillator)
     for(let frame=0;frame<49*40;frame++){
       const t=frame/40
       const q=r.fleet[0]
       r.noises=[]
       if(frame===0||frame===40||frame===80)r.noises.push('count')
       if(frame===120)r.noises.push('start')
       if(t>=3&&t<38){
          raceStep(r,.025,0,null,true)
          for(let e of r.events){
             if(e.type==='mark'&&!e.i)r.noises.push('mark')
             if(e.type==='finish'&&!e.i)r.noises.push('win')
             if(e.type==='touch')r.noises.push('knock')
          }
          r.events.length=0
       }
       cup(t<39?{gain:1,rig:r,pan:t>32?0:.79*Math.sin(t*.31)}:null,t)
       const base={pan:0,gain:.61,side:.5,lift:.35,angle:t,gust:1+.144*Math.cos(t*.573)}
       motor(t>=40&&t<42?{...base,i:2}:t>=42&&t<44?{...base,i:3}:t>=44&&t<46?{...base,i:0}:null,t)
     }
   }
   `,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    bundle: true,
    write: false,
  })
  const page = await browser.newPage()
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const log = await page.evaluate(async () => {
    const hz = 24000
    const ctx = new OfflineAudioContext(2, 58 * hz, hz)
    const master = ctx.createGain()
    master.gain.value = 0.61
    master.connect(ctx.destination)
    const bursts = ctx.createBuffer(2, 5 * hz, hz)
    let seed = 132
    for (let c = 0; c < 2; c++) {
      const x = bursts.getChannelData(c)
      for (let i = 0; i < x.length; i++) {
        seed = Math.imul(seed, 16807) >>> 0
        x[i] = seed / 2147483648 - 1
      }
    }
    window.fairAudio(ctx, master, bursts)
    const buffer = await ctx.startRendering()
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1)
    let peak = 0
    const secs = []
    for (let j = 0; j < 58; j++) {
      let l = 0,
        r = 0
      for (let k = j * hz; k < (j + 1) * hz; k++) {
        const a = left[k],
          b = right[k]
        peak = Math.max(peak, Math.abs(a), Math.abs(b))
        l += a * a
        r += b * b
      }
      secs.push({ l: Math.sqrt(l / hz), r: Math.sqrt(r / hz), rms: Math.sqrt(((l + r) * 0.5) / hz) })
    }
    return { peak, secs }
  })
  const { peak, secs } = log
  console.log(
    'peak',
    peak,
    'seconds',
    secs.map((m) => +m.rms.toFixed(5)),
  )
  assert(peak < 0.94 && peak > 0.027)
  for (let j = 1; j < 46; j++) if (j !== 39) assert(secs[j].rms > 0.00046, 'silent ' + j)
  assert(secs[5].r > secs[5].l * 1.5 && secs[15].l > secs[15].r * 1.5)
  assert(secs[47].rms < 0.000027)
  for (const t of [48, 49, 50, 52, 53, 54]) assert(secs[t].rms > 0.000106, 'silence ' + t)
  assert(secs[57].rms < 0.00001)
} finally {
  await browser.close()
}
