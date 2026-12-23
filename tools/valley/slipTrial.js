// Fast Chromium motion tests. Run these against the real height map
// without having to put the rest of the city into video memory.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { readFileSync } from 'node:fs'
import { surveyImage } from '../encode.js'
import assert from 'node:assert/strict'
import { walkTest } from './foot.js'
import { rim } from '../../src/works/pierWay.js'

const pier = -1.92
export const dock = [
  [4.61, 17.143],
  [4.633, -7.21],
  [11.879, -7.19],
]
for (let i = 0; i <= 8; i++) {
  const [x, h, z] = rim(i / 8)
  dock.push([x, z, h])
}
dock.push([60.29, 1, pier], [60.273, -11.49, pier], [59.229, -11.655, pier])
export async function eastGate(page, hz = [24, 30, 60, 90, 120, 144]) {
  const profiles = hz.flatMap((rate) =>
    [0, 1].flatMap((run) => [0, 1].flatMap((back) => [0, 1].map((order) => [1 / rate, run, back, order]))),
  )
  const rows = await walkTest(page, false, profiles, { dock })
  const good = rows.every((r) => r.ok)
  const count = rows.reduce((s, r) => s + r.frames, 0)
  const maxStep = Math.max(...rows.map((q) => q.change)),
    length = rows.reduce((s, r) => s + r.path, 0)
  const report = { runs: rows.length, good, count, length, maxStep }
  return { report, rows }
}

export async function usePier(page) {
  return page.evaluate(() => {
    const { p, keys, landAt, move, facing, piers } = check
    const rows = []
    for (const d of piers)
      for (const dt of [1 / 24, 1 / 30, 1 / 60, 1 / 120]) {
        const spot = (s, r) => [d.x + s * d.u - r * d.v, d.z + s * d.v + r * d.u]
        const entry = (s, r) => {
          keys.clear()
          landAt(...spot(s, r), d.yaw, 0)
        }
        const use = () => {
          const action = facing({ fov: 63 })
          action?.use()
          return action?.label
        }
        const run = (n) => {
          for (let j = 0; j < Math.round(n / dt); j++) move(dt)
        }
        entry(34, -19)
        const idle = facing({ fov: 63 })?.label
        entry(43, 0)
        const one = use(),
          cap = p.heading
        const initial = !!p.slip
        const two = use(),
          late = use()
        run(2.4)
        const home = p.mode === 'walk' && !p.wet && p.y > 2.726 && p.y < 2.8 && !p.slip
        const three = use(),
          z = p.z,
          x = p.x
        run(2.37)
        const boarded = p.mode === 'boat' && !p.slip && !p.wet
        keys.add('KeyW')
        run(7.49)
        const span = (p.x - x) * d.u + (p.z - z) * d.v
        const fast = p.v > 9
        keys.clear()
        keys.add('Space')
        run(3.19)
        keys.clear()
        const slow = Math.abs(p.v) < 0.1
        const ok =
          !late &&
          home &&
          initial &&
          one === 'Board skiff' &&
          two === 'Moor' &&
          three === one &&
          idle !== 'Board skiff' &&
          boarded &&
          fast &&
          slow &&
          span > 55
        rows.push({ ok, dt, cap, idle, initial, one, two, home, three, boarded, fast, span, slow })
      }
    return rows
  })
}
export async function test(audit = null, pad = false) {
  const content = `
   import {p,keys,landAt,blocked,move,mode,cruise} from './src/motion.js'
   import {ground,setHeightMap,floor,piers} from './src/land.js'
   import {facing} from './src/valley/passages.js'
   import {openWater} from './src/sailing.js'
   import {audio} from './src/sound.js'
   import {input,play,paused,nearby,settings,pollPad} from './src/valley/play.js'
   import {renderer,scene,camera,U} from './src/render.js'
   import {look} from './src/motion.js'
   import {analog} from './src/controller.js'
   import {physicalTraffic} from './src/motors/physical.js'
   window.ready=fetch('/chart').then(r=>r.arrayBuffer()).then(data=>{
     setHeightMap(new Uint8Array(data))
     function stand(s){p.now=s.time;landAt(...s.at,s.yaw,s.pitch)}
     window.check={p,keys,landAt,move,blocked,ground,floor,facing,piers,openWater,mode,cruise,stand,renderer,scene,look,U,nearby,paused,settings,analog,camera,pollPad,physicalTraffic}
     input()
     if(${pad}){
        // This harness does not instantiate the sound bank.
        audio.on=true
        const b=document.createElement('button')
        b.id='enter'
        document.body.appendChild(b)
        b.addEventListener('click',play,{once:true})
     }else play()
   })
 `
  const script = (
    await build({
      stdin: { contents: content, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      target: 'es2022',
    })
  ).outputFiles[0].text
  process.env.MERIDIAN_MESA ??= '1'
  const options = launchOptions()
  options.args = options.args.filter((a) => !['--no-sandbox', '--disable-dev-shm-usage'].includes(a))
  const browser = await chromium.launch(options)
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e))
    const map = process.env.SURVEY ? readFileSync(process.env.SURVEY) : Buffer.from(surveyImage().rgba)
    await page.route('**/*', (route) =>
      route.fulfill(
        route.request().url().endsWith('/chart')
          ? { body: map, contentType: 'application/octet-stream' }
          : { body: readFileSync('src/valley/play.html'), contentType: 'text/html' },
      ),
    )
    await page.goto('http://localhost/' + (pad ? '' : '?still'))
    await page.addScriptTag({ content: script })
    await page.evaluate(() => window.ready)
    if (audit) return await audit(page)
    const { report } = await eastGate(page, process.argv.includes('short') ? [60] : undefined)
    console.log(JSON.stringify(report))
    assert(report.good)
    const at = await usePier(page)
    console.log('Docks', at.length, 'failures', JSON.stringify(at.filter((q) => !q.ok).slice(0, 2)))
    assert(at.every((v) => v.ok))
  } finally {
    await browser.close()
  }
}
if (process.argv[1]?.endsWith('/slipTrial.js')) await test()
