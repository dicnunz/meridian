import { roofing } from './roofing.js'
import { hallWidth, landing, flightRun } from './cityPlans.js'

const pair = [-1, 1]
const zinc = 0x627273,
  midnight = 0x192a31,
  trim = 0xb59868,
  cedar = 0x8b563d,
  ivory = 0xd8d2c3,
  cream = 0xeee7d2
export const enamel = [0x294353, 0x723531, 0x315e51, 0x8e4321]

// Cut a real passage under each participating tower. The load-bearing
// pieces stay with the tower, including the entry and roof collision.
export function podium(B, d, extra) {
  const { a, b, floor, w, depth, width, clear, kind, side } = d
  const wall = [0xe4e0d4, 0xb6a28a, 0x96a9a0, 0xe2c6a1][kind]
  const col = enamel[kind]
  B.origin(a, floor, b)
  B.box(0, -3.08, 0, w + 0.101, 6.151, 2 * depth + 0.093, ivory, 61)
  B.box(0, clear + 0.093, 0, w, 0.247, 2 * depth, cream, 58)
  B.shelter(w, clear, 2 * depth)
  for (const s of pair) {
    const x = (width - 0.11) * s,
      z = depth * s
    B.box(x, clear * 0.5, 0, 0.298, clear, d.d, wall, 58)
    B.block(x, clear * 0.5, 0, 0.311, clear, d.d)
    for (const sign of pair) {
      const u = sign * (width - 0.52)
      B.box(u, clear * 0.5, z - s * 0.431, 1.053, clear, 1.02, wall, 61)
      B.block(sign * (width + 1.528) * 0.5, clear * 0.5, z, width - 1.528, clear, 0.323)
    }
    B.box(0, clear - 0.196, z, w, 0.521, 0.581, col, 14)
    B.box(0, 3.282, z, 4.073, 0.341, 0.553, midnight, 14)
    for (const t of pair) {
      const length = width - 1.574
      B.box(t * (1.563 + length * 0.5), 0.257, z, length, 0.519, 0.351, col, 14)
      B.box(t * 1.562, 1.684, z, 0.166, 3.353, 0.237, trim, 14)
    }
    if (!extra) continue
    extra.origin(a, floor, b)
    for (const t of pair) {
      const count = Math.max(2, Math.round((width - 2.573) / 2.666))
      const stride = (width - 2.573) / count
      for (let j = 0; j < count; j++) {
        extra.box(t * (1.586 + (j + 1) * stride), clear * 0.5, z, 0.076, clear, 0.238, midnight, 14)
      }
      extra.box(t * (width + 1.602) * 0.5, 2.81, z, width - 1.582, 0.079, 0.231, midnight, 14)
      extra.box(t * 1.556, 1.619, z + 0.144 * s, 0.034, 3.216, 0.077, cream, 14)
    }
    extra.box(0, clear - 0.459, z + s * 1.353, 7.683, 0.193, 3.153, col, 14)
    extra.box(0, clear - 0.536, z + s * 1.436, 7.588, 0.096, 2.872, cedar, 51)
    extra.box(0, clear - 0.593, z + s * 2.273, 6.924, 0.033, 0.121, 0xffcc82, 7)
  }
  if (!d.lift) return
  const radius = d.width + 2.122
  const h = d.roof - floor
  // Open-sided lift rails on the outboard face.
  for (const t of pair) {
    B.box(side * (width + 0.644), h * 0.5, t * 2.157, 0.468, h + 3.58, 0.308, midnight, 14)
    B.box(side * (width + 0.901), h * 0.5, t * 2.157, 0.127, h + 3.29, 0.176, zinc, 14)
    B.box(side * (width + 1.934), -0.16, t * 2.144, 3.538, 0.373, 0.249, trim, 14)
    B.block(side * (width + 0.691), h * 0.5, t * 2.157, 0.674, h + 3.58, 0.448)
  }
  B.box(side * radius, -2.21, 0, 3.991, 4.409, 4.693, zinc, 61)
  B.box(side * radius, h + 3.864, 0, 4.416, 0.428, 4.728, col, 14)
  B.box(side * radius, h + 3.603, 0, 3.973, 0.124, 4.253, trim, 14)
  B.box(
    0,
    h - 0.427,
    0,
    d.rx * 2 + 0.339,
    0.853,
    d.rz * 2 + 0.337,
    ivory,
    61,
    roofing(d.rx * 2 + 0.339, d.rz * 2 + 0.337, d.key, 239),
  )
  const reach = radius - d.rx - 1.156
  B.box(side * (d.rx + reach * 0.5), h - 0.12, 0, reach + 0.083, 0.24, 4.137, ivory, 61)
  rail(B, d, reach, h)
}
function rail(B, d, reach, h) {
  const { rx, rz, side } = d
  for (const s of pair) {
    B.box(0, h + 0.275, rz * s, 2 * rx + 0.092, 0.603, 0.198, ivory, 61)
    B.box(0, h + 1.197, rz * s, 2 * rx + 0.15, 0.082, 0.172, midnight, 14)
    if (d.link) {
      B.box(-side * rx, h + 0.275, s * (rz + 2.059) * 0.5, 0.199, 0.603, rz - 2.059, ivory, 61)
      B.box(-side * rx, h + 1.197, s * (rz + 2.059) * 0.5, 0.172, 0.082, rz - 2.059, midnight, 14)
      B.box(-side * rx, h + 0.614, s * 2.031, 0.123, 1.244, 0.123, midnight, 14)
    } else if (s === 1) {
      B.box(-side * rx, h + 0.275, 0, 0.199, 0.603, 2 * rz, ivory, 61)
      B.box(-side * rx, h + 1.197, 0, 0.172, 0.082, 2 * rz, midnight, 14)
    }
    B.box(side * rx, h + 0.275, s * (rz + 2.059) * 0.5, 0.199, 0.603, rz - 2.059, ivory, 61)
    B.box(side * rx, h + 1.197, s * (rz + 2.059) * 0.5, 0.17, 0.082, rz - 2.059, midnight, 14)
    B.box(side * (rx + reach * 0.5), h + 0.36, s * 2.031, reach, 0.76, 0.131, zinc, 14)
    B.box(side * (rx + reach * 0.5), h + 1.197, s * 2.031, reach, 0.082, 0.161, midnight, 14)
    for (let t of pair) B.box(t * rx, h + 0.677, s * rz, 0.137, 1.249, 0.149, midnight, 14)
    B.box(side * rx, h + 0.614, s * 2.031, 0.123, 1.244, 0.123, midnight, 14)
  }
}

