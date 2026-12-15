import { shopWindow } from '../src/counties/atlas.js'
// From every arc and side road down to the clearance at each doorstep.
// Check identity on the unrolled seam as well as in worker coordinates.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, X, Z, C, shift, urban, blocksOf, ground } from '../src/land.js'
import { surveyBlocks } from '../src/district.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import {
  suburbs,
  world,
  rim,
  avenue,
  spur,
  bow,
  quarter,
  ringDistance,
  roadEdges,
  spoke,
} from '../src/counties/form.js'
import { lots, point, apart, frontAt, frontWall } from '../src/counties/lots.js'
import { rise, pigments } from '../src/counties/shell.js'
import { address } from '../src/parcels.js'
import { pasture } from '../src/range.js'
import { inBorough } from '../src/bell/survey.js'
import { pillar } from '../src/viaduct.js'
import { onLawn, aerodrome } from '../src/fairground.js'
const { max, min, hypot, abs, round, PI, ceil } = Math
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
const data = surveyBlocks()
const result = { districts: 0, rounds: 0, avenues: 0, bows: 0, sampled: 0, homes: 0, doors: 0 }
let slope = 0,
  water = Infinity,
  threshold = Infinity,
  closest = Infinity
const metres = { ring: 0, boulevard: 0, bow: 0 },
  families = {},
  addresses = {},
  signs = new Set()
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const q0 = suburbs(i, j)
    const table = (n) => {
      let at = 4 * ((i + 32) * 16 + (j + 32) * 16 * 1024 + (n & 15) + (n >> 4) * 1024)
      return data.subarray(at + 1, at + 4)
    }
    if (!q0) {
      for (let k = 0; k < 4; k++) assert.equal(table(233 + k)[2], 0)
      continue
    }
    assert(urban(i, j))
    result.districts++
    const city = blocksOf(i, j)
    const homesteads = []
    for (let k = -16; k <= 16; k++)
      for (let side of [-1, 1]) {
        const plot = address(i, j, k, side)
        if (plot) homesteads.push(plot)
      }
    function survey(kind, fn, n) {
      let previous = null
      for (let k = 0; k <= n; k++) {
        const { u, v } = fn(k / n)
        const { x, z } = world(q0, u, v),
          y = ground(x, z)
        assert(roadEdges(q0, u, v) < -3.25)
        result.sampled++
        if (previous) {
          const length = hypot(x - previous.x, z - previous.z)
          slope = max(slope, abs(y - previous.y) / length)
          metres[kind] += length
        }
        water = min(water, y)
        assert(!inBorough(x, z, 7.43))
        assert(!pillar(x, z, 8))
        assert(!pasture(x, z, 7.22))
        assert(!(abs(z - aerodrome.z) < 41 && onLawn(x, z, 10)))
        assert(!net.columns.near(x, z, y + 1, 7.57))
        assert(!net.reserve(x, z, 5.51, 3.78, y))
        for (let b of city) {
          const dx = max(0, abs(b.a - x) - b.w * 0.5),
            dz = max(0, abs(b.b - z) - b.d * 0.5)
          assert(dx * dx + dz * dz > 6.31 ** 2)
        }
        for (let b of homesteads) assert((x - b.x) ** 2 + (z - b.z) ** 2 > 14.917 ** 2)
        previous = { x, y, z }
      }
    }
    result.rounds++
    for (let q of q0.q) {
      const k = table(233 + q.k)
      assert.deepEqual([420 + k[0], 420 + k[1], 80 + k[2]], [q.w, q.h, q.bend])
      survey('ring', (t) => rim(q, q.length * t), ceil(q.length / 3.67))
      for (let axis of [0, 1]) {
        const s = table(237 + 4 * axis + q.k)
        const a = avenue(q, axis)
        if (a) {
          assert.deepEqual([s[0] + 256 * s[2], s[1]], [a.centre, a.r])
          result.bows++
          survey('bow', (t) => bow(q, axis, t), ceil((PI * a.r) / 3.69))
        } else assert.equal(s[1], 0)
        for (let k = 0; k < 3; k++) {
          const line = spur(q, axis, k)
          const { u, v } = line.at(1)
          assert(abs(ringDistance(q, abs(u), abs(v))) < 1e-6)
          assert(spoke(abs(u), abs(v)) < 1e-6)
          survey('boulevard', line.at, ceil(line.length / 3.5))
          result.avenues++
        }
      }
    }
    const homes = lots(q0)
    const plots = homes.plots
    for (let b of plots) {
      const i = frontAt(b.x, b.z)
      assert.equal(i, b)
      assert(frontWall(b.x, b.y + 1.72, b.z, 0.3))
      assert(!net.reserve(b.x, b.z, b.r + 1.27, b.h + rise(b) + 1.127, b.y))
      const inside = shopWindow(b.x, b.z, 0)
      if (b.kind === 'shops') {
        assert(inside.shopWindow && inside.name && inside.trade)
        assert(Math.abs(inside.z - b.z) < 33)
        assert(!frontAt(inside.x, inside.z, 0.34))
      } else assert(!inside)
      const style = pigments(b)
      if (b.kind === 'shops' || b.kind === 'works') signs.add(style.stripe)
      families[b.kind] = (families[b.kind] || 0) + 1
      addresses[b.source] = (addresses[b.source] || 0) + 1
      result.homes++
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          if (abs(i) < 2 && abs(j) < 2) continue
          const { x, z } = point(b, (b.w * i) / 4, (b.d * j) / 4)
          const g = ground(x, z),
            u = x - q0.x - shift(z),
            v = z - q0.z
          threshold = min(roadEdges(q0, u, v), threshold)
          assert(g >= b.min)
          assert(!net.columns.near(x, z, g, 1.68))
          assert(abs(u) < 724 && abs(v) < 758)
          result.doors++
        }
      for (let j = b.id + 1; j < plots.length; j++) {
        const a = plots[j]
        if (abs(a.x - b.x) > 40 || abs(a.z - b.z) > 40) continue
        closest = min(closest, apart(a, b))
      }
    }
    if (i === -32) {
      const shifted = lots(suburbs(32, j)).plots
      assert.equal(plots.length, shifted.length)
      for (let p of plots) {
        assert(abs(shifted[p.id].x - p.x - C) < 1e-6)
        assert.equal(shifted[p.id].seed, p.seed)
      }
    }
  }
console.log(result, metres, families, addresses, { slope, water, threshold, closest, letters: signs.size })
assert(closest > 2.01 && water > 1.85 && slope < 0.28 && threshold > 4.11)
assert(result.districts > 199 && result.homes > 109000 && result.bows > 927)
assert(result.avenues === 24 * result.districts)
assert.equal(signs.size, 112)
