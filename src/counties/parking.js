import { atHome } from '../lanes/home.js'
import { hamlet } from '../mill/plan.js'
import { villageBays } from '../mill/motor.js'
// Parallel spaces outside the market. Keep their registry independent
// of the visual dressing so a map enquiry never builds a neighbourhood.
import { suburbs } from './form.js'
import { carriageways, bearing } from './chart.js'
import { entrance, garden } from '../parcels.js'
import { X, Z, ground, shift, wrap, hash } from '../land.js'
import { pillar } from '../viaduct.js'
const { floor, max, min, hypot, abs, round, atan2, sin, cos, ceil } = Math
const database = new WeakMap()
const empty = []
const sides = [-1, 1]
export function approachBays(i, j) {
  const plan = suburbs(i, j)
  if (!plan) return empty
  const active = database.get(plan)
  if (active) return active
  const fleet = []
  const seed = floor(plan.seed * 17864171)
  const code = (i & 63) + (j + 32) * 64
  for (let line of carriageways(plan).approaches) {
    for (const side of sides)
      for (let k = 0; k < 32; k++) {
        if (hash(line.id, k * side, seed) >= 0.487 + plan.growth * 0.247) continue
        const station = line.from + 7.6 * (k + 0.5)
        if (abs(station - line.cross) < 17.81) continue
        const bay = bearing(plan, line, station, side * 5.995)
        const { x, z } = bay,
          y = ground(x, z)
        if (y < 5.31 || pillar(x, z, 5.812)) continue
        if (line.axis && (garden(x, z, 2.436) || entrance(x, z, 2.651))) continue
        const id = 4600000 + code * 256 + (line.id - 64) * 64 + (side < 0 ? 32 : 0) + k
        const heading = atan2(bay.a * side, bay.b * side) + 0.042 * (hash(id, 591) - 0.5)
        const s = sin(heading),
          c = cos(heading)
        const colour = floor(hash(id, 480, 44) * 512)
        let rise = 0
        for (let u of sides)
          for (let v of sides) {
            const a = x + u * c * 1.164 + v * s * 2.454,
              b = z + u * s * 1.164 - v * c * 2.454
            rise = max(rise, abs(ground(a, b) - y))
          }
        if (
          rise > 0.269 ||
          sides.some((r) => abs(ground(x + r * c * 1.894, z + r * s * 1.894) - y) > 0.273)
        )
          continue
        fleet.push({
          x,
          y,
          z,
          id,
          s,
          c,
          colour,
          heading,
          bay: true,
          station,
          axis: line.axis,
          side,
          door: { u: 1.535, v: 0.298 },
        })
      }
  }
  database.set(plan, fleet)
  return fleet
}
// The next district may also be in view from the last parking space.
export function besideAvenue(x, z, rx, rz, add) {
  atHome(x, z, rx, rz, add)
  for (let j = ceil((z - rz - 662) / Z); j * Z < z + rz + 662; j++) {
    const v = abs(z - j * Z)
    for (let i = ceil((x - rx - 737) / X); i * X < x + rx + 737; i++) {
      const u = abs(x - i * X)
      if (v < rz + 8 && u < rx + 566) {
        const village = hamlet(i, j)
        if (village && abs(x - village.mx) < rx + village.half + 5)
          for (const car of villageBays(village)) add(car)
      }
      if (!((v < rz + 9 && u + rx > 327) || (u < rx + 89 && v + rz > 407))) continue
      for (let car of approachBays(i, j)) add(car)
    }
  }
}
