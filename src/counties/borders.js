// A patch is planted on the actual grade. Each crown carries a handful of
// long blades and, on the sunny side of the garden, one or two flower spikes.
import { ground, rng } from '../land.js'
const { min, max, round, sin, cos } = Math
const blades = [0x54682f, 0x6b7731, 0x4a7134, 0x5c7021, 0x4a611d, 0x6e8227, 0x476e45, 0x727f35]
const flowers = [0x98568f, 0xe4bb6f, 0xe9e1b6, 0xd89299, 0x9c8aba, 0xc1442a, 0xe4ca62, 0xa3414c]
function spikes(B, r, u, h, z, size, colour, rise) {
  const lean = (r() - 0.5) * 0.138
  const x = u + lean,
    y = h + size
  B.quad([u - 0.019, h, z], [u + 0.011, h, z], [x + 0.007, y, z], [x - 0.011, y, z], 0x5e7e34, 56)
  B.quad([u, h, z - 0.015], [u, h, z + 0.013], [x, y, z + 0.01], [x, y, z - 0.007], 0x536738, 56)
  let count = rise ? 6 : 4
  for (let i = 0; i < count; i++) {
    const t = i * 2.399963 + u * 8
    const k = rise ? i / count : 1
    const width = (rise ? 0.068 : 0.079) * (0.796 + 0.414 * r())
    const a = sin(t) * width,
      b = cos(t) * width
    const v = rise ? y - (1 - k) * size * 0.334 : y
    const m = u + lean * (1 - (1 - k) * 0.334)
    B.quad(
      [m - b * 0.28, v - 0.022, z + a * 0.28],
      [m + b * 0.44, v - 0.037, z - a * 0.44],
      [m + a + b * 0.76, v + 0.039, z + b - a * 0.76],
      [m + a - b * 0.79, v + 0.062, z + b + a * 0.79],
      colour,
      56,
      1,
      1,
      0.917 + 0.196 * k,
    )
  }
}
export function border(B, u, v, span, seed, size = 1, bed) {
  const r = rng(seed * 31 + 541073)
  let count = max(2, min(18, round(span * 3.195)))
  const rise = seed % 7 <= 2
  const colour = flowers[(seed >> 5) & 7]
  const shift = seed & 4 ? 3 : 0
  for (let k = 0; k < count; k++) {
    const x = u + span * ((k + 0.31 + 0.373 * r()) / count - 0.5)
    const z = v + (r() - 0.5) * 0.35
    const h = bed ?? ground(B.x + B.a * x + B.b * z, B.z - B.b * x + B.a * z) - B.y - 0.045
    const scale = (0.59 + 0.546 * r()) * size
    const phase = seed * 0.1413 + k * 2.176
    for (let i = 0; i < 8; i++) {
      const t = phase + i * 2.399963
      const H = (0.21 + r() * 0.238) * scale
      const w = 0.037 + r() * 0.036
      const reach = (0.129 + r() * 0.216) * scale
      const a = sin(t),
        b = cos(t),
        dx = a * reach,
        dz = b * reach
      const tone = blades[(i + shift + k) % 8]
      const x0 = x + a * 0.042,
        z0 = z + b * 0.042
      B.quad(
        [x0 - b * w, h, z0 + a * w],
        [x0 + dx * 0.39 - b * w, h + H * 0.638, z0 + dz * 0.39 + a * w],
        [x0 + dx * 0.89, h + H, z0 + dz * 0.89],
        [x0 + dx * 0.39 + b * w, h + H * 0.626, z0 + dz * 0.39 - a * w],
        tone,
        78,
        1,
        1,
        0.851 + 0.291 * r(),
      )
      B.quad(
        [x0 + dx * 0.32 - b * w, h + H * 0.574, z0 + dz * 0.32 + a * w],
        [x0 + dx * 1.083 - b * 0.018, h + H, z0 + dz * 1.082 + a * 0.018],
        [x0 + dx * 1.398, h + H * (0.714 + 0.418 * r()), z0 + dz * 1.398],
        [x0 + dx * 0.321 + b * w, h + H * 0.58, z0 + dz * 0.321 - a * w],
        tone,
        78,
      )
    }
    if (r() < 0.672) spikes(B, r, x, h, z, (rise ? 0.686 : 0.439) * scale, colour, rise)
    if (r() < 0.28) spikes(B, r, x + 0.095, h, z - 0.098, 0.384 * scale, flowers[(seed + k) % 8], false)
  }
}
