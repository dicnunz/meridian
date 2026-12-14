import { bevel, patch, pivot, pipe, pathOf, turned } from './craft.js'
import { rng } from './land.js'
const tau = Math.PI * 2,
  linen = 0xede3cd,
  brass = 0xb39256,
  iron = 0x283134,
  walnut = 0x5f3825,
  oak = 0xa66942,
  green = 0x415a4e,
  ivory = 0xe2dac1
const sides = [-1, 1]
// Use a normalized image on one face, retaining the binding, end grain or
// ceramic glaze on the other five sides of the object.
export function inlay(B, face, stock, m) {
  const at = B.p.length / 12 - 6 + face
  for (let i = 0; i < 4; i++) {
    let q = at * 16 + i * 4
    B.c[q] = ((stock >> 16) & 255) / 255
    B.c[q + 1] = ((stock >> 8) & 255) / 255
    B.c[q + 2] = (stock & 255) / 255
    B.c[q + 3] = m
  }
  const st = [0, 0, 1, 0, 1, 1, 0, 1]
  for (let i = 0; i < 8; i++) B.st[at * 8 + i] = st[i]
  if (B.profiles) B.profiles[at] = (2 << 16) | 4096
}
export function valance(B, x, k) {
  const z = k * 4.084
  pipe(
    B,
    [
      [x - 1.43, 2.739, z],
      [x + 1.43, 2.739, z],
    ],
    0.0184,
    iron,
    0,
    9,
  )
  for (let s of sides) {
    B.box(x + s * 1.325, 2.738, k * 4.154, 0.039, 0.052, 0.347, iron)
    B.box(x + s * 1.33, 2.744, k * 4.284, 0.096, 0.149, 0.038, brass)
    B.box(x + s * 1.435, 2.74, z, 0.044, 0.063, 0.064, brass)
    for (let j = 0; j < 5; j++) {
      const u = x + s * (0.789 + j * 0.101)
      B.box(u, 2.722, z, 0.023, 0.083, 0.059, brass)
    }
    const fold = (u, t) => {
      const l = (u * 4.88 + 0.43 + (1 - t) * 0.047 * Math.sin(t * 5.31 + u * 4.27)) * tau
      const width = 0.415 + 0.068 * (1 - t) + 0.036 * Math.sin(5.113 * t)
      const X = 0.998 + (u - 0.5) * width + 0.069 * Math.sin(t * 3.69)
      const Y = 0.433 + 2.27 * t + (0.031 * Math.sin(l * 0.528 + 0.2) + 0.013 * Math.cos(l)) * (1 - t) ** 8
      const Z =
        4.067 +
        0.046 * Math.cos(l) +
        0.015 * Math.sin(l * 2.526) * (0.21 + (1 - t) * 0.71) -
        0.047 * (1 - t) ** 3
      return [x + s * X, Y, k * Z]
    }
    patch(
      B,
      26,
      7,
      (u, t) => {
        let v = fold(u, t),
          a = fold(u + 0.001, t),
          b = fold(u - 0.001, t)
        const n = [k * (a[2] - b[2]) * s, 0, -k * (a[0] - b[0]) * s]
        return [v, n, 0.704 * u, t * 2.27]
      },
      0xfffbef,
      316,
    )
    for (const t of [0.017, 0.026, 0.962]) {
      const cord = pathOf(26, (u) => {
        const p = fold(u, t)
        p[2] -= k * 0.0041
        return p
      })
      pipe(B, cord, 0.0036, t > 0.9 ? 0xc4a873 : 0xc7b68c, 0, 4)
    }
  }
}

