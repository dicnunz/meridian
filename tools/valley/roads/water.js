// Test the *streamed* support schedule against the complete set of
// longitudinal bays. Include marker alignment at a seam translated
// by one full circumference.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { C, ground, floor, raw, setHeightMap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { closest, distance } from '../../../src/roads/tiles.js'
import { metre } from '../../../src/roads/chain.js'
import {
  pitch,
  railLine,
  pierWidth,
  viewAt,
  buildBays,
  railCut,
  pile,
  spansWater,
  roadRail,
  offsetAt,
  hitsPier,
  hanging,
  wetSupports,
} from '../../../src/roads/trestle.js'
import { opening } from '../../../src/cays/book.js'
import { stations } from '../../../src/roads/range.js'
const { round, abs, max, min } = Math
const strict = process.argv.includes('--strict')
setHeightMap(surveyImage().rgba)
const net = streets()
const counts = {
  segments: 0,
  supports: 0,
  suspended: 0,
  rails: 0,
  abutments: 0,
  joins: 0,
  seams: 0,
  missing: 0,
  tiles: 0,
}
const errors = {},
  worst = {}
function fault(reason, e, k, side, t, r) {
  if (!errors[reason]) errors[reason] = { n: 0, first: [] }
  errors[reason].n++
  if (errors[reason].first.length < 4) errors[reason].first.push([e.id, k, side, t, r])
}
// Clip this world census to one circumference. The stream extends
// *past* either seam for a camera on the boundary, so the two partial
// outside bands must be compared as wrapped copies, not recounted.
const inside = (x) => x >= -0.5 * C && x < 0.5 * C
const wanted = new Set(),
  piles = new Set(),
  banks = new Set()
const N = 512
const bank = (x, z) => Math.floor(x / N) + 4096 * Math.floor(z / N)
let diff = 0,
  height = 0,
  peak = 0
for (let e of net.edges) {
  let a = viewAt(e, 0)
  for (let k = 0; k * pitch < e.length; k++) {
    const b = viewAt(e, min(e.length, (k + 1) * pitch))
    const len = b.s - a.s
    if (!spansWater(a, b)) {
      if (a.y < 6.3 || b.y < 6.3) {
        const q = viewAt(e, a.s + len * 0.5)
        if (raw(q.x, q.z) < 3.31) fault('missedDeck', e, k, 0, 0.5, raw(q.x, q.z))
      }
      a = b
      continue
    }
    const id = 512 * e.id + k
    counts.segments++
    wanted.add(id)
    banks.add(bank(a.x - C * Math.floor(a.x / C + 0.5), a.z))
    if (hanging(a.x, a.z)) counts.suspended++
    if (pile(e, k, a)) {
      piles.add(id)
      counts.supports++
      for (let side of [-1, 0, 1]) {
        const p = offsetAt(a, side * pierWidth)
        if (!hitsPier(p[0], p[2], 1.35)) fault('missedPier', e, k, side, 0, p)
      }
    }
    if (a.s < 32 || e.length - b.s < 32) counts.joins++
    if (min(raw(a.x, a.z), raw(b.x, b.z)) > 0) counts.abutments++
    for (let t of [0, 0.25, 0.5, 0.75]) {
      const q = viewAt(e, a.s + t * len)
      const y = floor(q.x, q.z)
      const dx = abs(q.y - y)
      diff = max(diff, dx)
      peak = max(peak, abs(q.y - (a.y + (b.y - a.y) * t)))
      if (dx > 0.074) fault('surface', e, k, 0, t, [q.y, y])
      for (let side of [-1, 1]) {
        const p = offsetAt(q, 2.25 * side)
        if (roadRail(p[0], p[1] + 1.11, p[2], 0.607)) fault('traffic', e, k, side, t, p)
      }
    }
    for (let side of [-1, 1]) {
      const rail = railCut(net, e, a, b, side)
      if (!rail) continue
      counts.rails++
      let first = offsetAt(rail[0], side * railLine),
        last = offsetAt(rail[1], side * railLine)
      for (let t of [0, 0.5, 1]) {
        const [x, y, z] = first.map((n, i) => n + (last[i] - n) * t)
        const other = distance(net, x, z, 6, e)
        if (other < 4.569) fault('other', e, k, side, t, other)
        if (!roadRail(x, y + 1.456, z, 0.267)) fault('onRail', e, k, side, t, [x, y, z])
        const gap = opening(x, z, side)
        if (gap && abs(x - gap[0]) < gap[1] - 0.12) fault('harbour', e, k, side, t, [x, y, z])
      }
    }
    a = b
  }
}
for (const b of banks) {
  counts.tiles++
  const j = Math.round(b / 4096),
    i = b - j * 4096
  const x = i * N,
    z = j * N
  const visit = (e, k, pos, offset = 0) => {
    if (!inside(pos.x)) return
    const id = e.id * 512 + k
    if (!wanted.delete(id)) fault('repeat', e, k, 0, null, pos)
    if (pile(e, k, pos) && !piles.has(id)) fault('repeatPile', e, k)
  }
  buildBays(x, z, N, (net, e, k, p, q, off) => visit(e, k, { ...p, x: p.x + off }))
  wetSupports(x, z, N, N, (p, e, k) => {
    if (!inside(p.x)) return
    if (!piles.delete(e.id * 512 + k)) fault('unknownPile', e, k)
  })
  if (i < -88 || i > 88) {
    const here = [],
      there = []
    buildBays(x, z, N, (n, e, k) => here.push(e.id * 512 + k))
    buildBays(x + C, z, N, (n, e, k) => there.push(e.id * 512 + k))
    counts.seams += here.length
    assert.deepEqual(here.sort(), there.sort())
  }
}
console.log({ counts, diff, peak, missing: wanted.size, noPiles: piles.size, bad: Object.keys(errors) })
console.log(JSON.stringify(errors))
if (strict) {
  assert.equal(wanted.size, 0)
  assert.equal(piles.size, 0)
  assert.deepEqual(errors, {})
  assert(counts.segments > 50000 && counts.seams > 1000 && counts.supports > 12000)
}
