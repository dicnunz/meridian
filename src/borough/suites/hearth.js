import {
  M,
  L,
  PI,
  tau,
  either,
  bevel,
  pivot,
  bead,
  soft,
  turned,
  disc,
  circle,
  pipe,
  patch,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  pull,
  panel,
  lip,
  turnedLeg,
  roundPath,
  sin,
  cos,
  abs,
  min,
  max,
  sqrt,
  hash,
  ink,
  steel,
  iron,
  brass,
  gold,
  jet,
  walnut,
  oak,
  chestnut,
  white,
  slate,
  ivory,
  bronze,
  copper,
  ebony,
  cloud,
  teal,
  sage,
  ash,
  cream,
} from './craft.js'

export const kitchenTap = { x: -3.91, y: 0.923, z: -10.934, w: 0.673, d: 0.407 }
export const basinTap = { x: 1.867, y: 4.274, z: -11.003, w: 0.499, d: 0.335 }
export const cooler = { x: -5.252, z: -10.953 }
export const hotplate = { x: -2.74, y: 0.931, z: -10.962 }
export const island = { x: -3.854, z: -8.486, y: 0.978 }
export function tap(B, stand, bath = false) {
  const { x, y, z, w, d } = stand
  pivot(B, x, y, z, 0, () => {
    const glow = bath ? brass : steel,
      metal = bath ? M.brass : L.nickel
    const rise = bath ? 0.219 : 0.327,
      r = bath ? 0.092 : 0.119
    const t = -d * 0.5 - 0.045
    B.tube(0, -0.001, t, 0.031, 0.012, glow, metal, 17)
    B.tube(0, 0.009, t, 0.021, rise - 0.012, glow, metal, 18)
    const arc = [[0, 0.062, t]]
    for (let j = 0; j <= 15; j++)
      arc.push([0, rise + r * sin((j * PI) / 15), t + r * (1 - cos((j * PI) / 15))])
    const mouth = 2 * r + t
    arc.push([0, rise - 0.058, mouth])
    pipe(B, arc, 0.0139, glow, metal, 14)
    B.tube(0, rise - 0.067, mouth, 0.018, 0.041, glow, L.knurl, 16)
    B.tube(0, rise - 0.072, mouth, 0.014, 0.008, ink, M.rubber, 12)
    for (let s of either) {
      const u = s * 0.1021
      B.tube(u, 0, t, 0.026, 0.013, glow, metal, 14)
      B.tube(u, 0.013, t, 0.016, 0.044, glow, metal, 12)
      B.tube(u, 0.057, t, 0.022, 0.023, glow, L.knurl, 12)
      B.tube(u, 0.079, t, 0.015, 0.006, s === 1 ? 0x346071 : 0x944830, L.glaze, 11)
      bead(B, [u, 0.068, t], [u + s * 0.072, 0.068, t + 0.009], 0.0064, glow, metal, 10)
    }
    const c = bath ? ivory : steel,
      m = bath ? L.glaze : L.brushed
    const smooth = [
      [-0.147, 0.661],
      [-0.141, 0.807],
      [-0.124, 0.864],
      [-0.027, 0.901],
      [-0.004, 0.949],
      [0.006, 0.981],
      [0.006, 1.026],
      [0, 1.046],
    ]
    // Hollow pressed bowl with a rolled flange and recessed drain.
    for (let j = 1; j < smooth.length; j++) {
      const [v, a] = smooth[j - 1],
        [g, b] = smooth[j]
      const p = roundPath(w * a, d * a, 0.051, 6),
        q = roundPath(w * b, d * b, 0.051, 6)
      for (let k = 0; k < p.length - 1; k++) {
        const on = (list, v, i) => [list[i][0], v, list[i][1]]
        B.quad(on(p, v, k + 1), on(p, v, k), on(q, g, k), on(q, g, k + 1), c, m, 0.084, 0.083)
      }
    }
    horizontal(B, 0, -0.149, 0, w * 0.688, d * 0.697, c, m)
    B.tube(0, -0.151, 0, 0.049, 0.006, jet, M.rubber, 22)
    B.tube(0, -0.144, 0, 0.042, 0.004, steel, M.steel, 18)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      B.tube(0.023 * sin(a), -0.14, 0.023 * cos(a), 0.006, 0.001, ink, M.rubber, 7)
    }
  })
}
export function worktop(B, center, y, z, width, depth, thickness, stand, c, m) {
  const { x, w, d } = stand
  const left = center - width * 0.5,
    right = center + width * 0.5
  const base = stand.z - d * 0.5,
    end = stand.z + d * 0.5
  function piece(l, r, f, t) {
    B.box((l + r) * 0.5, y - thickness * 0.5, (f + t) * 0.5, r - l, thickness, t - f, c, m)
  }
  piece(left, x - w * 0.5, z - depth * 0.5, z + depth * 0.5)
  piece(x + w * 0.5, right, z - depth * 0.5, z + depth * 0.5)
  piece(x - w * 0.5, x + w * 0.5, z - depth * 0.5, base)
  piece(x - w * 0.5, x + w * 0.5, end, z + depth * 0.5)
}
function refrigeration(B) {
  const { x, z } = cooler
  pivot(B, x, 0.034, z, 0, () => {
    soft(B, 0, 1.096, 0, 0.888, 2.174, 0.749, 0.024, teal, L.panel)
    for (let [y, h] of [
      [0.386, 0.718],
      [1.458, 1.397],
    ]) {
      bevel(B, 0, y, 0.356, 0.868, h, 0.173, 0.058, 0x94aaa3, L.enamel)
      B.box(0, y - h * 0.5 + 0.013, 0.427, 0.808, 0.014, 0.014, iron, L.iron)
      pull(B, 0.313, y + 0.092, 0.443, h * 0.53, true)
    }
    front(B, -0.054, 1.924, 0.445, 0.253, 0.063, brass, L.plate)
    // Kitchen notices, shopping list and two enamel magnets.
    for (let [x, y, w, h, c] of [
      [-0.127, 1.572, 0.19, 0.243, ivory],
      [-0.201, 1.279, 0.144, 0.104, 0xa2ab94],
    ]) {
      B.box(x, y, 0.446, w, h, 0.004, c, L.paper)
      for (let j = 0; j < 4; j++) {
        const sw = w * (0.517 + 0.291 * hash(j, 5))
        B.box(
          x - w * 0.379 + sw * 0.5,
          y + h * (0.211 - j * 0.096),
          0.4487,
          sw,
          0.002,
          0.0007,
          0x7b5f4b,
          L.paper,
        )
      }
      disc(B, x + 0.014, y + h * 0.391, 0.452, 0.021, brass, M.brass, 14)
      disc(B, x + 0.014, y + h * 0.391, 0.454, 0.012, gold, M.brass, 14)
    }
    for (let j = 0; j < 6; j++) B.box(0, 0.061 + 0.014 * j, 0.45, 0.693, 0.006, 0.01, slate, L.iron)
  })
}
function oven(B) {
  const { x, z } = hotplate
  pivot(B, x, 0.054, z, 0, () => {
    soft(B, 0, 0.414, 0, 1.072, 0.827, 0.65, 0.021, slate, L.brushed)
    soft(B, 0, 0.377, 0.312, 1.036, 0.529, 0.099, 0.022, ink, L.enamel)
    front(B, 0, 0.372, 0.363, 0.952, 0.442, jet, L.gloss)
    lip(B, 0, 0.375, 0.368, 0.966, 0.46, 8, 0.038, steel, M.steel, 0.008)
    for (let j = 0; j < 3; j++) front(B, 0, 0.239 + j * 0.076, 0.366, 0.866, 0.004, slate, L.brushed)
    pull(B, 0, 0.613, 0.365, 0.81, false, steel)
    B.box(0, 0.75, 0.336, 1.064, 0.143, 0.043, steel, L.brushed)
    B.box(0, 0.746, 0.371, 0.268, 0.109, 0.026, jet, L.gloss)
    front(B, 0, 0.746, 0.388, 0.16, 0.067, 0xe4b374, L.clock)
    for (let x of [-0.43, -0.266, 0.266, 0.43]) {
      for (let [r, h, c, m] of [
        [0.047, 0.359, jet, L.iron],
        [0.042, 0.368, brass, L.knurl],
        [0.038, 0.392, steel, M.steel],
      ]) {
        disc(B, x, 0.745, h, r, c, m, 20)
        circle(B, x, 0.745, h, r, 0.0028, 0.013, c, m, 22)
      }
      B.box(x, 0.765, 0.394, 0.003, 0.029, 0.003, ink, L.iron)
    }
    for (let j = 0; j < 5; j++) B.box(0, 0.024 + j * 0.013, 0.344, 0.864, 0.006, 0.011, iron, L.iron)
    soft(B, 0, 0.876, 0, 1.003, 0.03, 0.579, 0.009, jet, L.gloss)
    for (let a of either)
      for (let s of either) {
        const u = a * 0.247,
          v = s * 0.136
        B.tube(u, 0.8921, v, 0.115, 0.0019, 0x757c7e, L.gloss, 24)
        B.tube(u, 0.894, v, 0.112, 0.001, jet, L.gloss, 24)
        B.tube(u, 0.895, v, 0.084, 0.001, 0x656a65, L.gloss, 23)
        B.tube(u, 0.896, v, 0.082, 0.001, jet, L.gloss, 23)
      }
    // Deep folded brushed steel hood.
    B.box(0, 2.462, -0.18, 0.482, 0.84, 0.368, steel, L.brushed)
    soft(B, 0, 1.857, -0.021, 1.264, 0.169, 0.629, 0.03, steel, L.brushed)
    soft(B, 0, 1.968, -0.093, 1.106, 0.111, 0.491, 0.018, 0x6c746f, L.brushed)
    soft(B, 0, 2.066, -0.121, 0.826, 0.109, 0.437, 0.016, steel, L.brushed)
    B.box(0, 1.854, 0.302, 1.061, 0.027, 0.009, iron, L.iron)
    for (let k = 0; k < 5; k++)
      disc(B, 0.266 + 0.032 * k, 1.854, 0.31, 0.01, k === 4 ? cream : steel, k === 4 ? L.led : L.nickel, 10)
    B.box(0, 1.765, 0.154, 0.733, 0.023, 0.078, white, L.light)
    for (let j = 0; j < 7; j++) B.box(0, 1.767, -0.28 + j * 0.049, 0.973, 0.012, 0.028, ink, L.rib)
  })
}

