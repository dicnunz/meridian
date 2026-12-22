import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, roadGap, X, Z, C, ground } from '../../../src/land.js'
import { survey, ribbonPaving, parcelIndex } from '../../../src/ribbon/survey.js'
import { subdivision, ribbonTile } from '../../../src/ribbon/town.js'
import { streetside } from '../../../src/ribbon/stock.js'
import { reset } from './division.js'
import { cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { neighbours, walker, countryWalk } from '../../../src/ribbon/outing.js'
import { search, streetKey } from '../../../src/counties/scan.js'
import { roadsideAt, fenceSize } from '../../../src/fences.js'
const { max, min, abs, hypot, floor, round } = Math
const start = performance.now()
const strict = process.argv.includes('--strict'),
  full = process.argv.includes('--all')
const prior = new Map()
if (full) {
  setHeightMap(surveyImage().rgba)
  for (let i = -32; i < 32; i++)
    for (let j = -31; j < 32; j++) {
      const kit = streetside(subdivision(i, j))
      if (kit) prior.set(i + 2048 * j, [kit.all, kit.trees, kit.lamps])
    }
}
reset()
setHeightMap(surveyImage().rgba)
const d = survey()
const stats = {
  items: {},
  lights: 0,
  groves: 0,
  front: 0,
  roles: 0,
  runs: 0,
  checks: 0,
  paths: 0,
  maxAngle: 0,
  closest: 500,
  maxSpeed: 0,
  clearance: 100,
  nearest: 100,
  service: 0,
  search: 0,
}
const faults = {}
const treeMap = new Map()
const store = new Map()
function report(key, ...args) {
  const f = (faults[key] ??= { n: 0, samples: [] })
  f.n++
  if (f.samples.length < 4) f.samples.push(args.map((a) => (typeof a === 'number' ? +a.toFixed(4) : a)))
}
function insert(map, o) {
  const a = cellX(o.x),
    b = cellZ(o.z)
  for (let other of map.get(cell(a, b)) || []) {
    const r = hypot(wrapDelta(o.x - other.x), o.z - other.z)
    if (map === treeMap) {
      stats.nearest = min(stats.nearest, r)
      if (r < 2.16) report('tree', o.x, o.z, other.x, other.z, r)
    } else {
      stats.closest = min(stats.closest, r)
      if (r < 1.79) report('twin', o.kind, other.kind, o.lot, other.lot, r)
    }
  }
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = b - 1; j <= b + 1; j++) {
      const k = cell(i, j)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(o)
    }
}
for (let j = -31; j < 32; j++)
  for (let i = -32; i < 32; i++) {
    const p = subdivision(i, j),
      kit = streetside(p)
    if (full && strict)
      assert.deepEqual(
        kit ? [kit.all, kit.trees, kit.lamps] : undefined,
        prior.get(i + 2048 * j),
        'Worker stock differs in ' + i + ',' + j,
      )
    if (!kit) continue
    const actual = streetside(subdivision(i + 64, j))
    if (kit.trees.length !== actual.trees.length || kit.all.length !== actual.all.length)
      report('seam', i, j, kit.trees.length, actual.trees.length, kit.all.length, actual.all.length)
    for (const [x, z, w, t, y, kerb] of kit.trees) {
      stats.groves++
      if (kerb) stats.front++
      if (parcelIndex(x, z, 1.426, true) >= 0) report('roots', x, z)
      insert(treeMap, { x, z, w })
    }
    for (const o of kit.all) {
      const { x, z, y, kind } = o
      stats.items[kind] = (stats.items[kind] || 0) + 1
      if (o.height) stats.lights++
      if (abs(x - p.x) > 805 || abs(z - p.z) > 810) report('extent', x, z, i, j)
      if (!ribbonPaving(x, z)) report('outside', x, z)
      stats.clearance = min(stats.clearance, roadGap(x, z))
      if (parcelIndex(x, z, 1.776, true) >= 0) report('wall', x, z)
      insert(store, o)
      if (full || o.lot % 83 === 0) {
        const a = floor((x - p.x) / ribbonTile),
          b = floor((z - p.z) / ribbonTile)
        const id = ['trim', i, j, a, b, 0].join()
        const jobs = search(streetKey({ x, z }, 2))
        if (!jobs.some((q) => q.id === id)) report('job', i, j, a, b, x, z)
        stats.search++
        for (let u = floor((x - 6) / fenceSize); u <= floor((x + 6) / fenceSize); u++)
          for (let v = floor((z - 6) / fenceSize); v <= floor((z + 6) / fenceSize); v++)
            for (const a of roadsideAt(u, v)) {
              if (x < a.x0 - 1.331 || x > a.x1 + 1.331 || z < a.z0 - 1.331 || z > a.z1 + 1.331) continue
              const k = a.rr ? min(1, max(0, ((x - a.a.x) * a.dx + (z - a.a.z) * a.dz) / a.rr)) : 0
              const r = hypot(x - a.a.x - k * a.dx, z - a.a.z - k * a.dz)
              if (r < 1.133) report('sign', o.kind, o.lot, a.kind, r, x, z)
              stats.service++
            }
      }
    }
  }
console.log(stats, faults)
for (const row of d.walk.segments) {
  const path = neighbours(d, row)
  if (!path) continue
  stats.runs++
  stats.roles += path.group.length
  const steps = full ? 39 : 7
  for (const member of path.group)
    for (let k = 0; k < steps; k++) {
      const t = 890.34 + k * 63.897
      const q = walker(path, member, t)
      const r = walker(path, member, t + 0.017)
      const dx = r.x - q.x,
        dz = r.z - q.z
      const angle = Math.atan2(dx, dz) - q.angle
      const da = abs(Math.atan2(Math.sin(angle), Math.cos(angle)))
      stats.maxAngle = max(stats.maxAngle, da)
      stats.maxSpeed = max(stats.maxSpeed, q.speed)
      if (da > 0.199) report('angle', member.actor, q.t, da)
      if (!ribbonPaving(q.x, q.z)) report('missing', row.edge, q.x, q.z)
      for (let item of store.get(cell(cellX(q.x), cellZ(q.z))) || []) {
        if (hypot(wrapDelta(q.x - item.x), q.z - item.z) < 0.615)
          report('obstruction', member.actor, q.t, item.kind, item.lot)
      }
      if ((member.actor + k) % 813 === 0) {
        let shown = 0
        const p = { x: q.x - C, z: q.z }
        countryWalk(p, 13, t, 1, null, (path, a, step) => {
          if (a.actor === member.actor && abs(step.x - p.x) < 0.0001) shown++
        })
        if (shown !== 1) report('disappeared', member.actor, q.t, shown)
        stats.paths++
      }
      stats.checks++
    }
}
console.log(JSON.stringify({ stats, faults, ms: round(performance.now() - start) }))
if (strict) assert.deepEqual(faults, {})
