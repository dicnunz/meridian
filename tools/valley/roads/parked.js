// Park in an actual lane, leave opposite the driver, at the driver's door,
// or on the verge, and release the lane after several platoons. Check
// both the passenger hull and the continuous trajectories of overtakes.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, floor, wrap, hash } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { service } from '../../../src/roads/pulse.js'
import { atLane } from '../../../src/roads/movements.js'
import { mainRoads } from '../../../src/motors/district.js'
import { vehicle, overlap } from '../../../src/motors/impacts.js'
import { freeBay, stand } from '../../../src/motors/claims.js'
import { registered } from '../../../src/carshare.js'
const { atan2, min, max, abs, hypot } = Math
setHeightMap(surveyImage().rgba)
const { lanes } = service(streets())
const hz = Number(process.env.HZ) || 20,
  count = Number(process.argv[2]) || 32
let frames = 0,
  passes = 0,
  waits = 0,
  peakRate = 0,
  brake = 0,
  top = 0,
  closing = 0,
  bypass = 0
const trouble = {},
  f = (x) => +x.toFixed(3)
function visit(index) {
  const l = lanes[Math.floor(hash(586, index, 1161) * lanes.length)]
  const at = index % 5 === 0 ? l.length - 34 : index % 5 === 1 ? 21 : (l.finish + l.start) * 0.5
  const pose = atLane(l, at),
    v = index % 8
  const heading = atan2(pose.fx, -pose.fz)
  const u = [0, 0, 1.26, -0.78, 0.45, 1.54, 0.32, 0][index % 8]
  const x = wrap(pose.x - u * pose.fz),
    z = pose.z + u * pose.fx
  const h = floor(x, z)
  const bay = registered('test', x, z, heading, v * 16, h)
  bay.moved = true
  stand(bay)
  const near = [-2, 1.97, 15.24][index % 3]
  const p = {
    x: wrap(x - near * pose.fz),
    z: z + near * pose.fx,
    mode: 'walk',
    v: 0,
    vx: 0,
    vz: 0,
    y: 0,
    heading,
  }
  p.y = floor(p.x, p.z) + 1.72
  const flow = mainRoads(),
    parked = vehicle({}, v, x, z, heading, 0)
  const seen = new Set(),
    held = new Set(),
    faults = new Set()
  const region = [],
    bodies = [],
    clip = {}
  const fault = (k, a, b) => {
    if (faults.has(k)) return
    faults.add(k)
    const t = (trouble[k] ??= { n: 0, first: [] })
    t.n++
    const key = (a) => [a.lane, a.seed, f(a.at - at), f(a.gap), f(a.speed), f(a.offset), f(a.slip || 0)]
    if (t.first.length < 4) t.first.push([index, l.key, f(at), f(p.now), ...key(a), ...(b ? key(b) : [])])
  }
  const duration = Number(process.env.HOLD) || 120
  for (let i = 0; i < (duration + 40) * hz; i++) {
    p.now = 8.528 + i / hz
    if (i === duration * hz) {
      freeBay('test')
      p.x = wrap(x - 17.28 * pose.fz)
      p.z = z + 17.28 * pose.fx
      p.y = floor(p.x, p.z) + 1.72
    }
    flow.sample(p)
    region.length = 0
    for (const a of flow.cars.values()) {
      const dx = wrap(a.x - x),
        dz = a.z - z
      if (abs(dx) > 83 || abs(dz) > 83) continue
      if (a.last && a.last.i === i - 1) {
        const dist = hypot(wrap(a.x - a.last.x), a.z - a.last.z)
        if (dist * hz > 33.15) fault('leap', a)
        peakRate = max(peakRate, dist * hz)
        brake = max(brake, (a.last.speed - a.speed) * hz)
        top = max(top, abs(a.offset - a.last.offset) * hz)
      }
      a.last = { i, x: a.x, z: a.z, speed: a.speed, offset: a.offset }
      frames++
      if (i < duration * hz && a.lane === l.key) {
        if (a.at > at + 2.54 && a.at < at + 8 && abs(a.offset) > 0.34 && i > hz * 2 && !seen.has(a.seed)) {
          seen.add(a.seed)
          passes++
        }
        if (a.speed < 0.41 && a.at < at && !held.has(a.seed)) {
          held.add(a.seed)
          waits++
        }
      }
      if (process.env.WATCH && i % 5 === 0 && a.lane === l.key && abs(a.at - at) < 52) {
        console.log(
          [
            index,
            f(p.now),
            a.seed,
            f(a.at - at),
            f(a.speed),
            f(a.offset),
            f(a.slip || 0),
            f(a.gap),
            f(a.stop),
            f(a.limit),
            !!a.passLock,
            f(a.lag),
          ].join(' '),
        )
      }
      const id = region.length
      const b = vehicle((bodies[id] ??= {}), a.model, x + dx, a.z, atan2(a.fx, -a.fz), a.speed)
      if (i < duration * hz && abs(dx) < 6 && abs(dz) < 6 && overlap(parked, b, clip)) fault('bay', a)
      if (i < duration * hz && flow.occupied(p.x, p.y, p.z, 0.267)) fault('foot', a)
      for (let j = 0; j < id; j++) {
        const other = region[j]
        if (abs(wrap(a.x - other.x)) > 6 || abs(a.z - other.z) > 6 || abs(a.y - other.y) > 1.87) continue
        closing++
        if (overlap(bodies[j], b, clip)) fault('impact', a, other)
      }
      region.push(a)
    }
  }
  if (seen.size) bypass++
}
const t0 = performance.now()
if (process.env.ONLY) for (let i of process.env.ONLY.split(',')) visit(+i)
else for (let i = 0; i < count; i++) visit(i)
console.log({
  frames,
  passes,
  waits,
  bypass,
  closing,
  peakRate,
  brake,
  top,
  seconds: f((performance.now() - t0) / 1000),
})
console.log(JSON.stringify(trouble))
if (process.argv.includes('--strict')) {
  assert.deepEqual(trouble, {})
  assert(top < 1.785 && brake < 8.16)
  if (!process.env.ONLY && count >= 24)
    assert(passes > count && waits > count * 0.5 && bypass > count * 0.32)
}
