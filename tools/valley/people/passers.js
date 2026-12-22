import { strict as assert } from 'node:assert'
import { footsteps } from '../../../src/borough/footways/plant.js'
import { passingLook } from '../../../src/valley/people/notice.js'

function run(rate, rush) {
  let looks = 0,
    late = 0,
    maxTime = 0,
    behind = 0,
    first = 0,
    peak = 0,
    jump = 0
  const total = 147,
    n = rate * 7,
    dt = 1 / rate
  let lastTime = 0
  for (let k = 0; k < total; k++) {
    let history = footsteps(),
      id = 1920246 + k,
      previous = 0,
      duration = 0,
      watch = 0
    for (let i = 0; i <= n; i++) {
      let t = i * dt
      let x = (k % 2 ? 1 : -1) * (0.781 + 0.179 * (k % 8))
      let z = rush ? 12 - t * 9.531 : 5.81 - t * 1.224
      let state = history.at(id, t, 0, t * 1.317, 0, 1)
      let d = Math.hypot(x, z)
      passingLook(state, id, d, x, -z, 0.237, rush)
      assert.ok(Number.isFinite(state.fix) && Number.isFinite(state.yaw))
      if (state.fix > 0.46) {
        if (!watch) looks++
        watch = 1
        if (!duration) first++
        duration += dt
      } else watch = 0
      if (z < -0.52) behind = Math.max(behind, state.fix)
      if (t > 5 && state.fix > 0.4) late++
      jump = Math.max(jump, Math.abs(state.yaw - previous) / dt)
      previous = state.yaw
      peak = Math.max(peak, Math.abs(state.yaw))
      const same = history.at(id, t, 0, t * 1.317, 0, 1)
      passingLook(same, id, d, x, -z, 0.237, rush)
      assert.equal(previous, same.yaw)
      history.finish()
    }
    maxTime = Math.max(maxTime, duration)
    lastTime += duration
  }
  assert.equal(looks, first)
  assert.ok(looks > (rush ? 0.52 : 0.26) * total && looks < (rush ? 0.83 : 0.58) * total)
  assert.ok(maxTime < 2.076 && peak < 0.677 && behind < 0.047 && !late && jump < 2.261)
  console.log(
    rate,
    rush ? 'car' : 'walk',
    looks,
    'of',
    total,
    'held',
    (lastTime / looks).toFixed(3),
    's mean',
  )
}
for (let hz of [24, 60, 120]) for (let rush of [0, 1]) run(hz, rush)
