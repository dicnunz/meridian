// First verify the actual WebGL program at survey points, independent
// of the terrain LOD rings. Keep the network and all pixels local.
import { interrogate } from './interrogate.js'
import { walkway } from '../../../src/ribbon/curb.js'
import { roadBook, locScale } from '../../../src/roads/book.js'
import { C, L, stepX, stepZ, uAt, vAt, wrapDelta } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { rule } from '../../../src/roads/priority.js'
import { station, atStation, metre } from '../../../src/roads/chain.js'
import { roadHeight } from '../../../src/roads/grade.js'
import { streets } from '../../../src/roads/state.js'
import { surveyImage } from '../../encode.js'
import { setHeightMap, raw, rng } from '../../../src/land.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { abs, min, max } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const atlas = roadBook(net)
const size = +(process.argv[2] || 512)
const input = new Float32Array(size * size * 4)
const truth = new Float32Array(size * size * 2)
const r = rng(1674)
let used = 0
function probe(x, z) {
  const j = used++ * 4
  input[j] = x
  input[j + 1] = z
  const a = input[j],
    b = input[j + 1]
  const h = (input[j + 2] = raw(a, b))
  const y = roadHeight(net, a, b, h)
  const d = distance(net, a, b, 36)
  truth[j >> 1] = d
  truth[(j >> 1) + 1] = y
}
// Place a separate bank of probes in both directions at every
// unsignalled yield line. On the approach, the teeth must face the
// driver and the opposite lane must receive no yielding stencil.
const markings = []
if (process.argv.includes('--priority')) {
  for (let e of net.edges)
    for (let [node, sign] of [
      [e.a, -1],
      [e.b, 1],
    ]) {
      const a = rule(node, e)
      if (!a) continue
      for (let side of [-3.763, -2.074, -0.331, 0.43, 2.08, 3.742]) {
        for (const ds of [0, 3.63]) {
          const s = a.line + ds,
            p = metre(e, sign > 0 ? e.length - s : s, sign * side)
          if (used >= input.length / 4) throw Error('Increase probe texture')
          markings.push([e.id, side, ds, a.through ? -1 : 1])
          probe(p.x + Math.sign(side) * C, p.z)
          input[(used - 1) * 4 + 3] = 1
        }
      }
    }
}
import { survey, ribbonPaving } from '../../../src/ribbon/survey.js'
const landings = new Map()
if (process.argv.includes('--walk')) {
  const { walk } = survey()
  for (const line of walk.segments) {
    const e = net.edges[line.edge],
      w = line.side
    for (const s of [
      line.from - 0.26,
      line.from + 0.26,
      line.to - 0.26,
      line.to + 0.26,
      line.from + (line.to - line.from) * 0.35,
      line.from + (line.to - line.from) * 0.81,
    ]) {
      for (const u of [-6.6, 5.05, 6.4, 7.74]) {
        const p = metre(e, s, w * u)
        if (used >= size * size) throw Error('Increase probe texture')
        probe(p.x + ((used % 3) - 1) * C, p.z)
        const j = (used - 1) * 4
        input[j + 3] = -1
        const track = walkway(walk, input[j], input[j + 1])
        const paving = ribbonPaving(input[j], input[j + 1])
        landings.set(used - 1, { track, paving, edge: e.id, s, w, u })
      }
    }
  }
  console.log(walk.stats, walk.layout, landings.size)
}
const hill = net.edges.find((e) => e.f.fine)
// An ordinary knot is measured relative to its cell using a signed
// 16-bit local displacement. Check every knot the projection can
// read from each cell, especially across the steep Haven bends.
function atlasBounds({ tiles, edges }) {
  let worst = [0, 0]
  for (const cell of tiles.cells) {
    const head = tiles.heads[cell],
      base = head & 0xffffff,
      n = head >>> 24
    const cx = ((cell & 1023) - 511.5) * stepX,
      z = ((cell >> 10) - 511.5) * stepZ
    for (let k = base; k < base + n; k++) {
      const e = edges[tiles.spans[k]],
        { f, lo, hi } = e
      const x = e.ox + wrapDelta(cx - e.ox),
        u = uAt(f, x, z),
        v = vAt(f, x, z)
      const t = 0.5 * (stepX * abs(f.ux) + stepZ * abs(f.uz)) + (f.fine ? 36.52 : 48)
      const a = Math.floor(max(lo, u - t) / f.h),
        b = Math.ceil(min(hi, u + t) / f.h)
      const mode = f.fine ? 1 : 0
      for (let h = a; h <= b; h++) {
        const ordinate = e.values[h - e.left]
        worst[mode] = max(worst[mode], abs(ordinate - v))
      }
    }
  }
  console.log('atlas range (m)', worst)
  for (let i of [0, 1]) assert((worst[i] * locScale) / (1 + i) < 32767)
}
if (process.argv.includes('--ridge')) {
  atlasBounds(net)
  for (let loop of [-1, 0, 1]) probe(-94.94999694824219 + C * loop, -25443.830078125)
  const count = Math.floor(0.483 * size * size)
  for (let i = 0; i < count; i++) {
    if (i % 2 === 0) probe((r() - 0.5) * 590 + ((i % 3) - 1) * C, -25479 + (r() - 0.5) * 403)
    else {
      const p = atStation(hill, -25479 + (r() - 0.5) * 403, (r() - 0.5) * 88)
      probe(p.x + ((i % 3) - 1) * C, p.z)
    }
  }
  if (used >= size * size) throw Error('Increase probe texture')
}
for (let i = used; i < size * size; i++) {
  if (i % 13 === 2) {
    probe(C * (r() - 0.5), L * (r() - 0.5))
    continue
  }
  const e = i % 5 ? net.edges[i % net.edges.length] : hill
  const s = i % 7 === 0 ? 0 : i % 7 === 1 ? e.length : i % 7 === 3 ? e.length - 38 * r() : e.length * r()
  const offset = (r() - 0.5) * (i % 4 === 1 ? 74 : i % 4 === 2 ? 35 : 11)
  const p = atStation(e, station(e, s), offset)
  probe(p.x + ((i % 3) - 1) * C, p.z)
}
const { gpu, results } = await interrogate(
  size,
  atlas,
  input,
  'answer=p.w>0.?giveWay:vec4(g,embankment(p.xy,p.z),p.w<0.?walkStation.y+(laneHit.x>3.255&&laneHit.x<6.356?4.:0.):1.);',
)
const heights = [],
  offsets = [],
  errs = []
