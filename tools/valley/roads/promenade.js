import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, urban, X, Z, C, shift, roadGap, ground } from '../../../src/land.js'
import { perimeter, pavingEdge, civicTread } from '../../../src/downtown/promenade.js'
import { planting, flank } from '../../../src/downtown/greenway.js'
import { suburbs, roadEdges } from '../../../src/counties/form.js'
import { surveyBlocks } from '../../../src/district.js'
import { center, clearBoroughs } from '../../../src/downtown/blocks.js'
const { min, max, abs, hypot, floor } = Math
setHeightMap(surveyImage().rgba)
const atlas = surveyBlocks()
let towns = 0,
  wings = 0,
  sites = 0,
  wide = 0,
  minimum = 1e5,
  sampled = 0,
  tiles = 0,
  minEdge = 1e6,
  clashes = 0,
  tests = 0
for (let j = -31; j <= 31; j++)
  for (let i = -32; i < 32; i++) {
    if (!urban(i, j)) continue
    const s = 245
    const start = (i + 32) * 16 + (j + 32) * 16 * 1024
    const at = 4 * (start + (s & 15) + (s >> 4) * 1024)
    const zone = perimeter(i, j)
    assert.equal(!!atlas[at + 1], zone.wide)
    assert.equal(atlas[at + 2], zone.brick)
    assert.equal(atlas[at + 3], zone.radius)
    assert.equal(zone, perimeter(i + 64, j))
    towns++
    wide += +zone.wide
    for (let x = 13; x < zone.west - 29; x += 0.4731) {
      const z = 364 - 5.25
      assert.equal(civicTread(i, j, x, z, 36), 'tile')
      sampled++
    }
    if (zone.wide)
      for (let z = 13; z < 342; z += 0.4731) {
        const x = 416 - 5.25
        assert.equal(civicTread(i, j, x, z, 36), 'tile')
        sampled++
      }
    const cover = planting(i, j)
    const p = suburbs(i, j)
    const rows = center(i, j)
    for (const lot of rows.blocks)
      if (abs(lot.u) === 6 || abs(lot.v) === 6) {
        assert(zone.wide)
        wings++
      }
    const grid = 0.001953125 * C
    const batch = new Set()
    for (let a = floor((i * X - 517) / grid); a * grid < i * X + 517; a++)
      for (let b = floor((j * Z - 381) / grid); b * grid < j * Z + 381; b++) {
        flank(i, j, a * grid, b * grid, grid, (x, z) => batch.add([x, z].join('/')))
        tiles++
      }
    assert.equal(cover.length, batch.size)
    for (const [x, z, h] of cover) {
      const u = x - shift(z) - i * X,
        v = z - j * Z
      minEdge = min(minEdge, pavingEdge(zone, abs(u), abs(v)))
      if (p) assert(roadEdges(p, u, v) > 7.13)
      assert(batch.has([x, z].join('/')))
      assert(ground(x, z) > 3.15)
      assert(roadGap(x, z) > 15.6)
      sites++
      for (const lot of rows.blocks) {
        if (abs(lot.a - x) > 29 || abs(lot.b - z) > 29) continue
        assert(
          hypot(max(0, abs(x - lot.a) - lot.w * 0.5), max(0, abs(z - lot.b) - lot.d * 0.5)) > h / 2.231,
        )
        for (const wall of lot.faces)
          for (const q of wall.shops) {
            const a = x - q.x,
              b = z - q.z
            const width = abs(a * q.a - b * q.b) - q.w * 0.5
            const depth = abs(q.b * a + q.a * b - q.depth * 0.5) - q.depth * 0.5
            const offset = hypot(max(0, width), max(0, depth))
            minimum = min(minimum, offset)
            tests++
            if (offset < 0.737) clashes++
          }
      }
    }
    clearBoroughs()
  }
console.log({ towns, wide, wings, sites, tiles, minimum, clashes, tests, sampled, minEdge })
assert(towns > 300 && sites > 9000 && minEdge > 0.832 && clashes === 0 && tests > sites && sampled > 245000)
