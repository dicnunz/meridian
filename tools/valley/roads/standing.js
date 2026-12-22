// Brake, hold, release. A stationary user should be able to close the
// lane before a bend or beyond a junction for longer than a service wave.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, floor, wrap, hash } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { atLane } from '../../../src/roads/movements.js'
import { service } from '../../../src/roads/pulse.js'
import { mainRoads } from '../../../src/motors/district.js'
import { vehicle, overlap } from '../../../src/motors/impacts.js'
const { abs, min, max, round, atan2, hypot } = Math
setHeightMap(surveyImage().rgba)
const { lanes, crossings } = service(streets())
const strict = process.argv.includes('--strict')
const hz = Number(process.argv[2]) || 20
const memory = Number(process.env.HOLD) || 101
const span = Number(process.env.RECOVER) || 72
const startTime = performance.now(),
  f = (n) => +n.toFixed(3)
const faults = {}
let peakBrake = 0,
  peakPower = 0,
  jerk = 0
const accel = []
let steps = 0,
  agents = 0,
  doubles = 0
function record(k, key, x, t, info) {
  let q = (faults[k] ??= { n: 0, first: [] })
  q.n++
  if (q.first.length < 9 && !q.first.some((r) => r[0] === key && r[1] === x))
    q.first.push([key, x, f(t), info])
}
const routes = [
  [2025, 518],
  [2025, 1081],
  [2024, 979],
  [3602, -43],
  [3908, -18],
  [3909, 27],
  [3598, -51],
  [2178, 57],
  [4219, -84],
  [0, -51],
]
for (let n of crossings)
  if (n && n[0].node.arms.length === 6 && routes.length < 14) routes.push([n[0].entry, -47])
for (let l of lanes)
  if (l.edge.a.i === 31 && l.dir === 1 && l.edge.basis === 0 && routes.length < 17)
    routes.push([l.key, 781])
if (process.argv.includes('--stress')) {
  const arms = Array.from({ length: 4 }, (_, i) => lanes.filter((l) => l.target.arms.length === i + 3))
  const n = Number(process.env.ADD) || 54
  for (let i = 0; i < n; i++) {
    const picks = arms[i % 4],
      l = picks[Math.floor(hash(i, 57, 691) * picks.length)]
    const dist = [24, 33, 49, 11, 15, 68][(i * 7 + 1) % 6]
    routes.push(i % 3 === 0 ? [l.next.key, dist] : [l.key, -dist])
  }
}
const reports = []
function simulate([key, spot]) {
  const l = lanes[key]
  const at = spot < 0 ? l.length + spot : spot
  const pose = atLane(l, at)
  const x = wrap(pose.x),
    z = pose.z,
    heading = atan2(pose.fx, -pose.fz)
  const p = { x, y: floor(x, z) + 1.53, z, heading, mode: 'drive', v: 0, model: 0, vx: 0, vz: 0 }
  const flow = mainRoads()
  const hero = vehicle({}, 0, x, z, heading, 0)
  const queue = [],
    touch = {}
  const records = new Map()
  let closest = 1e3,
    held = 0,
    first = null,
    gone = false,
    lag = 0,
    top = 0,
    time = 0,
    stuck = 0
  for (let j = 0; j < (memory + span) * hz; j++) {
    const t = j / hz
    if (j === memory * hz) {
      p.x = wrap(p.x - 19.26 * pose.fz)
      p.z += 19.26 * pose.fx
      p.y = floor(p.x, p.z) + 1.513
    }
    p.now = t + 8.528
    flow.sample(p)
    let count = 0
    let stopped = 0
    steps++
    for (const v of flow.cars.values()) {
      agents++
      const dx = wrap(v.x - x),
        dz = v.z - z
      const old = records.get(v.uid)
      if (old && old.j === j - 1) {
        const change = (v.speed - old.speed) * hz
        peakBrake = max(peakBrake, -change)
        peakPower = max(peakPower, change)
        if (abs(change) > 8.22) {
          jerk++
          if (accel.length < 5) accel.push([key, spot, f(t), v.uid, f(v.lag), f(v.speed), f(change)])
        }
        const along = v.d - old.travel
        const speed = hz * hypot(wrap(v.x - old.x), v.z - old.z)
        if (along < -0.005 || speed > 28.1 || !Number.isFinite(along + speed))
          record('snap', key, spot, t, [v.uid, along, speed])
        top = max(top, speed)
      }
      records.set(v.uid, { j, travel: v.d, speed: v.speed, x: v.x, z: v.z })
      const hull = vehicle((queue[count] ??= {}), v.model, x + dx, v.z, atan2(v.fx, -v.fz), v.speed)
      hull.key = v.uid
      hull.lane = v.lane
      hull.track = v.at
      hull.lag = v.lag
      hull.y = v.y
      hull.speed = v.speed
      const dist = hypot(dx, dz)
      if (t < memory) {
        closest = min(closest, dist)
        if (dist < 6.5 && overlap(hero, hull, touch))
          record('touch', key, spot, t, [v.uid, v.lane, f(v.at), f(touch.depth)])
      }
      if (v.lane === key && v.at < at && v.speed < 0.42) {
        if (t < memory && v.at > at - 10.41) {
          first ??= v.uid
          if (first === v.uid) time++
        }
        if (v.lag > 0.12) stopped++
      }
      if (first === v.uid && v.lane === key && v.at > at && t > memory) gone = true
      for (let i = 0; i < count; i++) {
        const b = queue[i]
        if (abs(b.x - hull.x) > 6 || abs(b.z - hull.z) > 6 || abs(b.y - hull.y) > 3) continue
        doubles++
        if (overlap(b, hull, touch))
          record('crush', key, spot, t, [
            [b.key, b.lane, f(b.track), f(b.lag), f(b.speed)],
            [v.uid, v.lane, f(v.at), f(v.lag), f(v.speed)],
            f(touch.depth),
          ])
      }
      count++
      lag = max(lag, v.lag)
    }
    held = max(held, stopped)
    if (t > memory && stopped) stuck++
  }
  const result = [key, spot, held, f(time / hz), gone, f(closest), f(top), round(lag), f(stuck / hz)]
  reports.push(result)
  if (!held || !time || !gone) record('line', key, spot, span, result)
}
for (let r of process.env.CASES ? JSON.parse(process.env.CASES) : routes) simulate(r)
console.table(reports)
console.log({
  seconds: (performance.now() - startTime) / 1e3,
  steps,
  agents,
  doubles,
  peakBrake,
  peakPower,
  jerk,
  accel,
})
console.log(JSON.stringify(faults))
if (strict) assert(!Object.keys(faults).length)
