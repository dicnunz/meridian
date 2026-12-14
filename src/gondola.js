import { Batch } from './batch.js'

const ivory = 0xf2ece0,
  paint = 0xd7d7cc,
  plate = 0xa5acae,
  aluminum = 0xd0d5d1
const hull = 0x193f4b,
  azure = 0x327a84,
  black = 0x182426,
  dark = 0x303f42
const bronze = 0xae7a4c,
  warm = 0xca9466,
  red = 0xb74329,
  yellow = 0xe8ae43
const light = 0xffdfa2,
  white = 0xfff4d7,
  blue = 0x8bd6da,
  oak = 0xb88958
const sides = [-1, 1],
  zero = 0xffffff
export const pane = 0x7391a5
// The same cross section defines the glass, the guard rails and the two
// rings which hold the laminated panes. The corners lean into the roof.
const w = 3.397,
  z = 6.325,
  k = 1.12
const changes = [
  [w, -z + k],
  [w, z - k],
  [w - k, z],
  [-w + k, z],
  [-w, z - k],
  [-w, -z + k],
  [-w + k, -z],
  [w - k, -z],
]
function rim(B, y, height, width, col, m = 0, trim = 0, gap = 0) {
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = changes[i],
      [x1, z1] = changes[(i + 1) & 7]
    const span = Math.hypot(x1 - x0, z1 - z0)
    const co = (x1 - x0) / span,
      si = (z1 - z0) / span
    const x = (x0 + x1) / 2 - si * trim,
      b = (z0 + z1) / 2 + co * trim
    B.origin(x, 0, b, -Math.atan2(si, co))
    if (!i && gap) {
      const r = span * 0.5 - gap
      for (const s of sides) B.box(s * (gap + r * 0.5), y, 0, r + 0.013, height, width, col, m)
    } else B.box(0, y, 0, span + 0.047, height, width, col, m)
  }
  B.origin(0, 0, 0)
}
function wedge(B, x, z, k, h, col, m) {
  const contour = [
    [x, -z + k],
    [x, z - k],
    [x - k, z],
    [-x + k, z],
    [-x, z - k],
    [-x, -z + k],
    [-x + k, -z],
    [x - k, -z],
  ]
  for (let i = 0; i < 8; i++) {
    const a = contour[i],
      b = contour[(i + 1) % 8]
    B.quad([a[0], h, a[1]], [b[0], h, b[1]], [0, h, 0], [0, h, 0], col, m, 4.1, 3.4)
  }
}
function deck(B, G) {
  // The centre strip is a glass floor. No hidden underpanel behind it.
  const bed = 0x996d49
  for (const s of sides) {
    B.box(2.197 * s, -0.164, 0, 2.22, 0.321, 10.497, bed, 3)
    B.box(2.197 * s, -0.368, 0, 2.29, 0.153, 10.48, hull, 1)
    B.box(1.173 * s, 0.008, 0, 0.164, 0.043, 10.39, 0x6b5943, 1)
    B.box(1.12 * s, 0.022, 0, 0.024, 0.029, 10.397, bronze, 9)
    B.box(1.198 * s, 0.023, 0, 0.013, 0.021, 10.42, light, 7)
    B.box(0.0, -0.157, s * 3.923, 2.212, 0.311, 4.593, 0xa67950, 3)
    B.box(0.0, -0.337, s * 3.905, 2.302, 0.137, 4.727, azure, 1)
    for (const e of sides) {
      const p = [e * 1.094, 0, s * 5.14],
        q = [e * 3.358, 0, s * 5.14]
      const r = [e * 2.265, 0, s * 6.224],
        t = [e * 1.094, 0, s * 6.224]
      B.quad(p, q, r, t, bed, 3, 2.12, 1.17)
      B.quad(...[p, q, r, t].map((pt) => [pt[0], -0.346, pt[2]]), dark, 1)
    }
    B.box(0, -0.19, s * 1.571, 2.203, 0.453, 0.157, dark, 1)
    B.box(0, 0.026, s * 1.595, 2.181, 0.023, 0.044, bronze, 9)
    B.box(1.055 * s, -0.194, 0, 0.117, 0.439, 3.102, dark, 1)
    B.box(1.018 * s, 0.022, 0, 0.023, 0.018, 3.126, bronze, 9)
  }
  B.box(0, -0.127, 0, 2.104, 0.251, 0.064, black, 1)
  G.quad(
    [-1.033, 0.012, -1.567],
    [1.033, 0.012, -1.567],
    [1.033, 0.012, 1.567],
    [-1.033, 0.012, 1.567],
    pane,
    4,
    2.066,
    3.134,
  )
  rim(B, -0.32, 0.65, 0.225, hull, 0)
  rim(B, -0.45, 0.081, 0.258, bronze, 9)
  rim(B, 0.145, 0.324, 0.284, paint, 0, 0, 1.302)
  rim(B, 0.331, 0.067, 0.307, black, 2, 0, 1.302)
  rim(B, 0.223, 0.042, 0.323, azure, 0, 0, 1.302)
  rim(B, 0.387, 0.081, 0.247, oak, 4, 0, 1.302)
  rim(B, 0.899, 0.061, 0.074, 0xc29771, 4, 0.174, 1.302)
  rim(B, 0.863, 0.028, 0.036, bronze, 9, 0.174, 1.302)
}
function shell(B, G) {
  const low = 0.395,
    high = 3.404
  for (let i = 0; i < 8; i++) {
    let [x0, z0] = changes[i],
      [x1, z1] = changes[(i + 1) % 8]
    const span = Math.hypot(x1 - x0, z1 - z0)
    const a = -Math.atan2(z1 - z0, x1 - x0)
    B.origin(x0, 0, z0, a)
    G.origin(x0, 0, z0, a)
    const parts =
      i === 0
        ? [0, 1.823, 3.876, span - 3.876, span - 1.823, span]
        : i === 4
          ? [0, 1.823, 3.824, span - 3.824, span - 1.823, span]
          : i % 2
            ? [0, span]
            : [0, span * 0.247, span * 0.753, span]
    for (let j = 1; j < parts.length; j++) {
      const u = parts[j - 1],
        v = parts[j]
      if (i === 0 && j === 3) continue
      G.quad([u, low, 0], [v, low, 0], [v, high, 0], [u, high, 0], pane, 1, v - u, high - low)
      B.box((u + v) * 0.5, high - 0.083, 0.081, v - u, 0.082, 0.089, black, 2)
      B.box((u + v) * 0.5, low + 0.039, 0.079, v - u, 0.066, 0.084, dark, 2)
    }
    for (let j = 0; j < parts.length - 1; j++) {
      const x = parts[j]
      const post = !j || (!i && (j === 2 || j === 3))
      const size = post ? 0.158 : 0.079
      B.box(x, 1.956, 0, size, 3.432, size + 0.034, dark, 2)
      B.box(x, 1.953, 0.016, size * 0.717, 3.386, size + 0.036, plate, 1)
      if (post) {
        B.box(x, 2.071, 0.097, 0.117, 3.128, 0.079, paint, 0)
        B.box(x, 0.651, 0.114, 0.164, 0.492, 0.116, hull, 1)
        B.box(x, 0.874, 0.148, 0.157, 0.032, 0.131, bronze, 9)
        B.box(x, 3.14, 0.119, 0.188, 0.383, 0.111, ivory, 0)
        B.box(x, 3.165, 0.184, 0.061, 0.237, 0.022, white, 7)
      }
      B.box(x, 0.858, 0.15, 0.061, 0.086, 0.172, aluminum, 1)
    }
    if (i === 4) {
      // Engineering display with a rail directly under the armrest.
      B.box(span / 2, 1.626, 0.196, 2.41, 1.276, 0.167, black, 2)
      B.box(span / 2, 1.631, 0.292, 2.282, 1.201, 0.062, plate, 1)
      B.box(span / 2, 1.63, 0.333, 2.234, 1.146, 0.051, black, 2)
      B.quad(
        [span / 2 - 1.081, 1.082, 0.364],
        [span / 2 + 1.081, 1.082, 0.364],
        [span / 2 + 1.081, 2.163, 0.364],
        [span / 2 - 1.081, 2.163, 0.364],
        zero,
        20,
      )
      for (const s of sides) {
        B.box(span / 2 + s * 0.821, 0.636, 0.181, 0.061, 0.859, 0.084, dark, 1)
        B.box(span / 2 + s * 0.821, 2.66, 0.131, 0.037, 1.112, 0.073, plate, 1)
      }
    }
  }
  B.origin(0, 0, 0)
  G.origin(0, 0, 0)
}

