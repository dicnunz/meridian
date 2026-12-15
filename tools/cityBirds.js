// Sample every takeoff in each direction with the actual roost, its
// moving feet, terrain, ironwork, shop furniture and corridor of flight.
import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import records from '../src/borough/gardens/roosts.json' with { type: 'json' }
import { flightAt, rookery } from '../src/borough/gardens/pigeons.js'
import { bell } from '../src/bell/survey.js'
const { solid, get } = pavementCity(process.argv[2], process.argv[3])
const { groups } = rookery(records, get)
const { sin, cos, min, max, abs, hypot, atan2 } = Math
let speed = 0,
  roll = 0,
  pitch = 0,
  yaw = 0,
  curb = 0,
  low = 0,
  above = 0,
  steps = 0,
  closest = 10,
  turn
const trouble = new Map()
const check = (g, b, test) => {
  const dt = 1 / 120
  let prev
  for (let j = -0.5; j < g.span + 1.11; j += dt) {
    const k = g.start + j
    const now = flightAt(g, b, k, {})
    const { x, y, z } = now
    assert(
      Number.isFinite(
        x + y + z + now.yaw + now.pitch + now.roll + now.peck + now.step + now.walk + now.power + now.flap,
      ),
    )
    const h = get(x, z)
    if (solid.hit(x, y + 0.314, z, 0.245)) trouble.set(g.code, 'structure')
    if (y - h < -0.057) trouble.set(g.code, 'low at ' + j.toFixed(2))
    low = min(low, y - h)
    above = max(above, y - h)
    roll = max(roll, abs(now.roll))
    pitch = max(pitch, abs(now.pitch))
    if (!now.flap) curb = max(curb, abs(y - h))
    if (prev) {
      const r = now.yaw - prev.yaw
      const diff = abs(atan2(sin(r), cos(r))) / dt
      if (diff > yaw) turn = [g.code, b.seed, diff, j]
      yaw = max(yaw, diff)
      speed = max(speed, hypot(x - prev.x, y - prev.y, z - prev.z) / dt)
    }
    for (let m of test) {
      const r = flightAt(g, m, k, pos)
      closest = min(closest, hypot(x - r.x, y - r.y, z - r.z))
    }
    steps++
    prev = now
  }
}
const pos = {}
for (let g of groups)
  for (let i = 0; i < 4; i++) {
    g.start = i * 7.14223 + (g.code % 11)
    g.current = i % 2
    for (let b of g.flight) check(g, b, g.flight.slice(b.n + 1))
  }
console.log({
  groups: groups.length,
  steps,
  speed,
  roll,
  pitch,
  curb,
  low,
  above,
  closest,
  yaw,
  turn,
  trouble,
})
for (let record of records)
  for (let hz of [20, 60, 140]) {
    const { tick, groups, observe } = rookery([record], get)
    const g = groups[0]
    const user = {
      x: bell.x + record[0],
      y: get(record[0], record[1]) + 1.675,
      z: bell.z + record[1],
      mode: 'walk',
    }
    let loud = 0,
      steps = 0
    for (let j = 0; j < hz * (g.span + 2); j++) {
      user.flutter = 0
      tick(user, j / hz, j % 2, (type, ...args) => {
        steps++
        assert.equal(type, 1)
        assert.equal(args.length, 15)
        for (let n of args) assert(Number.isFinite(n))
      })
      loud = max(loud, user.flutter)
    }
    assert.equal(g.current, 1)
    assert(loud > 0.886)
    assert(steps > 120)
    tick(user, -10, false, () => {})
    assert.equal(g.current, 0)
    user.x += (record[2] - record[0]) * 0.5
    user.z += (record[3] - record[1]) * 0.5
    tick(user, -12, false, () => {})
    const o = g.flight[0].corners[0]
    observe(o.x, o.z, 1.32, -5.31)
    tick(user, -5.31, false, () => {})
    assert.equal(g.start, -5.31)
  }
assert(groups.length >= 40)
assert.equal(trouble.size, 0)
assert(speed < 12 && pitch < 0.91 && roll < 0.83 && yaw < 42)
assert(closest > 0.265)
