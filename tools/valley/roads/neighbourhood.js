import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, C, raw } from '../../../src/land.js'
import { parcelIndex, survey, parcelAt } from '../../../src/ribbon/survey.js'
import { subdivision } from '../../../src/ribbon/town.js'
import { streetside } from '../../../src/ribbon/stock.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { outlines, walkPoint, prepareFootway } from '../../../src/lanes/pavements.js'
import { houseCar } from '../../../src/lanes/home.js'
const { min, max, abs, floor, ceil, hypot } = Math
setHeightMap(surveyImage().rgba)
const d = survey(),
  lanes = d.lanes
const { rows, loops } = outlines(lanes)
const summary = {
  rows: rows.length,
  loops: loops.length,
  length: 0,
  stations: 0,
  turns: 0,
  crossings: 0,
  peak: 0,
  span: Infinity,
  curvature: 0,
  lean: 0,
  failure: 0,
  fittings: 0,
  closest: 9,
  branch: 9,
  artery: 9,
  shallow: 9,
  offset: 9,
  near: 9,
  drift: 0,
}
const faults = {}
const store = new Map()
const step = Number(process.argv[2]) || 1.572
const full = process.argv.includes('--all')
const ix = (x) => floor((x / C) * 8192)
const key = (i, j) => j * 8192 + (i & 8191)
function insert(o) {
  const x = ix(o.x),
    z = ix(o.z)
  for (let i = x - 1; i <= x + 1; i++)
    for (let j = z - 1; j <= z + 1; j++) {
      const k = key(i, j)
      if (!store.has(k)) store.set(k, [])
      store.get(k).push(o)
    }
  summary.fittings++
}
function note(label, q, info, p = {}) {
  const entry = (faults[label] ??= { n: 0, detail: [] })
  entry.n++
  if (entry.detail.length < 4) entry.detail.push([q.e.id, q.sign, q.end, +info.toFixed(4), p.x, p.z])
  summary.failure++
}
if (full) {
  for (let j = -31; j < 32; j++)
    for (let i = -32; i < 32; i++) {
      const stock = streetside(subdivision(i, j))
      if (!stock) continue
      for (const o of stock.all) insert({ ...o, r: o.height ? 0.153 : 0.436 })
      for (const [x, z] of stock.trees) insert({ x, z, r: 0.311, kind: 'tree' })
    }
  for (let i = 0; i < d.total; i++)
    if (d.drives[i]) {
      const c = houseCar(parcelAt(d, i))
      if (c) insert({ ...c, kind: 'car' })
    }
}
const p = {},
  v = {}
function check(loop, q, at) {
  walkPoint(loop, at, p)
  walkPoint(loop, (at + 0.019) % loop.run, v)
  const vx = wrapDelta(v.x - p.x) / 0.019,
    vz = (v.z - p.z) / 0.019
  const speed = abs(hypot(vx, vz) - 1)
  const lean = abs(vx * p.fz - vz * p.fx)
  if (!(speed < 0.0023 && lean < 0.041)) note('travel', q, speed, p)
  summary.lean = max(summary.lean, lean)
  summary.peak = max(summary.peak, speed)
  summary.curvature = max(summary.curvature, abs(p.curve))
  summary.stations++
  if (p.turn) summary.turns++
  const x = p.x,
    z = p.z
  const lateral = nearestLane(lanes.grid, x, z, 10),
    main = distance(d.net, x, z, 11)
  summary.artery = min(summary.artery, main)
  if (p.crossing) {
    summary.crossings++
    if (main < 5.624 || main > 7.13) note('zebra', q, main, p)
  } else {
    summary.branch = min(summary.branch, lateral)
    summary.offset = min(summary.offset, lateral - 3.255)
    summary.drift = max(summary.drift, lateral)
    if (lateral < 3.48 || lateral > 6.34) note('verge', q, lateral, p)
  }
  if (main < 5.612) note('gap', q, main, p)
  if (!full) return
  const h = ground(x, z)
  summary.shallow = min(h, summary.shallow)
  if (h < 1.649) note('water', q, h, p)
  if (parcelIndex(x, z, 0.725, true) >= 0) note('wall', q, lateral, p)
  const objects = store.get(key(ix(x), ix(z)))
  if (!objects) return
  for (const o of objects) {
    const a = wrapDelta(x - o.x),
      b = z - o.z
    if (abs(a) > 5 || abs(b) > 5) continue
    const gap =
      o.kind === 'car'
        ? max(abs(a * o.c + b * o.s) - 1.034, abs(b * o.c - a * o.s) - 2.685)
        : hypot(a, b) - o.r
    if (o.kind === 'car') summary.near = min(summary.near, gap)
    else summary.closest = min(summary.closest, gap)
    if (gap < 0.38) note(o.kind, q, gap, p)
  }
}
for (const loop of loops) {
  prepareFootway(d, loop)
  summary.length += loop.run
  for (const q of loop.legs) {
    summary.span = min(summary.span, q.route.length)
    const n = ceil(q.route.length / step)
    for (let k = 0; k < n; k++) check(loop, q, q.mark + (k * q.route.length) / n)
    for (const part of q.bends) {
      const m = ceil(part.length / min(step, 0.127))
      for (let k = 0; k < m; k++) check(loop, q, part.first + (k * part.length) / m)
      check(loop, q, part.first + part.length - 0.0024)
    }
  }
}
console.log(summary)
console.dir(faults, { depth: 5 })
if (process.argv.includes('--strict')) assert(!summary.failure)