// Upholstery is swept across a rounded section. Narrow seams and plated
// rails follow each curve so the highlights move with the passenger.
function pad(B, x, y, z, width, height, depth, col, angled = false) {
  const contour = []
  const r = Math.min(0.071, height * 0.43, width * 0.42)
  for (let n = 0; n < 4; n++) {
    const cx = n === 0 || n === 3 ? width / 2 - r : -width / 2 + r
    const cy = n < 2 ? height / 2 - r : -height / 2 + r
    for (let i = 0; i < 4; i++) {
      const angle = (n + i / 3) * Math.PI * 0.5
      const h = cy + r * Math.sin(angle)
      contour.push([x + cx + r * Math.cos(angle) + (angled ? h * 0.166 : 0), y + h])
    }
  }
  const d = depth / 2,
    span = Math.PI * r * 0.5
  for (let i = 0; i < contour.length; i++) {
    const a = contour[i],
      b = contour[(i + 1) % contour.length]
    const len = Math.hypot(a[0] - b[0], a[1] - b[1])
    B.quad(
      [...a, z - d],
      [...b, z - d],
      [...b, z + d],
      [...a, z + d],
      col,
      5,
      len,
      depth,
      0.823 + 0.211 * Math.cos(i * 0.3927 - 1.076),
    )
    for (const s of sides) {
      const edge = z + s * d,
        heel = z + s * (d - 0.015)
      B.quad([...a, edge], [...b, edge], [x, y, edge], [x, y, edge], col, 5, len, span * 3.82, 0.81)
      if (i % 4 === 3) B.beam([...a, heel], [...b, heel], 0.008, 0x704629, 2)
    }
  }
}
function seating(B) {
  for (const s of sides)
    for (const k of sides) {
      B.origin(0, 0, 0, s > 0 ? 0 : Math.PI)
      const z = k * 3.127
      B.box(2.723, 0.201, z, 0.914, 0.296, 2.749, hull, 1)
      B.box(2.701, 0.34, z, 1.012, 0.073, 2.813, bronze, 9)
      B.box(2.261, 0.19, z, 0.028, 0.113, 2.246, black, 12)
      B.box(2.237, 0.099, z, 0.032, 0.024, 2.642, light, 7)
      B.box(3.043, 0.769, z, 0.091, 0.871, 2.716, oak, 3)
      for (let j = -1; j <= 1; j++) {
        const a = z + j * 0.89
        const sea = j === 0 ? 0x38757c : 0x436f70
        pad(B, 2.583, 0.453, a, 0.825, 0.192, 0.864, sea)
        pad(B, 2.866, 0.843, a, 0.209, 0.766, 0.862, sea, true)
        pad(B, 2.872, 1.226, a, 0.241, 0.249, 0.682, 0xbf7b4d, true)
        for (let v of [-0.241, 0.241])
          B.beam([2.728, 0.601, a + v], [2.809, 1.171, a + 0.824 * v], 0.013, 0x315353, 5)
      }
      for (const e of sides) {
        const a = z + e * 1.337
        B.box(2.347, 0.51, a, 0.056, 0.484, 0.041, plate, 1)
        B.box(2.543, 0.723, a, 0.579, 0.097, 0.081, 0xb07c45, 4)
        B.box(2.537, 0.663, a, 0.487, 0.056, 0.052, dark, 1)
        B.tube(2.987, 1.144, a, 0.064, 0.099, aluminum, 1, 8)
      }
    }
  B.origin(0, 0, 0)
}
function cap(B, G) {
  rim(B, 3.462, 0.171, 0.328, black, 2)
  rim(B, 3.591, 0.271, 0.441, ivory, 0)
  rim(B, 3.574, 0.063, 0.476, bronze, 9)
  rim(B, 3.368, 0.084, 0.058, white, 7, 0.187)
  rim(B, 3.779, 0.223, 0.386, hull, 1)
  rim(B, 3.838, 0.063, 0.415, azure, 0)
  for (const s of sides) {
    B.box(0, 3.724, s * 5.002, 6.631, 0.283, 0.421, ivory, 0)
    B.box(0, 3.728, s * 5.603, 4.568, 0.277, 1.351, ivory, 0)
    B.box(0, 3.551, s * 5.751, 3.212, 0.147, 0.911, black, 2)
    B.box(0, 3.536, s * 5.736, 2.914, 0.192, 0.823, 0x859192, 12)
    B.box(0, 3.388, s * 5.326, 3.018, 0.034, 0.097, white, 7)
    B.box(3.072 * s, 3.689, 0, 0.696, 0.346, 10.126, ivory, 0)
    B.box(2.88 * s, 3.484, 0, 0.185, 0.071, 9.708, bronze, 9)
    B.box(2.88 * s, 3.438, 0, 0.059, 0.044, 9.661, light, 7)
    for (const k of sides) {
      const tri = [
        [s * 3.34, 3.619, k * 5.117],
        [s * 2.242, 3.619, k * 6.225],
        [s * 2.127, 3.619, k * 5.117],
      ]
      B.quad(...tri, tri[2], plate, 0)
    }
    const u = 2.967 * s
    G.quad(
      [0, 3.835, -5.149],
      [u, 3.835, -5.149],
      [u, 3.835, 5.149],
      [0, 3.835, 5.149],
      pane,
      3,
      2.96,
      10.298,
    )
    for (let z of [-4.511, -1.341, 1.341, 4.511]) {
      B.beam([0, 3.588, z], [s * 2.891, 3.536, z], 0.133, paint, 0)
      B.beam([0, 3.551, z], [s * 2.916, 3.513, z], 0.076, plate, 1)
      B.beam([s * 1.61, 3.49, z], [s * 2.819, 3.455, z], 0.042, white, 7)
      B.box(s * 2.193, 3.303, z, 0.063, 0.364, 0.074, plate, 1)
    }
    B.box(s * 2.193, 3.142, 0, 0.053, 0.058, 9.29, bronze, 9)
    for (let n = -7; n <= 7; n++) {
      const z = n * 0.611
      if (Math.abs(z) < 1.39) continue
      B.box(s * 2.193, 3.026, z, 0.037, 0.247, 0.049, dark, 5)
      for (let e of sides)
        B.beam([s * 2.193, 2.923, z], [s * 2.193, 2.803, z + e * 0.108], 0.032, bronze, 9)
      B.box(s * 2.193, 2.799, z, 0.038, 0.042, 0.236, 0xc58851, 4)
    }
  }
  B.box(0, 3.749, 0, 0.337, 0.367, 10.28, hull, 0)
  B.box(0, 3.542, 0, 0.226, 0.182, 9.588, paint, 0)
  B.box(0, 3.442, 0, 0.113, 0.021, 9.528, light, 7)
  B.box(0, 4.038, 0, 3.147, 0.693, 3.52, hull, 1)
  B.box(0, 3.619, 0, 3.041, 0.124, 3.414, ivory, 6)
  B.box(0, 3.559, 0, 2.056, 0.113, 2.879, plate, 1)
  B.box(0, 3.492, 0, 1.889, 0.042, 2.625, 0x546265, 12)
  for (const s of sides) {
    B.box(0.97 * s, 3.465, 0, 0.039, 0.057, 2.791, white, 7)
    B.box(0, 3.484, s * 1.416, 1.91, 0.053, 0.057, white, 7)
    B.box(0, 2.991, s * 5.698, 2.327, 0.464, 0.167, dark, 2)
    B.box(0, 2.986, s * 5.713, 2.214, 0.382, 0.177, plate, 1)
    const r = -s * 1.067,
      a = s * 5.61
    B.quad([-r, 2.808, a], [r, 2.808, a], [r, 3.157, a], [-r, 3.157, a], zero, 21)
    for (const k of sides) B.box(k * 0.883, 3.334, s * 5.776, 0.053, 0.677, 0.056, plate, 1)
  }
}

