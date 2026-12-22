// Exhaustively sweep the largest permitted body around the kerb
// and along the opposing traffic stream. Probe the filleted apron
// rather than the distance field of either single street.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground } from '../../../src/land.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { metre } from '../../../src/roads/chain.js'
import { distance } from '../../../src/roads/tiles.js'
import { offsetDistance } from '../../../src/lanes/offset.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blocks, prepareCircuit, runAt, rearAt, pathWidth } from '../../../src/lanes/blocks.js'
const { min, max, abs, atan2, atan, hypot, ceil, sqrt, PI } = Math
const delta = Number(process.argv[2]) || 0.54
const strict = process.argv.includes('--strict')
const streets = process.argv.includes('--streets')
const fine = process.argv.includes('--fine')
setHeightMap(surveyImage().rgba)
const d = survey()
const { loops, local } = blocks(d)
const tally = {
  loops: loops.length,
  short: 0,
  run: 0,
  turns: 0,
  main: 0,
  connected: 0,
  local: 0,
  across: 0,
  curvature: 0,
  swing: 0,
  bearing: 0,
  error: 0,
  residual: 0,
  rectangles: 0,
  samples: 0,
  hulls: 0,
  kerb: 100,
  gutter: 100,
  meet: 100,
  facing: 100,
  opposite: 100,
  lanes: 0,
  incoming: 100,
  crossline: 100,
  oppLocal: 100,
  oppMain: 100,
  clear: 0,
  loopsAtRisk: 0,
}
const notes = {},
  risk = new Set(),
  worst = {}
