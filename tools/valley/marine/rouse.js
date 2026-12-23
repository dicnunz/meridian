// The trail is owned by the water, not the current heading. Test the
// geometry while underway, slowing, stopped, reversing and emerging at
// the other side of the cylindrical survey. No renderer or RNG mocking.
import { waterGrid, writeGrid, saltGrid, spatter } from '../../../src/valley/keel/boil.js'
import { waterContact } from '../../../src/contactTrail.js'
import { floatHull } from '../../../src/swell.js'
import { C, clamp, wrap } from '../../../src/land.js'
import assert from 'node:assert/strict'
const { abs, max, hypot, min, PI, sin, cos } = Math
const froth = waterGrid(),
  salt = saltGrid()
const times = []
let frames = 0,
  columns = 0,
  maximum = 0,
  minimum = Infinity,
  largestAge = 0,
  largestStep = 0
let covered = 0,
  total = 0,
  drop = 0,
  noLast = 0,
  wraps = 0,
  jump = 0,
  checks = 0
const last = new Map()
const track = (p, prev) => {
  const start = performance.now()
  let flow = writeGrid(froth, p)
  const air = spatter(salt, p, false)
  times.push(performance.now() - start)
  assert(froth.index.count >= froth.drawRange.count)
  assert(salt.attributes.birthSite.count >= salt.instanceCount)
  const { birthSite: position, impulse, spritz } = salt.attributes
  const { position: q, course, pressure } = froth.attributes
  const stride = 45
  if (!flow) {
    assert(!froth.drawRange.count)
    noLast++
  }
  if (!air) assert(!salt.instanceCount)
  if (flow) {
    const n = froth.drawRange.count / ((stride - 1) * 6) + 1
    assert.equal(froth.attributes.position.updateRanges[0].count, n * stride * 3)
    if (n > 1) {
      let t = -1
      for (let i = 0; i < n; i++) {
        const a = stride * i,
          z = q.getZ(a + 22),
          x = q.getX(a + 22),
          age = course.getZ(a + 22)
        assert(Number.isFinite(z + x + age))
        assert(abs(z - p.z) < 164 && abs(x - p.x) < 164)
        assert(age >= t && age < 5.71)
        if (i && age !== t && pressure.getX(a + 22) > 0.01 && pressure.getX(a + 22 - stride) > 0.01) {
          const step = hypot(q.getX(a + 22 - stride) - x, q.getZ(a + 22 - stride) - z)
          largestStep = max(largestStep, step)
          assert(step < 3.4)
        }
        t = age
        largestAge = max(age, largestAge)
        let left = -Infinity
        for (let j = a; j < a + stride; j++) {
          const u = course.getX(j)
          assert(u > left)
          assert(course.getW(j) > 0)
          assert(
            Number.isFinite(
              q.getZ(j) + q.getX(j) + course.getY(j) + course.getZ(j) + pressure.getX(j) + pressure.getZ(j),
            ),
          )
          if (u > left && j > a) {
            maximum = max(maximum, u - left)
            minimum = min(minimum, u - left)
          }
          left = u
          columns++
        }
      }
    }
  }
  const here = new Map()
  const count = salt.instanceCount
  total += count
  if (count) {
    assert.equal(position.updateRanges[0].count, count * 3)
    for (let i = 0; i < count; i++) {
      const a = i,
        h = impulse.getY(a),
        s = spritz.getZ(a),
        life = impulse.getW(a),
        seed = spritz.getW(a)
      const x = position.getX(a),
        z = position.getZ(a)
      assert(abs(0.042 + h * s - 4.59 * s * s) < 0.00009)
      assert(life >= 0 && life < s + 0.046 && s < 1.01)
      assert(Number.isFinite(x + z + h + seed + life + spritz.getX(a) + spritz.getY(a)))
      assert(abs(p.x - x) < 32 && abs(p.z - z) < 32)
      const same = prev.get(seed)
      if (same && abs(same.t - (p.now - life)) < 0.0001 && life > 0.142) {
        const step = hypot(wrap(same.x - x), z - same.z)
        jump = max(jump, step)
        checks++
        assert(step < 0.009)
      }
      here.set(seed, { x, z, t: p.now - life })
    }
    if (frames % 47 === 0) {
      spatter(salt, p, true)
      for (let i = 0; i < salt.instanceCount; i++) {
        const j = i
        const a = here.get(spritz.getW(j))
        assert(a && a.x === position.getX(j) && a.z === position.getZ(j))
        covered++
      }
    }
    drop = max(drop, count)
  }
  frames++
  return here
}
for (const hz of [24, 30, 48, 60, 72, 90, 120, 144]) {
  const dt = 1 / hz
  const p = {
    x: C / 2 - 16.34,
    y: 1.69,
    z: -24919.496,
    now: 119.78,
    heading: PI / 2,
    v: 0,
    roll: 0,
    bob: 0,
    boat: { started: 0, throttle: 0 },
    storm: 0.87,
  }
  let prev = last
  const k = p.boat
  let remains = false
  for (let n = 0; n < hz * 26; n++) {
    const t = n / hz
    const theta = t < 3 ? 0 : t < 6 ? 0.321 : t < 10 ? -0.481 : t < 12 ? 0.46 : 0
    const v =
      t < 5
        ? 24.7
        : t < 9
          ? 16.119
          : t < 10.852
            ? 0
            : t < 11.6
              ? -3.781
              : t < 13
                ? 5.492
                : t < 16
                  ? 8.81
                  : 0
    k.throttle = v / 24.7
    k.started += dt
    p.now += dt
    p.heading += theta * dt
    p.v = v
    const old = p.x
    p.x = wrap(p.x + sin(p.heading) * p.v * dt)
    if (abs(p.x - old) > 1000) wraps++
    p.z -= cos(p.heading) * p.v * dt
    k.steer = theta
    floatHull(p, k.steer, dt)
    waterContact(p, k, clamp((abs(p.v) - 0.9) / 14.72))
    prev = track(p, prev)
    if (t > 11 && t < 11.126 && k.path.some((e) => e.t < 9.05)) remains = true
  }
  assert(remains)
  assert.equal(k.path.length, 0)
  assert.equal(froth.drawRange.count, 0)
  assert.equal(salt.instanceCount, 0)
}
times.sort((a, b) => a - b)
const percentile = (q) => times[Math.floor(q * (times.length - 1))]
console.log({
  frames,
  columns,
  wraps,
  maximum,
  minimum,
  largestStep,
  largestAge,
  noLast,
  covered,
  drop,
  total,
  checks,
  jump,
  median: percentile(0.5),
  p95: percentile(0.95),
})
assert(
  wraps >= 8 &&
    largestAge > 5.34 &&
    columns > 1000000 &&
    covered > 20000 &&
    drop >= 280 &&
    checks > 1000000,
)