function cabinetry(B) {
  // Cut the counter round the sink. Continue the vein across all
  // four pieces in room space, including the bevel at the front edge.
  const c = 0xe0d3bb,
    z = -10.966,
    x = -3.207,
    w = 3.166
  B.box(x, 1.42, -11.316, w, 2.544, 0.109, 0xb6c4b1, L.zellige)
  B.box(x, 0.071, z, w - 0.123, 0.121, 0.558, ebony, L.grain)
  worktop(B, x, 0.923, z, w, 0.732, 0.058, kitchenTap, c, L.marble)
  B.box(x, 0.913, z + 0.366, w, 0.009, 0.007, 0xeee5cb, L.marble)
  B.box(x, 0.873, z + 0.349, w, 0.015, 0.017, brass, M.brass)
  tap(B, kitchenTap)
  for (let [a, j] of [
    [-4.187, 1.178],
    [-3.387, 0.232],
    [-1.866, 0.471],
  ]) {
    B.box(a, 0.433, z, j, 0.653, 0.588, walnut, L.grain)
    B.box(a, 0.805, z + 0.276, j, 0.115, 0.036, walnut, L.grain)
  }
  for (let [u, q] of [
    [-4.488, 0.585],
    [-3.892, 0.585],
    [-3.427, 0.321],
  ]) {
    panel(B, u, 0.489, -10.646, q, 0.739, teal, L.panel)
    pull(B, u, 0.75, -10.635, q * 0.561)
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.239 + 0.249 * i
    panel(B, -1.889, y, -10.651, 0.487, 0.237, teal, L.panel, 0.034)
    pull(B, -1.889, y, -10.633, 0.267)
  }
  for (let [x, w, n] of [
    [-4.087, 1.434, 3],
    [-1.867, 0.471, 1],
  ]) {
    B.box(x, 2.27, -11.092, w, 1.233, 0.408, walnut, L.grain)
    for (let j = 0; j < n; j++) {
      let u = x + w * ((j + 0.5) / n - 0.5)
      panel(B, u, 2.262, -10.872, w / n - 0.009, 1.207, teal, L.panel)
      pull(B, u + (w * 0.29) / n, 1.809, -10.861, 0.189, true)
    }
    B.box(x, 1.634, -11.089, w, 0.046, 0.413, chestnut, L.grain)
    B.box(x, 1.601, -10.951, w - 0.074, 0.018, 0.034, white, L.light)
  }
  // Magnetic rail with ladles and pans, ceramic switch plates.
  bead(B, [-4.724, 1.417, -11.233], [-3.495, 1.417, -11.233], 0.012, brass, M.brass)
  for (let x of [-4.573, -4.496, -4.409, -3.599]) {
    const v = -11.199
    pipe(
      B,
      [
        [x, 1.378, v - 0.052],
        [x, 1.431, v - 0.045],
        [x, 1.432, v - 0.021],
        [x, 1.376, v],
        [x, 1.161, v],
      ],
      0.009,
      steel,
      M.steel,
      8,
    )
    oval(
      B,
      x,
      1.149,
      v,
      0.033,
      0.065,
      0.015,
      x === -4.496 ? walnut : copper,
      x === -4.496 ? L.oak : L.copper,
    )
  }
}