export function lounge(B) {
  // Three separately upholstered sections. A narrow shadow gap and feet
  // prevent the whole couch from reading as a single green block.
  for (let x of [1.368, 2.999, 4.639])
    for (let z of [1.55, 2.39]) {
      B.tube(x, 0.062, z, 0.051, 0.17, walnut, 50, 10, 0.077)
      B.tube(x, 0.062, z, 0.053, 0.027, brass, 0, 10)
    }
  bevel(B, 3, 0.362, 2, 3.66, 0.36, 1.237, 0.057, 0x9cae98, 318, { plump: 0.017 })
  bevel(B, 3, 0.814, 2.491, 3.62, 0.863, 0.295, 0.086, 0x96ac93, 318, { plump: 0.009, tilt: 0.081 })
  const piping = 0x88906c
  for (let i = 0; i < 3; i++) {
    let x = 1.92 + 1.08 * i
    bevel(B, x, 0.623, 1.938, 1.065, 0.216, 1.038, 0.086, 0xc3cfb0, 318, { plump: 0.021, wave: 0.005 })
    bevel(B, x, 0.973, 2.268, 1.074, 0.54, 0.264, 0.099, 0xc3cfb0, 318, {
      plump: 0.028,
      wave: 0.0056,
      tilt: 0.123,
    })
    pipe(
      B,
      pathOf(10, (t) => [
        x + (t - 0.5) * 0.965,
        0.669 - 0.018 * (2 * t - 1) ** 4,
        1.4145 - 0.018 * Math.sin(t * Math.PI),
      ]),
      0.0068,
      piping,
    )
    pipe(
      B,
      pathOf(10, (t) => [
        x + (t - 0.5) * 0.957,
        1.224 + 0.014 * Math.sin(t * Math.PI),
        2.234 - 0.021 * Math.sin(t * Math.PI),
      ]),
      0.0066,
      piping,
    )
    for (const s of sides) B.tube(x + s * 0.362, 0.218, 1.373, 0.013, 0.023, brass, 0, 7)
  }
  for (let k of sides) {
    const x = 3 + k * 1.689
    bevel(B, x, 0.598, 1.956, 0.331, 0.789, 1.278, 0.083, 0xa4b199, 318, { plump: 0.017, tilt: 0.015 })
    bevel(B, x, 0.977, 1.952, 0.364, 0.152, 1.277, 0.064, 0xb4c1a5, 318, { plump: 0.012 })
    pivot(B, 3 + k * 1.342, 0.996, 1.87, -k * 0.339, () => {
      bevel(B, 0, 0, 0, 0.523, 0.494, 0.23, 0.107, 0xffffff, k > 0 ? 319 : 317, {
        plump: 0.055,
        wave: 0.011,
        tilt: 0.237,
        roll: -k * 0.31,
      })
    })
  }
  // An unstraightened checked blanket over the inner arm and front.
  const line = [
    [1.934, 0.785],
    [1.823, 0.788],
    [1.737, 0.813],
    [1.644, 0.786],
    [1.59, 0.786],
    [1.555, 0.86],
    [1.534, 0.997],
    [1.493, 1.076],
    [1.401, 1.105],
    [1.292, 1.104],
    [1.211, 1.097],
    [1.135, 1.068],
    [1.086, 1.021],
    [1.08, 0.885],
    [1.087, 0.752],
    [1.092, 0.614],
    [1.081, 0.484],
    [1.078, 0.373],
    [1.064, 0.242],
  ]
  const drape = (u, j) => {
    const t = j / (line.length - 1),
      [px, py] = line[j]
    const [a, b] = line[Math.max(0, j - 1)],
      [c, d] = line[Math.min(line.length - 1, j + 1)]
    const q = Math.hypot(c - a, d - b)
    const z = 1.742 + 0.507 * (u - 0.5) + 0.051 * Math.sin(t * 7.93) + 0.016 * Math.sin(24 * t)
    const wave =
      0.012 * Math.sin(tau * 4.43 * u + 1.43 * t) +
      0.005 * Math.cos(31.5 * u - 2 * t) +
      0.004 * Math.sin(u * 51.32)
    const v = px + (wave * (d - b)) / q,
      w = py - (wave * (c - a)) / q + 0.005 * Math.cos(31 * t + 13 * u)
    const n = [(d - b) / q, -(c - a) / q, -0.442 * Math.cos(tau * 4.43 * u + 1.43 * t)]
    return [[v, w, z], n, u * 0.52, t * 1.72]
  }
  patch(B, 31, line.length - 1, (u, t, i, j) => drape(u, j), 0xfff8eb, 316)
  for (let i = 0; i <= 25; i++) {
    const a = drape(i / 25, line.length - 1)[0]
    B.beam(a, [a[0] - 0.016, a[1] - 0.061 - 0.014 * Math.cos(31 * i), a[2] - 0.007], 0.006, linen, 54)
  }
}
export function readingRoom(B) {
  const r = rng(19)
  // Loom cords and a low pile. The carpet label is tucked under the corner.
  B.box(2.88, 0.071, 0.06, 4.36, 0.019, 3.57, 0x762c23, 56)
  inlay(B, 4, 0x964431, 300)
  for (let k of sides)
    for (let i = 0; i < 153; i++) {
      let x = 0.728 + i * 0.0282,
        z = 0.06 + 1.777 * k
      let v = z + (0.075 + r() * 0.061) * k,
        d = 0.044 * r() - 0.022
      B.quad(
        [x, 0.069, z],
        [x + 0.018, 0.069, z],
        [x + 0.016 + d, 0.063, v],
        [x + d, 0.063, v],
        r() > 0.48 ? 0xc9a777 : 0xb69c78,
        54,
        0.021,
        Math.abs(v - z),
      )
    }
  // Bookcase. Independent backboards, shelf trim, section dividers,
  // page blocks and linen book cloth.
  const palette = [0x405758, 0x743637, 0xc18b4a, 0xb59d77, 0x283b4e, 0x4c3321, 0x858076, 0x232f39]
  const x = 4.98
  let volume = 0
  B.box(x + 0.19, 1.335, -2.37, 0.16, 2.564, 2.645, walnut, 51)
  for (let k of sides) {
    B.box(x - 0.13, 1.332, -2.37 + 1.302 * k, 0.45, 2.579, 0.08, walnut, 52)
    B.box(x - 0.36, 1.309, -2.37 + 1.302 * k, 0.063, 2.362, 0.094, oak, 52)
    B.box(x - 0.399, 1.337, -2.37 + 1.302 * k, 0.021, 2.253, 0.021, brass)
  }
  for (let i = 0; i < 3; i++)
    B.box(
      4.841,
      2.554 + 0.048 * i,
      -2.37,
      0.57 + i * 0.039,
      0.054,
      2.682 + 0.054 * i,
      i === 1 ? oak : walnut,
      52,
    )
  for (let j = 0; j < 6; j++) {
    const y = 0.172 + j * 0.39
    B.box(4.86, y, -2.37, 0.54, 0.068, 2.68, walnut, 52)
    B.box(4.583, y - 0.015, -2.37, 0.047, 0.071, 2.68, oak, 52)
    B.box(4.56, y - 0.026, -2.37, 0.011, 0.012, 2.69, brass)
    let z = -3.586,
      n = 0
    while (z < -1.217) {
      const width = 0.038 + 0.065 * r()
      const h = 0.214 + 0.093 * r() + 0.023 * Math.sin(n * 1.61)
      const deep = 0.192 + 0.087 * r(),
        z0 = z + width * 0.5
      if ((j === 3 || j === 1) && n === 7) {
        for (let k = 0; k < 4; k++) {
          let w = 0.329 - 0.086 * r()
          B.box(4.761, y + 0.054 + k * 0.049, z + w * 0.5, 0.246, 0.048, w, palette[k + j], 57)
          B.box(4.635, y + 0.055 + k * 0.049, z + w * 0.5, 0.008, 0.03, w - 0.026, 0xcbb587)
        }
        z += 0.392
        n++
        continue
      }
      const id = j === 4 && n < 8 ? 56 + n : (volume++ * 23 + Math.floor(r() * 9)) % 56
      const a = 4.781 + (r() - 0.51) * 0.066
      pivot(B, a, y + 0.034, z0, -Math.PI * 0.5 + (r() - 0.5) * 0.05, () => {
        let col = palette[Math.floor(r() * 8)]
        B.box(0, h * 0.5, 0, width, h, deep, col, 54)
        inlay(B, 0, col, 320 + id)
        B.box(0, h + 0.0003, -0.006, width * 0.776, 0.001, deep - 0.034, 0xccbd9e)
      })
      z += width + 0.0037
      if (r() > 0.878) z += 0.049
      n++
    }
  }
  // Tea table with cross rails, low rack and brass joint plates.
  bevel(B, 2.75, 0.438, -0.11, 2.401, 0.101, 1.2, 0.027, 0x815333, 52, { coarse: true })
  for (let k of sides) {
    B.box(2.75, 0.355, -0.11 + k * 0.464, 2.08, 0.093, 0.049, walnut, 51)
    B.box(2.75 + k * 0.99, 0.355, -0.11, 0.046, 0.096, 0.98, walnut, 51)
    for (let t of sides) {
      B.box(2.75 + k * 0.99, 0.249, -0.11 + t * 0.46, 0.104, 0.331, 0.104, walnut, 51)
      B.box(2.75 + k * 0.99, 0.116, -0.11 + t * 0.46, 0.107, 0.061, 0.108, brass)
      B.tube(2.75 + k * 1.07, 0.488, -0.11 + t * 0.516, 0.012, 0.002, brass, 0, 9)
    }
  }
  for (let j = -3; j <= 3; j++) B.box(2.75, 0.213, -0.11 + j * 0.134, 2.01, 0.042, 0.107, oak, 52)
  pivot(B, 3.019, 0.24, -0.116, 0.361, () => {
    for (let i = 0; i < 3; i++) B.box(0, i * 0.035 + 0.021, 0, 0.314, 0.035, 0.43, palette[7 - i])
    inlay(B, 4, 0xceb384, 302)
  })
  pivot(B, 2.09, 0.49, 0.134, -0.131, () => {
    B.box(0, 0.012, 0, 0.337, 0.024, 0.45, 0xc9b999)
    inlay(B, 4, 0xd8c8a6, 303)
  })
  B.box(2.33, 0.521, -0.17, 0.44, 0.037, 0.55, 0x54666d, 54)
  B.box(2.3, 0.55, -0.14, 0.37, 0.028, 0.49, ivory)
  B.box(2.306, 0.579, -0.14, 0.411, 0.024, 0.531, green)
  inlay(B, 4, 0xe6d2a4, 302)
  B.box(2.49, 0.555, -0.14, 0.03, 0.067, 0.537, 0x244942)
  // Pressed stoneware with a rounded rim and coffee below the lip.
  turned(
    B,
    3.43,
    0.518,
    -0.19,
    [
      [0.069, 0],
      [0.086, 0.011],
      [0.089, 0.02],
      [0.103, 0.056],
      [0.115, 0.184],
      [0.116, 0.207],
      [0.111, 0.214],
      [0.104, 0.211],
      [0.104, 0.186],
      [0.097, 0.149],
    ],
    0xcf8445,
    384,
    34,
  )
  pipe(
    B,
    pathOf(14, (t) => [
      3.43 - 0.043 - 0.054 * Math.sin(t * Math.PI),
      0.627 + 0.072 * Math.cos(t * Math.PI),
      -0.19 - 0.082 - 0.098 * Math.sin(t * Math.PI),
    ]),
    0.0124,
    0xe5b878,
    384,
    8,
  )
  coffeeSurface(B, 3.43, 0.705, -0.19, 0.103)
  // Gilt frame and print on the wall facing the front door.
  B.box(0, 1.854, -4.26, 1.632, 1.273, 0.072, walnut, 52)
  B.box(0, 1.854, -4.206, 1.537, 1.186, 0.045, brass)
  B.box(0, 1.854, -4.173, 1.515, 1.159, 0.044, linen)
  B.box(0, 1.854, -4.145, 1.196, 0.953, 0.021, 0xc49661)
  inlay(B, 0, 0xa5a28b, 301)
  // Smaller studies on the side wall by the stacks.
  for (let k of sides) {
    pivot(B, 5.237, 1.991 + 0.152 * k, -0.283 + 0.328 * k, -Math.PI * 0.5, () => {
      B.box(0, 0, 0, 0.572, 0.722, 0.032, walnut, 52)
      B.box(0, 0, 0.016, 0.527, 0.673, 0.024, linen)
      B.box(0, 0, 0.033, 0.427, 0.561, 0.019, ivory)
      inlay(B, 0, ivory, k === 1 ? 302 : 303)
    })
  }
}

