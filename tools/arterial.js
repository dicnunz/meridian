import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, Z, shift, hash } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { crossings, railWindow } from '../src/borough/arterial.js'
import { carAt } from '../src/traffic.js'
import { cityNetwork } from '../src/borough/network.js'
import { trafficControl } from '../src/borough/dispatch.js'
import { frameAt } from '../src/borough/routes.js'
import { serviceClock, phaseDistance, state } from '../src/borough/timing.js'
import { atRail, tramAt } from '../src/borough/line.js'
setHeightMap(readFileSync(process.argv[2]))
const { sin, cos, abs, min, max, hypot } = Math
const city = cityNetwork(),
  road = trafficControl()
const nodes = city.nodes.filter((n) => n.i === -7 && n.degree === 4 && n.signal)
assert.equal(nodes.length, 3)
const rate = Z / 144
let worst = 0,
  acc = 0,
  jump = 0,
  spacing = Infinity,
  peak = 0,
  low = 1e7,
  after = Infinity,
  checks = 0
for (let { z, pass } of crossings()) {
  for (let i = 0; i <= 360; i++) {
    let x = (i + 0.170231) / 18 - 10
    let free = pass + x
    let last
    let prev
    for (let j = -600; j < 600; j++) {
      let t = free + j / 60
      let source = (t - free) * rate
      const w = railWindow(z + source, 1, t)
      let q = source + (w?.distance ?? 0)
      const speed = w?.speed ?? rate
      if (q > 0 && last < 0) after = min(after, abs(t - pass))
      if (prev !== undefined) {
        const travel = (q - last) * 60
        const error = abs(speed + prev - 2 * travel) * 0.5
        jump = max(jump, error)
        acc = max(acc, abs(speed - prev) * 60)
      }
      peak = max(peak, speed)
      low = min(low, speed)
      if (abs(q) > 95) worst = max(worst, abs(q - source))
      let back = source - 3.83 * rate
      const w2 = railWindow(z + back, 1, t)
      spacing = min(spacing, q - back - (w2?.distance ?? 0))
      prev = speed
      last = q
      checks++
    }
  }
}
console.log({ worst, acc, jump, spacing, peak, low, after, checks })
const errors = []
let through = 0,
  lights = 0,
  red = 0,
  amber = 0,
  close = 100,
  where,
  tram = 0,
  hits = 0
const range = Number(process.argv[3] || 190)
road.reset(0)
const prev = new Map()
let near = 100
for (let i = 0; i < 10 * range; i++) {
  let t = i * 0.1
  road.simulate(t)
  let streets = []
  for (let d of road.drivers) {
    const f = d.run
    if (f.link.junction.i !== -7 && f.link.partner.i !== -7) continue
    streets.push({ ...frameAt(d), d })
  }
  let tracks = []
  for (let id = 0; id < 7; id++) {
    const { p, v } = atRail(tramAt(serviceClock(t), id).s)
    if (abs(p[0] + 758) < 103) tracks.push({ p, v, id })
  }
  for (let dir of [-1, 1])
    for (let k = 0; k < 4; k++)
      for (let group = 0; group < 3; group++)
        for (let zone of [5, 6]) {
          const w = carAt(1, -13, zone, k, dir, group, t, false)
          if (hash(w.seed - k, 80763, 4295) * 3.79 + 0.41 < k) continue
          let x = w.x - bell.x,
            z = w.z - bell.z
          if (abs(z) > 339) continue
          through++
          let along = sin(w.angle),
            depth = cos(w.angle)
          for (let n of nodes) {
            const arm = n.links.find((l) => l.edge.trunk && l.dir[1] * dir < 0)
            const st = arm.point(arm.cut + 5.16)
            const gap = dir * (st[1] - z)
            let lead = prev.get(w.seed)
            if (gap <= 0 && lead !== undefined && dir * (st[1] - lead) > 0) {
              lights++
              const a = state(arm, t)
              if (a === 0) {
                red++
                if (errors.length < 4)
                  errors.push([
                    'Red',
                    n.j,
                    t,
                    dir,
                    k,
                    group,
                    gap,
                    phaseDistance(t, crossings()[+(n.j > 0)].pass),
                  ])
              }
              if (a === 1) amber++
            }
          }
          prev.set(w.seed, z)
          for (let q of streets) {
            if (abs(q.p[1] - z) > 17.5 || abs(q.p[0] - x) > 17.5) continue
            for (let a of [-1.42, 0, 1.42])
              for (let b of [-1.42, 0, 1.42]) {
                const d = hypot(x + a * along - q.p[0] - b * q.v[0], z + a * depth - q.p[1] - b * q.v[1])
                if (d < close) {
                  close = d
                  where = [t, k, dir, [x, z], q.p, q.d.id, q.d.speed, q.d.run.link.partner.id]
                }
                if (d < 1.95) {
                  hits++
                  if (errors.length < 4)
                    errors.push(['Contact', t, [x, z], d, q.p, q.d.id, dir, q.d.run.link.partner.id])
                }
              }
          }
          for (let q of tracks) {
            if (abs(q.p[1] - z) > 14 || abs(q.p[0] - x) > 18) continue
            for (let a of [-1.42, 0, 1.42])
              for (let b = -8; b <= 8; b += 1) {
                const d = hypot(x + a * along - q.p[0] - b * q.v[0], z + a * depth - q.p[1] - b * q.v[1])
                near = min(near, d)
                if (d < 2.33) {
                  tram++
                  if (errors.length < 4) errors.push(['Tram', t, z, x, d, q.p])
                }
              }
          }
        }
}
console.log({ range, through, lights, red, amber, tram, hits, near, close, where, errors })
assert(peak < 16.67 && acc < 4 && low > 5 && spacing > 8 && after > 2.2 && jump < 0.01 && worst === 0)
assert.equal(tram + hits + red, 0)
