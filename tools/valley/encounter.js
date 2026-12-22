import assert from 'node:assert/strict'
import { vehicle, overlap } from '../../src/motors/impacts.js'
import { from, carry, exchange, scheduled, strikeTime } from '../../src/motors/encounter.js'
const { abs, max, min, sin, cos, PI, hypot } = Math
function step(bodies, dt, events) {
  for (const b of bodies) carry(from(b, b.x, b.z, b.heading), dt)
  let previous = 0
  const n = exchange(bodies, dt, (a, b, c, t) => {
    assert(t >= 0 && t <= 1 && t >= previous - 1e-6)
    previous = t
    events.push({ i: a.number, j: b.number, t, force: c.force, n: c.impulse })
  })
  return n
}
function chain(speed, dt, count = 5) {
  const a = []
  for (let i = 0; i < count; i++) {
    const b = vehicle({}, 3, 14481, -35013.5 - 4.676 * i - (i > 0 ? 2 : 0), 0, i === 0 ? speed : 0)
    b.y = 1
    b.dynamic = !i
    b.number = i
    a.push(b)
  }
  const events = []
  let maxPass = 0
  for (let i = 0; i < Math.ceil(7 / speed / dt); i++) maxPass = max(maxPass, step(a, dt, events))
  assert(a.at(-1).vz < -0.09 * speed)
  assert(abs(a.reduce((v, b) => v + b.vz, 0) + speed) < 1e-6)
  return { speed, count, maxPass, n: events.length, last: +a.at(-1).vz.toFixed(3) }
}
function high(dt, lateral) {
  const a = vehicle({}, 5, 0, 0, 0, 54)
  const b = vehicle({}, 1, lateral, -7, PI, 42)
  a.y = b.y = 4
  a.dynamic = true
  const events = []
  const poses = []
  for (let i = 0; i < Math.round(0.1 / dt); i++) {
    step([a, b], dt, events)
    poses.push([a.x, a.z, b.x, b.z])
  }
  assert(a.z > b.z, 'tunnel')
  assert(events.length > 0)
  assert(!overlap(a, b, {}))
  return [...poses.at(-1), a.omega, b.omega]
}
let error = 0
for (const dx of [-0.61, -0.316, 0, 0.11, 0.68]) {
  const expected = high(0.1 / 64, dx)
  for (let n of [1, 2, 3, 6, 9, 10, 12, 60]) {
    const actual = high(0.1 / n, dx)
    for (let k = 0; k < expected.length; k++) error = max(error, abs(expected[k] - actual[k]))
  }
}
console.log('largest change across head-on collisions', error)
assert(error < 0.06)
for (const v of [12, 48]) for (const dt of [0.004, 0.016, 0.066, 0.1]) console.log(chain(v, dt))
let shots = 0,
  hit = 0,
  miss = 0,
  first = 0
const a = {},
  b = {}
for (let i = 0; i < 6500; i++) {
  const h = sin(i * 0.0105) * 2.63
  const dx = 4.9 * sin(i * 0.277)
  const angle = 0.097 * cos(i * 0.969)
  vehicle(a, i & 7, 19811 + dx, -1884, h, 58, 0, angle)
  vehicle(b, (i >> 3) & 7, 19811, -1885, h + PI + angle, 52, 1, 2 * angle)
  const dt = 0.084
  scheduled(a, dt)
  scheduled(b, dt)
  const h1 = strikeTime(a, b)
  const pose = (c, n) =>
    vehicle(
      {},
      c.id,
      c.fromX + (c.x - c.fromX) * n,
      c.fromZ + (c.z - c.fromZ) * n,
      c.fromAngle + (c.heading - c.fromAngle) * n,
      0,
    )
  let fine = Infinity
  for (let j = 0; j <= 180; j++) {
    const u = j / 180
    if (overlap(pose(a, u), pose(b, u), {})) {
      fine = u
      break
    }
  }
  if (Number.isFinite(fine)) {
    hit++
    if (!Number.isFinite(h1)) miss++
    else first = max(first, h1 - fine)
  }
  shots++
}
console.log({ shots, hit, miss, first })
assert(miss === 0 && first < 0.0029)
