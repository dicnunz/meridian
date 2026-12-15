// Exercise queued and free-flowing crossings. An axle takes the rail
// tangent, but it is the chord between both trucks that carries the
// corners of the saloon around the two tight bends at Bellwether.
import { strict as assert } from 'node:assert'
import { cityRoutes, frameAt } from '../src/borough/routes.js'
import { trafficControl, instant } from '../src/borough/dispatch.js'
import { atRail, tramAt, fleet } from '../src/borough/line.js'
import { truck, spindle, flank, endWall } from '../src/borough/lakeside/carriage.js'
import { sub, unit, lerp } from '../src/borough/axis.js'
const { abs, max, min } = Math
const time = +(process.argv[2] || 242)
const flow = +(process.argv[3] || 1)
const net = cityRoutes()
const tm = trafficControl(net, flow)
function axis(p, v, x, z, q, w, X, Z) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1]
  const sn = abs(w[0] * v[1] - w[1] * v[0]),
    cs = abs(w[0] * v[0] + w[1] * v[1])
  return max(
    abs(dx * v[0] + dz * v[1]) - x - X * cs - Z * sn,
    abs(dx * v[1] - dz * v[0]) - z - X * sn - Z * cs,
    abs(dx * w[0] + dz * w[1]) - X - x * cs - z * sn,
    abs(dx * w[1] - dz * w[0]) - Z - x * sn - z * cs,
  )
}
const bogie = (s) => lerp(atRail(s - spindle).p, atRail(s + spindle).p, 0.5)
let tests = 0,
  hits = 0,
  worst,
  near = 1e4
const stock = Array.from({ length: fleet }, (_, id) => ({ id }))
const closest = new Map()
const gates = new Set()
let blocked = 0
let delays = 0
let samples = 0
let idle = 0
let sims = 0
function run(begin, end) {
  tm.reset(begin)
  for (let i = 0; i < Math.ceil((end - begin) / instant); i++) {
    const t = begin + i * instant
    tm.simulate(t)
    sims++
    for (const b of stock) {
      const event = tramAt(t, b.id)
      const a = bogie(event.s - truck),
        f = bogie(event.s + truck)
      b.p = lerp(a, f, 0.5)
      b.v = unit(sub(f, a))
    }
    for (let d of tm.drivers) {
      samples++
      if (d.wait > 48) delays++
      if (d.speed < 0.18) idle++
      const g = d.run.gate
      if (g && abs(d.s - g.where) < g.stop * 0.661) {
        if (d.speed < 0.15) blocked++
        gates.add(d.run.id)
      }
      const { p, v } = frameAt(d)
      for (const { p: q, v: w, id } of stock) {
        if (abs(p[0] - q[0]) > 12 || abs(p[1] - q[1]) > 12) continue
        let gap = axis(p, v, 2.572, 1.114, q, w, endWall + 0.178, flank + 0.025)
        tests++
        let a = d.run.id + '-' + d.choice.dest.id
        if (gap < 0) hits++
        if (gap < near) {
          near = gap
          worst = {
            gap,
            at: t,
            car: d.id,
            run: a,
            gate: !!g,
            x: d.s,
            speed: d.speed,
            streetcar: id,
            p,
            v,
            q,
            w,
          }
        }
        if (gap < (closest.get(a) ?? 1e4)) closest.set(a, gap)
      }
    }
  }
}
console.time('sweep')
run(0, time)
for (let s of [1581, 2.46, 68, 514.278, 309.312, 410.994]) run(s, s + 37)
console.timeEnd('sweep')
console.table([...closest.entries()].sort((a, b) => a[1] - b[1]).slice(0, 9))
console.log({
  sims,
  flow,
  samples,
  idle: idle / samples,
  slow: delays / samples,
  tests,
  legs: closest.size,
  gates: gates.size,
  blocked,
  hits,
  worst,
})
assert(gates.size === 12)
assert.equal(hits, 0)
assert.equal(blocked, 0)
assert(near > 0.23)
assert(delays / samples < 0.019)
