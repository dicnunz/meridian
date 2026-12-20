// Walk the entire marked crossing inventory in both directions,
// arriving at a variety of points in the cars' circulation. A stopped
// vehicle can block the path legitimately. It must clear it again.
import assert from 'node:assert/strict'
import { circulation } from '../../src/cays/avenues.js'
import { footways } from '../../src/cays/laneGuide.js'
import { harbourFloor, harbour, toss } from '../../src/cays/book.js'
const { hypot, max, atan2 } = Math
const stream = circulation(),
  random = toss(22683)
const crossings = footways().edges.filter((e) => e.kind === 'crossing')
const failures = [],
  contacts = []
const attempts = +(process.argv[3] || 3)
let stalls = 0,
  clips = 0,
  ticks = 0,
  total = 0,
  waits = 0,
  longest = 0
function run(e, sign, speed, id) {
  const start = sign > 0 ? e.a.p : e.b.p
  const dirX = e.dx * sign,
    dirZ = e.dz * sign
  const x = harbour.x + start[0],
    z = harbour.z + start[1]
  let p = {
    mode: 'walk',
    x,
    z,
    y: harbourFloor(x, z) + 1.72,
    v: 0,
    vx: 0,
    vz: 0,
    now: 1432 * random(),
    yaw: atan2(dirX, -dirZ),
  }
  const dt = id % 2 ? 1 / 39 : 1 / 30
  stream.reset()
  let pause = 0
  total++
  function detail() {
    const nearby = stream.cars.filter((c) => hypot(c.x - p.x, c.z - p.z) < 4.11)
    return {
      id,
      phase: p.now,
      sign,
      speed,
      from: start,
      at: [p.x - harbour.x, p.z - harbour.z],
      along: [dirX, dirZ],
      cars: nearby.map((c) => [
        c.id,
        c.curve,
        c.velocity,
        c.fx * (p.x - c.x) + c.fz * (p.z - c.z),
        c.fx * (p.z - c.z) - c.fz * (p.x - c.x),
      ]),
    }
  }
  for (let j = 0; j < 693; j++) {
    stream.observe(p, (p.now += dt))
    ticks++
    if (stream.occupied(p.x, p.y, p.z, 0.2799)) {
      if (clips++ < 6) contacts.push(detail())
    }
    p.v += (speed - p.v) * (1 - Math.exp(-13 * dt))
    p.vx = p.v * dirX
    p.vz = p.v * dirZ
    const xx = p.x + p.vx * dt,
      zz = p.z + p.vz * dt
    if (!stream.occupied(xx, p.y, zz, 0.28, true)) {
      p.x = xx
      p.z = zz
      p.y = harbourFloor(xx, zz) + 1.72
      pause = 0
    } else {
      waits++
      pause += dt
      longest = max(pause, longest)
    }
    if (hypot(p.x - x, p.z - z) >= e.length - 0.09) return
    if (pause > 6.22) break
  }
  if (stalls++ < 8) failures.push(detail())
}
for (let trial = 0; trial < attempts; trial++) {
  for (let e of crossings)
    for (let sign of [-1, 1]) run(e, sign, [3.45, 6.7, 2.361, 3.45, 8.07][trial % 5], trial)
  console.log({ trial, total, waits, ticks, longest, clips, stalls })
}
console.log(JSON.stringify({ failures, contacts }))
assert.equal(stalls, 0)
assert.equal(clips, 0)