// Panel type offsets of 100 and 200 select the two powered door leaves.
function entrance(B, G) {
  B.box(3.312, -0.094, 0, 0.736, 0.192, 2.783, dark, 1)
  B.box(3.372, 0.023, 0, 0.582, 0.052, 2.682, plate, 10)
  B.box(3.16, 0.044, 0, 0.062, 0.035, 2.631, yellow, 10)
  B.box(3.382, 2.944, 0, 0.263, 0.985, 2.751, ivory, 0)
  B.box(3.178, 2.639, 0, 0.224, 0.41, 2.868, hull, 0)
  B.box(3.161, 2.404, 0, 0.136, 0.026, 2.774, light, 7)
  B.box(3.443, 2.622, 0, 0.271, 0.384, 2.752, azure, 0)
  B.quad(
    [3.044, 2.493, -0.845],
    [3.044, 2.493, 0.845],
    [3.044, 2.783, 0.845],
    [3.044, 2.783, -0.845],
    zero,
    22,
  )
  B.quad(
    [3.591, 2.482, 0.899],
    [3.591, 2.482, -0.899],
    [3.591, 2.77, -0.899],
    [3.591, 2.77, 0.899],
    zero,
    23,
  )
  for (const s of sides) {
    const u = s < 0 ? 100 : 200
    const a = s * 0.663
    B.box(3.199, 1.152, s * 1.341, 0.177, 2.361, 0.168, ivory, 0)
    B.box(3.185, 1.37, s * 1.343, 0.272, 0.128, 0.229, blue, 7)
    for (const v of [0.058, 1.276]) {
      B.box(3.389, 1.233, s * v, 0.107, 2.419, 0.112, dark, u + 1)
      B.box(3.389, 1.233, s * v, 0.131, 2.409, 0.062, v < 1 ? black : plate, u + 1)
    }
    B.box(3.389, 0.209, a, 0.122, 0.344, 1.222, ivory, u)
    B.box(3.389, 0.214, a, 0.141, 0.217, 1.118, plate, u + 1)
    B.box(3.389, 2.289, a, 0.124, 0.265, 1.242, paint, u)
    B.box(3.389, 0.953, a, 0.099, 0.041, 1.216, red, u + 8)
    B.box(3.389, 0.776, a, 0.121, 0.187, 1.216, hull, u)
    B.box(3.389, 0.757, a, 0.153, 0.027, 1.217, bronze, u + 9)
    G.quad(
      [3.39, 0.334, s * 0.047],
      [3.39, 0.334, s * 1.287],
      [3.39, 2.219, s * 1.287],
      [3.39, 2.219, s * 0.047],
      pane,
      u + 2,
      1.24,
      1.884,
    )
    B.box(3.02, 1.229, s * 1.529, 0.046, 0.731, 0.044, hull, 0)
    B.box(3.003, 1.239, s * 1.531, 0.086, 0.199, 0.145, bronze, 9)
    B.box(2.964, 1.261, s * 1.536, 0.022, 0.104, 0.098, blue, 7)
    for (const y of [0.855, 1.598]) B.box(3.114, y, s * 1.524, 0.214, 0.038, 0.041, plate, 1)
  }
}
function clampRail(B) {
  for (const s of sides) {
    B.box(0.739 * s, 4.411, 0, 0.29, 0.534, 2.991, plate, 1)
    B.beam([s * 0.73, 4.44, -1.279], [s * 0.388, 7.191, 0.058], 0.323, dark, 1)
    B.beam([s * 0.73, 4.44, 1.279], [s * 0.388, 7.191, -0.058], 0.323, dark, 1)
    B.box(s * 0.358, 9.52, 0, 0.357, 5.476, 0.452, ivory, 1)
    B.box(s * 0.359, 9.47, 0.237, 0.21, 5.294, 0.084, bronze, 9)
    B.box(s * 0.359, 10.48, -0.234, 0.147, 3.711, 0.057, white, 7)
    B.box(s * 0.336, 11.277, 0, 0.568, 0.37, 0.671, azure, 1)
  }
  B.box(0, 6.986, 0, 1.242, 0.671, 0.83, hull, 1)
  B.box(0, 7.227, 0, 1.32, 0.112, 0.921, blue, 7)
  B.box(0, 12.017, 0, 1.219, 1.299, 1.141, plate, 1)
  B.box(0, 12.588, 0, 1.632, 0.412, 1.757, hull, 1)
  B.tube(0, 12.688, 0, 0.775, 0.576, bronze, 9, 24)
  B.box(0, 13.367, 0, 2.93, 0.91, 2.19, azure, 1)
  B.box(0, 13.576, 0, 3.067, 0.319, 2.224, blue, 7)
  B.box(0, 13.892, 0, 3.072, 0.434, 2.135, plate, 1)
  for (const side of sides) {
    B.box(side * 1.531, 13.46, 0, 0.293, 1.328, 2.23, hull, 1)
    B.box(side * 1.574, 13.512, 0, 0.361, 0.462, 2.264, red, 8)
  }
}
export function gondola() {
  const B = new Batch(),
    G = new Batch()
  deck(B, G)
  shell(B, G)
  seating(B)
  cap(B, G)
  entrance(B, G)
  clampRail(B)
  return [B.build(), G.build()]
}
