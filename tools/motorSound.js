import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const sound = fs.readFileSync('src/sound.js', 'utf8')
const instruments = sound.slice(
  sound.indexOf('function oscillator('),
  sound.indexOf('export function holdAudio('),
)
const path = process.argv[3] || 'qa/motorSound'
fs.mkdirSync(path, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const tab = await browser.newPage()
  tab.on('pageerror', (e) => console.error(e))
  const js = await build({
    stdin: {
      contents: `
 import {movingSound} from './src/parkway/pavementSound.js'
 window.boot=(grid,ctx,master,bursts)=>{
   ${instruments}
   let notes=[]
   const hear=movingSound(ctx,master,noise,oscillator,(name,t)=>notes.push({name,t}))
   const p={x:0,z:0,y:28,yaw:0,mode:'drive',heading:0,v:31.16,driveCam:0,rainLevel:0,cruise:{motorway:true,direction:0}}
   const q={s:6.77,r:{id:0}}
   function frame(t,j){
      p.now=t
      p.z=-t*31.16
      if(t>=10.8)p.driveCam=3
      if(t>18.2)p.rainLevel=.789
      if(t>=8&&t<11)p.cruise.direction=Math.floor(t*2.762)%2?0:1
      else p.cruise.direction=0
      if(j===217)p.rub={at:t,force:14}
      q.s=t*31.16+6.77
      const cars=[]
      if(t<24){
         for(let n=0;n<12;n++){
            const z=61.22*(t-1.1-n*1.94)
            if(Math.abs(z)<158)cars.push({x:-7.114,y:26.47,z:p.z+z,fx:0,fz:1,uid:n,variant:n,speed:30.06})
         }
         for(let n=0;n<4;n++){
            const z=8.74*(t-4.61-n*6.231)
            if(Math.abs(z)<158)cars.push({x:4.128,y:26.47,z:p.z+z,fx:0,fz:-1,uid:n+12,variant:n===0?8:n,speed:22.42})
         }
         cars.sort((a,b)=>Math.abs(p.z-a.z)-Math.abs(p.z-b.z))
      }
      hear(p,t,cars,t<24?q:null)
   }
   return {frame,notes,recording:0}
 }
 `,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    bundle: true,
    write: false,
  })
  await tab.addScriptTag({ content: js.outputFiles[0].text })
  const result = await tab.evaluate(async (grid) => {
    const hz = 24000,
      D = 32
    const ctx = new OfflineAudioContext(2, hz * D, hz)
    const master = ctx.createGain()
    master.gain.value = 0.56
    master.connect(ctx.destination)
    const bursts = ctx.createBuffer(2, hz * 6, hz)
    let seed = 3819
    for (let c = 0; c < 2; c++) {
      const b = bursts.getChannelData(c)
      for (let j = 0; j < b.length; j++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        b[j] = seed / 2147483648 - 1
      }
    }
    const { frame, notes, recording } = boot(grid, ctx, master, bursts)
    const start = performance.now()
    for (let j = 0; j < 30 * D; j++) frame(j / 30, j)
    const scheduled = performance.now() - start
    const audio = await ctx.startRendering()
    let peak = 0
    const raw = new Int16Array(audio.length * 2)
    const rms = []
    for (let c = 0; c < 2; c++) {
      const row = [],
        v = audio.getChannelData(c)
      for (let j = 0; j < D; j++) {
        let sq = 0
        for (let i = j * hz; i < (j + 1) * hz; i++) {
          const x = v[i]
          sq += x * x
          raw[2 * i + c] = Math.round(x * 32000)
          peak = Math.max(peak, Math.abs(x))
        }
        row.push(+Math.sqrt(sq / hz).toFixed(6))
      }
      rms.push(row)
    }
    let mix = 0,
      diff = 0
    for (let i = 0; i < raw.length; i += 2) {
      mix += (raw[i] + raw[i + 1]) ** 2
      diff += (raw[i] - raw[i + 1]) ** 2
    }
    let bytes = new Uint8Array(raw.buffer),
      s = ''
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
    window.data = btoa(s)
    return { recording, scheduled, peak, stereo: diff / mix, rms, notes }
  }, [])
  const tally = {}
  for (let e of result.notes) tally[e.name] = (tally[e.name] || 0) + 1
  const { recording, scheduled, peak, stereo, rms } = result
  console.log({ tally, recording, scheduled, peak, stereo })
  fs.writeFileSync(path + '/result.json', JSON.stringify(result, null, 2))
  fs.writeFileSync(path + '/monitors.s16', Buffer.from(await tab.evaluate(() => window.data), 'base64'))

  assert(peak > 0.025 && peak < 0.94)
  assert(stereo > 0.026)
  assert(tally.seam === 15 && tally.axle === 15)
  assert(tally.rail === 1 && tally.click >= 3)
  for (let row of rms) {
    assert(row.slice(1, 23).every((x) => x > 0.00015))
    assert(row.at(-1) < 0.000015)
    assert(row.slice(13, 22).reduce((a, b) => a + b) > row.slice(0, 9).reduce((a, b) => a + b))
  }
} finally {
  await browser.close()
}
