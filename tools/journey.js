import assert from 'node:assert/strict'
import fs from 'node:fs'
import { C, X, Z, lane, floor, clamp, shift, setHeightMap, wrap, urban } from '../src/land.js'
import { itinerary, roadPoint, roadAngle } from '../src/network.js'
import { startDrive, driveTrip, corner, arcAt } from '../src/journey.js'
import { traffic, signal, startAt } from '../src/traffic.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const slow = process.argv.includes('--full')
const dt = slow ? 0.025 : 0.05
const stats = {
  passed: 0,
  stalled: 0,
  steps: 0,
  touches: 0,
  encounters: 0,
  worst: 12,
  largest: 0,
  ang: 0,
  late: 0,
  stopped: 0,
  offset: 0,
  brake: 0,
  closest: 50,
}
let diagnostic, largest, lowest, atBrake
const details = []
function assertClear(p, q) {
  const u = wrap(q.x - p.x),
    v = q.z - p.z
  const ax = Math.sin(p.heading),
    az = -Math.cos(p.heading)
  const bx = Math.sin(q.angle),
    bz = Math.cos(q.angle)
  const side = Math.abs(ax * bz - az * bx),
    dot = Math.abs(ax * bx + az * bz)
  const long = 2.41 * (1 + dot) + 1.006 * side
  const short = 1.006 * (1 + dot) + 2.41 * side
  return Math.max(
    Math.abs(ax * u + az * v) - long,
    Math.abs(az * u - ax * v) - short,
    Math.abs(bx * u + bz * v) - long,
    Math.abs(bz * u - bx * v) - short,
  )
}
const starts = slow ? 0.75 : 3
for (const [i, j] of [
  [-15, 19],
  [26, 3],
  [0, -16],
  [4, -13],
  [-32, 4],
]) {
  const town = urban(i, j)
  for (const axis of [0, 1])
    for (const sign of [-1, 1])
      for (const out of [-1, 1]) {
        const u = i * X + shift(j * Z),
          v = j * Z
        const first = { along: !!axis, index: axis ? i : j, dir: sign }
        const second = { along: !axis, index: axis ? j : i, dir: out }
        const from = roadPoint(first, (axis ? v : u) - sign * 291.7, 0)
        const to = roadPoint(second, (axis ? u : v) + out * 119.1, 0)
        const path = itinerary(from, to)
        assert(path && path.legs.length === 2)
        const a = path.legs[0],
          b = path.legs[1],
          k = corner(a, b)
        const opening = roadPoint(a, a.to - sign * k.entry)
        const p0 = arcAt(k, 0),
          p1 = arcAt(k, Math.PI / 2)
        const finish = roadPoint(b, b.along ? p1.z : p1.x)
        assert(Math.hypot(wrap(p0.x - opening.x), p0.z - opening.z) < 0.001)
        assert(Math.hypot(wrap(p1.x - finish.x), p1.z - finish.z) < 0.001)
        for (let now = 0; now < 48; now += starts) {
          const p = { now, mode: 'drive' }
          startDrive(p, path)
          const test = { i, j, axis, sign, out, town, now }
          let turning = false,
            stopped = false,
            touch = false
          for (let tick = 0; tick < 155 / dt; tick++) {
            const last = p.v
            const next = driveTrip(p, now % 2 === 0, dt)
            const decel = (last - p.v) / dt
            const jump = Math.hypot(wrap(next.x - p.x), next.z - p.z)
            const g = p.cruise.guide
            const diag = () => ({
              ...test,
              elapsed: +(p.now - now).toFixed(2),
              z: p.z - v,
              x: wrap(p.x - u),
              gap: g.to,
              turn: g.turning,
              leg: g.index,
              angle: p.heading,
              speed: p.v,
              goal: p.cruise.goal,
              last,
            })
            if (decel > stats.brake) {
              stats.brake = decel
              atBrake = diag()
            }
            const error = Math.abs(jump - p.v * dt)
            if (error > stats.largest) {
              stats.largest = error
              largest = diag()
            }
            if (!turning && g.turning) {
              turning = true
              if (town && signal(p.now, axis, startAt(i, j)) === 0) {
                stats.late++
                if (details.length < 3) details.push(diag())
              }
            }
            if (p.v < 0.19 && tick > 90 && g.index === 0) stopped = true
            const delta = next.heading - p.heading
            stats.ang = Math.max(stats.ang, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) / dt)
            const d = Math.min(Math.abs(lane(next.x, next.z)), Math.abs(next.z - v))
            stats.offset = Math.max(stats.offset, d)
            Object.assign(p, { x: next.x, z: next.z, heading: next.heading })
            p.now += dt
            stats.steps++
            assert(Number.isFinite(p.x + p.z + p.v + p.heading))
            if (tick % 2 === 0) {
              traffic(
                p,
                p.now,
                (car, ax, dir, col, row, distance) => {
                  if (distance > 10) return
                  stats.encounters++
                  stats.closest = Math.min(stats.closest, distance)
                  const margin = assertClear(p, car)
                  if (margin < stats.worst) {
                    stats.worst = margin
                    diagnostic = {
                      ...diag(),
                      opposing: ax === axis && dir !== sign,
                      across: ax !== axis,
                      id: car.seed,
                      du: wrap(car.x - p.x),
                      dv: car.z - p.z,
                      traffic: car.speed,
                    }
                  }
                  if (margin < 0) touch = true
                },
                14,
              )
            }
            if (g.parked) break
          }
          if (stopped) stats.stopped++
          if (touch) stats.touches++
          const offset = Math.hypot(wrap(path.stop.x - p.x), path.stop.z - p.z)
          if (!p.cruise.guide.parked || !turning || offset > 0.4) {
            stats.stalled++
            if (details.length < 3) details.push({ ...test, x: p.x, z: p.z, offset, guide: p.cruise.guide })
          } else stats.passed++
        }
      }
}
console.log({ stats, diagnostic, largest, atBrake, details })
assert.equal(stats.stalled, 0)
assert.equal(stats.late, 0)
assert.equal(stats.touches, 0)
assert(stats.largest < 0.078)
assert(stats.offset <= 5)
assert(stats.ang < 1.22)
assert(stats.brake < 6.4)
