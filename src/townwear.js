import { citizen } from './figure.js'
import { dayPack, compactGarment } from './cast.js'
import { colours } from './closet.js'
const { cos } = Math

// A brim that actually fits the head. The same pressed crowns as in
// the window are blocked a little longer front to back, tapered at
// the brow and fitted with a folded ribbon and a sliding clasp.
function millinery({ kind, dye }) {
  const soft = kind === 'fedora',
    r = soft ? 0.159 : 0.192
  const tint = colours[dye][1],
    felt = soft ? tint : 0xe9c68c,
    band = soft ? 0x262425 : tint
  return (B) => {
    B.rest(0, 0.155, -0.009, 0.041, 0, soft ? -0.049 : 0.024)
    B.shell(
      [
        [0.006, 0.082, 0.116, 0, 0, 0.54],
        [0.002, 0.114, 0.143, 0, 0, 0.68],
        [0.013, r - 0.015, r + 0.022],
        [0.019, r, r + 0.04],
        [0.023, r, r + 0.04],
        [0.025, r - 0.006, r + 0.036],
        [0.009, 0.118, 0.149],
        [0.012, 0.104, 0.135],
        [0.019, 0.104, 0.136],
      ],
      felt,
      soft ? 4 : 6,
      64,
      (x, y, z, a) => [x, y + (soft ? 0.014 : 0.004) * (1 - 2 * cos(a) ** 2) * (x * x + z * z) * 28, z],
    )
    B.shell(
      [
        [0.008, 0.104, 0.135],
        [0.056, 0.102, 0.133, -0.003],
        [0.105, 0.099, 0.124, -0.008],
        [0.124, 0.097, 0.12, -0.009],
        [0.136, 0.089, 0.114, -0.01],
        [0.142, 0.071, 0.102, -0.011],
        [0.128, 0.061, 0.093, -0.011],
        [0.119, 0.054, 0.068, -0.007, 0, 0.769],
        [0.124, 0.001, 0.001, -0.007, 0, 0.774],
      ],
      felt,
      soft ? 4 : 6,
      56,
      (x, y, z, a, j) => [
        soft ? x * (1 - 0.176 * Math.max(0, cos(a)) * Math.min(j / 3, 1)) : x,
        y - (soft ? 0.007 : 0.0) * cos(2 * a) * Math.min(1, j / 3),
        z,
      ],
    )
    B.shell(
      [
        [0.015, 0.105, 0.137],
        [0.017, 0.107, 0.139],
        [0.043, 0.106, 0.136, -0.002],
        [0.051, 0.105, 0.135, -0.002],
      ],
      band,
      4,
      56,
    )
    B.rest(0.067, 0.186, 0.095, 0.064, 0.828, -0.011)
    B.box(0, 0, 0, 0.061, 0.037, 0.012, band, 4)
    B.box(0, 0, 0.008, 0.026, 0.031, 0.007, 0xc89446, 5)
    B.box(0, 0, 0.013, 0.018, 0.022, 0.005, band, 4)
    B.beam([-0.007, -0.006, 0.018], [0.007, 0.007, 0.018], 0.0019, 0.0031, 0xd39b54, 5)
    B.rest()
  }
}
export function tailored({ top, hat }) {
  const pattern = top && {
    style: [1, 3, 4, 5][top.cut],
    color: colours[top.fabric]?.[1] ?? 0xd9ceb0,
    material: 18 + Math.max(0, top.fabric - 11),
  }
  const outfit = { ...dayPack, cap: top ? null : dayPack.cap, pattern, brim: hat ? millinery(hat) : null }
  return compactGarment(citizen(12, 2, false, outfit))
}
