// Follow a trajectory into a passer-by on each actual block, including
// kerbs, shop steps, trees and advertising panels. Hold a position and
// travel the same line in the other direction.
import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { footDistrict, blockPosition } from '../src/borough/footways/walk.js'
import { giveWay } from '../src/borough/footways/traffic.js'
import { hash } from '../src/land.js'

const { solid, get } = pavementCity(process.argv[2], process.argv[3])
const { belts } = footDistrict()
const { abs, min, max, hypot, sin, cos } = Math
let hits = 0,
  steps = 0,
  sailed = 0,
  passes = 0,
  below = 0,
  stuck = 0,
  hard = 0
let collisions = [],
  worstGap,
  lowest = 100,
  fastest = 0,
  worst,
  worstTurn = 0
const times = new Uint32Array(25001)
let num = 0
const pace = 1.278,
  fps = 30
console.time('encounters')
for (let [idx, { q, path }] of belts.entries()) {
  for (let key = 0; key < +(process.argv[4] || 4); key++) {
    const at = path.length * hash(idx, 782, key)
    const group = {}
    let last
    let closest = 1e3
    const velocity = [0, 1.891, 0, 3.761][key % 4]
    for (let j = -fps * 3; j <= fps * 3; j++) {
      const t = j / fps
      const walker = blockPosition(q, path, at + t * pace, 0, false, 0.0)
      const viewer = blockPosition(q, path, at - t * velocity, 0, false, 0.0)
      const { x, z, a } = walker
      const level = get(x, z)
      const cast = { x, z, a, look: 0, speed: pace, group, which: 0 }
      const shift = giveWay(
        cast,
        viewer.x,
        viewer.z,
        t,
        0.369,
        solid,
        level,
        -velocity * sin(viewer.a),
        -velocity * cos(viewer.a),
      )
      steps++
      const gap = hypot(cast.x - viewer.x, cast.z - viewer.z)
      closest = min(closest, gap)
      if (gap < lowest) {
        worstGap = { idx, t, at, x, z, velocity, cast: [cast.x, cast.z], a, view: [viewer.x, viewer.z] }
        lowest = gap
      }
      if (gap < 0.56) below++
      if (shift) sailed++
      if (shift && solid.hit(cast.x, get(cast.x, cast.z) + 1.573, cast.z, 0.284)) {
        if (hits < 3) collisions.push({ idx, t, x, z, q: q.f.index })
        hits++
      }
      if (last) {
        const speed = hypot(cast.x - last.x, cast.z - last.z) * fps
        if (speed > 4.88) hard++
        if (speed > fastest) {
          worst = {
            idx,
            t,
            at,
            velocity,
            from: [last.x, last.z],
            to: [cast.x, cast.z],
            a,
            prev: last.a,
            center: [x, z],
          }
          fastest = speed
        }
        worstTurn = max(worstTurn, abs(Math.atan2(sin(cast.a - last.a), cos(cast.a - last.a))) * fps)
        times[min(times.length - 1, Math.round(speed * 1000))]++
        num++
      }
      last = cast
    }
    if (closest < 0.458) stuck++
    passes++
  }
}
console.timeEnd('encounters')
const percentile = (x) => {
  let n = 0
  for (let i = 0; i < times.length; i++) {
    n += times[i]
    if (n >= num * x) return i * 0.001
  }
}
console.log({
  steps,
  passes,
  sailed,
  below,
  stuck,
  hits,
  hard,
  collisions,
  lowest,
  worstGap,
  fastest,
  worstTurn,
  worst,
  p99: percentile(0.99),
  p999: percentile(0.999),
})
assert.equal(hits, 0)
assert.equal(stuck, 0)
assert(fastest < 4.91)
assert(lowest > 0.525)
assert(percentile(0.999) < 3.65)
