import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, crop, developed } from '../../../src/land.js'
import { X, Z, C, wrapDelta } from '../../../src/roads/frame.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { metre } from '../../../src/roads/chain.js'
import { subdivision, ribbonWall, ribbonTile } from '../../../src/ribbon/town.js'
import { survey, parcelAt, ribbonClearance, parcelIndex } from '../../../src/ribbon/survey.js'
import { search, streetKey } from '../../../src/counties/scan.js'
import { point } from '../../../src/counties/lots.js'
import { property } from '../../../src/ribbon/parcel.js'
const { min, max, abs, round, floor } = Math
const t = performance.now()
setHeightMap(surveyImage().rgba)
const d = survey(),
  seen = new Set()
assert(d.count >= 36000)
const stats = {
  n: d.total,
  primary: d.count,
  cells: d.map.size,
  regions: d.regions.filter(Boolean).length,
  largest: 0,
  maxLots: 0,
  crossings: 0,
  roads: 0,
  worstPitch: 0,
  lowest: 500,
  clear: 0,
  clips: 0,
  foot: 0,
  queries: 0,
  joins: 0,
  requests: 0,
  corners: 0,
  maxGradeDelta: 0,
  keys: 0,
  peak: 0,
  signatures: {},
}
const short = process.argv.includes('--sample')
for (let [k, v] of d.map) stats.largest = max(stats.largest, v.length)
const roads = new Set()
const wallPad = 0.054
const side = [-1, 1]
function verifySearch(group, b, p) {
  const key = streetKey(p, 1.72)
  if (!key) throw Error('Premature culling ' + [group.i, group.j, b.id])
  const jobs = search(key)
  stats.peak = max(stats.peak, jobs.length)
  const token =
    'trim,' +
    group.i +
    ',' +
    group.j +
    ',' +
    floor((b.x - group.x) / ribbonTile) +
    ',' +
    floor((b.z - group.z) / ribbonTile) +
    ','
  let mask = 0
  for (const job of jobs)
    if (job.id.startsWith(token)) {
      if (mask & (1 << job.level)) throw Error('duplicate ' + job.id)
      mask |= 1 << job.level
    }
  if (mask !== 3) throw Error('Lost frontage ' + JSON.stringify({ key, b: b.id, token, p }))
  stats.requests++
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const group = subdivision(i, j)
    if (!group) continue
    if (short && ((i + 32) % 8 || (j + 32) % 3)) continue
    const other = subdivision(i + 64, j)
    stats.maxLots = max(stats.maxLots, group.plots.length)
    assert(group.tiles.size === other.tiles.size)
    for (const [idx, b] of group.plots.entries()) {
      assert(!seen.has(b.id))
      seen.add(b.id)
      roads.add(b.source === 'lane' ? -b.edge - 1 : b.edge)
      stats.signatures[b.kind] = (stats.signatures[b.kind] ?? 0) + 1
      const copy = other.plots[idx]
      stats.maxGradeDelta = max(
        stats.maxGradeDelta,
        abs(copy.y - b.y),
        abs(copy.min - b.min),
        abs(copy.crest - b.crest),
      )
      assert(copy.id === b.id && abs(copy.x - b.x - C) < 1e-5 && abs(copy.z - b.z) < 1e-5)
      const a = parcelAt(d, b.id)
      assert(abs(a.z - b.z) < 1e-5 && abs(wrapDelta(a.x - b.x)) < 1e-5)
      assert.equal(a.kind, b.kind)
      assert(b.h > 3 && b.min <= b.y && b.y > b.base - 1.163)
      assert([b.w, b.d, b.yard, b.y, b.first, b.floors, b.h, b.seed].every(Number.isFinite))
      for (const q of [b, copy]) {
        assert(parcelIndex(q.x, q.z, 0, true) === b.id)
        assert(developed(q.x, q.z, 0) && !crop(q.x, q.z))
        assert(ribbonWall(q.x, q.y + 1.7, q.z, 0.29))
        assert(!ribbonWall(q.x, q.y + q.h + 3, q.z, 0.29))
        stats.queries += 4
      }
      for (let k of side)
        for (let m of side) {
          const q = point(b, k * (b.w * 0.5 - wallPad), m * (b.d * 0.5 - wallPad))
          assert.equal(parcelIndex(q.x, q.z, 0, true), b.id)
          assert(ribbonWall(q.x, b.y + 1.67, q.z, 0.23))
          const out = point(b, k * (b.w * 0.5 + 0.073), m * b.d * 0.49)
          assert(parcelIndex(out.x, out.z, 0, true) === -1)
          assert.equal(parcelIndex(out.x, out.z, 0.134, true), b.id)
          stats.corners++
          const home = property(b, 5.75, 4.873, 2.235)
          for (const pad of [0, 3, 7.4, 15, 22]) {
            const p = point(home, k * (0.5 * home.w + pad), m * (0.5 * home.d + pad))
            assert(ribbonClearance(p.x, p.z, pad))
            stats.clear++
          }
        }
      const foot = point(b, 0, b.d * 0.5 + b.yard - 6.964)
      assert.equal(parcelIndex(foot.x, foot.z), b.id)
      assert(!ribbonWall(foot.x, ground(foot.x, foot.z) + 1.6, foot.z, 0.36))
      stats.foot++
      const lane = b.source === 'lane',
        surveyEdge = lane ? alongLane : metre
      const e = (lane ? d.lanes : d.net).edges[b.edge]
      for (const k of [-1, 0, 1]) {
        const p = surveyEdge(e, b.t + b.w * 0.48 * k, b.side * (lane ? 3.52 : 4.895))
        if (ribbonWall(p.x, b.y, p.z, 1.7)) stats.clips++
        const q = surveyEdge(e, b.t + b.w * 0.48 * k, b.side * (lane ? 6.14 : 7.3))
        stats.lowest = min(stats.lowest, ground(q.x, q.z))
        stats.worstPitch = max(
          stats.worstPitch,
          abs(ground(q.x, q.z) - b.y) / (b.yard - (lane ? 6.14 : 7.3)),
        )
        stats.keys++
      }
      const otherWard = round(foot.x / X) !== i || round(foot.z / Z) !== j
      if (otherWard) stats.crossings++
      verifySearch(group, b, foot)
      if (otherWard || i === -32) {
        verifySearch(other, copy, { x: foot.x + C, z: foot.z })
        stats.joins++
      }
    }
  }
stats.roads = roads.size
console.log(stats, { time: Math.round(performance.now() - t) })
assert(short || seen.size === d.total)
assert(stats.queries && stats.clips === 0)
assert(stats.maxGradeDelta <= 0.0001)