export function china(B, x, y, z, k) {
  // Paired glazed earthenware plates and a curled cup handle.
  turned(
    B,
    x,
    y,
    z,
    [
      [0.103, 0.002],
      [0.127, 0.006],
      [0.171, 0.018],
      [0.181, 0.03],
      [0.178, 0.034],
      [0.161, 0.026],
      [0.113, 0.011],
      [0.004, 0.009],
    ],
    ivory,
    0,
    16,
  )
  B.tube(x, y + 0.011, z, 0.108, 0.0016, 0xe8d19d, 0, 20)
  B.tube(x, y + 0.0126, z, 0.102, 0.0016, 0xf1e6cc, 0, 20)
  const a = x - 0.07 * k,
    b = z - 0.297 * Math.sign(z - 0.17)
  turned(
    B,
    a,
    y,
    b,
    [
      [0.043, 0.003],
      [0.053, 0.018],
      [0.056, 0.109],
      [0.055, 0.113],
      [0.051, 0.113],
      [0.046, 0.023],
      [0.002, 0.019],
    ],
    0xe2e4d5,
    0,
    14,
  )
  B.tube(a, y + 0.023, b, 0.044, 0.002, 0x928477, 0, 14)
  pipe(
    B,
    pathOf(8, (t) => [
      a + k * (0.049 + 0.039 * Math.sin(t * Math.PI)),
      y + 0.059 + 0.036 * Math.cos(t * Math.PI),
      b,
    ]),
    0.0079,
    ivory,
    0,
    5,
  )
}
export function housewares(B) {
  // Glazed inset tiles, double sockets and a plate switch.
  for (let [x, y, z] of [
    [1.272, 1.082, 4.288],
    [-1.992, 1.272, -4.29],
    [1.63, 0.31, -4.29],
    [3.393, 0.353, 4.29],
  ]) {
    pivot(B, x, y, z, z > 0 ? Math.PI : 0, () => {
      B.box(0, 0, 0, 0.146, 0.121, 0.028, ivory)
      for (let s of sides) {
        B.box(0.034 * s, 0, 0.017, 0.047, 0.064, 0.014, 0xcdd0c0)
        if (y > 1 && x > 0) B.box(0.034 * s, 0.008, 0.023, 0.031, 0.041, 0.013, linen)
        else for (let k of sides) B.box(0.034 * s + 0.009 * k, 0.004, 0.025, 0.005, 0.017, 0.002, iron)
      }
    })
  }
  // Panel mouldings on the fixed open kitchen door.
  for (let s of sides)
    for (let y of [0.484, 1.511]) {
      let h = y < 1 ? 0.561 : 1.229
      B.box(-0.84 + s * 0.051, y, 3.58, 0.024, h, 1.163, green, 50)
      for (let a of sides) {
        B.box(-0.84 + s * 0.072, y + a * (h * 0.5 - 0.017), 3.58, 0.028, 0.047, 1.184, 0x618075)
        B.box(-0.84 + s * 0.072, y, 3.58 + a * 0.581, 0.028, h, 0.049, 0x618075)
      }
    }
  for (let i of [0, 1, 2]) {
    B.tube(-0.837, 0.29 + i * 0.897, 4.239, 0.016, 0.122, brass, 0, 8)
    B.box(-0.84, 0.294 + i * 0.897, 4.237, 0.122, 0.077, 0.027, brass)
  }
  B.box(-0.782, 1.036, 2.978, 0.031, 0.194, 0.074, brass)
  B.box(-0.751, 0.998, 2.981, 0.012, 0.032, 0.016, iron)
  // Kitchen tap and sink. A soap pump, drain board and an overhanging towel.
  B.box(-3.19, 0.999, -3.88, 0.791, 0.039, 0.477, 0x7b8185, 15)
  B.box(-3.19, 1.02, -3.88, 0.697, 0.027, 0.386, 0x485058)
  B.box(-3.19, 1.035, -3.88, 0.627, 0.012, 0.348, 0x343e43)
  B.tube(-3.19, 1.042, -3.928, 0.039, 0.006, 0x89897f, 0, 12)
  for (let k of sides) {
    B.tube(-3.19 + k * 0.144, 1.012, -4.14, 0.034, 0.061, brass, 0, 10)
    B.box(-3.19 + k * 0.144, 1.084, -4.14, 0.073, 0.025, 0.026, brass)
    B.box(-3.19 + k * 0.144, 1.084, -4.14, 0.026, 0.025, 0.073, brass)
  }
  const tap = [
    [-3.19, 1.018, -4.14],
    [-3.19, 1.249, -4.14],
  ]
  for (let j = 1; j <= 12; j++) {
    const a = (j * Math.PI) / 12
    tap.push([-3.19, 1.249 + 0.114 * Math.sin(a), -4.026 - 0.114 * Math.cos(a)])
  }
  tap.push([-3.19, 1.194, -3.912])
  pipe(B, tap, 0.0185, 0xa4b4b1, 0, 9)
  B.tube(-3.19, 1.179, -3.912, 0.025, 0.04, brass, 0, 10)
  B.tube(-3.606, 1.006, -4.027, 0.052, 0.191, 0x427570, 0, 13, 0.044)
  B.tube(-3.606, 1.197, -4.027, 0.023, 0.043, 0x2e302e, 0, 10)
  B.box(-3.583, 1.242, -4.027, 0.096, 0.021, 0.023, iron)
  for (let i = 0; i < 9; i++) B.box(-2.699 + i * 0.041, 1.002, -3.887, 0.021, 0.012, 0.356, 0x8c8d82)
  for (let j = 0; j < 4; j++) B.tube(-2.528, 1.015 + j * 0.026, -3.88, 0.13, 0.025, 0xe6dfcd, 0, 18, 0.141)
  const section = [
    [0.465, -3.338],
    [0.611, -3.357],
    [0.742, -3.326],
    [0.791, -3.36],
    [0.768, -3.397],
    [0.674, -3.399],
    [0.529, -3.41],
  ]
  patch(
    B,
    9,
    section.length - 1,
    (u, v, i, j) => {
      const [y, z] = section[j]
      return [
        [-4.112 + u * 0.371, y + 0.011 * Math.cos(11 * u), z + 0.012 * Math.sin(u * 14.3 + v * 1.17)],
        null,
        u * 0.371,
        0.739 * v,
      ]
    },
    0xeee1cd,
    316,
  )
  for (let j = 0; j < 6; j++) {
    const x = -4.92 + j * 0.55
    B.box(x, 0.49, -3.45, 0.441, 0.548, 0.024, 0x6c482f, 53)
    B.box(x, 0.487, -3.439, 0.378, 0.49, 0.024, 0x865234, 53)
    B.box(x, 0.701, -3.397, 0.189, 0.024, 0.018, brass)
    for (let k of sides) B.box(x + k * 0.086, 0.701, -3.42, 0.012, 0.024, 0.047, brass)
  }
}

// A single radial texture coordinate system across the fan. The surface
// meets the inside of the cup, just below the rounded lip.
export function coffeeSurface(B, x, y, z, r) {
  const center = [x, y, z]
  function point(t) {
    const a = t * tau
    return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
  }
  let a = point(0)
  for (let i = 1; i <= 30; i++) {
    const b = point(i / 30)
    B.quad(a, b, center, center, 0x68371e, 385)
    let off = B.st.length - 8
    for (const p of [a, b, center, center]) {
      B.st[off++] = (p[0] - x) / r
      B.st[off++] = (p[2] - z) / r
    }
    a = b
  }
}
