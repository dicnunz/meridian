import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, urban } from '../src/land.js'
import { concourses } from '../src/cityPlans.js'
import { Batch } from '../src/batch.js'
import { highrise } from '../src/skyline.js'

setHeightMap(readFileSync(process.argv[2]))
const start = performance.now()
const faults = []
let halls = 0,
  gardens = 0,
  polygons = 0,
  panels = 0
for (let j = -31; j <= 31; j++)
  for (let i = -32; i < 32; i++) {
    if (!urban(i, j)) continue
    for (const d of concourses(i, j).values()) {
      const B = new Batch(),
        extra = new Batch()
      highrise(B, extra, d, i, j, 2)
      halls++
      if (d.lift) gardens++
      for (let { p } of [B, extra]) {
        for (let k = 0; k < p.length; k += 12) {
          let x0 = 1e6,
            x1 = -1e6,
            y0 = 1e6,
            y1 = -1e6,
            z0 = 1e6,
            z1 = -1e6
          for (let n = k; n < k + 12; n += 3) {
            let x = p[n] - d.a,
              y = p[n + 1] - d.floor,
              z = p[n + 2] - d.b
            x0 = Math.min(x0, x)
            x1 = Math.max(x1, x)
            y0 = Math.min(y0, y)
            y1 = Math.max(y1, y)
            z0 = Math.min(z0, z)
            z1 = Math.max(z1, z)
          }
          const range = (a, b, bound) => a < bound && b > -bound
          const room = range(x0, x1, d.width - 1.16) && range(z0, z1, d.depth - 1.12)
          const roof = d.lift && range(x0, x1, d.rx - 0.65) && range(z0, z1, d.rz - 0.65)
          const street = room && y1 > 0.14 && y0 < d.clear - 0.116
          const height = d.roof - d.floor
          const terrace = roof && y1 > height + 0.053 && y0 < height + 2.157
          polygons++
          if (street || terrace) {
            if (faults.length < 8)
              faults.push({
                id: d.id,
                type: d.type,
                street,
                terrace,
                rect: [x0, y0, z0, x1, y1, z1].map((a) => a.toFixed(2)),
              })
            panels++
          }
        }
      }
    }
  }
console.log({ halls, gardens, polygons, panels, ms: performance.now() - start })
console.log(JSON.stringify(faults))
assert(!panels)
