// Reading the camera and contact windows in a different order, with
// and without an extra lap of the station, must give the same drivers.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { C, hash, wrap, setHeightMap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { atLane } from '../../../src/roads/movements.js'
import { service } from '../../../src/roads/pulse.js'
import { approach } from '../../../src/roads/readout.js'
const { abs, min, max, hypot } = Math
setHeightMap(surveyImage().rgba)
const net = streets(),
  start = performance.now(),
  { lanes } = service(net)
const wide = approach(),
  close = approach(),
  loop = approach()
const strict = process.argv.includes('--strict')
let compared = 0,
  queries = 0,
  seam = 0,
  interior = 0
const faults = {}
function fault(k, l, s) {
  const target = (faults[k] ??= { n: 0, sample: [] })
  target.n++
  if (target.sample.length < 3) target.sample.push([l.key, s])
}
function pose(p, v) {
  return hypot(wrap(v.x - p.x), v.z - p.z)
}
function read(f, p, t, range, l) {
  const a = new Map()
  f(
    p,
    t,
    (v, axis, dir, i, j, d) => {
      if (abs(d - pose(p, v)) > 0.0001 || d > range) fault('outside', l, [d, range])
      if (a.has(v.seed)) fault('twice', l, v.seed)
      if (!Number.isFinite(v.speed + v.fx + v.fz + v.angle + v.at + v.d + v.steer + v.x + v.z))
        fault('nan', l, v.seed)
      if (v.at < -0.0001 || v.at > v.route.length + 0.0001) fault('arc', l, [v.seed, v.at, v.route.length])
      a.set(v.seed, v)
    },
    range,
  )
  queries++
  return a
}
function match(a, b, l, range, p) {
  for (let [k, v] of a) {
    if (pose(p, v) > range - 0.001) continue
    const u = b.get(k)
    if (!u) {
      fault('missing', l, [v.lane, k, +pose(p, v).toFixed(2)])
      continue
    }
    compared++
    if (hypot(wrap(v.x - u.x), v.z - u.z) > 0.00001 || abs(v.d - u.d) + abs(v.speed - u.speed) > 0.00001)
      fault('different', l, k)
  }
}
const stride = Number(process.argv[2]) || 1
for (let l of lanes) {
  if (l.key % stride && !l.edge.f.fine) continue
  for (let ratio of [0, hash(l.key, 1, 8003)]) {
    const p = atLane(l, l.length * ratio)
    p.x = wrap(p.x)
    p.mode = 'walk'
    const t = hash(l.key, 8, 1134) * 226144
    const old = read(close, p, t, 197, l)
    const next = t + 0.02
    const a = read(wide, p, next, 526, l)
    const b = read(close, p, next, 197, l)
    match(a, b, l, 197, p)
    match(b, a, l, 197, p)
    for (let [k, v] of old) {
      const u = b.get(k)
      if (!u) {
        if (pose(p, v) < 196 && abs(v.z) < 49996) fault('vanished', l, k)
        continue
      }
      const diff = hypot(wrap(v.x - u.x), v.z - u.z)
      const estimate = 0.01 * (u.speed + v.speed)
      if (abs(diff - estimate) > 0.012) fault('slip', l, [v.lane, t, v.speed, u.speed, diff, k])
      interior++
    }
    const other = { ...p, x: p.x + (p.x < 0 ? C : -C) }
    const c = read(loop, other, next, 526, l)
    match(a, c, l, 526, p)
    match(c, a, l, 526, p)
    seam += c.size
  }
}
console.log({ seconds: (performance.now() - start) / 1e3, queries, compared, seam, interior })
console.log(JSON.stringify(faults))
if (strict) assert(!Object.keys(faults).length)
