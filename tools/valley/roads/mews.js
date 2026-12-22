// Survey the new courts with the real terrain, street furniture and
// mill entrances. Measure conservative clearances at every riser.
// Build near and far contracts, including the inhabited crescent side
// of the station's wrap, without retaining an entire city in memory.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, shift, X, Z, C } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { greens } from '../../../src/commons.js'
import { District } from '../../../src/downtown/envelope.js'
import { redbricks } from '../../../src/downtown/brick.js'
import { streetAt, drawStreet, terraced } from '../../../src/downtown/mews.js'
import { occupy, risers } from '../../../src/downtown/tenants.js'
import { streetEdge } from '../../../src/counties/form.js'
import { blocks, clearanceToItem } from '../../../src/downtown/grid.js'
import { tileWidth } from '../../../src/counties/dress.js'
import { Batch } from '../../../src/batch.js'
const { abs, hypot, max, min, round, floor } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const fast = process.argv.includes('--fast')
const stats = {
  districts: 0,
  old: 0,
  converted: 0,
  rows: 0,
  passages: 0,
  homes: 0,
  stairs: 0,
  check: 0,
  opens: 0,
  views: 0,
  frontDoors: 0,
  rearDoors: 0,
  clearThrough: Infinity,
  quads: [0, 0],
  peak: [0, 0],
  shell: 0,
  seam: 0,
  portal: 0,
  largest: 0,
}
let maxToe = -10,
  minToe = 10,
  unsafe = 0,
  high = 0,
  portal = Infinity,
  maxU = 0,
  maxV = 0,
  shade = Infinity
const examples = []
class Lintel extends Batch {
  constructor() {
    super(false)
    this.n = 0
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, lum = 1) {
    const test = a[0] + a[1] + a[2] + b[0] + b[1] + b[2] + c[0] + c[1] + c[2] + d[0] + d[1] + d[2]
    if (!Number.isFinite(test + this.x + this.y + this.z + col + m + u + v + lum))
      throw Error('Non-finite door at ' + [this.x, this.z, test, col, m])
    this.n++
  }
}
for (const n of net.nodes) {
  if (!n || !(n.flags & 1)) continue
  if (fast && n.key % 17) continue
  const { i, j } = n,
    row = greens(i, j)
  const map = terraced(row, tileWidth, { x: i * X, z: j * Z })
  const plots = row.filter((r) => r.build)
  stats.old += row.length
  if (!plots.length) continue
  stats.districts++
  stats.converted += plots.length
  const sites = blocks(i, j).wards
  const B = new District(true)
  redbricks(B, plots, 2)
  const units = B.bounds.length
  stats.largest = max(stats.largest, units)
  stats.shell += B.p.length / 12
  for (const a of [B.p, B.c, B.bays.st, B.bays.p, B.bays.c]) assert(a.every(Number.isFinite))
  let doors = 0
  for (let k = 0; k < B.bays.c.length; k += 16) {
    const bays = B.bays.st[k / 2 + 2],
      floors = B.bays.st[k / 2 + 5]
    const panel = B.bays.c[k + 3]
    if (panel >= 32) {
      assert(panel % 8 < bays)
      doors++
    }
    stats.opens += bays * floors
  }
  const courtDoors = plots.reduce(
    (n, p) => n + streetAt(p).reduce((a, r) => a + r.houses.filter((b) => !!b.rear).length, 0),
    0,
  )
  assert.equal(doors, units + courtDoors)
  stats.frontDoors += units
  stats.rearDoors += courtDoors
  stats.views += B.bays.p.length / 12
  for (const lot of plots) {
    const { x, z } = lot
    const items = sites.find((s) => s.u === lot.u && s.v === lot.v)?.stock || []
    const relief = new Lintel()
    occupy(relief, lot, false)
    for (const bound of relief.bounds) {
      const clear = abs(bound[2] - z) - bound[5]
      stats.clearThrough = min(stats.clearThrough, clear)
      assert(clear > 1.31, JSON.stringify({ bound, x, z, clear }))
    }
    const lines = streetAt(lot)
    assert.equal(lines.length, lot.build.count)
    const at = drawStreet(lot)
    assert.equal(at.length, lines.length)
    const other = greens(i + 64, j).find((q) => q.u === lot.u && q.v === lot.v)
    assert(other.build)
    const twin = streetAt(other)
    for (let ix = 0; ix < lines.length; ix++) {
      const r = lines[ix]
      stats.rows++
      stats.passages += +(r.lane > 0)
      let prior = null
      for (const [idx, h] of r.houses.entries()) {
        stats.homes++
        const copy = twin[ix].houses[idx]
        assert.equal(h.seed, copy.seed)
        assert(abs(h.y - copy.y) < 0.007)
        assert(abs(h.x + C - copy.x) < 0.0001)
        stats.seam++
        if (prior) assert(abs(h.x - prior.x - prior.w - (h.k === r.after ? r.lane : 0)) < 0.00001)
        prior = h
        assert(!!h.rear === !!copy.rear)
        assert(h.k < 8)
        if (h.rear) {
          const t = h.rear
          const fx = h.x - h.s * h.door,
            fz = h.z - h.s * (h.d * 0.5 + t.reach + 0.013)
          const top = h.y - t.rise * (t.steps - 1)
          for (const dx of [-0.621, 0, 0.621]) {
            const margin = top - ground(fx + dx, fz)
            assert(margin > 0.016 && margin < 0.267)
          }
        }
        const a = risers(h)
        const fx = h.x + h.s * h.door
        const fz = h.z + h.s * (h.d * 0.5 + a.reach)
        for (let dx of [-0.75, 0, 0.75]) {
          const step = h.y - a.rise * (h.steps - 1) - ground(fx + dx, fz + 0.013 * h.s)
          if (dx === 0 && step > 0.209) high++
          minToe = min(minToe, step)
          maxToe = max(maxToe, step)
          if (step > 0.265 || step < -0.031) unsafe++
        }
        stats.stairs += h.steps
        for (const p of items) {
          const clearance = clearanceToItem(p, fx, fz)
          if (clearance < 1.59 && examples.length < 5)
            examples.push({ clearance, i, j, h: h.seed, x: fx, z: fz, kind: p.kind, r: p.r })
          portal = min(portal, clearance)
          if (clearance < 1.49) stats.portal++
        }
        for (let sign of [-1, 1])
          for (let i = 0; i <= 5; i++) {
            const q = h.z + h.s * (h.d * (i * 0.2 - 0.5) + 2.48 * (i * 0.2))
            const u = h.x + sign * (h.w * 0.5 + 0.241)
            maxU = max(maxU, abs(u - x + shift(z) - shift(q)))
            maxV = max(maxV, abs(q - z))
            shade = min(shade, streetEdge(u, q))
            stats.check++
          }
      }
    }
  }
  for (const tile of map.values())
    for (let level = 0; level < 2; level++) {
      const sink = new Lintel()
      for (const lot of tile) occupy(sink, lot, level)
      stats.quads[level] += sink.n
      stats.peak[level] = max(stats.peak[level], sink.n)
    }
  if (stats.districts % 32 === 0)
    console.log(stats.districts, stats.homes, maxU, shade, stats.peak, stats.portal)
}
console.log(stats, { minToe, maxToe, high, unsafe, portal, maxU, maxV, shade }, examples)
assert(stats.frontDoors === stats.homes && stats.homes === stats.seam)
assert(maxU < 22.19 && maxV < 18.34 && shade > 3)

assert(high === 0 && unsafe === 0 && stats.portal === 0)
