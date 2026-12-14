// Render a complete ascent, pause, descent and exit with the same Web Audio
// voices used by the game. Schedule short groups of frames per audio context
// so the check does not depend on real time or availability of speakers.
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
assert(instruments.includes('function noise('))
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const output = await build({
    stdin: {
      contents: `
     import {balloonAudio} from './src/capstan.js'
     import {startBalloon,liftFlight,winch,balloonPin} from './src/winch.js'
     import {setHeightMap} from './src/land.js'
     window.schedule=(ctx,master,bursts)=>{
       ${instruments}
       return balloonAudio(ctx,master,noise,oscillator)
     }
     window.motion=()=>{
       setHeightMap(new Uint8Array(4*2048*2048))
       let p={...balloonPin,mode:'walk',storm:.14}
       startBalloon(p)
       return frame=>{
         if(frame===74*60)winch(p)
         if(frame===171*60)p.aerostat=null
         if(frame===88*60)p.storm=1
         if(frame===143*60)p.storm=.3
         if(p.aerostat){
           const walk=frame>65*60&&frame<69*60?1:0
           liftFlight(p,1/60,0,walk,0)
         }
         return p
       }
     }`,
      resolveDir: process.cwd(),
      loader: 'js',
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: output.outputFiles[0].text })
  const results = await page.evaluate(async () => {
    const hz = 24000,
      block = 20
    const motion = window.motion()
    let stats = [],
      peak = 0,
      energy = 0,
      seed = 8037
    for (let start = 0; start < 180; start += block) {
      const ctx = new OfflineAudioContext(2, block * hz, hz)
      const master = ctx.createGain()
      master.gain.value = 0.56
      master.connect(ctx.destination)
      const bursts = ctx.createBuffer(2, 6 * hz, hz)
      for (let c = 0; c < 2; c++) {
        const data = bursts.getChannelData(c)
        for (let i = 0; i < data.length; i++) {
          seed = Math.imul(seed, 16807) >>> 0
          data[i] = seed / 2147483648 - 1
        }
      }
      const sound = window.schedule(ctx, master, bursts)
      let altitude = []
      for (let i = 0; i < 60 * block; i++) {
        const p = motion(i + start * 60)
        sound(p, i / 60)
        if (i % 60 === 30) altitude.push(p.aerostat?.pose?.height)
      }
      const rendered = await ctx.startRendering()
      const left = rendered.getChannelData(0),
        right = rendered.getChannelData(1)
      for (let j = 0; j < block; j++) {
        let l = 0,
          r = 0,
          width = 0
        for (let k = j * hz; k < (j + 1) * hz; k++) {
          let a = left[k],
            b = right[k]
          peak = Math.max(peak, Math.abs(a), Math.abs(b))
          l += a * a
          r += b * b
          width += (a - b) ** 2
        }
        energy += l + r
        const rms = Math.sqrt((0.5 * (l + r)) / hz)
        stats.push({ s: j + start, y: altitude[j], rms, width: Math.sqrt(width / hz) })
      }
    }
    return { energy, peak, stats }
  })
  const { energy, peak, stats } = results
  const avg = (begin, end) => stats.slice(begin, end).reduce((v, m) => v + m.rms, 0) / (end - begin)
  const first = avg(1, 5),
    cruise = avg(43, 52),
    top = avg(71, 74)
  const gust = avg(103, 109),
    landing = avg(149, 154),
    off = avg(174, 180)
  console.log({ seconds: stats.length, peak, first, cruise, top, gust, landing, off })
  assert(Number.isFinite(energy) && peak < 0.76 && peak > 0.009)
  assert(first > cruise && gust > cruise && top > 0.00017)
  assert(landing > 0.002 && off < 0.00001)
  assert(stats[72].y > 600 && stats[92].y < 540 && stats[161].y === 0)
  assert(stats.filter((q) => q.width > 0.0001).length > 120)
  console.log('Full-range stereo render passed')
} finally {
  await browser.close()
}
