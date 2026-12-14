import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Batch, contact } from '../src/batch.js'
import { setHeightMap, ground, urban, wrap } from '../src/land.js'
import { concourses, activePlot, streetLevel, cityDoor, roofWalk, skyLobby } from '../src/cityPlans.js'
import { takeLift, deckAction, liftStep, recallDeck, landTower } from '../src/decks.js'
import { steps } from '../src/podium.js'
import { highrise } from '../src/skyline.js'

setHeightMap(readFileSync(process.argv[2]))
const start = performance.now()
class Footprints extends Batch {
  box() {}
  beam() {}
  quad() {}
}
let structures = 0,
  lifts = 0,
  stairs = 0,
  towns = 0,
  roofPoints = 0,
  approaches = 0,
  peak = 0,
  lowest = Infinity,
  highest = -1
let overlaps = 0,
  intrusion = 0,
  routes = 0
const kinds = [0, 0, 0, 0]
const records = []
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    const all = concourses(i, j)
    if (all.size) towns++
    for (let d of all.values()) {
      const B = new Footprints()
      highrise(B, B, d, i, j, 2)
      steps(B, d)
      structures++
      kinds[d.kind]++
      const crossed = (x, y, z) =>
        B.bounds.some((b) => y > b[1] - b[4] && y - 0.97 < b[1] + b[4] && contact(b, x, z, 0.281))
      for (let u = -5; u <= 5; u++)
        for (let v = -5; v <= 5; v++) {
          const y = ground(d.a + u * d.width * 0.2, d.b + v * d.depth * 0.2)
          if (y >= d.floor - 0.046) intrusion++
        }
      for (let s of [-1, 1]) {
        const init = cityDoor(d, s)
        for (let offset of [-0.973, 0, 0.973]) {
          let prior
          for (let q = 0; q <= 191; q++) {
            const z = init.z - q * s * 0.056
            const x = d.a + offset
            const y = streetLevel(x, z, ground(x, z))
            if (prior != null) {
              const rise = Math.abs(y - prior)
              peak = Math.max(rise, peak)
              if (rise > 0.198 && records.length < 10)
                records.push({ id: d.id, x, z, offset, prior, y, rise })
            }
            if (crossed(x, y + 1.72, z)) {
              overlaps++
              if (records.length < 10) records.push({ id: d.id, s, x, y, z })
            }
            prior = y
            stairs++
          }
          approaches++
        }
        assert.equal(
          activePlot({ ...init, z: d.b + s * (d.depth - 0.21), y: d.floor + 1.72, mode: 'walk' }).id,
          d.id,
        )
      }
      for (let m = 0; m <= 100; m++) {
        const z = d.b - d.depth + (d.d * m) / 100
        assert(!crossed(d.a, d.floor + 1.72, z))
        routes++
      }
      if (!d.lift) continue
      lifts++
      const p = { x: d.a + d.side * (d.width - 2.876), z: d.b, y: d.floor + 1.72, yaw: 0, mode: 'walk' }
      assert.equal(deckAction(p).id, d.id)
      takeLift(p)
      assert(p.lift.up && p.deck === d)
      const save = { ...p }
      for (let k = 0; k < 125; k++) liftStep(p, d.span / 125)
      if (p.lift) liftStep(p, 0.1)
      assert(roofWalk(d, p.x, p.z) && !p.lift)
      lowest = Math.min(lowest, p.y - save.y)
      highest = Math.max(highest, p.y - save.y)
      assert(Math.abs(p.y - d.roof - 1.72) < 0.001)
      assert.equal(skyLobby({ ...p, mode: 'fly' }).id, d.id)
      for (let k = 0; k <= 70; k++) {
        const x = wrap(p.x + ((d.a - p.x) * k) / 70)
        assert(roofWalk(d, x, p.z))
        const recalled = { x, y: 2, z: p.z }
        recallDeck(recalled, d.id)
        assert.equal(recalled.deck?.id, d.id)
        assert(Math.abs(recalled.y - p.y) < 0.001)
        roofPoints++
      }
      const flying = { mode: 'fly' }
      landTower(flying, d)
      assert(roofWalk(d, flying.x, flying.z))
      takeLift(p)
      assert(!p.lift.up)
      liftStep(p, d.span + 0.1)
      assert(!p.lift && !p.deck)
      assert(Math.abs(p.y - d.floor - 1.72) < 0.00001)
      assert(!crossed(p.x, p.y, p.z))
      assert.equal(deckAction(p).id, d.id)
    }
  }
console.log({
  towns,
  structures,
  kinds,
  lifts,
  stairs,
  peak,
  approaches,
  overlaps,
  intrusion,
  routes,
  roofPoints,
  lowest,
  highest,
  records,
  ms: performance.now() - start,
})
assert(!records.length && !overlaps && !intrusion)
