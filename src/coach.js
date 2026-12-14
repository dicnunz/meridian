// A walkable observation car with a wraparound window. All coordinates are
// local to the moving train, +X forward and +Z towards the outer window.
import { coffee } from './pastry.js'
import { Batch } from './objects.js'
import { mesh } from './render.js'
import { coachHeight } from './transit.js'
const ivory = 0xded9cb,
  bronze = 0xb39260,
  charcoal = 0x28353b,
  ceiling = 0xd7d1bd,
  oak = 0xa77449,
  light = 0xffdfa8
export function lounge(mat) {
  const B = new Batch(true)
  B.origin(0, 0, 0)
  // Shell and the portion of the nose below the front row.
  B.box(0, -4.2, 0, 37.7, 6.59, 14.12, 0x95a2aa)
  B.box(0, -3.37, 0, 38, 1.28, 14.21, 0xb86543)
  B.box(0, -4.71, 0, 38, 0.17, 14.27, light, 7)
  B.box(0, -0.52, 0, 37.88, 0.92, 14.13, charcoal)
  B.box(0.92, -0.136, 0, 39.77, 0.27, 13.8, 0x8c7660, 1)
  B.box(-0.2, 0.005, 0, 36.8, 0.018, 2.85, 0x324c54, 13)
  B.box(0.5, 3.94, 0, 39.1, 0.86, 14.11, 0x9baeb3)
  B.box(0.34, 3.59, 0, 38.7, 0.24, 13.86, ceiling, 14)
  B.box(-0.32, 3.35, 0, 36.93, 0.37, 2.29, charcoal)
  B.box(-0.18, 3.15, 0, 36.42, 0.052, 1.81, oak, 1)
  B.box(-0.18, 3.12, 0, 36.42, 0.04, 0.049, bronze)
  for (let s of [-1, 1]) {
    B.box(0, 0.025, s * 1.36, 36.4, 0.03, 0.042, bronze)
    B.box(0.04, 3.26, s * 1.29, 36.65, 0.14, 0.093, light, 7)
    B.box(0.01, 3.39, s * 5.77, 37.6, 0.17, 0.13, light, 7)
    B.box(0.21, 3.25, s * 6.42, 37.66, 0.46, 0.96, ivory, 14)
    B.box(0.21, 3.02, s * 6.42, 37.7, 0.077, 0.92, charcoal)
    B.box(0.21, 2.95, s * 6.68, 37.7, 0.14, 0.27, bronze)
    B.box(0.04, 0.27, s * 6.84, 37.89, 0.68, 0.41, charcoal)
    B.box(0.04, 0.63, s * 6.84, 37.92, 0.12, 0.56, oak, 1)
    B.box(0.04, 0.712, s * 6.64, 37.84, 0.04, 0.11, bronze)
    B.box(-0.13, 0.158, s * 6.59, 37.15, 0.094, 0.079, light, 7)
    for (let k = -18; k <= 18; k += 6) {
      B.box(k, 1.82, s * 6.85, 0.19, 3.18, 0.39, charcoal)
      B.box(k, 1.84, s * 6.63, 0.063, 2.33, 0.042, bronze)
      B.box(k, 3.42, s * 3.55, 0.19, 0.14, 5.19, ivory, 14)
      B.tube(k - 0.74, 3.4, s * 2.65, 0.22, 0.053, light, 7, 16)
    }
    // A gently raked side pillar and the projecting panorama ledge.
    B.beam([19.61, 0.58, s * 6.69], [18.14, 3.54, s * 6.69], 0.22, charcoal)
    B.beam([18.45, 0.43, s * 6.89], [20.15, 0.43, s * 5.48], 0.42, charcoal)
    B.beam([18.45, 0.61, s * 6.89], [20.15, 0.61, s * 5.48], 0.195, oak, 1)
    B.beam([18.52, 3.25, s * 6.89], [19.54, 3.25, s * 5.54], 0.39, ivory)
    B.beam([20.26, 0.44, s * 5.47], [19.3, 3.35, s * 5.47], 0.19, charcoal)
    const boardZ = s * 3.644
    B.box(19.634, 0.967, boardZ, 0.205, 0.501, 1.904, charcoal)
    B.box(19.516, 0.977, boardZ, 0.043, 0.479, 1.839, bronze)
    B.box(19.489, 0.977, boardZ, 0.026, 0.455, 1.799, charcoal)
    B.quad(
      [19.471, 0.765, boardZ - 0.847],
      [19.471, 0.765, boardZ + 0.847],
      [19.471, 1.189, boardZ + 0.847],
      [19.471, 1.189, boardZ - 0.847],
      0xffffff,
      36,
    )
    if (s === 1) {
      B.box(20.2, 0.32, 0, 0.55, 0.64, 11.19, charcoal)
      B.box(20.13, 0.665, 0, 0.91, 0.092, 11.46, oak, 1)
      B.box(19.67, 0.588, 0, 0.026, 0.062, 11.28, bronze)
      B.box(19.34, 3.31, 0, 0.6, 0.43, 11.56, ivory, 14)
      // Folded satin metal handrails, kept below the sightline.
      B.beam([19.73, 0.92, -5.59], [19.73, 0.92, 5.59], 0.055, bronze)
    }
    for (let a of [1.86, 5.39]) B.box(19.73, 0.81, a * s, 0.044, 0.25, 0.044, bronze)
    B.box(-18.49, 1.7, s * 3.98, 0.32, 3.58, 5.82, ivory, 14)
    B.box(-18.29, 1.2, s * 3.96, 0.18, 2.42, 5.71, oak, 1)
    B.box(-18.14, 0.52, s * 4.15, 0.42, 1.14, 4.67, charcoal)
    B.box(-18.13, 1.08, s * 4.15, 0.59, 0.073, 4.97, oak, 1)
    B.box(-18.45, 1.79, s * 0.524, 0.24, 3.47, 1.04, charcoal)
    B.box(-18.31, 1.65, s * 0.53, 0.09, 1.56, 0.84, 0x13222a)
    B.box(-18.2, 1.14, s * 0.21, 0.13, 0.53, 0.05, bronze)
    B.box(-18.1, 2.97, s * 3.78, 0.15, 0.075, 5.39, light, 7)
    const screen = (x, y, z, w, m) => {
      B.box(x - 0.045, y, z, 0.08, w * 0.25 + 0.12, w + 0.12, charcoal)
      B.quad(
        [x, y - w * 0.125, z + w * 0.5],
        [x, y - w * 0.125, z - w * 0.5],
        [x, y + w * 0.125, z - w * 0.5],
        [x, y + w * 0.125, z + w * 0.5],
        0xffffff,
        m,
      )
    }
    screen(-18.05, 2.13, s * 3.94, 3.85, s < 0 ? 20 : 36)
    if (s === 1) screen(-18.22, 2.84, 0, 2.68, 22)
    B.box(15.98, 1.78, s * 5.54, 1.1, 3.5, 2.42, oak, 1)
    B.box(15.99, 1.78, s * 5.54, 1.17, 3.48, 2.34, ivory, 14)
    B.box(16, 1.27, s * 5.54, 1.27, 2.68, 2.19, charcoal)
    B.box(16, 0.81, s * 5.54, 1.32, 1.48, 2.13, oak, 1)
    B.box(16, 1.57, s * 5.54, 1.48, 0.09, 2.31, ivory)
    screen(16.739, 2.13, s * 5.53, 1.86, s > 0 ? 36 : 21)
    B.quad(
      [15.34, 1.89, s * 5.53 - 1],
      [15.34, 1.89, s * 5.53 + 1],
      [15.34, 2.39, s * 5.53 + 1],
      [15.34, 2.39, s * 5.53 - 1],
      0xffffff,
      s > 0 ? 20 : 36,
    )
    // Textured upholstered seats with a bevelled silhouette.
    for (let row = -12; row <= 12; row += 6) {
      const z = s * 2.74
      const cloth = s > 0 ? 0x316873 : 0x4b6761
      B.box(row, 0.046, z, 3.26, 0.074, 2.17, 0x343c40)
      for (let end of [-1, 1]) {
        const x = row + end * 1.15
        B.box(x, 0.24, z, 0.62, 0.41, 1.82, charcoal)
        B.box(x, 0.39, z, 0.89, 0.09, 1.98, oak, 1)
        for (let j of [-1, 1]) {
          const w = z + j * 0.465
          B.box(x, 0.51, w, 0.88, 0.19, 0.883, cloth, 13)
          B.box(x - end * 0.414, 0.53, w, 0.1, 0.14, 0.846, cloth, 13)
          B.beam([x + 0.29 * end, 0.62, w], [x + 0.41 * end, 1.33, w], 0.139, cloth, 13)
          B.box(x + 0.33 * end, 0.897, w, 0.229, 0.714, 0.881, cloth, 13)
          B.box(x + 0.36 * end, 1.329, w, 0.265, 0.225, 0.773, 0x486d71, 13)
          B.box(x + 0.255 * end, 1.337, w, 0.084, 0.236, 0.47, ivory, 13)
          B.box(x + 0.485 * end, 0.91, w, 0.063, 0.66, 0.846, oak, 1)
          B.box(x + 0.529 * end, 0.91, w, 0.025, 0.395, 0.56, 0x46565a)
          B.box(x + 0.55 * end, 1.074, w, 0.026, 0.044, 0.12, bronze)
        }
        for (let j of [-1, 0, 1]) {
          B.box(x, 0.61, z + j * 0.921, 0.75, 0.22, 0.089, charcoal)
          B.box(x, 0.751, z + j * 0.921, 0.76, 0.056, 0.094, oak, 1)
        }
      }
      B.tube(row, 0.06, z, 0.13, 0.76, bronze, 0, 12)
      B.box(row, 0.796, z, 1.1, 0.073, 1.92, ivory, 14)
      B.box(row, 0.837, z, 1.05, 0.021, 1.84, 0x9a653d, 37)
      // Travel journals use the same original photography as the café prints.
      B.box(row + 0.18, 0.867, z + 0.15, 0.309, 0.034, 0.422, 0x925130)
      B.box(row + 0.178, 0.871, z + 0.15, 0.302, 0.019, 0.417, ivory)
      B.box(row + 0.182, 0.884, z + 0.15, 0.309, 0.007, 0.422, 0x367282)
      const top = (i, j) => [row + 0.181 + i * 0.147, 0.889, z + 0.149 - j * 0.201]
      B.quad(
        top(1, -1),
        top(1, 1),
        top(-1, 1),
        top(-1, -1),
        ivory,
        42 + ((row / 6 + 2 + (s > 0 ? 2 : 0)) % 5),
      )
      B.box(row + 0.342, 0.867, z + 0.15, 0.018, 0.042, 0.426, 0x38606a)
      coffee(B, row - 0.21, 0.849, z - 0.34, -1)
      if (row !== -6) coffee(B, row + 0.306, 0.849, z - 0.539, 1)
      B.tube(row, 0.847, z + 0.72, 0.089, 0.39, bronze, 0, 12, 0.036)
      B.tube(row, 1.18, z + 0.72, 0.148, 0.18, 0xf4c187, 7, 14, 0.098)
      B.box(row, 3.35, z, 1.8, 0.203, 0.67, 0x84938a)
      B.box(row, 3.228, z, 1.66, 0.045, 0.48, 0xffe2b2, 7)
    }
  }
  const object = mesh(B.build(), mat, 0)
  object.layers.enable(1)
  object.userData.always = true
  object.visible = false
  return (show, x, z, dir) => {
    object.visible = show
    if (!show) return
    object.position.set(x, coachHeight, z + dir * 23)
    object.rotation.y = dir === 1 ? 0 : Math.PI
  }
}