const misprint = []
for (let i = 0; i < markings.length; i++) {
  const j = 4 * i
  const [edge, side, ds, direction] = markings[i]
  const dx = abs(gpu[j] - side),
    dz = abs(gpu[j + 1] - ds)
  if (!(dx < 0.038 && dz < 0.194 && direction === gpu[j + 3] && gpu[j + 2] >= 0))
    errs.push([i, edge, side, ds, direction, ...gpu.slice(j, j + 4)])
  misprint.push(dz)
}
for (let i = markings.length; i < used; i++) {
  const j = 4 * i,
    dx = abs(gpu[j]),
    dz = abs(gpu[j + 1])
  const dy = abs(gpu[j + 2] - truth[i * 2 + 1])
  const d = abs(min(dx, dz) - truth[i * 2])
  const lane = landings.get(i)
  if (lane) {
    const secondary = gpu[j + 3] > 2
    const path = gpu[j + 3] - (secondary ? 4 : 0) >= 0
    if (lane.track !== path || lane.paving !== (path || secondary))
      errs.push([i, lane.edge, lane.s, lane.w, lane.u, gpu[j + 3], +lane.track, dx, dz])
  } else assert(gpu[j + 3] === 1)
  assert(Number.isFinite(d + dy))
  heights.push(dy)
  offsets.push(d)
  if (d > 0.043 || dy > 0.027) errs.push([i, input[j], input[j + 1], truth[i * 2], min(dx, dz), d, dy])
}
const pct = (arr) => {
  arr.sort((a, b) => a - b)
  return [0.5, 0.95, 0.99, 0.999, 1].map((p) => +arr[Math.floor((arr.length - 1) * p)].toFixed(6))
}
if (misprint.length) console.log({ marks: markings.length, error: pct(misprint) })
console.log({ used, results, heights: pct(heights), offsets: pct(offsets), failures: errs.length })
console.log(errs.slice(0, 6).map((q) => q.map((v) => +v.toFixed(4))))
writeFileSync('qa/lab/gpu-road.json', JSON.stringify(errs))
if (process.argv.includes('--strict')) assert.equal(errs.length, 0)
