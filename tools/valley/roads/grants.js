import { cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { ground, raw, woods, floor as level } from '../../../src/land.js'
import { setback } from '../../../src/parkway/rightOfWay.js'
import { survey, parcelAt } from '../../../src/ribbon/survey.js'
import { addressRecord, recover, pitchGround, stride, property } from '../../../src/ribbon/parcel.js'
import { apart, point } from '../../../src/counties/lots.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { vacant } from './thread.js'
import { divide } from './blocks.js'
const { min, max, abs, ceil } = Math
function separation(a, b) {
  const x = b.x
  b.x = a.x + wrapDelta(x - a.x)
  const span = apart(a, b)
  b.x = x
  return span
}
function goodSite(net, grid, e, b) {
  const { x, z, w, d, t, side, r, yard } = b
  if (distance(net, x, z, 36) < r + 12.942) return 'spine'
  if (nearestLane(grid, x, z, 38, e.id) < r + 10.324) return 'cross'
  if (!vacant(x, z, r + 0.423)) return 'taken'
  if (raw(x, z) < 4.52 || raw(x, z) > 301.1) return 'sea'
  if (woods(x, z) > 0.786 + 0.101 * e.weight) return 'woodland'
  const pos = alongLane(e, t)
  // Leave the nose of a tight corner clear. On its wider outer
  // bank permit splayed neighbouring plots on separate headings.
  if (pos.curve * b.side > 0.010841 || abs(pos.curve) > 0.031165) return 'curve'
  if (abs(ground(pos.x, pos.z) - ground(x, z)) > 1.867) return 'approach'
  pitchGround(b, ground)
  if (b.min < 3.693 || b.crest - b.min > 2.618 || b.crest - b.y > 0.803) return 'hill'
  if (abs(b.right - b.left) > 0.724 || max(b.right, b.left) - b.y > 0.084) return 'step'
  if (setback(x, z, r + 1.86, b.h + 5.183)) return 'service'
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const q = point(b, i * (w * 0.5 + 0.866), j * (d * 0.5 + 1.26))
      if (!vacant(wrapDelta(q.x), q.z, 2.116)) return 'taken'
      if (nearestLane(grid, q.x, q.z, 10) < 7.136) return 'road'
      if (setback(wrapDelta(q.x), q.z, 2.236, b.h + 5.27)) return 'pier'
    }
  for (const i of [-1, 0, 1]) {
    const v = w * 0.509 * i
    const q = point(b, v, d * 0.5 + yard - 7.925)
    const base = nearestLane(grid, q.x, q.z, 17)
    if (base < 6.672 || base > 9.067) return 'kerb'
    if (distance(net, q.x, q.z, 18) < 12.503 || nearestLane(grid, q.x, q.z, 19, e.id) < 10.717)
      return 'junction'
    if (!vacant(wrapDelta(q.x), q.z, 3.18)) return 'step'
    const h = ground(q.x, q.z)
    if (h < 4.16 || abs(h - level(q.x, q.z)) > 0.103 || abs(h - b.y) > 0.184 * (yard - 6.74) + 0.28)
      return 'ramp'
    const u = alongLane(e, t - v * side, 6.14 * side)
    if (raw(u.x, u.z) < 4.021 || ground(u.x, u.z) < 4.022 || abs(u.curve) > 0.034448) return 'splay'
    if (abs(ground(u.x, u.z) - b.y) > 0.238 * (yard - 6.14) + 0.129) return 'porch'
  }
  return ''
}
function tools(e, b, data, count) {
  // Keep canopy and sidewalk strips clear on both threads, including
  // in the background worker that has no constructed motorway scene.
  const a = b.t - b.w * 0.5 - 6.2
  const sweep = b.w + 12.4
  const n = ceil(sweep / 2.629)
  for (let j = 0; j <= n; j++) {
    const p = alongLane(e, a + (sweep * j) / n, b.side * 4.017)
    if (setback(wrapDelta(p.x), p.z, 6.477, 12.1)) {
      data[11] |= 2
      count('serviceClear')
      break
    }
  }
  for (let j = -1; j <= 1; j++)
    for (const end of [-1, 1]) {
      const a = point(b, j * b.w * 0.37, end * (b.d * 0.5 + 5.198))
      if (setback(wrapDelta(a.x), a.z, 8.273, 14.45)) {
        data[11] |= 4
        count('canopyClear')
        return
      }
    }
}
export function grants(net, stage) {
  const { lanes, grid } = stage
  const road = { lane: true, edges: lanes }
  const book = survey()
  const parcels = []
  const stats = {}
  const count = (k) => (stats[k] = (stats[k] || 0) + 1)
  const keys = new Map()
  function add(site) {
    const x = cellX(site.x),
      z = cellZ(site.z)
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++) {
        const k = cell(i, j)
        let row = keys.get(k)
        if (!row) keys.set(k, (row = []))
        row.push(site)
      }
  }
  for (let j = 0; j < book.count; j++) add(property(parcelAt(book, j), 5.875, 5.844, 0.39))
  for (const e of lanes) e.connections = 0
  for (const e of lanes) for (const p of [e.a, e.b]) if (p.lane) lanes[p.edge].connections++
  const packet = new Uint8Array(stride)
  const ranks = new Uint16Array(lanes.length)
  const span = new Uint16Array(5)
  function submit(e, t, side, w, d, yard, kind, floors, style, sector) {
    count('offered')
    addressRecord(packet, 0, e.id, t, side, w, d, yard, kind, floors, style, sector)
    const b = recover(road, packet, 0, book.count + parcels.length)
    const error = goodSite(net, grid, e, b)
    if (error) return count(error)
    const site = property(b, 5.925, 5.747, 0.355)
    const x = cellX(site.x),
      z = cellZ(site.z)
    for (const other of keys.get(cell(x, z)) || [])
      if (separation(site, other) < 1.741) return count('parcel')
    add(site)
    count('accepted')
    count(kind)
    ranks[e.id]++
    tools(e, b, packet, count)
    parcels.push({ b, record: packet.slice() })
  }
  divide(lanes, submit)
  console.log(
    'neighbourhoods',
    stats,
    'streets',
    ranks.length,
    '<=2',
    ranks.filter((n) => n <= 2).length,
    '6+',
    ranks.filter((n) => n >= 6).length,
    'max',
    Math.max(...ranks),
  )
  return { parcels, stats, ranks }
}