function bar(B) {
  const { x, z, y } = island
  pivot(B, x, 0, z, 0, () => {
    B.box(0, 0.073, -0.123, 2.753, 0.146, 0.547, 0x543425, L.grain)
    B.box(0, 0.524, -0.118, 2.863, 0.824, 0.622, teal, L.panel)
    for (let n = 0; n < 42; n++)
      B.box((n - 20.5) * 0.0674, 0.513, 0.198, 0.028, 0.787, 0.033, chestnut, L.oak)
    for (let k = 0; k < 6; k++) {
      let c = (k - 2.5) * 0.471
      pivot(B, c, 0.519, -0.426, PI, () => {
        panel(B, 0, 0, 0, 0.46, 0.799, walnut, L.oak)
        pull(B, 0, 0.314, 0.019, 0.274)
      })
    }
    for (let s of either) {
      B.box(s * 1.429, 0.517, -0.119, 0.047, 0.807, 0.657, chestnut, L.oak)
      B.box(s * 1.448, 0.481, -0.119, 0.019, 0.719, 0.542, teal, L.panel)
      for (let j = 0; j < 9; j++)
        B.box(s * 1.464, 0.481, j * 0.051 - 0.32, 0.007, 0.719, 0.019, walnut, L.grain)
    }
    B.box(0, 0.914, -0.027, 2.969, 0.067, 0.864, brass, M.brass)
    bevel(B, 0, 0.952, 0, 3.014, 0.052, 0.958, 0.016, 0xe2d4b8, L.marble)
    bead(B, [-1.327, 0.229, 0.327], [1.327, 0.229, 0.327], 0.019, gold, M.brass, 10)
    for (let n of [-1.245, 0.012, 1.245])
      bead(B, [n, 0.237, 0.327], [n, 0.238, 0.181], 0.013, brass, M.brass)
  })
  for (let a of [-4.432, -3.351]) {
    const v = -7.647
    for (let i = 0; i < 4; i++) {
      const q = (i + 0.5) * PI * 0.5,
        s = sin(q),
        c = cos(q)
      const u = a + 0.241 * s,
        t = v + 0.241 * c
      B.beam([u, 0.034, t], [a + 0.152 * s, 0.711, v + 0.152 * c], 0.039, walnut, L.oak)
      B.tube(u, 0.001, t, 0.027, 0.038, bronze, M.brass, 8)
    }
    pipe(
      B,
      Array.from({ length: 27 }, (_, i) => [
        a + 0.213 * sin((i * tau) / 26),
        0.261,
        v + 0.213 * cos((i * tau) / 26),
      ]),
      0.011,
      brass,
      M.brass,
    )
    turned(
      B,
      a,
      0.661,
      v,
      [
        [0.179, 0],
        [0.237, 0.018],
        [0.254, 0.03],
        [0.254, 0.044],
        [0.23, 0.056],
      ],
      walnut,
      L.oak,
      24,
    )
    turned(
      B,
      a,
      0.702,
      v,
      [
        [0.219, 0.008],
        [0.234, 0.016],
        [0.234, 0.047],
        [0.216, 0.06],
        [0.121, 0.069],
        [0.001, 0.071],
      ],
      0xa06242,
      L.leather,
      27,
    )
  }
}
export function kitchen(B) {
  refrigeration(B)
  cabinetry(B)
  oven(B)
  bar(B)
}
