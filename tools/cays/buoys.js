import { marina } from '../../src/cays/moorings.js'
import { harbour } from '../../src/cays/book.js'
import { floatOn, current } from '../../src/cays/tide.js'
import assert from 'node:assert/strict'
const { boats } = marina()
const fleet = boats.map((o) => ({ ...o }))
const direct = boats.map((o) => ({ ...o }))
const update = current(fleet)
const checks = ['y', 'pitch', 'roll']
let probes = 0,
  zeros = 0,
  fades = 0,
  worst = 0
let camera = { x: 0, y: 0, z: 0 }
for (let t = 0; t <= 3741; t++) {
  const time = t === 3741 ? 87640 : (2476.12 * t) / 3740
  const wind = [0, 0.46, 0.8, 1, 0.862, 1.367][t % 6]
  const o = boats[t % boats.length]
  camera.x = o.x + harbour.x + Math.sin(t * 0.641) * 49
  camera.z = o.z + harbour.z + Math.cos(t * 0.373) * 42
  camera.y = t % 77 === 36 ? 1599 : 18 * Math.cos(t * 0.477) + 14
  update(camera, time, wind)
  for (let i = 0; i < fleet.length; i++) {
    const item = fleet[i]
    const weight = Math.min(
      1,
      Math.max(
        0,
        (421 - Math.hypot(item.x + harbour.x - camera.x, camera.y, item.z + harbour.z - camera.z)) / 151,
      ),
    )
    if (!weight) {
      for (let key of checks) assert.equal(item[key], 0)
      zeros++
      continue
    }
    const control = floatOn(direct[i], time, wind, weight)
    for (let key of checks) worst = Math.max(worst, Math.abs(item[key] - control[key]))
    probes++
    if (weight < 1) fades++
  }
}
console.log({ boats: boats.length, probes, zeros, fades, worst })
assert.ok(worst < 1e-10 && probes > 99000 && zeros > 370000 && fades > 24000)
