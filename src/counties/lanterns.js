import { hamlet, atLine, streetsOf } from '../mill/plan.js'
// Offline light survey. A sample on this map spans the entire depth
// of a house and a two-lane street. Distribute traffic, shopfront and
// lamp energy along actual streets. Small ones can vanish beneath the
// clouds without changing the outline of a neighbourhood.
import { suburbs, world } from './form.js'
import { carriageways } from './chart.js'
import { streets, widths } from '../borough/grid.js'
import { survey } from '../borough/axis.js'
import { bell } from '../bell/survey.js'
import { hash } from '../land.js'

export function evening(expose) {
  let wards = 0,
    avenues = 0,
    bulbs = 0,
    streetside = 0,
    civic = 0,
    villages = 0,
    townLights = 0
  for (let j = -31; j <= 31; j++)
    for (let i = -32; i < 32; i++) {
      const plan = suburbs(i, j)
      if (!plan) {
        const village = hamlet(i, j)
        if (!village) continue
        villages++
        const key = i + 64 * j
        for (const lane of streetsOf(village)) {
          const n = Math.ceil(lane.length / (lane.main ? 19.641 : 24.112))
          for (let k = 0; k < n; k++) {
            const f = ((k + 0.5) * lane.length) / n
            const side = (key + k) & 1 ? 1 : -1
            const parcel = atLine(village, lane, f, side * (lane.main ? 10.477 : 6.812))
            const flux = hash(k, key, lane.key)
            const light = (lane.main ? 0.713 : 0.271) * (village.grain + 0.443) * (0.57 + flux)
            expose(parcel.x, parcel.z, light)
            townLights++
            if (lane.main || flux > 0.72) {
              const opposite = atLine(village, lane, f, -side * 16.873)
              expose(opposite.x, opposite.z, 0.173 + 0.47 * light)
              townLights++
            }
          }
        }
        continue
      }
      wards++
      const mains = 0.593 + 1.036 * hash(i, j, 5301)
      const n = i + 64 * j
      for (const line of carriageways(plan).roads) {
        const ring = line.kind === 'ring',
          bow = line.kind === 'bow'
        avenues++
        const count = Math.round(line.length / (ring ? 25.471 : 23.02))
        const brightness = (ring ? 0.76 : bow ? 0.28 : 0.42) * mains
        const offices = hash(n, line.id, 513)
        for (let l = 0; l < count; l++) {
          const s = ((l + 0.5) * line.length) / count
          const u = line.at(s)
          const p = world(plan, u.u, u.v)
          const shop = hash(n, l + line.id * 256, 5201)
          const glow = hash(n, l + line.id * 256, 917)
          const power = brightness * (0.387 + 0.967 * glow)
          expose(p.x, p.z, power)
          bulbs++
          // Breaks in a row are more frequent on short crescents.
          if (shop < (ring ? 0.396 : bow ? 0.76 : 0.618)) continue
          const v = line.at(s + 0.05)
          const a = v.u - u.u,
            b = v.v - u.v
          const half = (16.81 * (l % 2 ? 1 : -1)) / Math.hypot(a, b)
          const q = world(plan, u.u - b * half, u.v + a * half)
          expose(q.x, q.z, (0.117 + 0.28 * shop + 0.738 * offices) * mains)
          streetside++
        }
      }
    }
  // Bellwether sits between four chart origins. Its avenues are
  // much brighter than the mews around the galleries.
  for (const [i, row] of streets().rows.entries()) {
    const street = survey(row.line)
    const width = widths[row.type].w
    const count = Math.max(1, Math.round(street.length / 19.2))
    for (let j = 0; j < count; j++) {
      const [x, z] = street.at(((j + 0.5) * street.length) / count)
      const reach = Math.hypot(x, z)
      const power = (0.621 + 0.193 * width) * (0.37 + 0.918 * hash(i, j, 2715))
      expose(x + bell.x, z + bell.z, power * (1 + 0.67 * Math.exp((-reach * reach) / 215796)))
      civic++
    }
  }
  for (const x of [-14, 0, 14]) for (let z = -48; z <= 48; z += 12) expose(x + bell.x, z + bell.z, 5.1)
  return { wards, avenues, bulbs, streetside, civic, villages, townLights }
}
