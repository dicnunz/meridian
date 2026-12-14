import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {
  streetFleet,
  byCar,
  carBlocks,
  boardAuto,
  returnToBay,
  unload,
  closeCars,
} from '../src/carshare.js'
import { X, Z, C, shift, lane, ground, wrap, setHeightMap, urban } from '../src/land.js'
import { concourses } from '../src/cityPlans.js'

setHeightMap(readFileSync(process.argv[2]))
const start = performance.now(),
  ids = new Set(),
  colours = new Set()
const failures = []
const check = (value, issue, car) => {
  if (!value && failures.length < 10) failures.push({ issue, car })
}
let available = 0,
  towns = 0,
  doors = 0,
  steps = 0,
  bays = 0,
  trips = 0,
  grades = 0,
  altitude = 0,
  edge = 99,
  spacing = 99
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    const cars = streetFleet(i, j)
    if (!cars.length) continue
    towns++
    let hall = concourses(i, j)
    for (let d of hall.values()) {
      for (let sign of [-1, 1]) {
        for (let k = 0; k < 40; k++) {
          const x = d.a,
            z = d.b + sign * (d.depth + 0.29 * k)
          check(!carBlocks(x, ground(x, z) + 1.72, z, 0.288), 'approach', d.id)
          steps++
        }
      }
    }
    for (let [n, car] of cars.entries()) {
      const { x, y, z, id, s, c, colour } = car
      check(!ids.has(id), 'duplicate', id)
      ids.add(id)
      colours.add(colour % 128)
      let curb = 28 - Math.abs(z - j * Z - 56 * Math.round((z - j * Z) / 56))
      let toTurn = 32 - Math.abs(lane(x, z) - 64 * Math.round(lane(x, z) / 64))
      check(Math.abs(curb - 3.553) < 0.003 && toTurn > 11, 'bad kerb', car)
      edge = Math.min(edge, toTurn)
      for (let m = 0; m < n; m++) {
        const dist = Math.hypot(x - cars[m].x, z - cars[m].z)
        spacing = Math.min(dist, spacing)
        check(dist > 6.07, 'spacing', car)
      }
      let free = 0
      for (let q of [-1, 1]) {
        const a = x + c * q * 1.841,
          b = z + s * q * 1.841
        const walker = { x: a, z: b, mode: 'walk', y: ground(a, b) + 1.72 }
        check(byCar(walker) === car, 'door', car)
        if (!carBlocks(a, walker.y, b, 0.313)) free++
        doors++
        for (let k of [-1, 1])
          grades = Math.max(
            grades,
            Math.abs(y - ground(x + s * q * 2.38 + c * k, z - c * q * 2.38 + s * k)),
          )
      }
      check(free === 2, 'boxed in', car)
      check(carBlocks(x, y + 1.69, z, 0.28), 'vanished', car)
      check(!carBlocks(x, y + 4.9, z, 0.28), 'above vehicle', car)
      altitude = Math.max(altitude, y)
      if (n === 0 || process.argv.includes('--all')) {
        let p = { mode: 'walk' }
        assert(boardAuto(p, car, 1.53))
        assert.equal(p.mode, 'drive')
        assert(!carBlocks(p.x, p.y, p.z, 0.32))
        assert.equal(p.model, (colour >> 4) & 7)
        assert.equal(p.paint, colour % 16)
        assert.equal(p.borrow, car)
        p.v = 6
        assert.equal(unload(p, carBlocks), 'Brake to park')
        p.v = 0
        const result = unload(p, carBlocks)
        check(result?.startsWith('Parked'), 'exit ' + result, car)
        if (p.mode === 'walk') {
          assert.equal(byCar(p)?.id, id)
          assert(!carBlocks(p.x, p.y, p.z, 0.281))
          assert(carBlocks(x, y + 1.72, z, 0.281))
          assert(boardAuto(p, byCar(p), 1.53))
          returnToBay(p)
          assert(carBlocks(x, y + 1.72, z, 0.281))
          trips++
        } else returnToBay(p)
      }
      if (i === -32 && Math.abs(wrap(x) - x) > 0.05) {
        const a = wrap(x)
        assert(carBlocks(a, y + 1.72, z, 0.281))
        bays++
      }
      available++
    }
  }
console.dir(
  {
    towns,
    available,
    doors,
    steps,
    trips,
    bays,
    grades,
    altitude,
    edge,
    spacing,
    combinations: colours.size,
    ms: performance.now() - start,
    failures,
  },
  { depth: 4 },
)
assert(!failures.length)
