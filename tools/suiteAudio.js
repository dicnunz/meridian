// Render the live stereo graph in deterministic time, including the
// stylus, passage to another part of the loft, water and kettle.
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
const path = process.argv[3] || 'qa/roomMusic'
fs.mkdirSync(path, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const tab = await browser.newPage()
  const js = await build({
    stdin: {
      contents: `
import {roomTone} from './src/borough/suites/roomTone.js'
import {press,sleeve} from './src/borough/suites/records.js'
import {household,elapse} from './src/borough/suites/home.js'
window.boot=async(ctx,master,bursts)=>{
   ${instruments}
   const data=await press(ctx)
   if(!data)throw Error('no record')
   const hear=roomTone(ctx,master,noise,oscillator,()=>{},data)
   let s=household()
   const p={deck:{x:0,z:0,top:0,c:1,s:0,yaw:0,suite:true},x:3,y:1.72,z:-9,yaw:1.571,suiteLife:s}
   return {
      length:data.duration,counts:[sleeve(0).events.length,sleeve(1).events.length],
      step(t,n){
        if(n===1){s.play=true;s.change++}
        if(n===330){s.album=1;s.change++}
        if(n===234){p.x=-2;p.z=-2;p.y=1.725;p.yaw=.4}
        if(n===325){p.x=3;p.z=-9;p.y=1.725;p.yaw=1.571}
        if(n===660){s.play=false;s.change++;p.x=-3;p.z=-9.9;p.yaw=0}
        if(n===697)s.kitchen=true
        if(n===769){s.kettle=true;s.kitchen=false}
        if(n===988){s.shade=true;p.z=-2}
        if(n===1080)p.suiteLife=null
        elapse(s,t)
        hear(p,t)
      }
   }
}
`,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    define: { vinylData: JSON.stringify(fs.readFileSync('assets/turntable.mp3').toString('base64')) },
    bundle: true,
    write: false,
  })
  await tab.addScriptTag({ content: js.outputFiles[0].text })
  const result = await tab.evaluate(async () => {
    const hz = 24000
    const ctx = new OfflineAudioContext(2, 38 * hz, hz)
    const master = ctx.createGain()
    master.gain.value = 0.56
    master.connect(ctx.destination)
    const bursts = ctx.createBuffer(2, hz * 6, hz)
    for (let c = 0; c < 2; c++) {
      let a = bursts.getChannelData(c),
        seed = 381 + c * 991
      for (let i = 0; i < a.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0
        a[i] = seed / 2147483648 - 1
      }
    }
    const { length, counts, step } = await boot(ctx, master, bursts)
    for (let i = 0; i < 1140; i++) step(i / 30, i)
    const mixed = await ctx.startRendering()
    const raw = new Int16Array(mixed.length * 2)
    let peak = 0
    const rms = []
    for (let c = 0; c < 2; c++) {
      let channel = mixed.getChannelData(c)
      const row = []
      for (let j = 0; j < 38; j++) {
        let sq = 0
        for (let i = j * hz; i < (j + 1) * hz; i++) {
          const v = channel[i]
          peak = Math.max(peak, Math.abs(v))
          sq += v * v
          raw[2 * i + c] = Math.round(v * 31900)
        }
        row.push(+Math.sqrt(sq / hz).toFixed(5))
      }
      rms.push(row)
    }
    const bytes = new Uint8Array(raw.buffer)
    let data = ''
    for (let i = 0; i < bytes.length; i += 32768)
      data += String.fromCharCode(...bytes.subarray(i, i + 32768))
    window.recording = btoa(data)
    return { peak, rms, length, counts }
  })
  console.log(result)
  fs.writeFileSync(path + '/result.json', JSON.stringify(result, null, 2))
  fs.writeFileSync(path + '/monitors.s16', Buffer.from(await tab.evaluate(() => recording), 'base64'))
  assert.ok(result.length > 51.95)
  assert.ok(result.peak > 0.05 && result.peak < 0.94)
  assert.ok(result.counts.every((v) => v > 700))
  for (let r of result.rms) {
    for (let i of [1, 4, 6, 7, 12, 14, 16, 18, 20, 23, 28, 31, 33])
      assert.ok(r[i] > 0.00073, 'No signal ' + i + ' ' + r[i])
    assert.ok(r[37] < 0.00005, 'did not stop')
  }
} finally {
  await browser.close()
}
