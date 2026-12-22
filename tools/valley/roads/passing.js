// Long moving and stationary obstacles on the actual service network.
// Inspect both lanes through a pass, the entire body of the bicycle
// and its return into the traffic stream. Coordinates are metres.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, floor, wrap, hash } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { atLane } from '../../../src/roads/movements.js'
import { service } from '../../../src/roads/pulse.js'
import { mainRoads } from '../../../src/motors/district.js'
import { vehicle, overlap } from '../../../src/motors/impacts.js'
const { abs, min, max, floor: index, atan2, hypot } = Math
setHeightMap(surveyImage().rgba)
const { lanes } = service(streets())
const hz = Number(process.argv[2]) || 24
const roads = lanes.filter((l) => l.length > 620 && !l.to.dead && !l.from.dead)
const strict = process.argv.includes('--strict')
const faults = {},
  samples = { cases: 0, passes: 0, brakes: 0, yielded: 0, agents: 0, total: 0, conflicts: 0 }
let gap = 1e5,
  lateral = 0,
  peak = 0,
  worst = 0,
  closest = 1e5
const f = (n) => +n.toFixed(3)
let id, start
function record(k, t, a, b, dist) {
  const g = (faults[k] ??= { count: 0, list: [] })
  g.count++
  if (g.list.length < 6 && !g.list.some((v) => v[0] === id))
    g.list.push([id, start, f(t), a.uid - 1e9, f(dist), f(a.speed), f(a.offset), b?.uid - 1e9])
}
const hulls = [],
  test = {}
const q = {}
function drive(caseId) {
  id = caseId
  const l = roads[index(hash(id, 5433, 20) * roads.length)]
  const lane = l.key
  const flow = mainRoads()
  const mode = id % 2 ? 'walk' : 'bike'
  const action = index(id / 2) % 5
  const forward = action === 2 || action === 3 ? (mode === 'walk' ? 1.68 : 5.496) : 0
  const right = action === 4 ? (mode === 'walk' ? 1.748 : 4.35) * (id % 4 === 0 ? -1 : 1) : 0
  const offset = [0.14, 1.94, 1.611, 0.27, 0][action]
  const s = l.length * 0.291
  const time = hash(id, 42, 76) * 48
  start = [lane, mode, action, f(time)]
  const p = { mode, bike: {}, yaw: 0, v: forward }
  const last = new Map()
  samples.cases++
  const duration = Number(process.env.DURATION) || 48
  for (let j = 0; j < hz * duration; j++) {
    samples.total++
    const t = j / hz
    atLane(l, s + t * forward, q)
    const y = offset + (t - 16) * right
    p.now = t + time
    p.x = wrap(q.x - q.fz * y)
    p.z = q.z + q.fx * y
    p.y = floor(p.x, p.z) + 1.59
    p.vx = forward * q.fx - right * q.fz
    p.vz = forward * q.fz + right * q.fx
    p.bike.heading = p.yaw = right ? atan2(p.vx, -p.vz) : atan2(q.fx, -q.fz)
    flow.sample(p)
    let n = 0
    for (const a of flow.cars.values()) {
      samples.agents++
      const dx = wrap(a.x - p.x),
        dz = a.z - p.z
      const d = hypot(dx, dz)
      const old = last.get(a.seed)
      if (old?.j === j - 1) {
        const advance = a.d - old.d
        const lat = hz * abs(a.offset - old.offset)
        if (a.brake && d < 80) samples.brakes++
        if (a.givingWay) samples.yielded++
        if (old.ahead && a.lane === lane && a.at >= s + t * forward && a.speed > forward) samples.passes++
        peak = max(peak, advance * hz)
        worst = max(worst, hz * abs(a.speed - old.speed))
        lateral = max(lateral, lat)
        if (advance < -0.002 || advance * hz > 24.68 || lat > 1.8)
          record('motion', t, a, null, advance * hz)
      }
      last.set(a.seed, {
        j,
        d: a.d,
        speed: a.speed,
        offset: a.offset,
        ahead: a.lane === lane && a.at < s + t * forward,
      })
      if (abs(dz) > 115 || abs(dx) > 115) continue
      const hull = vehicle((hulls[n] ??= {}), a.model, dx, dz, atan2(a.fx, -a.fz), a.speed)
      hull.y = a.y
      hull.driver = a
      if (d < 7 && abs(a.y - p.y + 1.59) < 2.3) {
        const length = mode === 'bike' ? 0.769 : 0
        for (let v of length ? [length, 0, -length] : [0]) {
          const x = dx - Math.sin(p.yaw) * v,
            z = dz + Math.cos(p.yaw) * v
          const along = max(0, abs(a.fx * x + a.fz * z) - a.half + 0.318)
          const side = max(0, abs(a.fx * z - a.fz * x) - a.width + 0.318)
          const clearance = hypot(along, side) - 0.318 - 0.341
          if (clearance < 0) record('person', t, a, null, clearance)
          gap = min(gap, clearance)
          if (!right && a.lane === lane && abs(a.at - s - t * forward) < 2.8)
            closest = min(closest, clearance)
        }
      }
      for (let i = 0; i < n; i++) {
        const b = hulls[i]
        if (abs(dx - b.x) > 6.22 || abs(dz - b.z) > 6.22 || abs(a.y - b.y) > 2.18) continue
        samples.conflicts++
        if (overlap(hull, b, test)) record('collision', t, a, b.driver, test.depth)
      }
      n++
    }
  }
}
const run = Number(process.env.ADD) || 64
for (let i of process.env.CASES ? JSON.parse(process.env.CASES) : Array.from({ length: run }, (_, i) => i))
  drive(i)
console.log({ samples, gap, lateral, peak, worst, closest })
console.log(JSON.stringify(faults))
if (strict) {
  assert(!Object.keys(faults).length)
  assert(samples.brakes && samples.passes)
}
