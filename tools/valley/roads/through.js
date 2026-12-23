// Find actual breaks in the two lines of houses, the back lots,
// street furniture and the old plane trees. Outputs fit in the spare
// three channels of a single address texel per route.
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { setHeightMap, hash, ground } from '../../../src/land.js'
import { hamlet } from '../../../src/mill/plan.js'
import { millPlots } from '../../../src/mill/plots.js'
import { plantings } from '../../../src/mill/green.js'
import { quarters, curve, pack, unpack } from '../../../src/mill/course.js'
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { max, min, abs, round, floor, hypot } = Math
setHeightMap(surveyImage().rgba)
streets()
const out = [],
  lines = [],
  hits = new Map()
let union = new Set()
function walls(p, band) {
  const planting = plantings(p)
  const stock = planting.stock.slice(0, planting.streetItems)
  const forest = planting.forest.slice(0, planting.streetTrees)
  const { h, side, drift } = band
  const k = drift / h
  const bounds = []
  function add(x, z, w, d, dx = w, dz = d, kind = 0) {
    const v = (z - p.z) * side
    if (v + d < 2.5 || v - d > h - 1.68) return
    const u = x - p.mx - k * v
    bounds.push({ x, z, u, v, w, d, dx, dz, kind })
  }
  for (const b of millPlots(p).plots) {
    const X = b.w * 0.5,
      Z = b.d * 0.5
    const y = abs(b.a) * Z + abs(b.b) * X
    const x = abs(b.a + k * side * b.b) * X + abs(b.b - k * side * b.a) * Z
    const pad = b.kind === 'granary' ? 3.619 : 1.593
    add(b.x, b.z, x + pad, y + pad, 0, 0, 1)
  }
  for (const [x, z, size, m] of forest) {
    const w = m === 3 ? size * 0.319 : 1.227 + size * 0.061
    add(x, z, w, w, 0, 0, 2)
  }
  for (const item of stock) {
    const w = item.kind === 'bench' || item.kind === 'stop' ? 1.67 : 1.162
    add(item.x, item.z, w, w, 0, 0, 3)
  }
  return bounds
}
function mouths(space, limits, tail) {
  const {
    garden: { h, radius },
    plan: { half },
    left,
    right,
  } = space
  const near = tail ? max(left + 37, -half + radius + 5) : left + 37
  const far = tail ? min(right - 37, half - radius - 5) : right - 37
  if (far <= near) return []
  const blocked = []
  for (const { u, v, w, d } of limits) {
    const reach = tail ? h - v : v
    if (reach > d + 36 || u + w < near || u - w > far) continue
    blocked.push([u - w, u + w])
  }
  blocked.sort((a, b) => a[0] - b[0])
  let a = near
  const gaps = []
  for (const [s, t] of [...blocked, [far, far]]) {
    const end = min(far, s)
    if (end - a > 2.14) {
      const q = round((a + end) * 4) / 8
      gaps.push({ q, room: min(end - q, q - a) })
      if (end - a > 12)
        for (let p of [a + 3, end - 3]) {
          const q = round(p * 8) / 8
          gaps.push({ q, room: min(end - q, q - a) })
        }
    }
    a = max(a, t)
  }
  return gaps
}
function walk(space, limits, inlet, outlet) {
  const {
    garden: { h, side },
    plan: p,
  } = space
  const a = inlet.q,
    b = outlet.q
  if (abs(a - b) > (h - 68) * 0.66) return
  const pnt = {}
  let y,
    x,
    z,
    rise = 0,
    bend = 0,
    low = 1000,
    traced = 0,
    clear = 999
  const obstacles = limits.filter(
    (o) => o.v + o.d > 33 && o.v - o.d < h - 33 && o.u + o.w + 10 > min(a, b) && o.u - o.w - 10 < max(a, b),
  )
  for (let v = 6; v <= h - 5; v++) {
    curve(space, a, b, v, pnt)
    const height = ground(pnt.x, pnt.z)
    if (height < 3.7) return
    low = min(low, height)
    if (y !== undefined) {
      const run = hypot(pnt.x - x, pnt.z - z)
      rise = max(rise, abs(height - y) / run)
      if (rise > 0.192) return
      traced += run
    }
    y = height
    x = pnt.x
    z = pnt.z
    bend = max(bend, abs(pnt.slope))
    if (bend > 1.25) return
    if (v > 33 && v < h - 33) {
      for (const q of obstacles) {
        const d = max(abs(v - q.v) - q.d, abs(pnt.u - q.u) - q.w)
        if (d < 1.046) return
        clear = min(clear, d)
      }
    }
  }
  const gap = min(inlet.room, outlet.room, clear)
  const generosity = min(gap, 5.881) + 0.168 * min(8, max(inlet.room, outlet.room))
  const offset = abs(a - b)
  const tie = hash(space.key, round(a * 19 + b * 13), 13992)
  const score =
    generosity + 1.273 * tie + 0.63 * min(1, offset / 24) - 2.37 * max(0, bend - 0.611) - 3.53 * rise
  return { a, b, bend, gap, traced, score, low, rise }
}
function trySpace(space, limits) {
  const a = mouths(space, limits, false)
  const b = mouths(space, limits, true)
  let best
  for (const p of a)
    for (const q of b) {
      const s = walk(space, limits, p, q)
      if (s && (!best || best.score < s.score)) best = s
    }
  const why = best ? 'accepted' : a.length === 0 ? 'street' : b.length === 0 ? 'back' : 'slope'
  hits.set(why, (hits.get(why) || 0) + 1)
  if (best) {
    const { key, slot, plan: p, garden } = space
    const code = pack(best.a, best.b)
    assert.deepEqual(unpack(code), [best.a, best.b])
    lines.push([key, code])
    out.push({ i: p.i, j: p.j, slot, key, half: p.half, depth: garden.h, drift: garden.drift, ...best })
    union.add(p)
  }
  if (space.plan.i === -7 && space.plan.j === -8)
    console.log({ key: space.key, why, a: a.length, b: b.length, best })
}
for (let i = -32; i < 32; i++)
  for (let j = -28; j <= 28; j++) {
    const p = hamlet(i, j)
    if (!p) continue
    for (const garden of [p.north, p.south]) {
      const areas = quarters(p, garden)
      if (!areas.length) continue
      const limits = walls(p, garden)
      for (const area of areas) trySpace(area, limits)
    }
  }
const summarize = (k) => {
  const list = out.map((t) => t[k]).sort((a, b) => a - b)
  return [0, 0.05, 0.25, 0.5, 0.75, 0.95, 0.999999].map((p) => +list[floor(list.length * p)]?.toFixed(3))
}
console.log({
  total: out.length,
  villages: union.size,
  hits,
  gap: summarize('gap'),
  slope: summarize('rise'),
  curve: summarize('bend'),
  distance: summarize('traced'),
  metres: out.reduce((s, t) => s + t.traced, 0),
})
writeFileSync('qa/lab/villageGreens.json', JSON.stringify(out, null, 1))
const body =
  '// Surveyed by tools/valley/roads/through.js\nexport const through = new Map([\n' +
  lines
    .sort((a, b) => a[0] - b[0])
    .map(([i, n]) => '  [' + i + ', ' + n + '],')
    .join('\n') +
  '\n])\n'
if (process.argv.includes('--save')) writeFileSync('src/mill/passes.js', body)
else if (!process.argv.includes('--stats')) assert.equal(body, readFileSync('src/mill/passes.js', 'utf8'))
