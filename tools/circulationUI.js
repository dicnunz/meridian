import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { surveyImage } from './encode.js'
import { setHeightMap } from '../src/land.js'
import { suburbs } from '../src/counties/form.js'
import { lanes, position, wheelsAt, ride } from '../src/counties/circulation.js'
setHeightMap(surveyImage().rgba)
const lane = lanes(suburbs(0, -21))[0]
const pier = lane.links[3]
function along(s, h = 0) {
  const q = wheelsAt(position(lane, s, { speed: 0 }, h))
  return [q.x, q.z, Math.PI - q.angle]
}
const stop = along(-112.35)
stop[2] += Math.PI
let a = 0,
  b = pier.seconds
for (let i = 0; i < 30; i++) {
  const h = (a + b) * 0.5
  if (ride(pier, 0, h).distance < pier.length - 190) a = h
  else b = h
}
const clock = lane.lead + pier.begin + a
await excursion('circulation', async ({ page, report, shot }) => {
  async function start(where, now) {
    await page.evaluate(
      ({ where, now }) => {
        check.landAt(...where)
        check.p.pitch = -0.087
        check.p.now = now
        check.settings.scale = 1
        check.settings.fov = 63
        check.settings.hour = 15.64
        check.settings.weather = 0
      },
      { where, now },
    )
  }
  async function step(name, dt = 0, key = '', opts = {}) {
    const data = await page.evaluate(
      ({ key, dt, opts }) => {
        const { frame, p, localTraffic, move, renderer, keys, settings, blocked, U } = check
        document.getElementById('hud').hidden = !opts.hud
        if (opts.hour !== undefined) settings.hour = opts.hour
        if (opts.weather !== undefined) settings.weather = opts.weather
        if (opts.camera != null) p.driveCam = opts.camera
        if (opts.pitch != null) p.pitch = opts.pitch
        if (key) keys.add(key)
        let delta = 0,
          max = 0
        for (let i = 0; i < Math.round(dt * 72); i++) {
          const x = p.x,
            z = p.z
          move(1 / 72)
          const dist = Math.hypot(x - p.x, z - p.z)
          delta += dist
          max = Math.max(max, dist)
        }
        if (key) keys.delete(key)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        const close = localTraffic.active
          .map((v) => ({
            d: Math.hypot(v.x - p.x, v.z - p.z),
            key: v.key,
            speed: v.speed,
            hit: blocked(v.x, v.y + 1.48, v.z, 0.33),
          }))
          .sort((a, b) => a.d - b.d)
        return {
          ...localTraffic.stats,
          close: close[0],
          blocking: blocked(p.x, p.y, p.z, 0.33),
          x: p.x,
          z: p.z,
          y: p.y,
          now: p.now,
          mode: p.mode,
          v: p.v,
          manual: !p.cruise,
          local: !!p.cruise?.local,
          turns: p.cruise?.local?.turns,
          drive: p.cruise?.local?.travel,
          steer: p.steer,
          delta,
          max,
          auto: U.autoCount.value,
          beam: U.beamCount.value,
          pass: p.pass?.uid,
          error: gl.getError(),
          lost: gl.isContextLost(),
        }
      },
      { key, dt, opts },
    )
    report.visits.push(data)
    await shot(name, data)
    assert(
      !data.error && !data.lost && data.drawn > 0 && data.regular > 0 && (!data.near || data.close.hit),
    )
    assert(data.max < 0.498)
    return data
  }
  await start(stop, clock)
  let v = await step('approach')
  assert(v.mode === 'walk' && !v.blocking)
  const lead = v.close.key
  v = await step('hold', 12.7)
  assert(v.close.speed < 0.23 && v.queued > 0 && v.close.key === lead && v.auto > 0 && v.close.d >= 3.07)
  v = await step('late', 2.01, '', { hour: 20.65, weather: 3 })
  assert(v.queued > 0 && v.beam > 0)
  v = await step('verge', 1.879, 'KeyD', { hour: 18.33, weather: 1 })
  assert(v.delta > 2.81)
  v = await step('release', 7.43)
  assert(v.close?.key !== lead || v.close?.d > 19)
  await start(along(-152.334, 3.16), clock + 3.741)
  v = await step('before')
  await page.keyboard.press('v')
  v = await step('behind', 0.713, 'KeyW', { hud: true, camera: 3, pitch: -0.123 })
  assert(v.mode === 'drive' && v.v > 0 && v.manual)
  await page.keyboard.press('r')
  v = await step('follow', 8.47, '', { camera: 0, pitch: -0.045, hud: true })
  assert(v.local && v.drive > 25)
  v = await step('after', 48.16, '', { hour: 17.364, camera: 3, pitch: -0.174 })
  assert(v.drive > 200 && v.turns > 0 && v.mode === 'drive')
  v = await step('bend', 10.62, '', { hour: 7.21, weather: 2, camera: 1, pitch: -0.041 })
  assert(v.local)
  v = await step('hands', 0.46, 'KeyS')
  assert(v.manual && v.v >= 0)
  await page.keyboard.press('g')
  v = await step('walk', 0.46, '', { hud: true })
  assert(v.mode === 'walk' && v.manual)
})
