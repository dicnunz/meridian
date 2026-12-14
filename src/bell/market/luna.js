import { counters, hallPt, seedling } from './address.js'
import { C, M, PI, tau, circle, flash, jewel, plate, disc, stud, arc, spline, globeLamp } from '../iron.js'
import { framePrint } from '../wayfinding.js'
import { patch, pipe, pathOf, turned, pivot, bevel } from '../../craft.js'
import {
  bill,
  price,
  grip,
  panel,
  warmLight,
  papers,
  chime,
  hinge,
  moulding,
  pastryBag,
} from './fixture.js'
import { print } from '../press.js'
import { pastryCase } from './oven.js'
import { coffee } from './sitting.js'

const wine = 0x70232a,
  oxblood = 0x531d26,
  red = 0x9d3035,
  claret = 0x872c2e,
  cacao = 0x43271d,
  walnut = 0x784225,
  rice = 0xe9bc93,
  plum = 0x341827
function front(B, T, D, G) {
  // Tile fascia with brass crash bars and marbled serving sill.
  B.block(0, 0.531, 1.586, 7.73, 1.07, 1.374)
  B.box(0, 0.086, 1.574, 7.661, 0.172, 1.214, cacao, M.iron)
  B.box(0, 0.184, 1.588, 7.729, 0.047, 1.222, C.copper, M.brass)
  B.box(0, 0.478, 1.583, 7.598, 0.566, 1.107, oxblood, M.wood)
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 0.82
    panel(B, x, 0.472, 2.122, 0.808, 0.517, wine, claret)
    for (let k = 0; k < 4; k++) D.box(x + (k - 1.5) * 0.142, 0.461, 2.169, 0.093, 0.301, 0.064, red, M.wood)
  }
  B.box(0, 0.731, 1.61, 7.739, 0.085, 1.211, C.warm, M.lime)
  B.box(0, 0.697, 2.22, 7.773, 0.024, 0.044, C.bright, M.brass)
  // Two curved cases meet at a single polished upright.
  let x = -1.951,
    w = 3.301
  B.box(x, 0.776, 1.733, w, 0.037, 0.961, C.brown, M.wood)
  B.box(x, 1.054, 1.612, w, 0.033, 0.609, C.warm, M.lime)
  B.box(x, 1.041, 1.963, w, 0.027, 0.117, C.brass, M.brass)
  B.box(x, 1.347, 1.371, w + 0.068, 0.071, 0.447, C.iron, M.iron)
  B.box(x, 1.301, 1.527, w - 0.127, 0.021, 0.103, C.lamp, M.lamp)
  B.box(x, 1.017, 1.843, w - 0.134, 0.022, 0.042, C.lamp, M.lamp)
  B.box(x, 1.206, 1.181, w, 0.247, 0.043, walnut, M.wood)
  for (let k of [-1, 0, 1]) {
    let u = x + k * w * 0.498
    B.box(u, 1.054, 1.197, 0.041, 0.546, 0.041, C.copper, M.brass)
    B.box(u, 1.079, 1.611, 0.031, 0.037, 0.812, C.brass, M.brass)
    B.box(u, 0.849, 2.164, 0.041, 0.19, 0.048, C.brass, M.brass)
    pivot(B, u, 0.893, 1.656, PI * 0.5, () => {
      arc(B, 0, 0, 0, 0.514, 0.468, 0.033, 0.036, -PI * 0.5, 0.001, C.brass, M.brass, 10)
    })
    if (k) {
      G.quad(
        [u, 0.798, 1.186],
        [u, 0.799, 2.127],
        [u, 0.94, 2.124],
        [u, 0.951, 1.19],
        C.sky,
        M.pane,
        0.94,
        0.19,
      )
      G.quad(
        [u, 0.947, 1.177],
        [u, 0.947, 1.651],
        [u, 1.343, 1.655],
        [u, 1.351, 1.173],
        C.sky,
        M.pane,
        0.49,
        0.39,
      )
      for (let j = 0; j < 7; j++) {
        const uv = (b) => [u, 0.927 + 0.412 * Math.cos(b), 1.652 + 0.481 * Math.sin(b)]
        G.quad(
          [u, 0.936, 1.661],
          uv((j * PI) / 14),
          uv(((j + 1) * PI) / 14),
          [u, 0.936, 1.661],
          C.sky,
          M.pane,
          0.431,
          0.44,
        )
      }
    }
  }
  patch(
    G,
    1,
    8,
    (s, t) => {
      const a = t * PI * 0.5,
        c = Math.cos(a),
        h = Math.sin(a)
      return [[x + (s - 0.5) * w, 0.897 + 0.475 * h, 1.66 + 0.517 * c], [0, h, c], s * w, t * 0.786]
    },
    C.sky,
    M.pane,
  )
  plate(G, x, 0.839, 2.174, w, 0.124, C.sky, M.pane)
  // Matching refrigeration cabinet under the cream counter.
  B.box(1.818, 0.868, 1.563, 3.871, 0.221, 1.063, walnut, M.wood)
  B.box(1.818, 0.976, 1.587, 3.989, 0.082, 1.288, C.warm, M.lime)
  B.box(1.819, 0.938, 2.217, 4.031, 0.03, 0.071, C.brass, M.brass)
  for (let i = 0; i < 5; i++) {
    let u = 0.29 + i * 0.754
    B.box(u, 0.86, 2.111, 0.707, 0.124, 0.041, claret, M.wood)
    grip(T, u, 0.847, 2.122, 0.137, C.brass)
  }
  B.box(0.04, 0.946, 1.593, 0.066, 0.33, 1.211, C.brass, M.brass)
  T.box(-0.209, 1.041, 1.736, 0.142, 0.622, 0.954, walnut, M.wood)
  for (let i = 0; i < 4; i++)
    pastryBag(
      T,
      0.24 + i * 0.201,
      1.018,
      1.483 + 0.061 * Math.sin(i * 3.41),
      0.286 + Math.sin(i * 2.416) * 0.049,
    )
  price(T, 0.596, 1.029, 1.899, 'special', 0.336, 0.313)
  chime(T, 1.341, 1.022, 1.947)
  pivot(T, 1.742, 1.02, 1.77, 0.12, () => papers(T, 0, 0, 0, 'menu', 0.253, 0.315, 0.019))
  pivot(T, 3.281, 1.019, 1.544, -0.191, () => coffee(T, 0, 0, 0, 1.091))
  // Two steel service bins and a tamp mat.
  for (let x of [1.136, 1.701]) T.box(x, 1.027, 1.167, 0.396, 0.019, 0.291, C.night, M.rubber)
  for (let x of [-3.739, 3.739]) B.box(x, 0.907, 1.547, 0.181, 0.361, 1.263, C.iron, M.iron)
  for (let s of [-1, 1])
    pivot(B, 0, 0, 0, s === 1 ? 0 : PI, () => {
      B.box(0, 0.245, s * 1.624 + 0.602, 7.608, 0.043, 0.046, C.brass, M.brass)
    })
}
function press(B, T, D) {
  // Copper-clad boiler above a drained stone tray. Three individual
  // group heads have a dark handle and a short, offset spout.
  B.box(0, 0.064, 0.02, 1.243, 0.128, 0.624, C.steel, M.steel)
  B.box(0, 0.113, 0.147, 1.162, 0.052, 0.414, C.night, M.iron)
  for (let j = 0; j < 24; j++)
    T.box((j - 11.5) * 0.047, 0.146, 0.162, 0.017, 0.014, 0.341, C.steel, M.steel)
  B.box(0, 0.368, -0.144, 1.109, 0.481, 0.239, red, M.iron)
  for (let x of [-0.554, 0.554]) {
    B.box(x, 0.351, -0.069, 0.107, 0.534, 0.401, C.copper, M.copper)
    B.box(x, 0.38, 0.113, 0.066, 0.39, 0.11, C.brass, M.brass)
    T.tube(x, 0.137, 0.016, 0.056, 0.016, C.brass, M.brass, 8)
  }
  bevel(B, 0, 0.526, -0.038, 1.236, 0.319, 0.49, 0.067, 0xa35b38, M.copper, { coarse: true })
  T.box(0, 0.432, 0.205, 1.086, 0.043, 0.064, C.bright, M.brass)
  T.box(0, 0.684, -0.033, 1.172, 0.021, 0.447, C.steel, M.steel)
  for (let x of [-0.304, 0, 0.304]) {
    turned(
      T,
      x,
      0.303,
      0.161,
      [
        [0.036, 0.0],
        [0.069, 0.013],
        [0.073, 0.051],
        [0.068, 0.064],
        [0.089, 0.067],
        [0.091, 0.103],
      ],
      C.steel,
      M.steel,
      12,
    )
    T.beam([x, 0.318, 0.186], [x + 0.079, 0.296, 0.329], 0.024, C.steel, M.steel)
    T.beam([x + 0.067, 0.304, 0.311], [x + 0.104, 0.289, 0.417], 0.041, C.black, M.rubber)
    T.box(x - 0.021, 0.278, 0.141, 0.014, 0.084, 0.014, C.steel, M.steel)
    T.box(x + 0.018, 0.278, 0.141, 0.014, 0.084, 0.014, C.steel, M.steel)
    T.box(x, 0.554, 0.209, 0.217, 0.089, 0.026, C.night, M.iron)
    for (let j of [-1, 0, 1])
      jewel(
        T,
        x + 0.069 * j,
        0.553,
        0.229,
        0.019,
        0.021,
        j === 0 ? C.lamp : C.brass,
        j === 0 ? M.bulb : M.brass,
        7,
        4,
      )
  }
  for (let x of [-0.512, 0.512]) {
    circle(T, x, 0.562, 0.223, 0.061, 0.014, 0.032, C.brass, M.brass, 13)
    disc(T, x, 0.562, 0.232, 0.058, C.cream, M.ceramic, 13)
    print(T, x, 0.562, 0.239, 0.091, 0.091, 'balance')
    spline(
      T,
      [x, 0.382, 0.146],
      [x, 0.187, 0.336],
      [x * 1.27, 0.356, 0.338],
      [x * 1.292, 0.131, 0.363],
      0.009,
      C.steel,
      M.steel,
      8,
      5,
    )
  }
  for (let z of [-0.205, 0.148]) T.box(0, 0.802, z, 1.172, 0.021, 0.022, C.brass, M.brass)
  for (let x of [-0.571, 0.571])
    for (let z of [-0.204, 0.148]) T.box(x, 0.734, z, 0.019, 0.164, 0.02, C.brass, M.brass)
  for (let j = -3; j <= 3; j++)
    for (let k of [-0.107, 0.036]) {
      let x = j * 0.141
      T.tube(x, 0.694, k, 0.062, 0.11, C.ivory, M.ceramic, 9, 0.036)
      D.tube(x, 0.804, k, 0.028, 0.006, C.warm, M.ceramic, 8)
      D.tube(x, 0.713, k, 0.061, 0.005, claret, M.paint, 9, 0.059)
    }
}
function grinder(B, T, x, y, z) {
  B.tube(x, y, z, 0.145, 0.071, C.night, M.iron, 12)
  turned(
    B,
    x,
    y,
    z,
    [
      [0.113, 0.01],
      [0.101, 0.099],
      [0.096, 0.281],
      [0.125, 0.317],
      [0.137, 0.419],
      [0.071, 0.457],
      [0.073, 0.497],
      [0.131, 0.603],
      [0.137, 0.793],
      [0.131, 0.814],
      [0.148, 0.817],
      [0.149, 0.842],
      [0.0, 0.843],
    ],
    C.rail,
    M.iron,
    12,
  )
  B.tube(x, y + 0.51, z, 0.079, 0.286, 0x513125, M.wood, 13, 0.144)
  B.tube(x, y + 0.461, z, 0.098, 0.031, C.brass, M.brass, 14)
  T.box(x, y + 0.353, z + 0.116, 0.131, 0.108, 0.148, C.copper, M.brass)
  T.tube(x, y + 0.263, z + 0.146, 0.035, 0.061, C.steel, M.steel, 12, 0.056)
  T.tube(x, y + 0.079, z + 0.139, 0.073, 0.014, C.night, M.iron, 10)
  T.tube(x, y + 0.094, z + 0.143, 0.021, 0.091, C.steel, M.steel, 9, 0.041)
}
function cabinets(B, T, D) {
  B.block(0, 1.667, -2.674, 7.857, 3.33, 1.173)
  B.box(0, 1.729, -3.164, 7.977, 3.425, 0.192, 0x874334, M.brick)
  B.box(0, 0.441, -2.632, 7.919, 0.867, 0.966, cacao, M.wood)
  B.box(0, 0.886, -2.572, 7.999, 0.107, 1.062, C.warm, M.lime)
  for (let i = 0; i < 8; i++) {
    let x = (i - 3.5) * 0.959
    panel(B, x, 0.473, -2.114, 0.938, 0.738, walnut, 0x874834)
    grip(T, x, 0.738, -2.046, 0.228, C.brass)
    for (let j of [0, 1]) hinge(T, x - 0.413, 0.277 + j * 0.373, -2.014, 0.116, 0.014)
  }
  B.box(0, 0.127, -2.102, 7.837, 0.078, 0.126, C.copper, M.brass)
  B.box(0, 0.887, -2.021, 8.086, 0.027, 0.064, C.brass, M.brass)
  framePrint(B, 0, 2.202, -2.988, 1.662, 2.063, 'menu', true, cacao, 0.065, 0.167)
  for (let x of [-0.934, 0.934, -2.817, 2.817, -3.887, 3.887]) {
    B.box(x, 2.202, -2.942, 0.09, 2.593, 0.318, walnut, M.wood)
    B.box(x, 2.204, -2.767, 0.023, 2.513, 0.044, C.brass, M.brass)
  }
  for (let x of [-3.351, 3.351]) {
    for (let j = 0; j < 5; j++) {
      let h = 1.286 + j * 0.413
      B.box(x, h, -2.849, 1.038, 0.066, 0.457, C.maple, M.wood)
      B.box(x, h, -2.617, 1.045, 0.023, 0.039, C.brass, M.brass)
      B.box(x, h - 0.047, -2.716, 0.899, 0.041, 0.062, C.lamp, M.lamp)
      for (let k = -2; k <= 2; k++) {
        let u = x + 0.177 * k
        let tint = [0xa75a38, C.cream, 0x99463f, 0xebc481, C.tide][(k + j + 2 + (x > 0 ? 1 : 4)) % 5]
        T.tube(u, h + 0.035, -2.829, 0.081, 0.277, tint, M.iron, 8)
        T.tube(u, h + 0.311, -2.829, 0.083, 0.023, C.brass, M.brass, 8)
        print(T, u, h + 0.173, -2.742, 0.093, 0.093, j === 1 ? 'seal' : 'luna')
      }
    }
  }
  for (let x of [-3.453, -3.019, 3.111]) grinder(B, T, x, 0.943, -2.359)
  for (let Q of [B, T, D]) Q.origin(...hallPt(counters.luna, -1.991, 0.942, -2.517))
  press(B, T, D)
  for (let Q of [B, T, D]) Q.origin(...counters.luna)
  framePrint(B, -1.873, 2.528, -2.998, 1.509, 0.727, 'cafe', false, claret, 0.034, 0.083)
  B.box(-1.867, 1.296, -2.761, 1.768, 0.639, 0.531, C.warm, M.tile)
  // Baker's warming oven with two grilles and an inset fan dial.
  B.box(1.889, 1.868, -2.683, 1.683, 1.833, 0.712, C.rail, M.steel)
  for (let k of [0, 1]) {
    let h = 1.432 + 0.836 * k
    B.box(1.891, h, -2.326, 1.587, 0.789, 0.084, C.night, M.iron)
    B.box(1.894, h, -2.279, 1.306, 0.521, 0.024, 0x472119, M.iron)
    moulding(B, 1.891, h, -2.247, 1.313, 0.55, C.brass, M.brass, 0.039, 0.043)
    B.box(1.888, h + 0.158, -2.238, 1.214, 0.021, 0.014, 0xff7932, M.lamp)
    for (let j = -2; j <= 2; j++)
      jewel(T, 1.888 + j * 0.229, h - 0.094, -2.219, 0.096, 0.087, 0xcb702d, 109, 9, 5)
    B.box(1.891, h - 0.16, -2.202, 1.234, 0.037, 0.063, 0x867568, M.steel)
    grip(B, 1.891, h + 0.334, -2.241, 0.683, C.steel)
    for (let k of [-1, 1])
      jewel(T, 1.89 + k * 0.734, h - 0.181, -2.241, 0.044, 0.046, C.copper, M.brass, 8, 4)
  }
  for (let i = 0; i < 5; i++) pastryBag(T, 1.232 + i * 0.311, 2.784, -2.432, 0.317)
}

