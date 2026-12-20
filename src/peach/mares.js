import { chisel, curl, cords } from './carving.js'
import { inc, along, ink as C, finish as M } from './iron.js'
const { sin, cos, PI } = Math
const coat = M.tint,
  pelt = 0xfdf6eb,
  mane = 0x723c28,
  hair = 0x48231b,
  leather = 0x683022,
  dark = 0x341e1e,
  g = M.brass,
  a = C.brass,
  G = C.gold,
  b = C.ocean,
  r = C.red,
  L = M.leather
export const horsecolours = [
  0xf6e9cc, 0x96522f, 0xb4a599, 0xe7ceaa, 0x35302f, 0xad7553, 0xd39851, 0x624334, 0xffefd3, 0xc9ced4,
  0x904026,
]
// Deliberate variations in the lower limbs give the near and far
// pairs of legs a different silhouette, at every level of detail.
function body(F) {
  const high = F.joinery,
    mid = F.relief,
    n = high ? 14 : mid ? 9 : 6,
    step = high ? 2 : 1
  const rump = [
    [-0.676, 0.866, 0.008, 0.005],
    [-0.652, 0.876, 0.124, 0.103],
    [-0.561, 0.862, 0.226, 0.187],
    [-0.452, 0.843, 0.257, 0.216],
    [-0.326, 0.829, 0.256, 0.207],
    [-0.176, 0.794, 0.242, 0.222],
    [0.013, 0.79, 0.237, 0.232],
    [0.167, 0.795, 0.253, 0.219],
    [0.304, 0.828, 0.269, 0.202],
    [0.416, 0.846, 0.209, 0.166],
    [0.484, 0.856, 0.12, 0.091],
    [0.502, 0.856, 0.003, 0.004],
  ]
  const neck = [
    [0.149, 0.786, 0.149, 0.128, 0.741],
    [0.248, 0.884, 0.239, 0.171, 0.927],
    [0.312, 1.009, 0.206, 0.169, 1.14],
    [0.368, 1.179, 0.179, 0.142, 1.147],
    [0.44, 1.341, 0.151, 0.119, 1.021],
    [0.516, 1.449, 0.13, 0.099, 0.652],
    [0.588, 1.492, 0.092, 0.096, 0.372],
    [0.642, 1.509, 0.046, 0.068, 0.112],
    [0.691, 1.495, 0.019, 0.033, -0.104],
  ]
  const head = [
    [0.54, 1.444, 0.031, 0.059, -0.396],
    [0.585, 1.424, 0.142, 0.109, -0.639],
    [0.674, 1.401, 0.172, 0.133, -0.673],
    [0.724, 1.366, 0.161, 0.124, -0.791],
    [0.768, 1.313, 0.121, 0.097, -0.816],
    [0.815, 1.264, 0.098, 0.089, -0.907],
    [0.854, 1.202, 0.087, 0.092, -0.883],
    [0.885, 1.164, 0.09, 0.085, -0.961],
    [0.916, 1.122, 0.064, 0.067, -0.992],
    [0.93, 1.104, 0.007, 0.021, -0.957],
  ]
  const trim = (arr) => (mid ? arr : arr.filter((_, i) => !i || i === arr.length - 1 || i % 2))
  const form = (arr) => chisel(F, trim(arr), pelt, coat, n, step)
  form(rump)
  form(neck)
  form(head)
  for (let side of [-1, 1]) {
    const z = 0.0607 * side
    chisel(
      F,
      [
        [0.574, 1.531, 0.054, 0.038, 1.673, z],
        [0.565, 1.593, 0.046, 0.039, 1.802, z * 1.13],
        [0.553, 1.667, 0.026, 0.023, 1.767, z * 1.28],
        [0.561, 1.724, 0.002, 0.002, 1.398, z * 1.43],
      ],
      pelt,
      coat,
      mid ? 8 : 5,
      step,
    )
    if (high) {
      chisel(
        F,
        [
          [0.608, 1.574, 0.009, 0.015, 1.862, z * 1.08],
          [0.608, 1.612, 0.01, 0.026, 1.825, z * 1.165],
          [0.588, 1.664, 0.007, 0.019, 1.947, z * 1.27],
          [0.565, 1.711, 0.001, 0.001, 1.717, z * 1.414],
        ],
        0xb97656,
        0,
        7,
        1,
      )
    }
  }
  if (!mid) return
  // Face and tackle. The eye is inset in a dark timber lid with a
  // clear, offset specular pupil. The bit goes through the cheek ring.
  for (let side of [-1, 1]) {
    const ball = (q, x, y, z, c, m = 0, n = 10, theta = 0) =>
      F.ellipsoid(q, x, y, z, c, m, n, n > 8 ? 6 : 4, -PI * 0.5, PI * 0.5, theta)
    const eye = [0.742, 1.439, 0.1162 * side]
    ball(eye, 0.032, 0.019, 0.013, C.black, 0, high ? 11 : 7, 0.247)
    const nostril = [0.928, 1.181, 0.0602 * side]
    ball(nostril, 0.025, 0.021, 0.015, dark, 0, high ? 9 : 6, -0.934)
    const cheek = [0.717, 1.357, side * 0.128]
    const bit = [0.854, 1.153, side * 0.092]
    if (high) {
      ball(inc(eye, 0.006, 0.002, side * 0.009), 0.013, 0.013, 0.008, 0x171314, 2)
      ball(inc(eye, 0.011, 0.009, side * 0.014), 0.005, 0.006, 0.005, C.ivory, 0, 7)
      curl(
        F,
        [
          inc(eye, -0.051, 0.009, -0.004 * side),
          inc(eye, -0.018, 0.028, 0.006 * side),
          inc(eye, 0.014, 0.032, 0.002 * side),
          inc(eye, 0.047, 0.017, -0.02 * side),
        ],
        0.009,
        mane,
        0,
        6,
        2,
        0.43,
      )
      curl(
        F,
        [
          inc(nostril, -0.014, 0.018, 0.006 * side),
          inc(nostril, 0.013, 0.013, 0.007 * side),
          inc(nostril, 0.02, -0.006, 0.001 * side),
          inc(nostril, 0.009, -0.024, -0.001 * side),
        ],
        0.007,
        0x9d5339,
        0,
        6,
        2,
        0.3,
      )
      curl(
        F,
        [
          [0.821, 1.136, 0.071 * side],
          [0.848, 1.112, 0.071 * side],
          [0.893, 1.083, 0.042 * side],
          [0.932, 1.064, 0.002 * side],
        ],
        0.006,
        dark,
        0,
        6,
        2,
        1,
      )
      const brow = [0.651, 1.556, 0.072 * side]
      cords(
        F,
        [[0.531, 1.461, 0.113 * side], brow, [0.716, 1.52, 0.069 * side], [0.733, 1.51, 0]],
        0.018,
        r,
        L,
        6,
      )
      cords(
        F,
        [
          [0.559, 1.49, 0.121 * side],
          [0.645, 1.444, 0.141 * side],
          cheek,
          [0.771, 1.269, 0.122 * side],
          bit,
        ],
        0.014,
        dark,
        L,
      )
      for (let q of [brow, cheek, bit]) ball(q, 0.027, 0.027, 0.019, a, g, 8)
      F.rim(inc(bit, 0, 0, 0.016 * side), 0.044, 0.008, G, g, 16, 5)
      cords(
        F,
        [
          [0.844, 1.177, 0.093 * side],
          [0.885, 1.216, 0.089 * side],
          [0.914, 1.244, 0.05 * side],
          [0.92, 1.246, 0],
        ],
        0.022,
        leather,
        L,
      )
      cords(
        F,
        [
          [0.843, 1.193, 0.099 * side],
          [0.891, 1.232, 0.083 * side],
          [0.922, 1.254, 0.049 * side],
          [0.925, 1.254, 0],
        ],
        0.008,
        G,
        g,
      )
    } else {
      F.beam([0.648, 1.479, 0.131 * side], bit, 0.025, leather, L)
      F.beam([0.839, 1.174, 0.096 * side], [0.926, 1.252, 0], 0.032, r, L)
    }
    const rein = [
      inc(bit, -0.043, -0.012, 0.017 * side),
      [0.662, 1.138, 0.137 * side],
      [0.53, 1.173, 0.167 * side],
      [0.381, 1.218, 0.172 * side],
      [0.233, 1.279, 0.136 * side],
      [0.158, 1.287, 0.073 * side],
      [0.091, 1.196, 0.041 * side],
    ]
    curl(F, rein, 0.0113, dark, L, high ? 7 : 4, high ? 2 : 1, 1)
    if (high)
      for (let k of [1, 4]) {
        const p = rein[k],
          q = along(rein[k], rein[k + 1], 0.184)
        F.rod(p, q, 0.0149, G, g, 8, false)
      }
  }
}
function hairpiece(F) {
  const high = F.joinery,
    mid = F.relief
  const locks = [
    [-0.621, 0.985, 0.007, 0.68],
    [-0.754, 0.987, 0.021],
    [-0.888, 0.859, 0.043],
    [-0.939, 0.699, 0.091, 1.17],
    [-1.056, 0.531, 0.129, 0.881],
    [-1.111, 0.512, 0.128, 0.571],
    [-1.145, 0.563, 0.089],
  ]
  curl(F, locks, 0.082, mane, 0, mid ? 9 : 5, high ? 3 : 1)
  const ridge = [
    [0.608, 1.548, 0, 0.59],
    [0.479, 1.526, 0.019],
    [0.381, 1.43, 0.024],
    [0.266, 1.239, 0.038],
    [0.176, 1.101, 0.051],
    [0.192, 1.045, 0.048],
  ]
  curl(F, ridge, 0.105, hair, 0, mid ? 10 : 5, high ? 3 : 1)
  if (!mid) return
  for (let side of [-1, 1]) {
    for (let j = 0; j < (high ? 6 : 3); j++) {
      const k = (j + 0.5) / (high ? 6 : 3)
      const u = 0.447 - 0.267 * k,
        v = 1.587 - 0.426 * k
      const y = (0.061 + 0.08 * k) * side
      const hook = 0.026 * sin(6.179 * k)
      const locks = [
        [u + 0.099, v - 0.039, y * 0.523, 0.6],
        [u, v + 0.024, y * 0.922, 0.88],
        [u - 0.066, v - 0.023, y],
        [u - 0.121 + hook, v - 0.136, y * 1.026, 0.79],
        [u - 0.149, v - 0.121, y * 0.997, 0.437],
        [u - 0.153, v - 0.102, y * 0.951],
      ]
      curl(F, locks, high ? 0.041 : 0.066, j % 2 ? mane : hair, 0, high ? 6 : 4, high ? 2 : 1, 0.146)
      if (high && j % 2 === 0)
        curl(
          F,
          locks.map((q) => inc(q, 0, 0.006, 0.034 * side)),
          0.006,
          0xc18a4a,
          g,
          5,
          2,
        )
    }
    if (high)
      for (let i = 0; i < 4; i++) {
        const lock = locks.map(([x, y, z, r = 1], k) => [
          x + 0.062 * cos(8.1 * i + 1.14 * k),
          y + 0.041 * cos(1.631 * k + i * 3.712),
          z + 0.069 * side,
          r,
        ])
        curl(F, lock, 0.028, i % 2 ? 0x8f5833 : hair, 0, 6, 3, 0.164)
      }
  }
  if (high) {
    // A crimson and turquoise plume arched over a brass ferrule.
    F.rod([0.658, 1.533, 0.021], [0.627, 1.657, 0.016], 0.038, C.gold, g, 10, true, 0.017)
    for (let i = 0; i < 5; i++) {
      let x = 0.271 + i * 0.051,
        y = 1.793 + 0.081 * sin(i * 0.926),
        z = (i - 2) * 0.046
      curl(
        F,
        [
          [0.627, 1.642, 0.016, 0.47],
          [0.573, 1.738, z * 0.286],
          [0.474, 1.822, z * 0.531, 1.271],
          [x, y, z, 1.219],
          [x - 0.061, y - 0.098, z],
        ],
        0.032,
        [C.red, C.honey, C.spruce, C.fire, C.red][i],
        M.velvet,
        7,
        3,
      )
    }
  }
}
function limbs(F) {
  const n = F.joinery ? 10 : F.relief ? 7 : 5,
    stage = F.joinery ? 2 : 1
  for (let k = 0; k < 4; k++) {
    const side = k % 2 ? 1 : -1
    const z = 0.138 * side
    const shin = [
      // The near foreleg is folded, the opposite leg reaching.
      [
        [0.269, 0.872, 0.141],
        [0.36, 0.697, 0.092],
        [0.577, 0.589, 0.069],
        [0.712, 0.577, 0.06],
        [0.748, 0.53, 0.064],
        [0.72, 0.468, 0.044],
        [0.61, 0.369, 0.035],
        [0.527, 0.308, 0.043],
        [0.493, 0.244, 0.033],
      ],
      [
        [0.316, 0.917, 0.133],
        [0.383, 0.732, 0.098],
        [0.521, 0.599, 0.061],
        [0.681, 0.513, 0.05],
        [0.737, 0.456, 0.059],
        [0.816, 0.371, 0.042],
        [0.903, 0.224, 0.033],
        [0.93, 0.176, 0.047],
        [0.942, 0.103, 0.036],
      ],
      [
        [-0.523, 0.954, 0.166],
        [-0.446, 0.71, 0.143],
        [-0.399, 0.601, 0.108],
        [-0.551, 0.53, 0.086],
        [-0.684, 0.448, 0.061],
        [-0.777, 0.394, 0.057],
        [-0.791, 0.289, 0.039],
        [-0.847, 0.171, 0.048],
        [-0.851, 0.086, 0.034],
      ],
      [
        [-0.487, 0.897, 0.151],
        [-0.417, 0.68, 0.128],
        [-0.379, 0.626, 0.084],
        [-0.461, 0.528, 0.067],
        [-0.596, 0.453, 0.068],
        [-0.581, 0.406, 0.054],
        [-0.428, 0.311, 0.041],
        [-0.373, 0.262, 0.046],
        [-0.348, 0.186, 0.036],
      ],
    ][k]
    const angles = [
      [-1.29, -0.947, -0.32, -0.497, -1.46, -2.18, -2.37, -2.14, -1.98],
      [-1.286, -0.932, -0.571, -0.59, -0.85, -0.971, -1.14, -1.354, -1.436],
      [-1.391, -1.313, -1.778, -2.296, -2.515, -2.23, -1.84, -1.79, -1.709],
      [-1.327, -1.487, -1.811, -2.223, -2.416, -1.21, -0.683, -0.95, -1.373],
    ][k]
    const profile = shin.map(([x, y, r], i) => [
      x,
      y,
      r,
      r * (i <= 2 ? 0.784 : 0.917),
      angles[i],
      z * (i === 0 ? 0.831 : 1),
    ])
    chisel(F, profile, pelt, coat, n, stage)
    const end = shin[8]
    const [x, y] = end
    const angle = angles[8]
    const toeX = k === 0 ? -0.046 : 0.021
    const hoof = [
      [x, y + 0.039, 0.041, 0.041, angle, z],
      [x, y, 0.049, 0.046, angle, z],
      [x + toeX * 0.72, y - 0.046, 0.069, 0.058, angle, z],
      [x + toeX, y - 0.071, 0.078, 0.063, -1.571, z],
      [x + toeX, y - 0.078, 0.066, 0.054, -1.571, z],
      [x + toeX, y - 0.078, 0.001, 0.002, -1.571, z],
    ]
    chisel(F, hoof, C.black, M.rubber, n, 1)
    if (F.relief) {
      const [a, b] = shin[7],
        u = [a, b, z],
        v = [x, y + 0.028, z]
      F.rod(along(u, v, 0.398), v, 0.052, C.gold, g, n, false, 0.046)
      if (F.joinery)
        chisel(
          F,
          [hoof[3], hoof[4]].map(([x, y, r, w, ...rest]) => [x, y, r + 0.004, w + 0.004, ...rest]),
          C.nickel,
          M.steel,
          n,
          1,
        )
      const [i, j] = shin[4]
      F.ellipsoid([i, j, z + 0.053 * side], 0.048, 0.044, 0.013, r, 0, 9, 4)
      if (F.joinery) F.ellipsoid([i, j, z + 0.066 * side], 0.029, 0.028, 0.013, G, g, 8, 4)
    }
  }
}
function saddle(F) {
  const fine = F.joinery,
    mid = F.relief
  // A deep cantle and a rolled front support the passenger. Keep the
  // rear pole and the projecting brass pommel outside the saddle.
  F.ellipsoid([-0.134, 1.049, 0], 0.332, 0.099, 0.236, b, M.velvet, mid ? 14 : 7, mid ? 6 : 4)
  F.ellipsoid([-0.132, 1.082, 0], 0.267, 0.093, 0.188, leather, L, mid ? 16 : 8, 6)
  F.ellipsoid([-0.362, 1.121, 0], 0.068, 0.115, 0.221, dark, L, mid ? 14 : 7, 5, -PI * 0.5, PI * 0.5, 0.338)
  F.ellipsoid(
    [0.098, 1.12, 0],
    0.078,
    0.106,
    0.164,
    leather,
    L,
    mid ? 14 : 7,
    5,
    -PI * 0.5,
    PI * 0.5,
    -0.247,
  )
  if (mid) {
    F.rod([0.129, 1.169, 0], [0.134, 1.263, 0], 0.018, a, g, 9, true, 0.027)
    F.ellipsoid([0.134, 1.266, 0], 0.037, 0.021, 0.044, G, g, 9, 5)
  }
  for (let side of [-1, 1]) {
    const z = 0.216 * side
    const ll = [-0.43, 0.772, z * 1.084],
      rr = [0.088, 0.758, z * 1.141]
    const ul = [-0.44, 1.032, z * 0.872],
      ur = [0.119, 1.043, z * 0.884]
    const dl = [-0.373, 0.617, z * 1.019],
      dr = [-0.029, 0.637, z * 1.048]
    F.quad(ul, ur, rr, ll, b, M.velvet, 0.546, 0.273)
    F.quad(ll, rr, dr, dl, b, M.velvet, 0.52, 0.137)
    if (!mid) continue
    const trim = [ul, ll, dl, dr, rr, ur]
    cords(F, trim, 0.017, G, g, 5)
    const saddle = [
      [-0.237, 1.113, z * 0.88],
      [-0.215, 0.939, z * 1.152],
      [-0.112, 0.71, z * 1.213],
      [-0.079, 0.619, z * 1.188],
    ]
    cords(F, saddle, 0.022, dark, L, 6)
    const spur = [-0.076, 0.534, z * 1.18]
    F.rim(spur, 0.085, 0.012, G, g, 12, fine ? 6 : 4)
    F.box(-0.076, 0.458, z * 1.18, 0.123, 0.018, 0.069, a, g)
    const trim2 = [
      [0.103, 1.139, z * 0.566],
      [0.237, 1.013, z * 0.842],
      [0.392, 0.823, z * 0.976],
      [0.465, 0.772, z * 0.562],
      [0.487, 0.764, 0],
    ]
    cords(F, trim2, 0.033, r, L, 6)
    if (fine) {
      cords(
        F,
        trim2.map((q) => inc(q, 0.024, 0.021, 0.009 * side)),
        0.0075,
        G,
        g,
        6,
      )
      for (let i of [0, 1, 2, 3]) {
        const u = inc(trim2[i], 0.026, 0.017, 0.014 * side)
        F.ellipsoid(u, 0.027, 0.025, 0.024, G, g, 7, 5)
      }
      for (let u of [
        [-0.34, 0.863, z * 1.107],
        [-0.029, 0.869, z * 1.194],
      ]) {
        F.ellipsoid(u, 0.051, 0.057, 0.014, C.gold, g, 7, 5)
        F.ellipsoid(inc(u, 0, 0, 0.012 * side), 0.035, 0.036, 0.011, r, M.cloud, 7, 5)
      }
      for (let i = 0; i <= 6; i++) {
        const q = along(dl, dr, i / 6)
        F.rod(q, inc(q, 0, -0.057, side * 0.014), 0.014, i % 2 ? r : G, i % 2 ? 0 : g, 5, false, 0.006)
      }
      const brow = [
        [-0.499, 1.048, z * 0.651],
        [-0.532, 0.969, z * 0.931],
        [-0.626, 0.819, z * 0.94],
        [-0.601, 0.72, z * 0.896],
      ]
      cords(F, brow, 0.025, r, L)
      F.ellipsoid(inc(brow[1], 0, 0, side * 0.019), 0.043, 0.043, 0.023, G, g, 9, 5)
    }
  }
}
export function mare(F) {
  body(F)
  limbs(F)
  hairpiece(F)
  saddle(F)
}
