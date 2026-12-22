// Closing the eastern and western circuits in the same chart as the
// car. Test turning away from the scheduled routes, with delays.
import { setup } from '../road.js'
import { setCourse, followCourse } from '../../../src/roads/journey.js'
import { joinCounty } from '../../../src/roads/locator.js'
import { floor, wrap, roadGap } from '../../../src/land.js'
import { C } from '../../../src/roads/frame.js'
import { countyRoads } from '../../../src/motors/district.js'
import { vehicle, overlap } from '../../../src/motors/impacts.js'
import { roadRail } from '../../../src/roads/trestle.js'
import assert from 'node:assert/strict'
const { max, min, hypot, abs, sin, cos, atan2 } = Math
setup()
const dt = 0.1
const west = process.argv.includes('--west'),
  east = process.argv.includes('--east')
const tests = process.argv.includes('--all') ? [-20312.5, -4687.5, -3510, 21043, 38584] : [-20312.5]
for (const z of tests)
  for (const dir of [-1, 1]) {
    if ((west && dir > 0) || (east && dir < 0)) continue
    const p = { mode: 'drive', x: 7000, z, yaw: (dir * Math.PI) / 2, v: 0, model: 6, now: 23.31 }
    assert(joinCounty(p))
    p.heading = p.yaw
    p.y = floor(p.x, p.z) + 1.51
    const x0 = p.x,
      z0 = p.z
    assert(setCourse(p))
    const a = p.cruise
    if (a.along && tests.length > 1) continue
    assert(a.distance > C)
    let d = 0,
      minY = 1e6,
      maxStep = 0,
      travel = 0,
      err = 0,
      maxA = 0,
      n = 0,
      grad = 0,
      yawRate = 0
    let waits = 0,
      visits = 0,
      last = false
    const start = performance.now()
    const collisions = new Map()
    countyRoads.clear()
    const hero = {},
      car = {}
    for (let i = 0; i < 155000 && d < a.distance; i++) {
      p.now += dt
      const before = p.v
      const q = followCourse(p, dt, countyRoads)
      const dx = wrap(q.x - p.x),
        dz = q.z - p.z,
        y = floor(q.x, q.z) + 1.51,
        ds = hypot(dx, dz)
      maxStep = max(maxStep, ds)
      yawRate = max(yawRate, abs(sin(q.heading - p.heading)) / dt)
      grad = max(grad, abs(y - p.y) / max(0.1, ds))
      err = max(err, roadGap(q.x, q.z))
      maxA = max(maxA, abs(p.v - before) / dt)
      assert(!roadRail(q.x, y, q.z, 1.03))
      travel += dx
      d += p.v * dt
      p.y = y
      minY = min(minY, y - 1.51)
      p.vx = dx / dt
      p.vz = dz / dt
      Object.assign(p, q)
      if (ds < 0.03) {
        n++
        if (!last) waits++
        last = true
      } else {
        n = 0
        last = false
      }
      if (n > 1500) throw Error('trapped at ' + [d, p.x, p.z, a.crossings])
      vehicle(hero, p.model, p.x, p.z, p.heading, p.v)
      for (const u of countyRoads.cars.values()) {
        if (abs(u.z - p.z) > 6 || abs(wrap(u.x - p.x)) > 6 || abs(p.y - 1.51 - u.y) > 1.29) continue
        visits++
        vehicle(car, u.model, p.x + wrap(u.x - p.x), u.z, atan2(u.fx, -u.fz), u.speed)
        if (overlap(hero, car, {})) collisions.set(u.uid, [p.x, p.z, i, p.v, u.speed, u.lane, u.offset])
      }
    }
    console.log({
      dir,
      travel,
      d,
      t: p.now,
      km: a.distance / 1000,
      minY,
      maxStep,
      yawRate,
      err,
      maxA,
      grad,
      waits,
      visits,
      contacts: collisions.size,
      ms: performance.now() - start,
    })
    if (collisions.size) console.log([...collisions.values()].slice(0, 5))
    assert.equal(collisions.size, 0)
    assert(maxA < 7)
    assert(minY > 2.93 && maxStep < 2.61 && err < 5.4 && grad < 0.38 && yawRate < 0.99)
    assert(abs(travel - dir * C) < 2.62 && hypot(p.x - x0, p.z - z0) < 2.62 && a.crossings > 35)
  }
