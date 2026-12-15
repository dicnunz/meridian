// One resting point on each accession. Positions were measured on
// the unfolded petal, spur or pinna, before the nursery wind pass.
// The guide uses the same analytic stroke as the four wing surfaces.
import { bell } from '../../bell/survey.js'
const { PI, sin, cos, min, max } = Math
const tips = [
  [-0.229, 1.647, 0.359],
  [0.157, 1.67, 0.617],
  [-0.659, 3.187, 0.112],
  [0.033, 0.215, -0.125],
  [0.005, 0.947, 0.11],
  [-0.088, 1.743, 0.195],
  [0.003, 0.839, 0.126],
  [0.083, 1.003, 0.079],
  [0.201, 1.528, 0.205],
  [0.177, 0.852, 0.198],
  [-0.197, 0.977, 0.276],
  [0.155, 0.715, 0.171],
]
export const wings = ['Iridescent blue', 'Amber tiger', 'Gold swallowtail', 'Purple peacock']
export function butterflyBeds(plan) {
  for (let { s, id, crops } of plan.ranges) {
    for (let bed of crops) {
      const { species, hero, e, index } = bed
      const [u, v, w] = tips[species]
      const [X, Y, Z, a, sx, sy, sz] = hero
      const h = v * sy
      const spill = max(0, h - 2.417)
      const x = X + u * sx * cos(a) + w * sz * sin(a)
      const z = Z + w * sz * cos(a) - u * sx * sin(a)
      const y = Y + h - (spill * spill) / (spill + 0.633)
      const phase = (index * 9.41 + id * 4.17 + 1.26) % 14.3
      const size = 0.82 + cos(index * 1.974 + id * 0.467) * 0.11 + 0.093 * (id % 2)
      const wind = species === 7 ? 0 : y - Y
      const angle = -e * PI * 0.5
      const row = s.place(
        'glassWings',
        x - s.x,
        y - s.y,
        z - s.z,
        angle,
        0,
        id,
        phase,
        wind,
        index,
        size,
        size,
        size,
      )
      bed.perch = { row, x: x + bell.x, y, z: z + bell.z, angle, phase, size, wind, index }
    }
  }
}
export function flightOf(perch, t) {
  const { x, y, z, angle: a, phase: s, wind, index, size } = perch
  const f = t * 1.216 + (x - bell.x) * 1.147 + (z - bell.z) * 0.616 + 1.361 * wind
  const w = min(1.8, wind * wind * 0.769) * 0.012
  const beat = t * (0.973 + 0.067 * sin(s)) + s
  const m = beat / 13.49
  const r = max(0, min(1, (m - Math.floor(m) - 0.533) * 2.447))
  const u = sin(PI * r) ** 2
  const q = 0.179 * sin(r * PI * 2 + s) + 0.06 * sin(beat * 2.2)
  const h = 0.017 * size + u * (0.297 + 0.069 * cos(beat * 2.334) + 0.016 * sin(beat * 6.317))
  const v = u * (0.25 + 0.103 * sin(r * PI * 2.5))
  const side = q * u
  const offsetX = side * cos(a) + v * sin(a)
  const offsetZ = v * cos(a) - side * sin(a)
  return {
    x: x + w * (sin(f) + 0.47 * cos(f * 1.44)) + offsetX,
    y: y + h,
    z: z + w * 0.61 * cos(f - 0.721) + offsetZ,
    air: u,
    xMove: offsetX,
    yMove: h,
    zMove: offsetZ,
  }
}
