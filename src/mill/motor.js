// Parking is outside the two traffic lanes. The kerb stands back from
// both the return streets and the cut. Keep enough flat pavement for
// the driver, the car door and the nearest tree pit.
import { ground, hash } from '../land.js'
import { streetsOf } from './plan.js'
import { plantings, interval } from './green.js'
const { floor, abs, cos, sin, PI } = Math
const cache = new WeakMap()
export function villageBays(plan) {
  if (cache.has(plan)) return cache.get(plan)
  const fleet = []
  const code = (plan.i & 63) + 64 * (plan.j + 32)
  const main = streetsOf(plan)[0]
  const { stock, forest } = plantings(plan)
  const n = floor((plan.half - 11) / 7.6)
  function clear(x, z, r) {
    for (let o of stock)
      if (abs(o.x - x) < (o.kind === 'bench' ? 1.268 : 0.797) + r && abs(o.z - z) < 0.733 + r) return false
    for (let [a, b] of forest) if ((x - a) ** 2 + (z - b) ** 2 < (0.553 + r) ** 2) return false
    return true
  }
  for (let side of [-1, 1])
    for (let k = -n; k <= n; k++) {
      const id = 6400000 + code * 128 + (side < 0 ? 64 : 0) + k + 25
      if (hash(id, 97, 341) > 0.315 + 0.327 * plan.grain) continue
      const station = k * 7.6 + plan.half
      if (interval(plan, main, station, side) < 16.87) continue
      const x = plan.mx + k * 7.6 + (hash(id, 45, 5241) - 0.5) * 0.463
      const z = plan.z + side * (5.857 + hash(id, 531, 45) * 0.162),
        y = ground(x, z)
      if (y < 5.55) continue
      let fit = true
      for (let a of [-2.47, 0, 2.47])
        for (let b of [-1.174, 1.174]) if (abs(ground(x + a, z + b) - y) > 0.254) fit = false
      if (!fit) continue
      const heading = side * PI * 0.5 + 0.027 * (hash(id, 56, 39) - 0.5)
      const c = cos(heading),
        s = sin(heading)
      const colour = floor(hash(id, -1, 728) * 512)
      const door = { u: 1.68, v: 0.29 }
      if (!clear(x + c * door.u + s * door.v, z + s * door.u - c * door.v, 0.332)) continue
      fleet.push({
        id,
        x,
        z,
        y,
        colour,
        heading,
        c,
        s,
        station,
        side,
        door,
        bay: true,
        axis: 0,
        village: true,
      })
    }
  cache.set(plan, fleet)
  return fleet
}
