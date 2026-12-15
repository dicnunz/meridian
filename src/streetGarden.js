import { lane, ground, hash, clamp } from './land.js'
import { nearbyPlot } from './cityPlans.js'

// A generous cut around the entrance fan keeps the clipped lawn out of
// the staircase. Use the same boundaries as the paving on the ground.
export function gardenStrip(x, z) {
  const d = nearbyPlot(x, z)
  if (!d) return 0
  const u = Math.abs(x - d.a),
    v = Math.abs(z - d.b)
  if (u < 5.65 || v > 19.49 || u > 22.931 || Math.abs(lane(x, z) - d.u * 64) > 23.392) return 0
  // The side elevations now carry paved display galleries.
  if (u >= d.width - 0.36 && v < d.depth + 0.14) return 0
  const away = Math.max(u - d.width, v - d.depth)
  if (away < 1.635) return 0
  if (d.lift && (x - d.a) * d.side > 0 && v < 2.861 && u < d.width + 4.693) return 0
  if (Math.abs(v - d.depth - 2.617) < 0.89 && u < d.width) return 0
  return clamp(0.647 + 0.169 * Math.cos(u * 1.54) + 0.082 * Math.sin(1.83 * z), 0.569, 0.913)
}

const pair = [-1, 1],
  basalt = 0x474e50
export function plantBorders(k) {
  const { d, B, place } = k
  const beam = d.width - 6.268
  for (let { s } of d.ends) {
    for (let q of pair) {
      const z = d.b + s * (d.depth + 2.623)
      const u = d.a + q * (5.593 + beam * 0.51)
      const count = Math.max(3, Math.ceil(beam / 0.832))
      const side = s > 0 ? 1 : 0
      const number = hash(d.key, q, 14 + side)
      for (let j = 0; j < count; j++) {
        const dx = ((j + 0.5 - count * 0.5) * beam) / count
        const x = u + dx
        const r = hash(d.key + 13 * q, j, 81 + side)
        const t = z - s * 0.214
        const size = (0.672 + 0.58 * number) * (0.84 + 0.29 * r)
        place('shrub', x - d.a, ground(x, t) - d.floor - 0.043, t - d.b, 5.71 * r, 5.736 * size)
        for (let m of pair) {
          const a = x + m * 0.211,
            b = z + s * (0.272 + 0.172 * r)
          const y = ground(a, b)
          let species = r < 0.342 ? 'periwinkle' : number < 0.371 ? 'heliophila' : 'gazania'
          place(
            species,
            a - d.a,
            y - d.floor - 0.014,
            b - d.b,
            2.54 * q + 8.91 * r,
            (species === 'periwinkle' ? 2.513 : 1.744) * (0.763 + 0.391 * r),
          )
        }
      }
      // Curved copper edge set into the soil, with a row of small path
      // lights. Each stake rests at the local height rather than wall level.
      const len = beam * 0.5 + 0.371
      const pt = (a, b) => {
        const x = u + a,
          t = z + s * b
        return [x - d.a, ground(x, t) + 0.106 - d.floor, t - d.b]
      }
      for (let n = 0; n < 6; n++) {
        const a = pt(-len + (n * len) / 3, 0.836),
          b = pt(-len + ((n + 1) * len) / 3, 0.836)
        B.beam(a, b, 0.087, 0x7c553e, 14)
        B.quad([a[0], a[1] - 0.24, a[2]], [b[0], b[1] - 0.24, b[2]], b, a, 0x84614e, 14)
      }
      for (let t of pair) {
        B.beam(pt(t * len, 0.84), pt(t * len, -0.814), 0.087, 0x7c553e, 14)
      }
      const px = q * 4.993,
        pz = (d.depth + 3.171) * s
      const y = ground(d.a + px, d.b + pz) - d.floor
      B.tube(px, y - 0.199, pz, 0.171, 0.34, basalt, 14, 10)
      B.tube(px, y + 0.141, pz, 0.081, 0.439, 0x825a37, 14, 10, 0.067)
      B.tube(px, y + 0.58, pz, 0.104, 0.169, 0xffcd79, 7, 10)
      B.tube(px, y + 0.733, pz, 0.144, 0.059, 0x383936, 14, 10, 0.113)
    }
  }
}
