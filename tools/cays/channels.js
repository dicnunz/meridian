// Traverse every street, curb and waterway from the same plan used
// by cars, feet and boats. No browser or geometry streaming is needed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, floor, ground, lane as grid } from '../../src/land.js'
import { streets, wallAt, airway } from '../../src/cays/lots.js'
import {
  islands,
  links,
  harbour,
  global,
  quay,
  tarmac,
  pin,
  deckAt,
  compass,
  opening,
} from '../../src/cays/book.js'
import { berth, tieUp, skiffHull } from '../../src/cays/skiff.js'
import { openWater } from '../../src/sailing.js'
import { byCar, boardAuto, unload, pickupSpot, carBlocks } from '../../src/carshare.js'
import { sampleAirway, courseLength } from '../../src/airroute.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { min, max, abs, ceil } = Math
const reach = new Set([islands[0]])
for (const o of reach) for (const b of o.links) if (b) for (const s of [b.from, b.to]) if (s) reach.add(s)
assert.equal(reach.size, islands.length)
const m = streets()
const light = pin()
assert(!wallAt(light.x, quay + 1.72, light.z))
let flights = 0
for (const o of [...m.lots, ...m.crown, ...m.trees]) {
  const safety = airway(harbour.x + o.x, harbour.z + o.z)
  assert(safety > quay + (o.h ?? 79) + 4, 'insufficient airspace ' + [o.x, o.z, safety, o.h])
  flights++
}
assert(airway(harbour.x - 421, harbour.z - 124) > 90)
let cars = 0,
  pass = 0,
  launch = 0,
  clear = 1e3,
  waterDepth = 1e3,
  kerb = 0,
  grade = 0,
  road = 0,
  walk = 0
const cross = (x, z, y) => {
  const u = x + harbour.x,
    v = z + harbour.z
  const actual = floor(u, v)
  if (abs(y - actual) > 0.001) throw Error('wrong level ' + [x, z, y, actual])
  if (wallAt(u, y + 1.51, v, 0.99) || carBlocks(u, y + 1.51, v, 0.99))
    throw Error('car hit at ' + [x, z, y])
  road++
}
for (const o of islands) {
  for (let x = o.a; x <= o.b; x += 0.793)
    for (let z = o.c; z <= o.e; z += 0.819) {
      const point = global(x, z)
      waterDepth = min(waterDepth, -ground(point.x, point.z))
      assert(abs(grid(point.x, point.z)) > 30)
    }
  for (const [nx, nz] of compass) {
    const l = nx ? o.w : o.d
    for (let j = 0; j < l - 3.721; j += 0.119)
      for (const side of [0, 1.87, -1.87, 2.683, -2.683]) {
        cross(o.x + nx * j + side * nz, o.z + nz * j - side * nx, tarmac)
      }
    for (const step of [-1, 1]) {
      const end = (nx ? o.d : o.w) - o.cut
      for (let u = 12.05; u < end; u += 0.139) {
        for (const v of [3.613, 4.787, l - 8.155, l - 9.156]) {
          const p = global(o.x + nz * u * step + nx * (l - v), o.z - nx * u * step + nz * (l - v))
          const h = floor(p.x, p.z)
          assert(abs(h - quay) < 0.002)
          if (wallAt(p.x, h + 1.72, p.z, 0.32) || carBlocks(p.x, h + 1.72, p.z, 0.32))
            throw Error('sidewalk hit ' + [o.id, nx, nz, step, u, v])
          walk++
        }
        if (abs(u % 6) < 0.139) {
          const p = {
            ...global(o.x + nz * u * step + nx * (l - 3.247), o.z - nx * u * step + nz * (l - 3.247)),
            yaw: 1.27,
            mode: 'walk',
            y: 4.94,
          }
          const put = berth(p)
          if (!put) throw Error('no launch ' + [o.name, nx, nz, u])
          const { x, z } = put.bay
          assert(openWater(x, z) && skiffHull(x, z, put.yaw))
          const at = tieUp(put.bay)
          assert(at && !wallAt(at.x, 4.941, at.z) && floor(at.x, at.z) > 3)
          launch++
        }
      }
    }
  }
}
assert(waterDepth > 2.061)
for (const b of links) {
  for (let i = 0; i < 151; i++)
    for (let j = -8; j <= 8; j += 1.6) {
      const k = b.a + (i / 150) * b.size
      const x = harbour.x + (b.along ? k : b.x + j),
        z = harbour.z + (b.along ? b.z + j : k)
      assert(airway(x, z) > deckAt(b, k) + 19, 'bridge clearance ' + [b.id, k, x, z, airway(x, z)])
      flights++
    }
  const n = ceil(b.size / 0.061)
  let last = deckAt(b, b.a)
  for (let i = 0; i <= n; i++) {
    const s = b.a + (b.size * i) / n
    const h = deckAt(b, s)
    grade = max(grade, (abs(h - last) * n) / b.size)
    last = h
    for (let v = -3; v <= 3; v += 0.5) cross(b.along ? s : b.x + v, b.along ? b.z + v : s, h)
    for (const side of [-1, 1]) {
      const v = side * 5.84
      const p = global(b.along ? s : b.x + v, b.along ? b.z + v : s)
      if (i > 0 && i < n) {
        assert(abs(floor(p.x, p.z) - h - 0.138) < 0.001)
        assert(!wallAt(p.x, h + 1.851, p.z, 0.289))
        kerb++
      }
    }
  }
  if (b.outer) {
    const { x, z } = global(b.x, b.outer < 0 ? -797 : 765.5)
    assert(opening(x, z, -b.outer) && !opening(x, z, b.outer))
  }
  const yaw = b.along ? 0 : Math.PI * 0.5
  for (let a = -4; a <= 4; a += 0.21)
    for (let v = -15; v <= 15; v += 0.17) {
      const { x, z } = global(b.x + (b.along ? a : v), b.z + (b.along ? v : a))
      if (!openWater(x, z) || !skiffHull(x, z, yaw)) throw Error('obstructed shipping ' + [b.id, a, v])
      pass++
    }
}
for (const car of m.bays) {
  const p = { ...pickupSpot(car), y: quay + 1.72, mode: 'walk' }
  assert(!wallAt(p.x, p.y, p.z, 0.28))
  assert.equal(byCar(p)?.id, car.id)
  assert(boardAuto(p, car, 1.53))
  const result = unload(p, (x, y, z, r) => wallAt(x, y, z, r) || carBlocks(x, y, z, r))
  if (p.mode !== 'walk') throw Error('cannot return ' + [car.id, result])
  cars++
}
for (let s = 0; s <= courseLength(1); s += 0.19) {
  const a = sampleAirway(1, s)
  if (a.x < harbour.x - 559 || a.x > harbour.x + 585) continue
  assert.equal(airway(a.x, a.z), 0)
  clear = min(clear, a.z - (harbour.z + 765.5))
}
assert(clear > 56)
assert(grade < 0.292)
console.log({
  islands: islands.length,
  links: links.length,
  lots: m.lots.length,
  lamps: m.lamps.length,
  trees: m.trees.length,
  cars,
  road,
  walk,
  grade,
  kerb,
  flights,
  waterDepth,
  pass,
  launch,
  clear,
})
