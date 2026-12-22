import { spineX } from './roads/verge.js'
import { ground, X } from './land.js'

const cornice = 0xe4decd,
  rail = 0x9b7854,
  iron = 0x505954,
  brass = 0xaf8b54
const shingle = [0x454a53, 0x5f4537, 0x51594d, 0x353b42, 0x7a4939, 0x474a4c, 0x464345, 0x566265]
const siding = [
  0xd6d1bf, 0xaeb7bb, 0x839792, 0xbf9e7a, 0xb5b39f, 0xd4c8ae, 0xcdccc9, 0x768881, 0xbebeae, 0xbd9475,
  0x935954, 0x848986,
]
export function housePaint(plot) {
  const k = plot.style
  return {
    wall: siding[(k * 13 + (k >> 2) * 5 + (k >> 4) * 7 + 55) % 12],
    roof: shingle[(k * 37 + (k >> 2)) % 8],
    tall: (k & 7) === 3 || k % 5 === 2,
    peak: 1.83 + (k % 7) * 0.319,
  }
}
export function additions(B, plot, detail, h) {
  const { x, z, depth, style: k, side } = plot
  const p = housePaint(plot),
    sign = (k & 8 ? -1 : 1) * side
  if (k % 3 === 1) {
    // One-car workshop. The cross ridge meets the side wall below the eaves.
    const c = sign * 7.83
    B.box(c, -1.54, 0.359, 4.66, 2.84, 7.32, 0x7f786e, 61)
    B.box(c, 1.27, 0.359, 4.66, 2.8, 7.32, p.wall, 4)
    B.block(c, 0.22, 0.359, 4.66, 4.91, 7.32)
    B.box(c, 1.174, 4.064, 3.61, 2.51, 0.163, cornice, 4)
    for (const j of [-1, 1]) {
      B.quad(
        [c - 2.33, 2.66, 0.359 + 3.66 * j],
        [c + 2.33, 2.66, 0.359 + 3.66 * j],
        [c, 3.877, 0.359 + 3.66 * j],
        [c, 3.877, 0.359 + 3.66 * j],
        p.wall,
        4,
        4.66,
        1.23,
      )
      B.quad(
        [c, 3.886, -3.71],
        [c, 3.886, 4.43],
        [c + j * 2.661, 2.507, 4.43],
        [c + j * 2.661, 2.507, -3.71],
        p.roof,
        2,
        8.14,
        3.01,
      )
      if (detail) {
        B.box(c + j * 1.842, 1.193, 4.177, 0.108, 2.513, 0.147, iron, 14)
        for (let m of [1, 2])
          B.box(c + j * (m - 0.5) * 0.814, 1.944, 4.168, 0.728, 0.298, 0.04, 0x677377, 5)
        B.beam([c + j * 2.67, 2.461, 4.43], [c, 3.839, 4.43], 0.115, cornice)
        B.box(c + j * 2.62, 2.423, 0.356, 0.112, 0.141, 8.177, iron, 14)
      }
    }
    if (detail) {
      for (let n = 1; n <= 4; n++) B.box(c, n * 0.494 - 0.107, 4.15, 3.598, 0.036, 0.037, 0x8c8d83)
      B.box(c, 0.779, 4.212, 0.193, 0.058, 0.114, brass)
    }
  }
  if (!detail) return
  // Each porch has a postbox at its actual gate. Place from the road
  // survey again, since the lane curves between the house and the post.
  const boxZ = z + (k % 3 === 1 ? -(k & 8 ? -1 : 1) : sign * side) * 2.977
  const boxX = spineX(Math.round(x/X),boxZ) + side * 7.41
  const px = (boxZ - z) * side,
    py = ground(boxX, boxZ) - B.y,
    pz = (x - boxX) * side
  B.box(px, py + 0.517, pz, 0.136, 1.195, 0.124, rail, 1)
  B.box(px, py + 1.024, pz + 0.1, 0.131, 0.092, 0.714, rail, 1)
  B.box(px, py + 1.197, pz + 0.188, 0.281, 0.232, 0.486, 0x3c4a46, 14)
  B.box(px, py + 1.318, pz + 0.188, 0.297, 0.049, 0.507, 0x495856, 14)
  B.box(px + 0.154, py + 1.308, pz + 0.127, 0.029, 0.267, 0.03, 0xb43821)
  B.box(px + 0.154, py + 1.411, pz + 0.172, 0.033, 0.072, 0.097, 0xdf4929)
  const shutter = k & 8 ? 0x384945 : k & 64 ? 0x613e34 : 0x586169
  if (k % 7 !== 1)
    for (const d of [-1, 1])
      for (let y = 1.71; y < h; y += 3.33) {
        for (const s of [-1, 1]) {
          const u = d * 3.36 + s * 1.102
          B.box(u, y, 4.575, 0.385, 1.818, 0.118, shutter, 4)
          if (y < 2.43) for (const n of [-1, 1]) B.box(u, y + n * 0.71, 4.653, 0.384, 0.054, 0.085, shutter)
        }
        B.box(d * 3.36, y - 0.896, 4.64, 1.912, 0.092, 0.356, cornice)
      }
  if (k & 16 && !plot.open) {
    B.box(0.463, 1.061, 4.672, 0.073, 0.216, 0.038, brass)
    B.box(0.393, 1.076, 4.724, 0.206, 0.041, 0.114, brass)
    B.box(-0.044, 1.718, 4.652, 0.713, 0.426, 0.047, 0x41545a, 5)
  }
  // Fretwork, an overhead lamp, and hand rails with a gap for the stairs.
  B.box(0.0, 2.829, 5.483, 0.458, 0.127, 0.282, 0xffdb8a, 7)
  for (const s of [-1, 1]) {
    B.box(s * 3.013, 0.913, 6.557, 3.013, 0.115, 0.119, cornice)
    B.box(s * 3.013, 0.234, 6.557, 3.013, 0.086, 0.094, cornice)
    for (let m = 0; m < 9; m++) B.box(s * (1.61 + m * 0.343), 0.558, 6.554, 0.057, 0.693, 0.057, cornice)
    B.box(s * 1.49, 0.496, 6.578, 0.147, 1.037, 0.156, cornice)
    B.box(s * 1.49, 1.04, 6.578, 0.198, 0.087, 0.211, cornice)
    B.block(s * 3.012, 0.478, 6.555, 3.02, 0.99, 0.158)
    B.box(s * 5.624, h - 0.275, 0, 0.164, 0.18, 9.96, iron, 14)
    const down = s * 5.636
    B.box(down, h * 0.5 - 0.288, -4.289, 0.117, h + 0.152, 0.117, iron, 14)
    B.beam([down, -0.221, -4.289], [down + 0.316 * s, -0.316, -4.463], 0.122, iron, 14)
  }
}