function arches(B, D, G) {
  for (let k of [-1, 1]) {
    const x = k * 3.811
    for (let z of [-2.78, 1.909]) {
      B.column(x, 1.879, z, 0.159, 3.758)
      turned(
        B,
        x,
        0,
        z,
        [
          [0.182, 0.0],
          [0.184, 0.177],
          [0.139, 0.201],
          [0.139, 0.876],
          [0.116, 0.999],
          [0.091, 1.173],
          [0.092, 3.202],
          [0.142, 3.334],
          [0.213, 3.41],
          [0.211, 3.571],
        ],
        wine,
        M.iron,
        10,
      )
      for (let h of [0.23, 1.172, 3.153, 3.42])
        B.tube(x, h, z, h > 3.28 ? 0.231 : 0.138, 0.039, C.brass, M.brass, 9)
      for (let i = 0; i < 5; i++) {
        let a = k * (0.713 + (i * PI) / 7.41)
        D.box(
          x + 0.094 * Math.sin(a),
          2.154,
          z + 0.094 * Math.cos(a),
          0.016,
          1.871,
          0.016,
          C.copper,
          M.brass,
        )
      }
    }
    // Wrought corner brackets are open enough to frame the display.
    spline(
      B,
      [x, 2.046, 1.911],
      [x, 3.493, 1.911],
      [x - k * 0.689, 3.395, 1.911],
      [x - k * 1.963, 3.501, 1.911],
      0.064,
      red,
      M.iron,
      9,
      6,
    )
    for (let [s, y, r] of [
      [0.338, 3.149, 0.231],
      [0.714, 3.267, 0.086],
      [0.161, 2.782, 0.069],
    ])
      circle(D, x - k * s, y, 1.914, r, 0.021, 0.064, C.brass, M.brass, 13)
    B.box(x, 3.617, -0.37, 0.316, 0.351, 5.783, oxblood, M.iron)
    B.box(x, 3.519, -0.374, 0.342, 0.059, 5.888, C.brass, M.brass)
    pivot(B, x, 0, 0.178, k * PI * 0.5, () => {
      framePrint(B, 0, 3.497, 0.176, 1.896, 0.919, 'cafe', true, wine, 0.046, 0.081)
      for (let j of [-1, 1]) warmLight(B, j * 1.639, 3.263, 0.011, 0.246, claret)
    })
  }
  for (let z of [2.357, -0.429, -3.071]) {
    B.box(0, 3.669, z, 8.334, 0.418, 0.316, wine, M.wood)
    for (let k of [-1, 1]) B.box(0, 3.696 + k * 0.163, z, 8.459, 0.049, 0.39, C.brass, M.brass)
  }
  B.box(0, 3.931, -0.33, 8.641, 0.218, 6.009, cacao, M.wood)
  for (let i = 0; i < 13; i++) {
    let x = (i - 6) * 0.677
    B.box(x, 3.764, -0.329, 0.052, 0.147, 5.694, walnut, M.wood)
    B.box(x, 3.666, -0.322, 0.047, 0.027, 5.941, C.brass, M.brass)
  }
  // Hand-painted tile band and a projecting sign at the centre.
  for (let k of [-1, 1]) {
    B.box(k * 3.224, 3.686, 2.581, 1.793, 0.232, 0.093, 0x812130, M.tile)
    for (let j of [-1, 0, 1]) {
      let x = k * (3.223 + j * 0.547)
      D.box(x, 3.687, 2.645, 0.195, 0.194, 0.04, C.brass, M.brass)
      print(D, x, 3.687, 2.669, 0.18, 0.18, j ? 'flake' : 'luna')
    }
    for (let z of [-2.871, 1.814]) {
      for (let i = 0; i < 3; i++) {
        let x = (0.68 + i * 1.291) * k,
          h = 3.064 + 0.053 * (i % 2)
        B.tube(x, h + 0.153, z, 0.022, 0.42, C.night, M.iron, 8)
        warmLight(B, x, h, z, 0.231, claret)
      }
    }
  }
  framePrint(B, 0, 3.672, 2.658, 4.391, 1.064, 'shop', true, cacao, 0.077, 0.197)
  for (let i = -3; i <= 3; i++)
    for (let z of [-3.024, 2.583]) B.box(i * 1.052, 4.287, z, 0.046, 0.498, 0.046, C.rail, M.iron)
  for (let z of [-3.022, 2.583]) {
    B.box(0, 4.536, z, 8.427, 0.055, 0.067, C.brass, M.brass)
    B.box(0, 4.113, z, 8.427, 0.036, 0.047, C.iron, M.iron)
  }
  // The gallery sees the roof as clearly as the service counter.
  for (let x of [-4.16, 4.16]) B.box(x, 4.31, -0.204, 0.046, 0.516, 5.674, C.iron, M.iron)
  for (let k of [-1, 1]) {
    B.box(k * 2.512, 4.116, 0.342, 1.879, 0.134, 3.781, C.rail, M.iron)
    for (let i = 0; i < 13; i++)
      D.box(k * 2.512, 4.219, 0.312 + (i - 6) * 0.256, 1.757, 0.097, 0.097, C.copper, M.copper)
    B.box(k * 0.702, 4.193, -1.551, 0.893, 0.361, 1.327, C.steel, M.steel)
    B.tube(k * 0.703, 4.364, -1.551, 0.292, 0.457, C.steel, M.steel, 10)
    B.tube(k * 0.703, 4.801, -1.551, 0.331, 0.176, C.night, M.iron, 10)
  }
}
export function luna(stock, { body: B, goods: T, trim: D, panes: G }) {
  for (let Q of [B, T, D, G]) Q.origin(...counters.luna)
  front(B, T, D, G)
  cabinets(B, T, D)
  arches(B, D, G)
  pastryCase(stock, B, T)
}
