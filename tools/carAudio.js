import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { surveyImage } from './encode.js'
import { setHeightMap } from '../src/land.js'
import { ridge } from '../src/borough/grade.js'

const sound = fs.readFileSync('src/sound.js', 'utf8')
const instruments = sound.slice(
  sound.indexOf('function oscillator('),
  sound.indexOf('export function holdAudio('),
)
const path = process.argv[3] || 'qa/carAudio'
fs.mkdirSync(path, { recursive: true })
setHeightMap(surveyImage().rgba)
const browser = await chromium.launch(launchOptions())
try {
  const tab = await browser.newPage()
  tab.on('pageerror', (e) => console.error(e))
  const js = await build({
    stdin: {
      contents: `
 import {lakesideAudio} from './src/borough/lakeside/soundscape.js'
 import {recordCar,keepVoices} from './src/borough/lakeside/resonance.js'
 import {tramAt,schedule} from './src/borough/line.js'
 import {setGrade} from './src/borough/grade.js'
 import {platformLanding} from './src/borough/lakeside/conductor.js'
 import {carPose,worldFromCar} from './src/borough/lakeside/carriage.js'
 import {bell} from './src/bell/survey.js'
 window.boot=(grid,ctx,master,bursts)=>{
    ${instruments}
    setGrade(new Float32Array(grid))
    const start=performance.now()
    const bank=recordCar()
    const recording=performance.now()-start
    keepVoices(bank)
    const notes=[]
    const hear=lakesideAudio(ctx,master,noise,oscillator,n=>notes.push(n))
    let p={streetcar:null,now:0,yaw:0}
    let q={x:0,z:1.4,id:0,stride:0,seat:-1}
    const point=platformLanding(schedule.legs[0].begin)
    const fly=schedule.legs[5].leave+16.17
    const stop=carPose(tramAt(fly))
    const beside=worldFromCar(stop,-4.78,1.8,0)
    const bridge=schedule.legs[3].start
    function frame(time,j){
       const isWet=time>=49&&time<61
       const aboard=time>=5&&time<77
       p.now=time-3
       if(time>=49)p.now=schedule.legs[1].leave+7+time-49
       if(time>=61)p.now=bridge+time-61
       if(time>=77)p.now=fly+time-82
       const e=tramAt(p.now)
       const f=carPose(e)
       if(j===5*30)p.lineChime={at:p.now,id:0,kind:'step'}
       if(j===21*30)p.lineChime={at:p.now,id:0,kind:'pull'}
       p.streetcar=aboard?q:null
       p.sheltered=aboard
       p.rainLevel=isWet?.866:0
       p.storm=isWet?.8:0
       q.transfer=time>=5&&time<6.3?{time:time-5,duration:1.3,side:1}:null
       q.x=q.transfer?-2.214+2.214*(time-5)/1.3:0
       q.pace=time>6.3&&time<8.54?1:0
       q.stride+=.135*q.pace
       q.view=isWet?1:0
       q.z=time<8.54?4.296-q.stride*.345:1.1
       q.seat=time>=8.54?16:-1
       if(q.seat>=0)q.x=.82
       p.yaw=time<5?-1.571:time>=77?stop.heading-1.571:f.heading+(isWet?0:1.271)
       const eye=isWet?worldFromCar(f,.032,2.49,5.611):worldFromCar(f,q.x,q.seat>=0?2.08:2.49,q.z)
       Object.assign(p,time<5?point:time<77?eye:time<88?beside:{x:0,y:0,z:0})
       hear(p,time,isWet?3:0,p)
    }
    return {frame,notes,recording}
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
      D = 92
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
  }, Array.from(ridge()))
  const tally = {}
  for (let e of result.notes) tally[e.name] = (tally[e.name] || 0) + 1
  const { recording, scheduled, peak, stereo, rms } = result
  console.log({ tally, recording, scheduled, peak, stereo })
  fs.writeFileSync(path + '/result.json', JSON.stringify(result, null, 2))
  fs.writeFileSync(path + '/monitors.s16', Buffer.from(await tab.evaluate(() => window.data), 'base64'))
  assert(peak > 0.075 && peak < 0.932)
  assert(stereo > 0.012)
  assert(tally.gong === 4 && tally.call === 2 && tally.bar === 12)
  assert(tally.whistle === 1 && tally.join > 55 && tally.wipe >= 14)
  assert(tally.sole >= 78)
  assert(
    rms.every(
      (row) => row.slice(11, 86).every((x) => x > 0.00055) && row.slice(90).every((x) => x < 0.000003),
    ),
  )
  const [l, r] = rms
  assert((l[80] - r[80]) * (l[84] - r[84]) < 0)
} finally {
  await browser.close()
}
