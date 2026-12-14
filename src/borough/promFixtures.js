import { pivot, turned, bevel, pipe } from '../craft.js'
import { C, M, plate, disc, stud, spline, tau } from '../bell/iron.js'
import { print } from '../bell/press.js'
import { S } from './patina.js'

const { sin, cos, PI } = Math
const black = 0x192125,
  red = 0xc03928,
  ruby = 0x802c23,
  gilt = 0xceac61
const bolts = (b, r, h, n = 6, y = 0.013) => {
  for (let j = 0; j < n; j++)
    b.tube(sin((j * tau) / n) * r, h, cos((j * tau) / n) * r, 0.014, y, C.steel, M.steel, 6)
}
function block(b, k, x, y, z, w, h, d, r, c, m) {
  if (k === 2) bevel(b, x, y, z, w, h, d, r, c, m)
  else b.box(x, y, z, w, h, d, c, m)
}
export function bench(b, k) {
  const plank = (i) => [0x8b4c2e, 0x9c5c34, 0xbb7848, 0xaf693e, 0x96542d, 0xb66b34, 0x9b512c, 0x9a603c][i]
  if (k === 0) {
    b.box(0, 0.452, 0.051, 2.034, 0.067, 0.527, C.teak, M.wood)
    b.box(0, 0.693, -0.26, 2.033, 0.362, 0.064, C.teak, M.wood)
    for (let j of [-1, 1]) b.box(j * 0.787, 0.188, 0, 0.065, 0.455, 0.311, C.rail, M.iron)
    return
  }
  for (let i = 0; i < 5; i++) {
    const z = 0.281 - 0.111 * i,
      y = 0.431 + 0.0052 * (2 - i) ** 2
    block(b, k, 0, y, z, 2.056, 0.049, 0.098, 0.0125, plank(i), M.wood)
    if (k === 2) for (let j of [-1, 1]) b.tube(0.813 * j, y + 0.0245, z, 0.0087, 0.003, C.brass, M.brass, 7)
  }
  for (let i = 0; i < 4; i++) {
    let y = 0.538 + 0.105 * i,
      z = -0.207 - 0.026 * i
    if (k === 2) bevel(b, 0, y, z, 2.044, 0.094, 0.04, 0.0097, plank(i + 4), M.wood, { tilt: -0.229 })
    else b.box(0, y, z, 2.044, 0.094, 0.047, plank(i + 4), M.wood)
    if (k === 2) for (let j of [-1, 1]) stud(b, 0.813 * j, y, z + 0.021, 0.009)
  }
  for (let j of [-1, 1]) {
    const x = 0.813 * j
    for (let t of [-1, 1]) {
      const z = 0.234 * t
      b.box(x, -0.012, z, 0.161, 0.108, 0.133, C.iron, M.iron)
      b.beam([x, 0.034, z], [x, 0.401, z * 0.674], 0.056, C.iron, M.iron)
      if (k === 2) for (let i of [-1, 1]) b.tube(x + 0.061 * i, 0.041, z, 0.009, 0.011, C.steel, M.steel, 6)
    }
    b.box(x, 0.381, 0.054, 0.078, 0.063, 0.552, C.iron, M.iron)
    b.beam([x, 0.4, -0.202], [x, 0.873, -0.321], 0.057, C.iron, M.iron)
    if (k === 1) {
      b.box(x, 0.65, 0.04, 0.055, 0.05, 0.522, C.iron, M.iron)
      b.box(x, 0.55, 0.278, 0.055, 0.142, 0.055, C.iron, M.iron)
    } else {
      spline(
        b,
        [x, 0.392, 0.319],
        [x, 0.415, 0.488],
        [x, 0.66, 0.383],
        [x, 0.67, 0.222],
        0.029,
        C.iron,
        M.iron,
        16,
        9,
      )
      pipe(
        b,
        [
          [x, 0.669, 0.23],
          [x, 0.67, -0.273],
        ],
        0.03,
        C.iron,
        M.iron,
        10,
      )
      bevel(b, x, 0.695, 0.009, 0.082, 0.036, 0.444, 0.014, C.teak, M.wood)
      spline(
        b,
        [x, 0.014, 0.226],
        [x, 0.36, 0.124],
        [x, 0.36, -0.123],
        [x, 0.014, -0.226],
        0.018,
        C.iron,
        M.iron,
        14,
        6,
      )
      spline(
        b,
        [x, 0.382, 0.31],
        [x, 0.27, 0.261],
        [x, 0.286, 0.163],
        [x, 0.321, 0.147],
        0.016,
        C.iron,
        M.iron,
        9,
        5,
      )
    }
  }
  b.box(0, 0.829, -0.251, 0.321, 0.082, 0.015, C.brass, M.brass)
  plate(b, 0, 0.829, -0.242, 0.312, 0.077, C.ivory, S.trust)
  if (k === 2) for (let j of [-1, 1]) stud(b, 0.148 * j, 0.829, -0.239, 0.007)
}
export function hydrant(b, k) {
  if (!k) {
    b.tube(0, -0.031, 0, 0.143, 0.824, red, M.paint, 7)
    b.box(0, 0.565, 0, 0.422, 0.128, 0.142, ruby, M.iron)
    return
  }
  const n = k === 2 ? 20 : 9
  turned(
    b,
    0,
    0,
    0,
    k === 2
      ? [
          [0.186, -0.067],
          [0.186, 0.054],
          [0.176, 0.067],
          [0.143, 0.067],
          [0.139, 0.091],
          [0.117, 0.146],
          [0.117, 0.603],
          [0.153, 0.627],
          [0.166, 0.634],
          [0.166, 0.671],
          [0.139, 0.681],
          [0.13, 0.719],
          [0.099, 0.768],
          [0.06, 0.794],
          [0, 0.8],
        ]
      : [
          [0.173, -0.059],
          [0.172, 0.073],
          [0.117, 0.136],
          [0.117, 0.602],
          [0.155, 0.663],
          [0.122, 0.731],
          [0.034, 0.792],
        ],
    red,
    M.paint,
    n,
  )
  b.tube(0, 0.79, 0, 0.037, 0.061, C.brass, M.brass, 6)
  if (k === 2) {
    bolts(b, 0.153, 0.059)
    bolts(b, 0.146, 0.666, 8, 0.023)
  }
  for (let j of [-1, 0, 1])
    pivot(b, 0, 0.461, 0, j * PI * 0.5, () => {
      let r = j === 0 ? 0.084 : 0.069
      pipe(
        b,
        [
          [0, 0, 0.064],
          [0, 0, 0.176],
        ],
        r,
        red,
        M.paint,
        n,
      )
      pipe(
        b,
        [
          [0, 0, 0.142],
          [0, 0, 0.171],
        ],
        r + 0.011,
        C.brass,
        M.brass,
        n,
      )
      disc(b, 0, 0, 0.177, r, 0x703831, M.iron, n)
      b.box(0, 0, 0.197, r * 0.682, r * 0.682, 0.047, ruby, M.paint)
      if (k === 2) {
        disc(b, 0, 0, 0.18, r * 0.889, C.steel, M.steel, 16)
        spline(
          b,
          [0, -0.027, 0.198],
          [-0.012, -0.302, 0.291],
          [0.141, -0.316, 0.16],
          [0.113, -0.192, 0.07],
          0.0041,
          C.rail,
          M.steel,
          17,
          5,
        )
      }
    })
}
export function bin(b, k) {
  if (!k) {
    b.tube(0, -0.04, 0, 0.264, 1.065, C.rail, M.iron, 7, 0.303)
    return
  }
  const n = k === 2 ? 23 : 11
  turned(
    b,
    0,
    0,
    0,
    [
      [0.28, -0.05],
      [0.282, 0.093],
      [0.253, 0.137],
      [0.279, 0.808],
      [0.309, 0.853],
      [0.314, 0.931],
      [0.255, 0.956],
      [0.19, 0.966],
      [0.188, 0.88],
    ],
    C.iron,
    M.iron,
    n,
  )
  b.tube(0, 0.861, 0, 0.224, 0.027, 0x10191a, M.rubber, n)
  if (k === 2) {
    for (let j = 0; j < 23; j++) {
      const a = (j * tau) / 23
      pivot(b, 0, 0, 0, a, () => {
        b.beam([0, 0.135, 0.264], [0, 0.82, 0.29], 0.037, 0x435952, M.iron)
      })
    }
    for (let j of [0.164, 0.789, 0.918]) {
      let r = j > 0.9 ? 0.319 : j > 0.7 ? 0.302 : 0.288
      turned(
        b,
        0,
        j,
        0,
        [
          [r, 0],
          [r, 0.014],
        ],
        C.mould,
        M.brass,
        n,
      )
    }
  }
  b.box(0, 0.55, 0.284, 0.295, 0.174, 0.023, C.sage, M.iron)
  plate(b, 0, 0.55, 0.299, 0.28, 0.151, C.cream, S.waste)
}
export function postal(b, k) {
  if (!k) {
    b.tube(0, -0.03, 0, 0.249, 1.29, 0xc03829, M.paint, 9)
    b.tube(0, 1.237, 0, 0.302, 0.112, red, M.paint, 9, 0.204)
    return
  }
  const n = k === 2 ? 32 : 12
  turned(
    b,
    0,
    0,
    0,
    [
      [0.282, -0.05],
      [0.283, 0.124],
      [0.276, 0.147],
      [0.265, 0.149],
      [0.261, 0.182],
      [0.255, 0.197],
      [0.242, 0.234],
    ],
    black,
    M.iron,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.246, 0.217],
      [0.246, 1.17],
      [0.273, 1.183],
      [0.273, 1.2],
      [0.295, 1.21],
      [0.307, 1.244],
      [0.307, 1.274],
      [0.251, 1.298],
      [0.236, 1.321],
      [0.119, 1.376],
      [0.031, 1.388],
      [0, 1.393],
    ],
    red,
    M.paint,
    n,
  )
  if (k === 2) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.3, 1.21],
        [0.307, 1.223],
        [0.302, 1.236],
      ],
      ruby,
      M.iron,
      26,
    )
    turned(
      b,
      0,
      0,
      0,
      [
        [0.087, 1.381],
        [0.036, 1.403],
        [0.026, 1.409],
        [0.013, 1.436],
        [0, 1.437],
      ],
      C.mould,
      M.brass,
      20,
    )
    for (let i of [-1, 1]) b.tube(i * 0.153, 0.298, 0.19, 0.012, 0.442, ruby, M.iron, 7)
    b.tube(-0.134, 0.477, 0.211, 0.014, 0.162, gilt, M.brass, 7)
    for (let i of [0.326, 0.681]) b.tube(0.169, i, 0.182, 0.023, 0.083, 0x8b2921, M.iron, 8)
    stud(b, -0.154, 0.558, 0.222, 0.0127)
  }
  b.box(0, 1.009, 0.226, 0.384, 0.144, 0.066, 0xae3021, M.paint)
  b.box(0, 0.982, 0.267, 0.328, 0.058, 0.023, C.black, M.flat)
  b.box(0, 1.052, 0.264, 0.395, 0.054, 0.093, red, M.paint)
  plate(b, 0, 0.843, 0.249, 0.258, 0.114, gilt, S.box)
  b.box(0, 0.562, 0.236, 0.281, 0.203, 0.027, ruby, M.iron)
  plate(b, 0, 0.562, 0.251, 0.246, 0.168, C.ivory, S.collection)
  if (k === 2) {
    for (let i = 0; i < 19; i++) {
      let a = (tau * i) / 19
      pivot(b, 0, 0, 0, a, () => b.box(0, 1.148, 0.247, 0.035, 0.039, 0.014, ruby, M.paint))
    }
    for (let j of [-1, 1]) for (let u of [-1, 1]) stud(b, j * 0.113, 0.562 + u * 0.071, 0.254, 0.0057)
    for (let j of [-1, 1]) b.tube(j * 0.112, 0.29, 0.225, 0.008, 0.141, gilt, M.brass, 6)
    print(b, 0, 0.35, 0.251, 0.092, 0.092, 'seal')
  }
}
export function press(b, k) {
  if (k === 0) {
    b.box(0, 0.282, 0, 0.461, 0.624, 0.374, C.iron, M.paint)
    b.box(0, 0.873, 0, 0.673, 0.724, 0.51, C.cream, S.glaze)
    b.box(0, 0.837, 0.253, 0.405, 0.51, 0.016, C.cream, M.paper)
    return
  }
  b.box(0, 0.044, 0, 0.548, 0.188, 0.422, C.iron, M.iron)
  b.box(0, 0.321, 0, 0.419, 0.451, 0.366, C.rail, M.iron)
  block(b, k, 0, 0.871, 0, 0.716, 0.748, 0.544, 0.036, 0xf2f2ed, S.glaze)
  for (let u of [-1, 1])
    pivot(b, 0, 0, 0, u * PI * 0.5, () => {
      print(b, 0, 0.937, 0.359, 0.408, 0.103, 'news')
      if (k === 2)
        for (let j = 0; j < 3; j++) b.box(0, 0.69 + 0.041 * j, 0.361, 0.252, 0.012, 0.006, C.night, M.iron)
    })
  b.box(-0.059, 0.837, 0.268, 0.529, 0.601, 0.027, C.black, M.rubber)
  print(b, -0.059, 0.837, 0.283, 0.435, 0.547, 'daily')
  print(b, 0, 1.184, 0.273, 0.536, 0.084, 'news')
  b.box(0.273, 0.904, 0.275, 0.081, 0.331, 0.026, C.steel, M.steel)
  b.box(0.272, 1.012, 0.289, 0.051, 0.012, 0.011, C.black, M.iron)
  if (k === 2) {
    for (let j of [-1, 1]) {
      b.box(-0.059, 0.837 + 0.284 * j, 0.294, 0.463, 0.009, 0.013, C.steel, M.steel)
      b.box(-0.059 + 0.232 * j, 0.837, 0.294, 0.009, 0.581, 0.013, C.steel, M.steel)
      b.box(-0.331, 0.837 + 0.192 * j, 0.28, 0.017, 0.096, 0.024, C.steel, M.steel)
    }
    const bent = [
      [0.187, 0.762, 0.286],
      [0.187, 0.762, 0.322],
      [0.187, 0.773, 0.337],
      [0.187, 0.918, 0.337],
      [0.187, 0.933, 0.322],
      [0.187, 0.933, 0.284],
    ]
    pipe(b, bent, 0.008, C.steel, M.steel, 8)
    disc(b, 0.273, 0.831, 0.291, 0.029, C.black, M.iron, 14)
    disc(b, 0.273, 0.831, 0.294, 0.024, C.brass, M.brass, 15)
    b.box(0.273, 0.831, 0.296, 0.004, 0.025, 0.005, C.black, M.iron)
  }
}
export function meter(b, k) {
  b.tube(0, -0.057, 0, 0.042, 1.013, C.rail, M.iron, k === 2 ? 12 : 6, 0.036)
  const h = 1.124
  block(b, k, 0, h, 0, 0.242, 0.304, 0.162, 0.041, C.tide, M.paint)
  if (!k) return
  block(b, k, 0, h + 0.023, 0.036, 0.219, 0.217, 0.119, 0.032, C.steel, M.steel)
  plate(b, 0, h + 0.066, 0.097, 0.188, 0.09, C.cream, S.frost)
  b.box(0, h, 0.099, 0.083, 0.009, 0.011, C.black, M.iron)
  pivot(b, 0, h, 0, PI, () => plate(b, 0, 0, 0.083, 0.182, 0.112, C.ivory, S.park))
  if (k === 2) {
    b.tube(0, 0.016, 0, 0.091, 0.058, C.iron, M.iron, 10, 0.053)
    disc(b, 0, 1.059, 0.097, 0.021, C.black, M.iron, 13)
    disc(b, 0, 1.059, 0.098, 0.014, C.brass, M.brass, 13)
    b.box(0, 1.059, 0.104, 0.003, 0.018, 0.017, C.black, M.flat)
    for (let i of [-1, 1]) stud(b, i * 0.087, h - 0.027, 0.096, 0.0053)
  }
}
