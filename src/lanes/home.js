// Borrowing, returning and impacts share a registration even across
// the station seam. The plot owns the car while it remains at home.
import { hash, ground } from '../land.js'
import { wrapDelta, cell, cellX, cellZ } from '../roads/frame.js'
import { survey, parcelAt } from '../ribbon/survey.js'
import { halfLength } from '../motors/platform.js'
import { gardenCut } from './forecourt.js'
const { floor, sin, cos, atan2, PI } = Math
const base = 9280000
export function houseCar(b, code = b.drive) {
  const cut = gardenCut(b, code)
  if (!cut) return null
  const id = base + b.id,
    seed = b.seed
  const r = (k) => hash(seed, k, 89011)
  const business = b.kind === 'works' || b.kind === 'shops'
  const load = business ? 0.391 : b.kind === 'villa' ? 0.693 : 0.551
  if (r(15) > load) return null
  const reverse = r(17) < (business ? 0.675 : 0.49)
  const a = atan2(b.b, -b.a) + (reverse ? 0 : PI)
  const heading = a + 0.076 * (r(6) - 0.5)
  const colour = floor(r(2) * 512)
  const length = halfLength((colour >> 4) & 7)
  const room = cut.space - length * 2 - 0.738
  if (room < 0) return null
  const offset = cut.long ? 0.308 + 0.678 * r(9) : 0.144 + 0.727 * r(9)
  const u = cut.u + 0.364 * (r(4) - 0.5)
  const v = cut.lo + length + 0.347 + room * offset
  const x = wrapDelta(b.x + u * b.a + v * b.b)
  const z = b.z + v * b.a - u * b.b
  const y = ground(x, z)
  // Reserve the unobstructed side, away from the return hedge or wall.
  const hand = (reverse ? -1 : 1) * cut.sign
  return {
    id,
    x,
    y,
    z,
    heading,
    c: cos(heading),
    s: sin(heading),
    colour,
    house: b.id,
    door: { u: hand * 1.842, v: -0.169 },
  }
}
const homes = new WeakMap()
function houseTile(d, i, j) {
  let cache = homes.get(d)
  if (!cache) homes.set(d, (cache = new Map()))
  const key = cell(i, j)
  if (cache.has(key)) return cache.get(key)
  const cars = []
  const list = d.map.get(key)
  if (list)
    for (const id of list) {
      if (!d.drives[id]) continue
      const car = houseCar(parcelAt(d, id))
      if (car && cell(cellX(car.x), cellZ(car.z)) === key) cars.push(car)
    }
  if (cache.size > 319) cache.delete(cache.keys().next().value)
  cache.set(key, cars)
  return cars
}
export function atHome(x, z, rx, rz, add) {
  const d = survey()
  if (!d?.drives) return
  const east = cellX(x + rx),
    end = cellZ(z + rz)
  for (let i = cellX(x - rx); i <= east; i++)
    for (let j = cellZ(z - rz); j <= end; j++) for (const car of houseTile(d, i, j)) add(car)
}
