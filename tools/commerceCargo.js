// Push each tile through the same worker transfer as a running game.
// The full pass covers both levels of all high-street tiles. Log the
// heaviest tiles to help reproduce memory or camera hand-off problems.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { urban, setHeightMap } from '../src/land.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { contact } from '../src/batch.js'
import { cityDoor } from '../src/cityPlans.js'
import { center, plotsAt } from '../src/downtown/blocks.js'
import { loadingBays } from '../src/downtown/depots.js'
import { blocks, streetStock } from '../src/downtown/grid.js'
import { tileWidth, dressTile } from '../src/counties/dress.js'
setHeightMap(readFileSync(process.argv[2]))
const full = process.argv.includes('--all')
const { abs, max, min, floor, round } = Math
let cities = 0,
  run = 0,
  services = 0,
  placed = 0,
  steps = 0,
  teaGardens = 0,
  boxes = 0
let totals = [0, 1].map(() => ({ sections: 0, bytes: 0, vertices: 0, draws: 0, peaks: [], times: [] }))
const labels = new Set(),
  alerts = [],
  issues = {}
const failing = (code, ...q) => {
  issues[code] = (issues[code] || 0) + 1
  if (alerts.length < 16) alerts.push([code, ...q])
}
let start = performance.now()
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++)
    if (urban(i, j)) {
      const index = cities++
      const area = center(i, j),
        town = blocks(i, j)
      const fronts = loadingBays(area, tileWidth)
      for (let list of fronts.values()) services += list.length
      if (!full && index % 57 !== 0 && !(i === -31 && j === 15)) continue
      const wards = streetStock(town, tileWidth)
      const tiles = new Set([...wards.keys(), ...fronts.keys(), ...plotsAt(area, tileWidth).keys()])
      const touched = new Map()
      const cell = (x, z) => floor((x - town.x) / tileWidth) + 64 * floor((z - town.z) / tileWidth)
      for (let k of tiles) {
        const b = round(k / 64),
          a = k - b * 64
        for (let detail = 0; detail < 2; detail++) {
          const when = performance.now()
          const table = totals[detail]
          const list = dressTile(i, j, a, b, detail)
          const pack = loadCargo(list)
          const parts = unloadCargo(pack.shipment)
          table.times.push(performance.now() - when)
          table.bytes += pack.bytes
          table.sections++
          if (table.peaks.length < 4 || pack.bytes > table.peaks[3][0]) {
            table.peaks.push([pack.bytes, i, j, a, b])
            table.peaks.sort((p, q) => q[0] - p[0])
            table.peaks.length = min(table.peaks.length, 4)
          }
          for (let [g, , tag] of parts) {
            if (!g) continue
            const attr = g.attributes
            if (!Number.isFinite(g.boundingSphere.radius) || g.boundingSphere.radius > 100)
              failing('bounds', i, j, a, b, tag, g.boundingSphere.radius)
            const n = attr.position.count
            assert(n > 0 && attr.uv.count === n && attr.tint.count === n)
            if (tag !== 'streetGlass') assert.equal(attr.facet.count, n)
            if (!detail) {
              touched.set(k, g.userData.bounds)
              boxes += g.userData.bounds.length
            }
            table.vertices += n
            table.draws++
            const tint = attr.tint.array
            for (let s = 3; s < tint.length; s += 16) {
              const m = tint[s]
              if (!Number.isInteger(m) || m < 0) failing('material', i, j, a, b, m)
              labels.add(m)
            }
            g.dispose()
          }
        }
      }
      for (let b of town.wards) {
        if (b.stock.some((o) => o.kind === 'tearoom')) teaGardens++
        placed += b.stock.length
      }
      function check(x, z, r, d, code) {
        const k = cell(x, z)
        for (let offset = -1; offset <= 1; offset++)
          for (let e = -1; e <= 1; e++) {
            const list = touched.get(k + offset + e * 64)
            if (!list) continue
            for (let box of list) {
              if (abs(x - box[0]) > box[3] + box[5] + r || abs(z - box[2]) > box[3] + box[5] + r) continue
              if (contact(box, x, z, r)) {
                failing(code, i, j, d.u, d.v, x, z, box)
                return false
              }
            }
          }
        steps++
        return true
      }
      for (let plot of area.blocks) {
        const d = plot.entry
        if (!d) continue
        for (let s of [-1, 1]) {
          const p = cityDoor(d, s)
          for (let u of [-1.315, 0, 1.315])
            for (let step = 0; step < 22; step++)
              if (!check(p.x + u, p.z - s * step * 0.411, 0.32, d, 'entry')) break
        }
        if (d.lift)
          for (let j = 0; j < 15; j++) if (!check(d.x + j * d.side * 0.312, d.z, 0.33, d, 'lift')) break
      }
      run++
      if (run % 24 === 0) console.log({ run, ms: round(performance.now() - start), issues })
    }
for (let t of totals) {
  const a = t.times
  a.sort((x, y) => x - y)
  t.times = [a[0], a[floor(a.length * 0.5)], a[floor(a.length * 0.95)], a[floor(a.length * 0.99)], a.at(-1)]
}
console.log({
  cities,
  run,
  services,
  placed,
  steps,
  teaGardens,
  boxes,
  issues,
  materials: labels.size,
  duration: round(performance.now() - start),
})
console.log(JSON.stringify(totals))
assert.equal(cities, 368)
assert.equal(alerts.length, 0, JSON.stringify(alerts))
if (full) assert(placed > 560000 && run === cities && steps > 2e6)
