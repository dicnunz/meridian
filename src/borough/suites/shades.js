import { housePlan } from './census.js'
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
  pathOf,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  sin,
  cos,
  abs,
  min,
  max,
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
  rose,
} from './craft.js'

export const drops = [
  [1.664, 3.741, -3.877, 0.549],
  [2.647, 3.133, -4.556, 0.446],
  [2.737, 4.645, -3.431, 0.378],
]
export const islandLights = [-4.67, -3.831, -2.992]
export const bedside = [-3.49, -0.394]
export const lamps = [
  ...drops.map(([x, y, z, r]) => [x, y - 0.024, z, r * 0.49, 2.131, [1, 0.709, 0.361], 0.474]),
  ...islandLights.map((x) => [x, 2.003, -8.421, 0.117, 0.462, [1, 0.671, 0.346], 0.614]),
  ...bedside.map((x) => [x, 4.482, -10.811, 0.146, 0.48, [1, 0.573, 0.262], 0.291]),
  [-3.216, 1.648, -4.653, 0.187, 1.343, [1, 0.599, 0.248], 0.219],
  [-3.841, 2.908, -9.63, 0.143, 0.81, [1, 0.71, 0.44], 0.834, [1.12, 0, 0]],
  [-4.041, 1.586, -10.969, 0.066, 0.281, [1, 0.763, 0.491], 0.643, [0.636, 0, 0]],
  [-2.741, 1.794, -10.766, 0.052, 0.249, [1, 0.753, 0.369], 0.776, [0.319, 0, 0]],
  [2.052, 1.339, -10.886, 0.114, 0.781, [1, 0.612, 0.263], 0.513],
  [-0.467, 2.935, -6.54, 0.066, 1.324, [1, 0.462, 0.194], 0.808, [4.659, 0, 0]],
  [0, 2.761, -10.076, 0.113, 0.866, [1, 0.65, 0.349], 0.641],
  [4.895, 2.912, -9.548, 0.201, 1.034, [1, 0.631, 0.34], 0.741, [0, 0, 1.1]],
  [-5.473, 5.532, -9.605, 0.112, 0.514, [1, 0.713, 0.417], 0.82, [0, 0, 1.114]],
  [-1.921, 6.082, -11.082, 0.049, 0.432, [1, 0.587, 0.27], 0.422, [0.688, 0, 0]],
  [-1.914, 6.468, -10.854, 0.082, 1.141, [1, 0.536, 0.219], 0.494, [2.119, 0, 0]],
  [3.071, 2.585, -11.041, 0.061, 0.252, [1, 0.694, 0.413], 0.634, [0.598, 0, 0]],
  [-5.514, 5.45, -3.745, 0.051, 0.707, [1, 0.699, 0.385], 0.654, [0, 0, 1.119]],
  [4.851, 5.961, -3.78, 0.191, 1.851, [1, 0.689, 0.296], 0.669, [0, 0, 2.51]],
  [4.506, 6.421, -8.993, 0.277, 2.026, [1, 0.721, 0.464], 0.65],
  [3.633, 5.739, -2.214, 0.236, 0.533, [1, 0.631, 0.219], 0.417],
  [1.263, 6.624, -9.896, 0.191, 1.291, [1, 0.774, 0.493], 0.606],
  [1.866, 5.231, -11.041, 0.163, 0.617, [1, 0.733, 0.417], 0.172, [0.361, 0, 0]],
  ...[0, 1, 2].map((k) => [
    -5.474,
    1.133 + k * 0.521,
    -4.159,
    0.051,
    0.421,
    [1, 0.721, 0.461],
    0.786,
    [0, 0, 1.789],
  ]),
]
// Sculpted nested metal reflectors, rolled rims and a milk-glass diffuser.
function lantern(B, x, y, z, r) {
  pivot(B, x, y, z, 0, () => {
    B.tube(0, 0.17, 0, 0.006, housePlan.height - y - 0.172, ink, M.rubber, 8)
    B.tube(0, housePlan.height - y - 0.073, 0, 0.082, 0.074, bronze, M.brass)
    B.tube(0, r * 0.151, 0, 0.027, r * 0.609, gold, M.brass)
    B.tube(0, r * 0.729, 0, 0.041, 0.074, iron, L.knurl, 13)
    for (let i = 0; i < 3; i++) {
      let size = r * (1 - i * 0.22),
        high = r * (0.351 - 0.283 * i)
      const profile = [
        [0.076, 0.267],
        [0.13, 0.261],
        [0.19, 0.243],
        [0.28, 0.221],
        [0.51, 0.136],
        [0.746, 0.048],
        [0.963, -0.012],
        [1, -0.031],
        [0.996, -0.044],
        [0.948, -0.04],
        [0.722, 0.013],
        [0.476, 0.083],
        [0.301, 0.158],
        [0.163, 0.184],
        [0.09, 0.193],
      ]
      turned(
        B,
        0,
        high,
        0,
        profile.map(([u, v]) => [u * size, v * size]),
        (j, k) => (k >= 8 ? cream : i === 1 ? 0xb58553 : ivory),
        (j, k) => (k >= 8 ? L.opal : i === 1 ? L.copper : L.enamel),
        32,
      )
      pipe(
        B,
        pathOf(32, (t) => [size * sin(t * tau), high - 0.037 * size, size * cos(t * tau)]),
        0.0047,
        gold,
        M.brass,
        5,
      )
      for (let n = 0; n < 3; n++) {
        const a = (n * tau) / 3
        const u = 0.251 * size * sin(a),
          v = 0.251 * size * cos(a)
        B.tube(u, high - 0.122 * size, v, 0.004, size * 0.35, brass, M.brass, 6)
      }
    }
    jewel(B, 0, -r * 0.077, 0, 0.318 * r, 0.243 * r, white, L.light, 23, 10)
  })
}
function railLight(B, x, y, z) {
  B.tube(x, y, z, 0.138, 0.037, bronze, M.brass, 22)
  B.tube(x, y - 0.113, z, 0.109, 0.114, iron, L.iron, 21)
  B.tube(x, y - 0.126, z, 0.094, 0.019, gold, M.brass, 20)
  B.tube(x, y - 0.139, z, 0.083, 0.011, white, L.light, 20)
}
function handLamp(B, x, y, z, s = 1) {
  pivot(B, x, y, z, 0, () => {
    turned(
      B,
      0,
      0.001,
      0,
      [
        [0.119, 0],
        [0.139, 0.016],
        [0.136, 0.043],
        [0.083, 0.068],
        [0.071, 0.097],
        [0.038, 0.14],
        [0.029, 0.262],
      ],
      0x7d583f,
      L.glaze,
      20,
    )
    B.tube(0, 0.091, 0, 0.018, 0.397, brass, M.brass)
    turned(
      B,
      0,
      0.315,
      0,
      [
        [0.164, 0],
        [0.178, 0.013],
        [0.189, 0.061],
        [0.174, 0.152],
        [0.139, 0.194],
        [0.092, 0.212],
        [0.009, 0.223],
      ],
      0xffefd6,
      L.opal,
      24,
    )
    for (let i = 0; i < 6; i++) B.tube(0, 0.196 + 0.021 * i, 0, 0.041, 0.009, gold, M.brass, 13)
    B.tube(0, 0.539, 0, 0.022, 0.021, gold, M.brass)
    B.tube(s * 0.093, 0.195, 0, 0.002, 0.138, brass, M.brass, 6)
    jewel(B, s * 0.093, 0.189, 0, 0.011, 0.017, brass, M.brass)
  })
}
function floorLight(B) {
  const x = -3.347,
    z = -5.067
  turned(
    B,
    x,
    0,
    z,
    [
      [0.191, 0.002],
      [0.234, 0.013],
      [0.234, 0.05],
      [0.174, 0.061],
      [0.054, 0.071],
      [0.031, 0.172],
    ],
    0xcabda1,
    L.marble,
    24,
  )
  B.tube(x, 0.064, z, 0.02, 1.421, brass, M.brass, 12)
  B.tube(x, 0.186, z, 0.023, 0.217, teal, L.enamel)
  pipe(
    B,
    [
      [x, 1.409, z],
      [x, 1.672, z],
      [x + 0.015, 1.806, z + 0.017],
      [x + 0.04, 1.896, z + 0.058],
      [x + 0.081, 1.963, z + 0.15],
      [x + 0.094, 1.966, z + 0.243],
      [x + 0.119, 1.946, z + 0.361],
      [x + 0.131, 1.86, z + 0.414],
      [x + 0.131, 1.77, z + 0.414],
    ],
    0.018,
    brass,
    M.brass,
    11,
  )
  const cx = x + 0.131,
    cz = z + 0.414
  jewel(B, cx, 1.657, cz, 0.124, 0.133, white, L.light, 18, 9)
  patch(
    B,
    96,
    2,
    (u, v, i) => {
      const a = u * tau,
        r = 0.279 - 0.094 * v + 0.009 * (i % 2)
      return [[cx + sin(a) * r, 1.484 + 0.339 * v, cz + cos(a) * r], null, u * 1.521, v * 0.338]
    },
    0xffcf8d,
    L.opal,
  )
  for (let [y, r] of [
    [1.486, 0.281],
    [1.821, 0.191],
  ]) {
    pipe(
      B,
      pathOf(34, (t) => [cx + r * sin(t * tau), y, cz + r * cos(t * tau)]),
      0.008,
      bronze,
      M.brass,
    )
  }
}
export function shades(B) {
  for (let q of drops) lantern(B, ...q)
  for (let x of islandLights) {
    const z = -8.421
    B.tube(x, 2.094, z, 0.007, 1.017, ink, M.rubber, 8)
    B.tube(x, 3.022, z, 0.047, 0.117, gold, M.brass)
    B.tube(x, 2.183, z, 0.028, 0.113, brass, M.brass, 11)
    turned(
      B,
      x,
      2.023,
      z,
      [
        [0.211, 0.0],
        [0.211, 0.021],
        [0.193, 0.047],
        [0.138, 0.101],
        [0.113, 0.132],
        [0.076, 0.174],
        [0.032, 0.192],
      ],
      teal,
      L.panel,
      23,
    )
    B.tube(x, 2.019, z, 0.212, 0.008, gold, M.brass, 22)
    jewel(B, x, 2.039, z, 0.088, 0.074, white, L.light, 16, 7)
  }
  for (let x of bedside) handLamp(B, x, 4.034, -10.811, x > -0.7 ? 1 : -1)
  handLamp(B, 2.139, 0.809, -10.901)
  floorLight(B)
  for (let [x, y, z] of [
    [0, 2.967, -10.079],
    [4.888, 3.089, -9.524],
    [-3.936, 3.126, -9.746],
    [1.316, 6.91, -9.93],
    [3.039, 6.908, -9.815],
    [4.817, 6.894, -8.974],
  ])
    railLight(B, x, y, z)
  const y = 5.921
  for (let z of [-1.968, -4.42, -6.356]) {
    B.tube(4.801, y + 0.139, z, 0.018, 0.841, brass, M.brass, 8)
    railLight(B, 4.801, y + 0.151, z)
  }
  // Chamfered light switch and the pull for the linen curtains.
  soft(B, 1.569, 1.203, -11.356, 0.174, 0.217, 0.047, 0.014, ivory, L.glaze)
  B.box(1.569, 1.203, -11.322, 0.081, 0.117, 0.024, brass, M.brass)
  B.box(1.569, 1.204, -11.307, 0.059, 0.098, 0.023, ink, L.switch)
  for (let y of [1.12, 1.282]) disc(B, 1.569, y, -11.331, 0.009, bronze, M.brass, 8)
}
