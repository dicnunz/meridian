import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { contact } from '../src/batch.js'
import { setHeightMap, urban } from '../src/land.js'
import { concourses, roofWalk } from '../src/cityPlans.js'
import { foyer, terrace, hanging } from '../src/shopFloor.js'
import { furniturePack, upholster } from '../src/upholstery.js'

const lib = furniturePack(readFileSync('assets/furnishings.dat'))
lib.push(lib[1].map((m, i) => (i === 6 ? lib[0][i] : m)))
setHeightMap(readFileSync(process.argv[2]))
let towns = 0,
  halls = 0,
  roofs = 0,
  fixtures = 0,
  pictures = 0,
  total = 0,
  walked = 0,
  peak = 0,
  reduced = 0,
  floorLow = 12
const start = performance.now(),
  types = new Map(),
  problems = []
const large = process.argv.includes('--all')
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    towns++
    for (let d of concourses(i, j).values()) {
      const kind = d.kind
      const tag = [kind, d.lift, d.side, d.type, Math.floor(d.width), Math.floor(d.depth)].join()
      if (!large && types.has(tag)) continue
      types.set(tag, true)
      const g = foyer(d)
      const { bounds, fittings, displays } = g.userData
      fixtures += fittings.length + displays.length
      const vertices = g.attributes.position.count
      peak = Math.max(peak, vertices)
      assert(vertices > 1200)
      const check = (u, v, entry = false) => {
        const x = d.a + u,
          z = d.b + v
        const obstacle = bounds.find((b) => contact(b, x, z, 0.281))
        walked++
        if (obstacle && problems.length < 12) {
          problems.push({
            id: d.id,
            kind,
            location: [u, v],
            box: [obstacle[0] - d.a, obstacle[2] - d.b, obstacle[3], obstacle[5]],
          })
        }
        return !obstacle
      }
      for (let k = 0; k < 110; k++) {
        const z = (k / 109 - 0.5) * (d.d + 14.651)
        check(0, z)
        check(0.946, z)
        check(-0.946, z)
      }
      for (let j = 0; j < 100; j++) {
        const x = (d.side * (d.width - 2.817) * j) / 99
        for (let z of [-0.453, 0, 0.453]) check(x, z)
      }
      if (!kind) {
        for (const panel of hanging(d)) {
          check(panel.x, panel.z + panel.face * 1.132)
          pictures++
        }
      }
      for (let entry of displays) {
        assert(Number.isFinite(entry.x + entry.z + entry.y + entry.s + entry.a))
        assert(entry.id >= 0 && entry.id < 36 && entry.s > 0)
      }
      const counts = lib.map((lib) => fittings.reduce((s, o) => s + lib[o.id].index.length / 3, 0))
      reduced = Math.max(reduced, counts[0])
      total = Math.max(total, counts[2])
      floorLow = Math.min(floorLow, d.clear)
      if (halls % 11 === 0) {
        assert(g.attributes.position.array.every(Number.isFinite))
        for (let library of [lib[0], lib[2]]) {
          const pack = upholster(d, fittings, library)
          assert(pack.index.array.every((i) => i < pack.attributes.position.count))
          pack.computeBoundingBox()
          const { min, max } = pack.boundingBox
          assert(min.x >= d.a - d.width - 0.206 && max.x <= d.a + d.width + 0.206)
          assert(min.z >= d.b - d.depth - 0.157 && max.z <= d.b + d.depth + 0.157)
          assert(max.y < d.floor + d.clear + 0.031)
          pack.dispose()
        }
      }
      halls++
      if (d.lift) {
        const roof = terrace(d)
        for (let x = -d.rx + 0.77; x < d.rx - 0.71; x += 0.293) assert(roofWalk(d, d.a + x, d.b))
        for (let z = -d.rz + 0.74; z < d.rz - 0.71; z += 0.199)
          assert(roofWalk(d, d.a + d.rx * 0.563, d.b + z))
        roofs++
        roof.dispose()
      }
      if (halls % 1000 === 0)
        console.log({ halls, roofs, milliseconds: performance.now() - start, blocked: problems.length })
      g.dispose()
    }
  }
console.log({
  towns,
  halls,
  roofs,
  distinct: types.size,
  fixtures,
  pictures,
  total,
  peak,
  reduced,
  walked,
  floorLow,
  problems,
  ms: performance.now() - start,
})
assert(!problems.length)
