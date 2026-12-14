// Render positions in one solution of the actual live signal graph.
// Sample near the platform, piano, upper reading room and outside.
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
const browser = await chromium.launch(launchOptions())
const harp = fs.readFileSync('assets/harp.mp3').toString('base64')
const crowd = fs.readFileSync('assets/court.mp3').toString('base64')
try {
  const tab = await browser.newPage()
  const js = await build({
    stdin: {
      contents: `
   import {exchangeAcoustics} from './src/bell/acoustics.js'
   import {bell} from './src/bell/survey.js'
   import {yard} from './src/bell/yard/keeper.js'
   import {bank} from './src/bell/song/instruments.js'
   import {loudspeaker,heel} from './src/bell/walla.js'
   import {turnWheel} from './src/bell/pressure.js'
   window.boot=async(ctx,master,bursts)=>{
     ${instruments}
     const steps=ctx.createGain()
     const sound=exchangeAcoustics(ctx,master,steps,noise,oscillator)
     let [piano,crowd]=await Promise.all([bank(ctx),loudspeaker.loops])
     if(!piano||!crowd)throw Error('Could not decode audio')
     const p={mode:'walk',pitch:0,yaw:0}
     const persons=[0,1,2,3].map(k=>({x:-18.932+k,h:0,z:5,pace:1.361}))
     return {seconds:crowd.duration,visit:(x,h,z,t)=>{
       p.x=bell.x+x;p.y=bell.top+1.72+h;p.z=bell.z+z;p.yaw=t*.479
       p.now=t+4
       if(t===5)turnWheel(p.now)
       if(t===19)p.photoCount=1
       if(t>=24&&t<28){
         yard.active=true
         yard.update(p.now)
         if(t===24||t===24.2)yard.turn(t===24?6:9)
       }else yard.active=false
       for(let i=0;i<persons.length;i++){
         persons[i].z=2+(t*.99+i*1.01)%6
         heel(persons[i],t+i*5.31,4+i)
       }
       sound(p,t,0,1)
     }}
   }
  `,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    define: { harpData: JSON.stringify(harp), courtData: JSON.stringify(crowd) },
    bundle: true,
    write: false,
  })
  await tab.addScriptTag({ content: js.outputFiles[0].text })
  const result = await tab.evaluate(async () => {
    const sites = [
      [-18, 0, 5],
      [4.23, 0, -0.721],
      [-6.314, 0, -2.731],
      [21.2, 6.24, -2.413],
      [18.12, 0, -23.44],
      [18.643, 0, 21.111],
      [21.86, 6.24, 12.067],
      [125, 0, 109],
    ]
    const hz = 24000
    const ctx = new OfflineAudioContext(2, hz * sites.length * 4, hz),
      master = ctx.createGain()
    master.connect(ctx.destination)
    master.gain.value = 0.56
    const bursts = ctx.createBuffer(2, 6 * hz, hz)
    let seed = 10747
    for (let c = 0; c < 2; c++) {
      const a = bursts.getChannelData(c)
      for (let j = 0; j < a.length; j++) {
        seed = Math.imul(16807, seed) >>> 0
        a[j] = seed / 2147483648 - 1
      }
    }
    const scene = await boot(ctx, master, bursts)
    for (let i = 0; i < sites.length * 120; i++) {
      scene.visit(...sites[Math.floor(i / 120)], i / 30)
    }
    const rendered = await ctx.startRendering()
    const a = rendered.getChannelData(0),
      b = rendered.getChannelData(1)
    let peak = 0,
      acc = []
    for (let i = 0; i < sites.length; i++) {
      let e = 0,
        d = 0
      for (let k = i * 4 * hz; k < i * 4 * hz + 4 * hz; k++) {
        peak = Math.max(peak, Math.abs(a[k]), Math.abs(b[k]))
        if (k < i * 4 * hz + hz) continue
        e += a[k] * a[k] + b[k] * b[k]
        d += (a[k] - b[k]) ** 2
      }
      acc.push({ site: sites[i], level: Math.sqrt(e / (6 * hz)), width: Math.sqrt(d / (3 * hz)) })
    }
    return { peak, seconds: scene.seconds, acc }
  })
  console.log(result)
  assert(result.peak > 0.021 && result.peak < 0.876)
  assert(Math.abs(result.seconds - 23) < 0.07)
  for (let v of result.acc.slice(0, -1)) {
    assert(v.level > 0.00131 && v.level < 0.16)
    assert(v.width > 0.00004)
  }
  assert(result.acc.at(-1).level < 0.0001)
  console.log('Passed stereo mix and release.')
} finally {
  await browser.close()
}