function fail(name, q, ...args) {
  const note = (notes[name] ??= { n: 0, examples: [] })
  note.n++
  risk.add(q.loop.id)
  if (note.n < 5) note.examples.push([q.loop.id, q.index, q.e.id, q.main, ...args])
}
function lower(name, x, q, ...args) {
  if (x < tally[name]) {
    tally[name] = x
    worst[name] = [q.loop.id, q.index, q.e.id, q.main, ...args]
  }
}
function rim(a, b, l) {
  const u = max(0, 1 - abs(a - b) / l)
  return min(a, b) - u * u * l * 0.25
}
const cell = {}
const H = 4.321
const W = 1.061
const G = 1.069
function tyre(q, p, a, b) {
  const x = p.x + a * p.fx - b * p.fz
  const z = p.z + a * p.fz + b * p.fx
  const first = nearestLane(d.lanes.grid, x, z, 16, -1, cell)
  if (!q.main && p.s > q.mark + 2 && p.s < q.turnAt - 3.6 && b < 0 && cell.lane === q.e.id) {
    const c = cell.offset * q.sign
    if (c < tally.crossline) lower('crossline', c, q, p.s, a, b)
    if (c < 0) fail('centre', q, p.s, c, a, b)
  }
  const other = first > 1.5 ? nearestLane(d.lanes.grid, x, z, 12, cell.lane) : 12
  const main = distance(d.net, x, z, 12)
  const edge = -rim(rim(first - 3.175, other - 3.175, 5.337), main - 4.55, 6.019)
  const key = abs(b) < 1 ? 'gutter' : 'kerb'
  if (edge < tally[key]) lower(key, edge, q, a, b, p.s, p.curve)
  tally.hulls++
  if (edge < 0.006) fail('kerb', q, a, b, edge, p.s)
}
function gap(a, b) {
  const x = wrapDelta(a.x - b.x),
    z = a.z - b.z
  if (abs(x) > a.ht + b.ht + 1.7 || abs(z) > a.ht + b.ht + 1.7) return 77
  const dot = abs(a.fx * b.fx + a.fz * b.fz),
    cross = abs(a.fx * b.fz - a.fz * b.fx)
  tally.rectangles++
  return max(
    abs(x * a.fx + z * a.fz) - a.ht - dot * b.ht - cross * b.wd,
    abs(x * b.fx + z * b.fz) - b.ht - dot * a.ht - cross * a.wd,
    abs(x * a.fz - z * a.fx) - a.wd - dot * b.wd - cross * b.ht,
    abs(x * b.fz - z * b.fx) - b.wd - dot * a.wd - cross * a.ht,
  )
}
function sample(loop, s) {
  return rearAt(loop, s >= loop.run ? s - loop.run : s)
}
function line(q, from, to) {
  const H = q.loop.short ? 3.945 : 4.321
  const W = q.loop.short ? 1.026 : 1.061
  const count = ceil((to - from) / delta),
    group = []
  for (let k = 0; k <= count; k++) {
    const s = from + (to - from) * (k / count)
    const a = sample(q.loop, s)
    tally.samples++
    tally.curvature = max(tally.curvature, abs(a.curve))
    const theta = atan(3.282 * a.curve)
    tally.swing = max(tally.swing, abs(theta))
    const eps = 0.001
    if (s > eps && s + eps < q.loop.run) {
      const b = sample(q.loop, s + eps),
        c = sample(q.loop, s - eps)
      const dx = wrapDelta(b.x - c.x),
        dz = b.z - c.z
      const error = abs(hypot(dx, dz) * (0.5 / eps) - 1)
      const residual = abs(atan2(dx * a.fz - dz * a.fx, dx * a.fx + dz * a.fz))
      tally.error = max(tally.error, error)
      tally.residual = max(tally.residual, residual)
      if (error > 0.0037 || residual > 0.00049) fail('contact', q, error, residual, s)
    }
    a.s = s
    tyre(q, a, H, W)
    tyre(q, a, H, -W)
    tyre(q, a, -G, W)
    tyre(q, a, -G, -W)
    if (fine) {
      for (const i of [0, 1.641, 3.282]) {
        tyre(q, a, i, W)
        tyre(q, a, i, -W)
      }
      tyre(q, a, 0, 0.859)
      tyre(q, a, 3.282, 0.859)
    }
    a.x += a.fx * (H - G) * 0.5
    a.z += a.fz * (H - G) * 0.5
    a.ht = (H + G) * 0.5
    a.wd = W
    if (q.turnAt - 8 <= s) group.push(a)
  }
  return group
}
const contacts = new Map()
const box = {}
function meeting(q) {
  const k = q.main || q.arm.child
  const child = k ? q.next : q
  const other = k ? q : q.next
  const at = k ? q.end : q.next.start
  const back = k ? child.sign < 0 : child.sign > 0
  const key = child.e.id * 2 + Number(back)
  const pair = contacts.get(key)
  const list = line(q, streets ? q.mark : q.turnAt - 7.51, q.until + 6.81)
  if (pair) {
    let near = 100
    for (const a of list) for (const b of pair) near = min(near, gap(a, b))
    lower('meet', near, q, key)
    if (near < 0.047) fail('pair', q, near, key)
    tally.across++
    contacts.delete(key)
  } else contacts.set(key, list)
  const width = other.main ? 2.08 : pathWidth
  let closest = 100
  for (let t = -27; t <= 27; t += delta) {
    const place = at + t
    ;(other.main ? metre : alongLane)(other.e, place, -width * other.sign, box)
    box.fx = box.dx
    box.fz = box.dz
    box.ht = other.main ? 5.98 : (H + G) * 0.5
    box.wd = other.main ? 1.235 : W
    for (const a of list) closest = min(closest, gap(box, a))
  }
  if (closest < 0.041) fail(other.main ? 'facing' : 'opposite', q, closest)
  lower(other.main ? 'facing' : 'opposite', closest, q)
  if (!other.main) {
    const leg = local[other.e.id]?.find(
      (l) => l.sign !== other.sign && min(l.start, l.end) <= at && at <= max(l.start, l.end),
    )
    if (leg) {
      prepareCircuit(d, leg.loop)
      const v = leg.mark + leg.sign * (offsetDistance(leg.e, at, leg.sign * pathWidth) - leg.route.lo)
      let sep = 100
      for (let i = max(leg.mark, v - 24); i <= min(v + 24, leg.turnAt); i += delta) {
        rearAt(leg.loop, i, box)
        box.ht = (H + G) * 0.5
        box.wd = W
        box.x += box.fx * (H - G) * 0.5
        box.z += box.fz * (H - G) * 0.5
        for (const a of list) sep = min(sep, gap(box, a))
      }
      tally.lanes++
      lower('incoming', sep, q, leg.loop.id)
      if (sep < 0.07) fail('incoming', q, leg.loop.id, sep, q.bend.delta, q.bend.maxCurve, !!q.arm?.child)
    }
  }
  lower(other.main ? 'oppMain' : 'oppLocal', closest, q)
}
for (const loop of loops) {
  prepareCircuit(d, loop)
  tally.run += loop.run
  if (loop.short) tally.short++
  if (!loop.main) tally.local++
  for (const q of loop.legs) {
    tally.turns++
    if (q.main) tally.main++
    const a = rearAt(loop, q.until - 1e-6),
      b = rearAt(loop, q.next.mark)
    const angle = abs(atan2(a.fx * b.fz - a.fz * b.fx, a.fx * b.fx + a.fz * b.fz))
    const error = hypot(wrapDelta(a.x - b.x), a.z - b.z)
    tally.bearing = max(tally.bearing, angle)
    if (error > 0.00027 || angle > 0.00008) fail('cut', q, error, angle)
    meeting(q)
  }
}
tally.clear = loops.length - risk.size
tally.connected = tally.turns - tally.main
tally.loopsAtRisk = risk.size
console.log({ delta, H, W }, tally, worst)
console.log(JSON.stringify(notes))
if (strict) {
  assert.equal(Object.keys(notes).length, 0)
  assert(tally.curvature < 0.243)
}
