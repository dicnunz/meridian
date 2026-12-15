// Travel the actual four natural turns plus the straight movement at
// all 80 landfalls. Carry on after the car leaves the ramp, testing
// tyre and body swept paths, directions, traffic and the opposite joint.
import { net, driver } from './wheelRig.js'
import { wheelAssist } from '../src/parkway/steering.js'
import { station, localAt } from '../src/parkway/landfalls.js'
import { offerRamp, joinRamp } from '../src/parkway/turns.js'
import { angleDelta, driveDeck, roadGrade, motoring, roadAxis, rack } from '../src/parkway/surface.js'
import { traffic } from '../src/traffic.js'
import { clamp, wrap, floor, shift, ground } from '../src/land.js'
import { chassis, accelerate } from '../src/powertrain.js'
import { roadUsers } from '../src/parkway/sharing.js'
import { callWidth } from '../src/parkway/slips.js'
import assert from 'node:assert/strict'
const { sin, cos, abs, sqrt, max, min, hypot, atan2 } = Math
const check = !process.argv.includes('--empty')
const long = process.argv.includes('--long')
if (check) roadUsers(net)
const counters = {
  done: 0,
  metres: 0,
  time: 0,
  worst: 0,
  error: 0,
  angle: 0,
  gravel: 0,
  yields: 0,
  stopped: 0,
  frames: 0,
  offers: 0,
}
const failed = [],
  conflicts = []
let closest = 100,
  other = 100
