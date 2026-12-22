// Mirror the GPU's grid walk, comparing each closest visible neighbour
// with an exhaustive independent intersection of the same oriented boxes.
// Use the actual assembled settlement so multi-stage spires and bridges
// get the same coverage as a terrace or a corner with a pitched roof.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, X, Z } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { streetChart, pitch, page, depth } from '../../../src/downtown/chart.js'
import { settlement } from '../../../src/settlement.js'
import { recordWidth } from '../../../src/counties/outline.js'
import { opposite } from '../../../src/downtown/opposite.js'

const { floor, abs, max, min, sin, cos, hypot, sign, PI, imul } = Math
const quick = process.argv.includes('--fast')
let seed = 0x2357b749
function rand() {
  seed = imul(seed, 1664525) + 1013904223
  return (seed >>> 0) / 4294967296
}
setHeightMap(surveyImage().rgba)
const { nodes } = streets()
const { build, atlas } = streetChart()
const stride = page * page
const gridBound = pitch * page * 0.5
const maxEntries = Number(/index<(\d+)/.exec(opposite)[1])
const stats = {
  wards: 0,
  rays: 0,
  compares: 0,
  tests: 0,
  hits: 0,
  max: 0,
  rows: 0,
  floors: 0,
  steps: 0,
  worst: 0,
  n: 0,
}
const safe = (u) => max(0.000021, abs(u)) * (u < 0 ? -1 : 1)

function one(i, j, level) {
  const centreX = i * X,
    centreZ = j * Z
  const lot = settlement(i, j, level)
  const volumes = lot[0][0]?.userData.district?.data
  if (!volumes) return
  const entry = build(volumes, centreX, centreZ)
  assert(entry, 'Overflow at ' + [i, j, level])
  const { n, rows, spill } = entry
  assert.equal(entry.n, volumes.length / recordWidth)
  assert(rows <= depth)
  assert(3 * (1 + spill) <= maxEntries, 'Chain overflow at ' + [i, j, level, spill])
  stats.wards++
  stats.max = max(stats.max, n)
  stats.rows = max(stats.rows, rows)
  stats.floors = max(stats.floors, 1 + spill)
  stats.n += n
  for (let p = 0; p < n; p++) {
    const o = (stride + p * 3) * 4
    let k = p * recordWidth
    if (!atlas[o + 4] && !atlas[o + 5]) continue
    assert(abs(volumes[k] - centreX - atlas[o]) < 0.0003)
    assert(abs(volumes[k + 2] - centreZ - atlas[o + 2]) < 0.0003)
    for (let t = 4; t < 12; t++) assert.equal(atlas[o + t], volumes[k + t])
  }
  function probe(k, reach, span) {
    // Start from different heights, lean out from corners and also
    // deliberately stand within a box. Include the axial directions.
    const base = recordWidth * floor(rand() * n)
    const angle = k % 37 === 0 ? 0.5 * PI * (k % 4) : PI * 2 * rand()
    const x = volumes[base] - centreX + (rand() - 0.5) * 2.9 * volumes[base + 6]
    const z = volumes[base + 2] - centreZ + (rand() - 0.5) * 2.9 * volumes[base + 7]
    const y = volumes[base + 1] - rand() * volumes[base + 3]
    if (max(abs(x), abs(z)) > gridBound - reach - 0.001) return
    const vx = safe(cos(angle)),
      vz = safe(sin(angle)),
      vy = safe(k % 11 === 0 ? 0 : 2.9 * (rand() - 0.5) ** 3)
    stats.rays++
    let first = reach
    // Compare to a brute force cast that uses the original, unindexed
    // survey, including any tower outside the street table.
    stats.compares += n
    for (let q = 0; q < volumes.length; q += recordWidth) {
      const dx = volumes[q] - centreX - x,
        dz = volumes[q + 2] - centreZ - z
      const a = volumes[q + 4],
        b = volumes[q + 5]
      const u = safe(vx * a - vz * b),
        v = safe(vx * b + vz * a)
      const left = (dx * a - dz * b - volumes[q + 6]) / u
      const right = (dx * a - dz * b + volumes[q + 6]) / u
      const near = (dx * b + dz * a - volumes[q + 7]) / v
      const far = (dx * b + dz * a + volumes[q + 7]) / v
      const lo = volumes[q + 1] - y
      const foot = (lo - volumes[q + 3]) / vy,
        head = lo / vy
      const t = max(min(left, right), min(near, far), min(foot, head))
      if (t < 0.477 || t >= first) continue
      if (t < min(max(left, right), max(near, far), max(foot, head))) first = t
    }
    const ii = x / pitch + 64,
      jj = z / pitch + 64
    let a = floor(ii),
      b = floor(jj)
    const du = abs(pitch / vx),
      dv = abs(pitch / vz)
    let u = (vx > 0 ? 1 + a - ii : ii - a) * du,
      v = (vz > 0 ? 1 + b - jj : jj - b) * dv
    let skip = 0,
      hit = 0,
      best = reach,
      walk = 0
    for (; walk < span; walk++) {
      let adr = (a + b * page) * 4
      for (let l = 0; l < maxEntries; l++) {
        if (l && !(l % 3)) {
          if (!atlas[adr + 3]) break
          adr = atlas[adr + 3] * 4
        }
        const id = atlas[adr + (l % 3)]
        if (!id) break
        if (skip === id || hit === id) continue
        skip = id
        stats.tests++
        const o = id * 4,
          A = atlas[o + 4],
          B = atlas[o + 5]
        const dx = atlas[o] - x,
          dz = atlas[o + 2] - z
        const rx = 1 / safe(vx * A - vz * B),
          rz = 1 / safe(vx * B + vz * A),
          ry = 1 / vy
        const tx = (dx * A - dz * B) * rx,
          ty = ((atlas[o + 1] + atlas[o + 3]) * 0.5 - y) * ry,
          tz = (dx * B + dz * A) * rz
        const wx = abs(rx) * atlas[o + 6],
          hy = abs(ry) * 0.5 * (atlas[o + 1] - atlas[o + 3]),
          dz2 = abs(rz) * atlas[o + 7]
        const lo = max(tx - wx, ty - hy, tz - dz2),
          hi = min(tx + wx, ty + hy, tz + dz2)
        if (lo >= 0.477 && lo < hi && lo < best) {
          hit = id
          best = lo
        }
      }
      if (min(u, v) > best) break
      if (u < v) {
        u += du
        a += sign(vx)
      } else {
        v += dv
        b += sign(vz)
      }
    }
    if (hit) stats.hits++
    stats.steps = max(stats.steps, 1 + walk)
    const delta = abs(best - first)
    if (delta >= 0.053) console.log({ i, j, k, x, y, z, vx, vy, vz, best, first, hit })
    assert(delta < 0.053)
    stats.worst = max(stats.worst, delta)
    assert(walk < span)
  }
  for (let k = 0; k < 512; k++) k % 4 === 0 ? probe(k, 61, 9) : probe(k, 143, 18)
}
let ix = 0
for (const n of nodes)
  if (n && n.flags & 3) {
    ix++
    if (quick && ix % 37 !== 0) continue
    one(n.i, n.j, 1)
    if (ix % 89 === 0) console.log(ix, stats.rays, stats.worst, stats.floors)
  }
for (const [i, j] of [
  [26, 3],
  [-15, 19],
  [9, -21],
  [4, -13],
  [-24, 6],
  [32, -18],
  [-32, -18],
])
  for (let l = 1; l <= 2; l++) one(i, j, l)
assert(stats.hits && stats.floors >= 5 && stats.tests < stats.compares * 0.167)
console.log(stats)