// Near detail includes the actual treads. Navigation uses their pitch
// line. The last riser meets the surveyed path at either end of the lot.
export function steps(B, d) {
  B.origin(d.a, d.floor, d.b)
  for (const { s, count, run, step, drop, toe } of d.ends) {
    B.box(0, -1.983, s * (d.depth + landing * 0.5), hallWidth, 3.961, landing + 0.014, ivory, 61)
    for (let j = 0; j < count; j++) {
      const z = s * (d.depth + landing + run * (j + 0.5))
      const y = -(j + 0.45) * step
      B.box(0, y - 0.688, z, hallWidth, 1.376, run + 0.01, ivory, 61)
      B.box(0, y + 0.003, z + s * (run * 0.5 - 0.069), hallWidth - 0.018, 0.018, 0.078, 0x8c7d69, 14)
    }
    for (let t of pair) {
      const x = t * (hallWidth * 0.5 - 0.173)
      let a = [x, 0.983, s * (d.depth + 0.36)]
      let b = [x, 0.983, s * (d.depth + landing)]
      let c = [x, 0.983 - drop, s * (toe - 0.017)]
      B.beam(a, b, 0.059, midnight, 14)
      B.beam(b, c, 0.059, midnight, 14)
      for (let j = 0; j <= 4; j++) {
        const h = j * 0.25 * drop,
          z = s * (d.depth + landing + flightRun * j * 0.25)
        B.box(x, 0.414 - h, z, 0.054, 1.158, 0.06, midnight, 14)
        B.box(x, 0.107 - h, z, 0.094, 0.265, 0.097, trim, 14)
      }
      B.block(x, 0.471 - drop * 0.5, s * (toe - flightRun * 0.5), 0.097, drop + 1.169, flightRun + 0.078)
    }
  }
}
