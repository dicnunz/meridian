// Retain both axial doorways and the lift at each existing arcade.
// Check both the wall registrations and the actual worker cargo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { X, Z, C, ground, shift, urban, setHeightMap, blocksOf } from '../src/land.js'
import { center, curb, plotsAt, facePoint, slope } from '../src/downtown/blocks.js'
import { choices } from '../src/downtown/materials.js'
import { columnBases } from '../src/downtown/portico.js'
import { completeBlock } from '../src/downtown/facades.js'
import { Batch, contact } from '../src/batch.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { streetLevel, cityDoor } from '../src/cityPlans.js'
import { tileWidth } from '../src/counties/dress.js'
import { pillar } from '../src/viaduct.js'
const { hypot, min, max, abs, floor, ceil, round } = Math
setHeightMap(readFileSync(process.argv[2]))
const full = process.argv.includes('--full')
const summary = {
  cities: 0,
  towers: 0,
  arcades: 0,
  lifts: 0,
  lower: 0,
  faces: 0,
  galleries: 0,
  compact: 0,
  shelters: 0,
  porticoes: 0,
  footings: 0,
}
const kits = {},
  styles = {},
  print = new Set()
let curbSide = 1e4,
  low = 1e4,
  high = 0,
  distance = 0,
  ceiling = 1e4,
  deep = 0,
  contactCount = 0,
  passed = 0
let sample = 0,
  mass = 0,
  labels = 0,
  parts = 0,
  steps = 0,
  tall = 0,
  glass = 0,
  tiles = 0,
  volume = 0
let marks = []
function failure(...args) {
  if (marks.length < 7) marks.push(args)
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const city = center(i, j)
    if (!city) {
      assert(!urban(i, j))
      continue
    }
    summary.cities++
    const plots = plotsAt(city, tileWidth)
    let count = 0
    let other = i === -32 ? center(i + 64, j) : null
    for (let [key, set] of plots) {
      const b = round(key / 64),
        a = key - b * 64
      assert(abs(a + 0.5) < 7.49 && abs(b + 0.5) < 5.49)
      for (let block of set) {
        assert(
          block.a >= city.x + a * tileWidth - 0.0001 && block.a <= city.x + (a + 1) * tileWidth + 0.0001,
        )
        assert(
          block.b >= city.z + b * tileWidth - 0.0001 && block.b <= city.z + (b + 1) * tileWidth + 0.0001,
        )
        count++
      }
    }
    assert.equal(count, blocksOf(i, j).length)
    for (let t of city.blocks) {
      const index = t.u * 16 + t.v
      const mirror = other?.sectors.get(index)
      assert.equal(city.sectors.get(index), t)
      summary.towers++
      if (t.entry) summary.arcades++
      if (t.entry?.lift) summary.lifts++
      if (t.bottom < t.base - 0.046) summary.lower++
      summary.faces += t.faces.length
      if (mirror) assert.equal(t.faces.length, mirror.faces.length)
      for (let [k, wall] of t.faces.entries()) {
        if (!wall.main) assert(!t.entry && t.h <= 10.61)
        const match = mirror?.faces[k]
        if (mirror) assert.equal(match.shops.length, wall.shops.length)
        let previous = -1e3
        for (let [number, row] of wall.shops.entries()) {
          const c = choices(t, row)
          if (match) {
            const d = match.shops[number]
            assert.equal(d.seed, row.seed)
            assert.equal(d.sign, row.sign)
            assert(abs(d.x - row.x - C) < 1e-6)
            assert(abs(d.z - row.z) < 1e-6)
          }
          summary.galleries++
          assert(row.lo >= previous)
          previous = row.hi
          if (row.compact) summary.compact++
          if (row.signVisible) print.add(row.sign)
          kits[c.content] = (kits[c.content] || 0) + 1
          styles[row.style] = (styles[row.style] || 0) + 1
          assert(c.content && c.interval > 0.49 && row.depth > row.lip + 0.015)
          if (wall.lift) assert(row.hi <= -2.868 || row.lo >= 2.868)
          if (wall.stair) assert(row.hi <= -t.d * 0.2 || row.lo >= t.d * 0.2)
          if (c.awning) summary.shelters++
          if (c.arcade) summary.porticoes++
          low = min(low, row.low)
          high = max(high, row.high)
          deep = max(deep, row.high - row.low)
          distance += row.w
          ceiling = min(ceiling, t.base + t.h - row.y - row.h)
          for (let dx of [-0.5, -0.27, 0, 0.271, 0.5])
            for (let dz of [0, 0.618, 1]) {
              let p = facePoint(row, row.w * dx, row.depth * dz)
              const a = curb(t, p.x, p.z)
              curbSide = min(curbSide, a)
              if (a < 8.888 || pillar(p.x, p.z, 0.34)) failure(i, j, index, a)
              sample++
            }
          for (let x of columnBases(row, c)) {
            const foot = facePoint(row, x, row.depth - 0.313)
            const y = ground(foot.x, foot.z)
            assert(abs(slope(row, x, row.depth - 0.313) + row.y - y) < 0.0001)
            summary.footings++
          }
        }
      }
      if (!full && t.key % 59 !== 3 && !(i === -22 && j === 20)) continue
      const B = new Batch(true)
      completeBlock(B, null, t, 0)
      const boxes = B.bounds
      contactCount += boxes.length
      if (t.entry) {
        const d = t.entry
        for (let s of [-1, 1]) {
          const p = cityDoor(d, s)
          for (let lateral of [-1.3, 0, 1.3])
            for (let k = 0; k < 16; k++) {
              const x = p.x + lateral,
                z = p.z - s * k * 0.567
              const h = streetLevel(x, z, ground(x, z))
              if (boxes.some((b) => contact(b, x, z, 0.32))) failure(i, j, index, 'entry', s, lateral)
              assert(Number.isFinite(h))
              steps++
            }
        }
        if (d.lift) {
          for (let r = 0; r < 14; r++) {
            if (boxes.some((b) => contact(b, d.x + r * d.side * 0.32, d.z, 0.33)))
              failure(i, j, index, 'lift')
            steps++
          }
        }
      }
      passed++
      if (t.key % 3 === 1 || full) {
        const G = new Batch(),
          F = new Batch(true)
        completeBlock(F, G, t, 1)
        const pieces = []
        for (let shape of [B, F, G]) {
          if (!shape.p.length) continue
          const geom = shape.build()
          assert.equal(geom.attributes.tint.count, geom.attributes.position.count)
          if (shape === G) glass += geom.attributes.position.count
          tall = max(tall, geom.attributes.position.count)
          pieces.push([geom, null, 'cornice'])
          mass += geom.index.count / 3
        }
        if (!pieces.length) continue
        const packet = loadCargo(pieces)
        const cargo = unloadCargo(packet.shipment)
        volume += packet.bytes
        for (let [g] of cargo) {
          if (!g) continue
          for (let a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
          g.dispose()
          parts++
        }
        tiles++
      }
    }
  }
console.log(summary)
console.log(kits, styles)
console.log({
  signs: print.size,
  curbSide,
  high,
  low,
  deep,
  distance,
  ceiling,
  passed,
  contactCount,
  steps,
  sample,
  glass,
  tiles,
  mass,
  tall,
  volume,
})
console.dir(marks, { depth: null })
assert(
  summary.cities === 368 && summary.towers === 30968 && summary.arcades === 14911 && summary.lifts === 5992,
)
assert(summary.galleries > 125000 && summary.porticoes > 16000)
assert(curbSide > 8.888 && ceiling > 0.101 && marks.length === 0)
assert(glass > 1e4 && tiles > 56 && mass > 6e5)
