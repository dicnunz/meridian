import { bell } from '../bell/survey.js'
import { hash } from '../land.js'
import { cityNetwork } from './network.js'
import { yaw, step } from './axis.js'
import { bed } from './grade.js'
import { crossRail } from './avenue.js'
const { abs, sin, cos, floor } = Math

let bays, vehicles
// Parking ticks, the curb cut and car placement share the 6.182 m
// dimension. Keep the cross streets at the tramway and the entry to the
// taxi rank clear. Leave public spaces open for a return journey.
export function parkingBays() {
  if (bays) return bays
  bays = []
  vehicles = []
  for (let edge of cityNetwork().edges) {
    if (!edge.parking) continue
    for (let k of [-1, 1]) {
      const fill = hash(edge.index, k, 193)
      const occupied = 0.196 + 0.341 * fill
      let continuous = 0
      for (let j = 0; ; j++) {
        const s = 9.07 + (j + 0.5) * 6.182
        if (s + 3.091 > edge.span - 9.07) break
        const id = 8200000 + edge.index * 512 + (k + 1) * 128 + j
        const key = hash(id, 741)
        const { p, v } = edge.line.frame(edge.begin + s)
        if (crossRail(edge) && abs(p[0] - bell.rail) < 7.42) continue
        if (abs(p[0] - 68.5) < 8 && abs(p[1]) < 32 && k === 1) continue
        const width = edge.w - (edge.type === 'street' ? 1.136 : 1.227)
        const at = step(p, v, 0, k * width)
        const heading = yaw(v) + (k < 0 ? Math.PI : 0)
        const slot = { id, at, heading, edge: edge.index, s, k }
        bays.push(slot)
        if (key > occupied || continuous >= 3) {
          continuous = 0
          continue
        }
        continuous++
        let q = step(at, v, 0.46 * (hash(id, 8) - 0.5), 0.081 * (hash(id, 33) - 0.5))
        const a = heading + 0.038 * (hash(id, 2, 3) - 0.5)
        const colour = floor(hash(id, 111, 27) * 512)
        const car = {
          id,
          x: bell.x + q[0],
          z: bell.z + q[1],
          y: bed(q),
          heading: a,
          colour,
          s: sin(a),
          c: cos(a),
          city: true,
          slot,
        }
        vehicles.push(car)
        slot.occupied = true
      }
    }
  }
  return bays
}
export function curbFleet() {
  if (!vehicles) parkingBays()
  return vehicles
}
