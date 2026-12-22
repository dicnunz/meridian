// The trail is driven by physics time and the local conditions underneath
// each tyre, including at the longitude seam and on a banked surface.
import { Passage, wakeKind as K } from '../../src/motors/residue.js'
import { fleet } from '../../src/motors/tuning.js'
import { newDrive } from '../../src/motors/dynamics.js'
import assert from 'node:assert/strict'
const { PI, sin, cos, abs, hypot, min, max, round } = Math
const circle = 2 * PI * 15000
const wrap = (x) => x - round(x / circle) * circle
const origin = circle * 0.5 - 18
const level = (x, z) => 13.41 + 0.027 * wrap(x - origin) + 0.041 * z
let checks = 0,
  sprays = 0,
  variants = 0,
  worstHeight = 0,
  maxGap = 0,
  reads = 0,
  longest = 0
function trial(model = 5, start = origin, heading = PI * 0.5, speed = 18) {
  const p = { model, heading, now: 1.5, v: speed, x: start, z: 0 }
  newDrive(p)
  Object.assign(p.dynamics, {
    ux: 0.027,
    uz: 0.041,
    slipFront: 0,
    slipRear: 0,
    ax: 0,
    ay: 0,
    steering: 0,
    yawRate: 0,
    lateral: 0,
    rough: 0,
    wheelSlip: 0,
  })
  const path = new Passage()
  function run(n, hz = 60) {
    const dt = 1 / hz
    for (let i = 0; i < n; i++) {
      p.now += dt
      p.x = wrap(p.x + sin(p.heading) * p.v * dt)
      p.z -= cos(p.heading) * p.v * dt
      path.step(p, dt, level(p.x, p.z), (x, z) => {
        reads++
        return level(x, z)
      })
      checks++
    }
  }
  return { p, drive: p.dynamics, path, run }
}
function records(pool, f) {
  for (let r = 0; r < pool.size; r++) {
    const d = pool.data.subarray(r * pool.stride, (r + 1) * pool.stride)
    assert(d.every(Number.isFinite), 'finite trajectory')
    f(d, r)
  }
}
function bands({ path, p }, film) {
  const gap = fleet[p.model].track
  const t = path.tread
  assert(t.size > 0)
  const side = new Set()
  let length = 0
  records(t, (d, i) => {
    const [x0, y0, z0, t0, x1, y1, z1, t1] = d
    assert(t1 > t0, 'timing')
    const a = hypot(x0 - x1, z0 - z1)
    assert(a > 0.017 && a < 0.77, 'mark span: ' + a)
    longest = max(longest, a)
    length += a
    const uphill = abs(y0 - level(x0, z0)),
      downhill = abs(y1 - level(x1, z1))
    worstHeight = max(worstHeight, uphill, downhill, abs(d[9] - d[8] * 0.027 - d[10] * 0.041))
    assert(d[19] > 0.5 && d[11] >= 0 && d[15] >= 0)
    if (film != null) assert.equal(d[18], film)
    if (Math.abs(p.heading - PI * 0.5) < 0.001) {
      assert(abs(abs(z0) - gap) < 0.00001, 'different track')
      side.add(Math.sign(z0))
    }
  })
  if (abs(p.heading - PI * 0.5) < 0.001) assert.equal(side.size, 2)
  return length
}
function particles(path, kind) {
  const total = {}
  records(path.air, (d) => {
    const k = d[8]
    total[k] = (total[k] || 0) + 1
    assert(d[9] < 0.4 && d[9] > 0.001)
    assert(d[7] > 0 && d[10] >= 0)
    assert(abs(d[1] - d[12] - 0.048) < 0.002)
    assert(abs(d[1] - level(d[0], d[2]) - 0.048) < 0.002)
    sprays++
  })
  if (kind != null) assert(total[kind] > 16, 'missing kind ' + kind)
  return total
}
const start = performance.now()
for (let m = 0; m < 8; m++) {
  const dry = trial(m)
  dry.run(60)
  assert.equal(dry.path.tread.size + dry.path.air.size, 0, 'clean road')
  for (let hz of [15, 24, 30, 59, 60, 90, 120, 240]) {
    for (let sign of [-1, 1]) {
      const t = trial(m, origin, PI * 0.5, sign * 27)
      t.p.rainLevel = 1
      t.run(hz * 3, hz)
      const sum = bands(t, 1)
      assert(abs(sum - 324) < 10, 'length by frame rate ' + sum)
      particles(t.path, K.water)
      const old = t.path.air.version
      const time = t.path.stamp
      const marks = t.path.tread.version
      t.p.v = 0
      t.run(hz * 2, hz)
      assert.equal(t.path.air.version, old)
      assert.equal(t.path.tread.version, marks)
      assert(t.path.air.latest < t.p.now)
      assert(t.path.tread.latest > t.p.now)
      t.p.v = sign * 14
      t.p.x = wrap(t.p.x + 3000)
      t.run(hz, hz)
      records(t.path.tread, (d) => {
        assert(abs(d[4] - d[0]) < 0.75)
      })
      assert(t.path.air.version > old)
      const snap = t.path.air.version
      t.p.now = time - 2
      t.run(1, hz)
      assert(t.path.air.version < 0.3 * snap)
      variants++
    }
  }
  const shoulder = trial(m)
  shoulder.drive.substrate = [0, 1, 0, 1]
  shoulder.run(161)
  particles(shoulder.path, K.dust)
  records(shoulder.path.tread, (d) => {
    assert.equal(d[18], 2)
    assert(d[2] > 0.71)
  })
  const surge = trial(m)
  surge.drive.slipRear = 0.34
  surge.drive.wheelSlip = 0.314
  surge.run(185)
  particles(surge.path, K.smoke)
  bands(surge, 0)
  const hill = trial(m)
  hill.p.snow = true
  hill.run(193)
  particles(hill.path, K.powder)
  bands(hill, 3)
  const drift = trial(m)
  drift.drive.slipFront = 0.43
  drift.drive.yawRate = 0.56
  drift.drive.steering = 0.131
  drift.drive.slipRear = 0.46
  drift.p.rainLevel = 1
  for (let k = 0; k < 4000; k++) {
    drift.p.heading += 0.01
    drift.run(1)
  }
  assert.equal(drift.path.air.size, drift.path.air.capacity)
  assert.equal(drift.path.tread.size, drift.path.tread.capacity)
  particles(drift.path, K.water)
  records(drift.path.tread, (d) => {
    maxGap = max(maxGap, hypot(d[4] - d[0], d[6] - d[2]))
  })
  // Particles from a scrape and an impact begin at the contact manifold,
  // not at the axle. A quiet near miss must leave no shattered glass.
  const crash = trial(m)
  crash.run(4)
  crash.p.rub = {
    x: crash.p.x + 2.14,
    z: 0.447,
    nx: -1,
    nz: 0,
    force: 19,
    energy: 13,
    slide: 12.3,
    forward: 2.141,
    at: crash.p.now,
  }
  crash.run(1)
  const tc = crash.path.chips.version
  assert(tc > 19)
  crash.run(60)
  assert.equal(crash.path.chips.version, tc)
  const types = new Set()
  records(crash.path.chips, (d) => {
    types.add(d[8])
    assert(abs(d[0] - crash.p.rub.x) < 0.003)
    assert(abs(d[2] - 0.447) < 0.0001)
    assert(d[4] < 0)
  })
  assert(types.has(K.spark) && types.has(K.lamp) && types.has(K.chip))
  crash.path.forget()
  assert(!crash.path.air.size && !crash.path.chips.size && !crash.path.tread.size)
}
assert(maxGap < 0.77 && worstHeight < 0.002)
console.log({
  variants,
  checks,
  reads,
  sprays,
  maxGap,
  longest,
  worstHeight,
  ms: round(performance.now() - start),
})
