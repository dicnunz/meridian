// Use the actual construction routines with a bounds-only Batch here.
// The transfer and vertex tests for each tile run in catchments.js.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { C, X, Z, ground, urban, shift, setHeightMap } from '../src/land.js'
import { blocks as publicSquares, streetStock } from '../src/downtown/grid.js'
import { streetCrowd, chartPosition } from '../src/downtown/walk.js'
import { tradingTips } from '../src/downtown/gossip.js'
const { floor: trunc, max, min, hypot, abs, cos, sin, PI } = Math
setHeightMap(readFileSync(process.argv[2]))
const cities = []
for (let i = -32; i < 32; i++) for (let j = -31; j < 32; j++) if (urban(i, j)) cities.push({ i, j })
let live = 0,
  guides = 0,
  fastest = 0,
  peak = 0,
  widest = 0
import { stroll, crowd, circuit, promenadeWidth } from '../src/downtown/walk.js'
import { streetItem } from '../src/downtown/furnish.js'
import { Batch, contact } from '../src/batch.js'
import { streetFleet } from '../src/carshare.js'
import { completeBlock } from '../src/downtown/facades.js'
import { center } from '../src/downtown/blocks.js'
import { pillar } from '../src/viaduct.js'
import { commons, greens } from '../src/commons.js'
const geom = new Batch(true),
  empty = () => {}
for (let fn of ['quad', 'beam', 'box', 'tube', 'roof', 'shelter']) geom[fn] = empty
let total = 0,
  n = 0,
  moving = 0,
  reading = 0,
  inHut = 0,
  grade = 0,
  stepDiff = 0,
  lmin = 1e5,
  spans = 0,
  walked = 0,
  assigned = 0,
  kinds = {},
  issues = {},
  examples = {}