function gap(x, z, a, b, u, v, l, w) {
  const dot = abs(a * u + b * v),
    cross = abs(a * v - b * u)
  return max(
    abs(x * a + z * b) - 2.278 - (l * dot + w * cross),
    abs(z * a - x * b) - 0.96 - (w * dot + l * cross),
    abs(x * u + z * v) - l - (2.278 * dot + 0.96 * cross),
    abs(z * u - x * v) - w - (0.96 * dot + 2.278 * cross),
  )
}
function travel(at, entry, go, pass) {
  const { c, side, incoming, outgoing } = at
  const id = incoming.lane.id
  const dt = [1 / 37, 1 / 60, 1 / 72, 0.0159][(id + pass * 3 + go + 3) % 4]
  const model = (id * 7 + pass * 3 + go + 2) % 8
  const dir = (entry ? -1 : 1) * side * go
  const speed = entry ? (pass % 3 === 0 ? 12 : pass % 3 === 1 ? 25 : 32) : 24.6
  const p = driver(incoming.lane, incoming.lane.len - 105, 0, speed, 1, model)
  p.now = (pass * 9.625 + id * 3.17 + go * 3.13 + 47.2) % 48
  const start = p.now,
    eye = 1.51 + chassis[model][5]
  p.rainLevel = pass % 2
  const center = side * callWidth
  if (entry) {
    const v = center - dir * (go > 0 ? 136 : 91.534)
    const u = -dir * 2.12 + (pass % 3) * 0.18
    const { x, y, z } = station(c, u, v)
    p.x = x
    p.y = y + eye
    p.z = z
    p.heading = c.axis ? atan2((shift(z + 1) - shift(z - 1)) * 0.5 * dir, -dir) : Math.PI * 0.5 * dir
    const offer = offerRamp(p)
    if (!offer || offer.go !== go || !joinRamp(p)) {
      failed.push(['offer', id, c.name, entry, go, u, v, speed, offer?.go])
      return
    }
    counters.offers++
  }
  let s = go
  let wait = false,
    pointed = entry
  let worst = 100,
    npc,
    problem = 0,
    bad
  const tag = [c.name, id, go, entry, pass]
  let last = 0
  for (let j = 0; j < 60 / dt; j++) {
    const before = p.v
    p.now += dt
    const { u, v } = localAt(c, p.x, p.z)
    const d = entry ? (center - v) * dir : -side * u
    const past = entry ? u * side : go ? (v - center) * dir : u * side
    const key = !pointed && d < 94 ? s : 0
    if (key) pointed = true
    p.v = accelerate(p, 1, true, false, sin(roadGrade(p) || 0), dt)
    const auth = chassis[model][2] * clamp(p.v / 6, -1, 1) * clamp(25 / (abs(p.v) + 4), 0.46, 1.4)
    const omega = wheelAssist(p, key, dt, auth, before) ?? auth * key
    p.heading += omega * dt
    net.traffic?.safeguard(p, dt, before)
    const a = sin(p.heading),
      b = -cos(p.heading)
    const x = wrap(p.x + p.v * a * dt),
      z = p.z + p.v * b * dt
    if (net.landings.mast(x, p.y, z, 1.035)) bad = 'mast'
    if (!driveDeck(p, x, z, dt)) {
      if (rack(x, p.y, p.z, 1) || rack(x, p.y, z, 1)) bad = 'concrete'
      p.x = x
      p.z = z
    }
    const q = motoring(p)
    p.y = (q?.y ?? floor(p.x, p.z)) + eye
    if (p.rub) bad = 'rub'
    const t = p.assist?.turn
    if (t?.waiting && !wait) {
      counters.yields++
      wait = true
    }
    if (p.v < 0.01) counters.stopped += dt
    counters.frames++
    counters.time += dt
    counters.metres += p.v * dt
    if (
      process.env.LOGSTEP === String(id) &&
      +process.env.GO === go &&
      +process.env.FROM === Number(entry) &&
      p.now - last > 0.169
    ) {
      console.log(
        id,
        j,
        ...[p.now, u, v, p.heading, p.v, omega].map((n) => n.toFixed(2)),
        q?.r.id,
        t?.go,
        t?.waiting,
      )
      last = p.now
    }
    if (abs(u) < 11.021 && abs(v - center) < 19.5) {
      for (let i of [-1.9, 1.9])
        for (let e of [-0.91, 0.91]) {
          const tyre = localAt(c, x + i * a - b * e, z + i * b + a * e)
          const rim = 5.17 - hypot(min(0, abs(tyre.u) - 9.72), min(0, abs(tyre.v - center) - 8.03))
          problem = max(problem, rim)
        }
    }
    if (check && abs(u) < 32 && abs(v - center) < 33) {
      traffic(
        p,
        p.now,
        (car, axis, direction) => {
          if (axis !== c.axis) return
          const dx = wrap(car.x - p.x),
            dz = car.z - p.z
          const heading = axis
            ? atan2((shift(car.z + 1) - shift(car.z - 1)) * 0.5 * direction, direction)
            : Math.PI * 0.5 * direction
          const m = gap(dx, dz, a, b, sin(heading), cos(heading), 2.256, 0.926)
          if (m < worst) {
            worst = m
            npc = ['street', direction, d.toFixed(1), past.toFixed(1), p.now.toFixed(1), p.v.toFixed(1)]
          }
          closest = min(closest, m)
        },
        18,
      )
      net.traffic.view(p, p.now, p, 21, (car) => {
        if (abs(car.y - p.y + eye) > 3.51) return
        const m = gap(
          wrap(car.x - p.x),
          car.z - p.z,
          a,
          b,
          car.fx,
          car.fz,
          car.length * 0.5,
          car.width * 0.5,
        )
        if (m < worst) {
          worst = m
          npc = ['motor', car.uid, d.toFixed(1), past.toFixed(1), p.now.toFixed(1), p.v.toFixed(1)]
        }
        other = min(other, m)
      })
    }
    if (past > 26.9 && d < 6) {
      const onDeck = entry || !go
      const want =
        onDeck && q
          ? roadAxis(q)
          : c.axis
            ? atan2((shift(z + 1) - shift(z - 1)) * 0.5 * dir, -dir)
            : Math.PI * 0.5 * dir
      if ((onDeck && q?.r !== outgoing.lane) || (!onDeck && q)) bad = 'target'
      const err = onDeck ? abs(q?.v ?? 100) : abs(u + dir * 2.12)
      const ang = abs(angleDelta(p.heading, want))
      counters.error = max(counters.error, err)
      counters.angle = max(counters.angle, ang)
      if (err > 0.186 || ang > 0.047) bad = 'aim'
      break
    }
    if (j + 1 >= 60 / dt) bad = 'timeout'
  }
  if (bad || problem > 0.036)
    failed.push([bad || 'kerb', ...tag, p.now - start, problem, localAt(c, p.x, p.z)])
  if (worst < -0.001) {
    conflicts.push([...tag, worst.toFixed(3), ...npc])
    if (process.env.TRACE) console.log(JSON.stringify(conflicts.at(-1)))
  }
  counters.gravel = max(problem, counters.gravel)
  counters.done++
  counters.worst = max(counters.worst, p.now - start)
}
for (let pass = 0; pass < (long ? 8 : 1); pass++) {
  for (let c of net.interchanges)
    for (let side of [-1, 1]) {
      const at = c.aprons[side]
      for (let f of [false, true])
        for (let g of [-1, 0, 1]) {
          if (f && !g) continue
          travel(at, f, g, pass)
        }
    }
  console.log(pass, counters.done, failed.length, conflicts.length, closest, other)
}
console.log(
  counters,
  { failed: failed.length, conflicts: conflicts.length },
  failed.slice(0, 5),
  conflicts.slice(0, 12),
)
assert.equal(failed.length, 0)
assert.equal(conflicts.length, 0)
assert.equal(counters.done, (long ? 8 : 1) * net.interchanges.length * 10)
console.log('No contacts, kerbs or missed turns')
