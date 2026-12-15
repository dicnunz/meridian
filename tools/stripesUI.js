import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { trafficControl } from '../src/borough/dispatch.js'
import { crossingPose } from '../src/borough/footways/cross.js'
import { bell } from '../src/bell/survey.js'
const flow = trafficControl()
const { sin, cos, abs, hypot, atan2 } = Math
let time = 17.125
function choose(key, signal, duo, hour, dx, dz, weather = 0) {
  let winner,
    d = Infinity
  for (let i = 0; i < 71; i++) {
    time += 4.821
    flow.reset(time)
    for (let q of flow.walkers.parties) {
      if (!q.walking || q.duo !== duo || q.leg.arm.junction.signal !== signal) continue
      const h = crossingPose(q, time)
      const remaining = q.leg.across - h.at
      if (remaining < 2.431 || remaining > 5.11) continue
      const dd = hypot(h.x - dx, h.z - dz)
      if (dd > d) continue
      d = dd
      const b = h.a + 0.082
      const x = h.x + sin(b) * (remaining + 1.778)
      const z = h.z + cos(b) * (remaining + 1.778)
      winner = {
        key,
        t: time,
        x: bell.x + x,
        z: bell.z + z,
        yaw: -b,
        pitch: -0.047,
        actor: q.id,
        at: h.at,
        hour,
        weather,
        aim: [h.x, h.z],
        node: q.circuit.n.id,
      }
    }
  }
  assert(winner, key)
  return winner
}
const strip = [
  choose('north', false, true, 10.718, 0, -112),
  choose('west', false, false, 17.387, -84, 13),
  choose('late', true, false, 20.663, 260, 145),
  choose('break', true, true, 13.86, -620, 44),
  choose('brass', true, true, 17.4, -531, -402),
  choose('shower', false, false, 14.19, 4, -196, 3),
  choose('clock', false, true, 12.991, -91, -142),
]
await excursion('stripesUI', async ({ page, shot, options }) => {
  const names = options[0]?.split(',') || []
  for (let choice of strip) {
    if (names.length && !names.includes(choice.key)) continue
    for (let dt of choice.key === 'north' ? [0, 0.731, 1.46, 2.24, 3.49] : [0]) {
      const result = await page.evaluate(
        ({ choice: f, dt, bell }) => {
          const { p, landAt, frame, settings, scene, renderer } = check
          document.getElementById('hud').hidden = true
          if (!dt) {
            landAt(f.x, f.z, f.yaw, f.pitch)
            Object.assign(settings, { weather: f.weather, scale: '1', fov: 49, hour: f.hour })
          }
          frame(performance.now(), undefined, f.t + dt)
          let count = 0,
            best = 999
          for (let o of scene.children)
            if (o.visible && o.userData.kind === 'citizen') {
              const a = o.position
              best = Math.min(best, Math.hypot(a.x - f.aim[0] - bell.x, a.z - f.aim[1] - bell.z))
              count++
            }
          return { count, best, mode: p.mode, t: p.now, err: renderer.getContext().getError() }
        },
        { choice, dt, bell },
      )
      await shot(choice.key + (dt ? Math.round(100 * dt) : ''), {
        ...result,
        node: choice.node,
        actor: choice.actor,
      })
      assert.equal(result.err, 0)
      if (!dt) assert(result.best < 0.171, 'party not present')
    }
  }
})