function log(label, b, p, h, t) {
  issues[label] = (issues[label] || 0) + 1
  const f = (examples[label] ??= [])
  if (f.length < 3) f.push([...b, p, h, t])
}
let start = performance.now()
const delta = circuit / 704
for (let city of cities) {
  const { i, j } = city
  const t = publicSquares(i, j)
  const cars = streetFleet(i, j)
  const row = center(i, j)
  const same = publicSquares(i + 64, j)
  assert.equal(t.items.length, same.items.length)
  let count = 0
  for (let batch of streetStock(t, 76).values()) count += batch.length
  assert.equal(count, t.items.length)
  for (let [k, q] of t.items.entries()) {
    const other = same.items[k]
    assert.equal(other.kind, q.kind)
    assert(hypot(other.x - q.x - C, other.y - q.y, other.z - q.z) < 1e-6)
  }
  const p = { x: i * X + 64 + shift(j * Z), y: 0, z: j * Z + 56 }
  p.y = ground(p.x, p.z) + 1.73
  for (let frame = 0; frame < 20; frame++) {
    p.z = j * Z + 152 * sin(frame * 0.346 + 0.74)
    p.x = i * X + shift(p.z) + 183 * cos(frame * 0.346 + 0.74)
    p.y = ground(p.x, p.z) + 1.73
    const ids = new Set(),
      time = 773.96 + frame * 0.061
    streetCrowd(p, 105.3, time, frame % 4 ? 0.94 : 0, null, (town, q, o, speed, ds, seated, block) => {
      assert(!ids.has(q.actor))
      ids.add(q.actor)
      assert(Number.isFinite(ds + o.angle + o.x + o.z + speed))
      fastest = max(fastest, speed)
      if (!frame) {
        const story = tradingTips(town, o.x, o.z, q.actor)
        if (story) {
          const [point, line] = story
          assert(point.name && Number.isFinite(point.x + point.z + point.yaw) && line.length > 10)
          assert(ground(point.x, point.z) > 1)
          guides++
        }
      }
      live++
    })
    peak = max(peak, ids.size)
  }

  const parks = greens(i, j)
  for (let block of t.wards) {
    const { u, v, id, x, z } = block,
      loc = [i, j, u, v]
    const { rest, passing } = crowd(block)
    assigned++
    const set = new Set([...passing, ...rest].map((q) => q.actor))
    if (
      set.size !== rest.length + passing.length ||
      [...set].some((a) => trunc((a - 180000000) / 48) !== id)
    )
      log('id', loc, set.size)
    const obstacles = [],
      fixtures = []
    const tests = (type, ob = null) => {
      for (let b of geom.bounds) {
        b.label = type
        if (ob) fixtures.push(b)
        else obstacles.push(b)
      }
      geom.bounds.length = 0
    }
    const nearby = cars.filter((c) => abs(x - c.x) < 40 && abs(z - c.z) < 30)
    for (let c of nearby) {
      geom.origin(c.x, c.y, c.z, c.heading)
      geom.block(0, 0.773, 0, 2.196, 1.966, 5.386)
    }
    tests('cars')
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const zz = z + b * 18
        const xx = block.axis + a * 19.8 + shift(zz)
        geom.origin(xx, ground(xx, zz), zz)
        geom.column(0, 2.75, 0, 0.348, 5.5)
      }
    tests('tree')
    const h = row.sectors.get(u * 16 + v)
    if (h) {
      completeBlock(geom, null, h, false)
      tests('store')
    }
    if (block.entry) {
      const a = block.entry
      geom.origin(a.a, a.grade, a.b)
      geom.block(0, 1.288, 0, 4.411, 4.511, 2 * a.ends[0].toe)
      tests('entrance')
    } else {
      const g = parks.find((o) => o.u === u && o.v === v)
      if (g) {
        commons(geom, g)
        tests('commons')
      }
    }
    for (let f of block.stock) {
      streetItem(geom, null, f, false)
      kinds[f.kind] = (kinds[f.kind] || 0) + 1
      total++
      for (let a of geom.bounds) {
        for (let b of obstacles) {
          if (abs(b[0] - a[0]) > 23 || abs(b[2] - a[2]) > 23) continue
          const hit = (a, b) => {
            if (contact(b, a[0], a[2], 0.03)) return true
            if (a.length === 7) return contact(b, a[0], a[2], a[3])
            for (let s of [-1, 1])
              for (let k of [-1, 1]) {
                const c = a[6] ?? 1,
                  d = a[7] ?? 0
                if (
                  contact(b, a[0] + a[3] * s * c + a[5] * k * d, a[2] - a[3] * s * d + a[5] * k * c, 0.029)
                )
                  return true
              }
          }
          if (hit(a, b) || hit(b, a)) log('fixture ' + f.kind + ' ' + b.label, loc, a, b)
        }
      }
      tests(f.kind, f)
    }
    if (!passing.length) continue
    spans++
    moving += passing.length
    reading += rest.length
    inHut += rest.filter((f) => f.bench.kind === 'shelter').length
    const impact = obstacles.concat(fixtures)
    for (let f of rest) {
      geom.origin(f.x, f.y, f.z, f.angle)
      geom.block(0, 0.679, 0.337, 0.475, 1.325, 0.808)
      const b = geom.bounds.pop()
      b.label = 'knees'
      impact.push(b)
    }
    for (let s of [-1, 1]) {
      const hit = new Set()
      let prev = null,
        y0
      for (let a = 0; a <= 704; a++) {
        const { x, z } = stroll(block, chartPosition(block, a * delta, s), s * promenadeWidth)
        const y = ground(x, z)
        if (prev) {
          const d = hypot(x - prev.x, z - prev.z)
          grade = max(grade, abs(y - y0) / d)
          walked += d
          widest = max(widest, d)
        }
        prev = { x, z }
        y0 = y
        lmin = min(lmin, y)
        if (y < 3.09 || pillar(x, z, 1)) log('water', loc, x, y, z)
        for (let b of impact)
          if (
            abs(x - b[0]) < b[3] + b[5] + 0.4 &&
            abs(z - b[2]) < b[3] + b[5] + 0.4 &&
            contact(b, x, z, 0.296)
          ) {
            if (hit.has(b)) continue
            hit.add(b)
            log('step ' + b.label, loc, [x, z], b)
          }
        if (s > 0) {
          const alt = stroll(block, chartPosition(block, a * delta, s), -s * promenadeWidth)
          stepDiff = max(stepDiff, abs(hypot(x - alt.x, z - alt.z) - 2 * promenadeWidth))
        }
        n++
      }
    }
  }
}
console.log({
  spans,
  moving,
  reading,
  inHut,
  assigned,
  n,
  lmin,
  grade,
  stepDiff,
  walked,
  total,
  kinds,
  time: performance.now() - start,
  issues,
})
console.log({ live, guides, peak, widest, fastest })
assert(!Object.keys(issues).length, JSON.stringify(examples))
assert(lmin > 3.09 && grade < 0.59 && live > 224000 && peak > 78 && fastest < 2.27 && widest < 0.417)
assert(
  total > 5e5 &&
    n > 4e7 &&
    assigned === 36800 &&
    spans > 33100 &&
    moving > 330000 &&
    reading > 23000 &&
    inHut > 4000,
)
