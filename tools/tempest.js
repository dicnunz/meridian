import fs from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, wrap, ground, C } from '../src/land.js'
import { stormCycle, flashSource, relativeToEye, stormDelay, rainy, strikePath } from '../src/tempest.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
for (let i = 0; i < 6; i++) assert.equal(rainy(i), i === 3 || i === 5)
const p = { x: 0, y: 141, z: -25180, yaw: 0.21 }
let strikes = 0,
  branches = 0,
  vertices = 0,
  peak = 0,
  meanGap = 0
for (let x of [-C / 2 + 0.13, 0, C / 2 - 0.13]) {
  for (let z of [-49961, -25180, 11, 49961]) {
    const cycle = stormCycle()
    p.x = x
    p.z = z
    p.y = ground(x, z) + 1.72
    let latest = -1
    for (let i = 0; i <= 2456; i++) {
      const t = i / 13
      const v = cycle(p, t, true, false)
      if (!v) {
        assert(t < stormDelay)
        continue
      }
      const { source, age, bolt, flash, delay, distance } = v
      assert(Math.abs(source.at + age - t) < 1e-9)
      assert(Number.isFinite(distance) && distance < 3600)
      assert(Number.isFinite(delay) && delay > 0 && delay < 11)
      assert(flash >= 0 && flash < 1 && bolt <= flash / 0.91 + 1e-9 && bolt < 1)
      if (age > 0.835) assert.equal(flash, 0)
      if (age > 0.5) assert.equal(bolt, 0)
      peak = Math.max(peak, flash)
      if (source.at === latest) continue
      if (latest >= 0) assert(source.at - latest > 12.37)
      meanGap += source.next - source.at
      latest = source.at
      strikes++
      assert(Math.abs(source.z) < 49900)
      assert(Math.abs(source.x) < C / 2)
      const paths = strikePath(source)
      branches += paths.length - 1
      assert(paths.length > 4 && paths.length <= 49)
      assert.deepEqual(paths[0].points.at(-1), [source.x, source.y, source.z])
      for (let entry of paths) {
        for (const point of entry.points) {
          assert(point.every(Number.isFinite))
          vertices++
        }
      }
    }
    assert(!cycle(p, 193, false))
  }
}
const mode = stormCycle()
assert.equal(mode(p, 0, true), null)
const first = mode(p, stormDelay + 0.093, true)
const dx = wrap(first.source.x - p.x),
  dz = first.source.z - p.z
const near = mode({ ...p, x: wrap(p.x + 0.3 * dx), z: p.z + 0.3 * dz }, stormDelay + 0.17, true)
assert(near.delay < first.delay)
const far = mode({ ...p, x: wrap(p.x - 0.3 * dx), z: p.z - 0.3 * dz }, stormDelay + 0.18, true)
assert(far.delay > first.delay)
assert(mode(p, stormDelay + 0.2, true, true).bolt === 0)
assert.equal(mode({ ...p, dive: true }, 7, true), null)
assert.equal(mode({ ...p, pod: true }, 9, true), null)
assert.equal(mode({ ...p, y: 2900 }, 17, true), null)
assert.equal(mode(p, 18, true), null)
console.log({
  strikes,
  branches,
  vertices,
  peak,
  meanGap: meanGap / strikes,
  delay: [near.delay, first.delay, far.delay],
})
