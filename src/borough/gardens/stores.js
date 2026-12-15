import { M, tau, arc, jewel, blade, disc, circle } from '../../bell/iron.js'
import { S } from '../patina.js'
import { pipe, turned, patch } from '../../craft.js'
import {
  bm,
  ink,
  black,
  iron,
  chrome,
  oxide,
  brass,
  primer,
  gold,
  pine,
  flame,
  walnut,
  verdigris,
  grey,
  chalk,
} from './works.js'
const { sin, cos, PI } = Math

// All the objects are made at human scale around a low timber skid.
// Near them the metal bears oxidation, oil and rings of wear. Behind
// the shed the same silhouette is reduced to a handful of surfaces.
function skid(b, k) {
  for (let e of bm) b.box(0, 0.081, e * 0.788, 3.383, 0.229, 0.227, walnut, M.wood)
  if (!k) b.box(0, 0.237, 0, 3.289, 0.121, 2.201, pine, M.wood)
  else {
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.254
      b.box(x, 0.226, 0, 0.224, 0.112, 2.282, i % 2 ? pine : 0x9c7447, M.wood)
      if (k === 2) for (let z of bm) b.tube(x, 0.281, z * 0.789, 0.014, 0.013, ink, M.steel, 6)
    }
    for (let z of bm) {
      b.box(0, 0.113, z * 0.971, 0.726, 0.142, 0.317, ink, M.iron)
      b.box(0, 0.104, z * 1.138, 0.633, 0.082, 0.034, brass, M.brass)
      for (let i of bm) b.box(i * 0.215, 0.11, z * 1.162, 0.177, 0.048, 0.031, chalk, M.paint)
    }
  }
}
// Axial cylinders return to a flat front face. Keep the normals on
// both flanges all the way around a reel or a machine pulley.
function roundZ(b, x, y, z, r, d, c, m, n) {
  if (!n) n = 10
  patch(
    b,
    n,
    1,
    (u, v) => {
      const a = u * tau
      return [[x + sin(a) * r, y + cos(a) * r, z + (v - 0.5) * d], [sin(a), cos(a), 0], u * r * tau, d * v]
    },
    c,
    m,
  )
  for (let e of bm) disc(b, x, y, z + e * d * 0.5, r, c, m, n)
}
export function spokes(b, k) {
  skid(b, k)
  const n = [10, 21, 36][k]
  for (let i = 0; i < (k ? 2 : 1); i++) {
    const r = i === 0 ? 0.939 : 0.518
    const x = i === 0 ? -0.581 : 1.012
    const y = 0.284 + r,
      z = i === 0 ? 0.014 : -0.292
    const color = i === 0 ? oxide : ink
    if (!k) {
      roundZ(b, x, y, z, r, 0.406, color, M.iron, n)
      b.box(0.854, 0.746, 0.0, 0.777, 0.916, 0.733, verdigris, M.iron)
      continue
    }
    circle(b, x, y, z, r - 0.067, 0.148, 0.32, color, M.paint, n)
    circle(b, x, y, z, r - 0.014, 0.052, 0.282, chrome, M.steel, n)
    roundZ(b, x, y, z, 0.198, 0.578, color, M.iron, n)
    roundZ(b, x, y, z, 0.137, 1.813, grey, M.steel, n)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      const p = (u, l, z0) => [x + sin(a + u) * l, y + cos(a + u) * l, z + z0]
      blade(b, p(0, 0.15, 0), p(0.208, r - 0.101, 0), 0.126, 0.112, color, M.iron)
      if (k === 2) {
        blade(b, p(0, 0.15, 0), p(0.209, r - 0.092, 0), 0.154, 0.037, color, M.paint)
        jewel(b, ...p(0, 0.161, 0.298), 0.022, 0.022, chrome, M.steel, 6, 3)
      }
    }
    for (let a of bm) {
      b.box(x, 0.643 * r + 0.263, z + 0.537 * a, 0.517, r * 0.89, 0.329, ink, M.paint)
      b.box(x, 0.298, z + 0.537 * a, 0.711, 0.133, 0.469, grey, M.steel)
      roundZ(b, x, y, z + a * 0.539, 0.213, 0.288, black, M.iron, n)
      circle(b, x, y, z + a * 0.571, 0.171, 0.072, 0.39, brass, M.brass, n)
    }
    if (k === 2) {
      for (let j = 0; j < 37; j++) {
        let a = (j * tau) / 37
        blade(
          b,
          [x + sin(a) * (r - 0.061), y + cos(a) * (r - 0.061), z],
          [x + sin(a) * (r + 0.023), y + cos(a) * (r + 0.023), z],
          0.217,
          0.045,
          iron,
          M.steel,
        )
      }
      roundZ(b, x, y, z + 0.923, 0.091, 0.058, black, M.steel, 19)
      roundZ(b, x, y, z + 0.956, 0.067, 0.041, grey, M.steel, 6)
    }
  }
}
export function barrels(b, k) {
  skid(b, k)
  const n = [7, 10, 20][k]
  for (let j = 0; j < (k ? 6 : 3); j++) {
    const x = ((j % 3) - 1) * 1.081,
      z = k ? (j < 3 ? 0.532 : -0.532) : 0
    const y = 0.286
    const shade = [0xa47349, 0xc18f51, 0x936136, 0x614223][j % 4]
    if (!k) {
      b.tube(x, y, z, 0.492, 1.218, shade, M.wood, n)
      continue
    }
    const edge = (t) => 0.391 + 0.09 * sin(PI * t) ** 0.771
    const count = k === 2 ? 7 : 4
    patch(
      b,
      n,
      count,
      (u, v, i, j) => {
        const a = tau * u,
          r = edge(v)
        return [
          [x + r * sin(a), y + v * 1.267, z + r * cos(a)],
          [sin(a), 0.701 * (v - 0.5), cos(a)],
          u * 2.846,
          1.276 * v,
        ]
      },
      (i) => (i % 4 === 0 ? 0x996138 : i % 5 === 0 ? pine : shade),
      M.wood,
    )
    for (let t of k === 2 ? [0, 0.107, 0.297, 0.688, 0.897, 0.964] : [0.04, 0.762, 0.926]) {
      turned(
        b,
        x,
        y,
        z,
        [
          [edge(t) - 0.011, t * 1.267],
          [edge(t) + 0.01, t * 1.267],
          [edge(t + 0.036) + 0.01, t * 1.267 + 0.047],
          [edge(t + 0.036) - 0.009, t * 1.267 + 0.048],
        ],
        black,
        M.iron,
        n,
      )
    }
    b.tube(x, y + 1.184, z, 0.397, 0.054, pine, M.wood, n)
    if (k === 2) {
      b.tube(x + 0.232, y + 1.226, z, 0.043, 0.031, brass, M.brass, 11)
      for (let i = -2; i <= 2; i++) {
        b.box(
          x + i * 0.123,
          1.524,
          z,
          0.006,
          0.006,
          2 * Math.sqrt(0.387 ** 2 - (i * 0.123) ** 2),
          walnut,
          M.wood,
        )
      }
    }
  }
}
export function cable(b, k) {
  skid(b, k)
  const n = [7, 15, 31][k]
  for (let j = 0; j < 2; j++) {
    const x = (j - 0.5) * 1.574,
      y = 0.976
    const c = j ? pine : 0xbb8759
    roundZ(b, x, y, 0, 0.548, 1.637, j ? black : primer, M.copper, n)
    for (let e of bm) {
      roundZ(b, x, y, 0.819 * e, 0.693, 0.114, c, M.wood, n)
      if (k) {
        roundZ(b, x, y, 0.874 * e, 0.294, 0.061, grey, M.steel, n)
        roundZ(b, x, y, 0.924 * e, 0.114, 0.047, black, M.iron, n)
        circle(b, x, y, 0.899 * e, 0.62, 0.032, 0.072, iron, M.iron, n)
        if (k === 2)
          for (let i = 0; i < 7; i++) {
            const a = (tau * i) / 7
            roundZ(b, x + 0.21 * sin(a), y + 0.21 * cos(a), e * 0.923, 0.029, 0.043, chrome, M.steel, 6)
            blade(
              b,
              [x + 0.297 * sin(a), y + 0.297 * cos(a), e * 0.884],
              [x + 0.614 * sin(a), y + 0.614 * cos(a), e * 0.884],
              0.021,
              0.045,
              walnut,
              M.wood,
            )
          }
        b.box(x + 0.243 * e, 0.351, 0, 0.136, 0.148, 1.783, walnut, M.wood)
      }
    }
    if (k === 2) {
      const wire = j ? ink : 0xb95319
      // One continuous winding on each drum.
      patch(
        b,
        31 * 18,
        4,
        (u, v) => {
          const a = u * tau * 18,
            q = tau * v
          const r = 0.551 + 0.038 * cos(q)
          return [
            [x + r * cos(a), y + r * sin(a), -0.702 + 1.404 * u + sin(q) * 0.039],
            [cos(a) * cos(q), sin(a) * cos(q), sin(q)],
            u * 18,
            v,
          ]
        },
        wire,
        M.copper,
      )
    }
  }
}
export function headers(b, k) {
  skid(b, k)
  const n = [6, 10, 19][k]
  if (!k) {
    for (let j of bm)
      b.box(0, j === 1 ? 1.09 : 0.523, 0, j === 1 ? 2.354 : 3.042, 0.576, 1.94, iron, M.iron)
    return
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 5 - j; i++) {
      const x = (i - (4 - j) * 0.5) * 0.582,
        y = 0.575 + j * 0.507
      const span = 1.954 + 0.107 * sin(1.383 * i)
      // Tiny inner rings on the mouths retain the highlight.
      if (k === 1) {
        roundZ(b, x, y, 0, 0.266, span, i % 3 ? iron : primer, M.iron, n)
        disc(b, x, y, span * 0.5 + 0.005, 0.21, black, M.iron, 11)
      } else {
        const c = (i + j) % 3 ? iron : grey
        const at = (a, r, z) => [x + r * sin(a), y + r * cos(a), z]
        patch(
          b,
          n,
          1,
          (u, v) => [
            at(tau * u, 0.269, (v - 0.5) * span),
            [sin(tau * u), cos(tau * u), 0],
            u * 1.694,
            v * span,
          ],
          c,
          M.iron,
        )
        patch(
          b,
          n,
          1,
          (u, v) => [
            at(tau * u, 0.211, (v - 0.5) * span),
            [-sin(tau * u), -cos(tau * u), 0],
            u * 1.336,
            v * span,
          ],
          0x1d2222,
          M.iron,
        )
        for (let e of bm) {
          patch(
            b,
            n,
            1,
            (u, v) => [at(tau * u, 0.211 + 0.058 * v, span * 0.5 * e), [0, 0, e], u * 1.694, v],
            chrome,
            M.steel,
          )
          circle(b, x, y, span * 0.417 * e, 0.271, 0.013, 0.059, j === 2 ? gold : primer, M.paint, n)
        }
      }
    }
  }
  for (let e of bm) {
    b.box(e * 1.514, 0.713, 0, 0.149, 0.864, 2.096, pine, M.wood)
    const a = [e * 1.573, 0.573, e * 0.49],
      p = [e * 0.733, 1.836, e * 0.49],
      d = [-e * 0.733, 1.836, e * 0.49],
      f = [-e * 1.573, 0.573, e * 0.49]
    for (let [x, y] of [
      [a, p],
      [p, d],
      [d, f],
    ])
      blade(b, x, y, 0.119, 0.043, black, M.iron)
  }
}
function pump(b, k, x, y, z, col) {
  const n = k === 2 ? 19 : 8
  b.tube(x, y, z, 0.263, 0.537, col, M.paint, n)
  b.tube(x, y + 0.527, z, 0.262, 0.112, brass, M.brass, n)
  b.tube(x, y + 0.612, z, 0.097, 0.306, grey, M.steel, n)
  if (k === 2) {
    for (let i = 0; i < 9; i++) b.tube(x, y + 0.049 + i * 0.049, z, 0.296, 0.017, iron, M.iron, n)
    for (let i = 0; i < 3; i++) {
      const a = (tau * i) / 3
      b.tube(x + 0.184 * sin(a), y + 0.626, z + 0.184 * cos(a), 0.029, 0.031, black, M.steel, 6)
    }
  }
}
export function kettle(b, k) {
  skid(b, k)
  const n = k === 2 ? 32 : 13
  if (!k) {
    b.tube(-0.423, 0.277, 0, 0.931, 1.813, primer, M.copper, 9)
    return
  }
  const x = -0.409
  const shape = [
    [0.902, 0.293],
    [0.911, 0.396],
    [0.861, 0.422],
    [0.812, 0.569],
    [0.643, 0.791],
    [0.532, 1.041],
    [0.497, 1.657],
    [0.476, 1.76],
    [0.382, 1.833],
    [0.196, 1.947],
    [0.18, 2.05],
    [0, 2.057],
  ]
  turned(b, x, 0, 0, shape, 0xc3733e, M.copper, n)
  for (let j of [0.46, 0.514, 0.826, 1.469, 1.593, 1.733]) {
    const r = j < 0.6 ? 0.931 - 0.213 * j : j < 1 ? 0.637 : 0.496 + (1.74 - j) * 0.056
    turned(
      b,
      x,
      0,
      0,
      [
        [r - 0.028, j],
        [r + 0.024, j],
        [r + 0.024, j + 0.031],
        [r - 0.019, j + 0.05],
      ],
      brass,
      M.brass,
      n,
    )
  }
  arc(b, x, 2.036, 0.015, 0.19, 0.184, 0.084, 0.143, -PI * 0.5, PI * 0.5, iron, M.iron, 13)
  if (k === 2) {
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24
      jewel(b, x + 0.594 * sin(a), 0.919, 0.594 * cos(a), 0.047, 0.064, brass, M.brass, 6, 4)
      jewel(b, x + 0.514 * sin(a), 1.356, 0.514 * cos(a), 0.023, 0.023, gold, M.brass, 5, 3)
    }
    for (let a of bm) {
      let d = a * 1.067
      b.beam(
        [x + 0.589 * sin(d), 0.963, 0.589 * cos(d)],
        [x + 0.528 * sin(d), 1.563, 0.528 * cos(d)],
        0.061,
        brass,
        M.brass,
      )
    }
  }
  // A cutaway rack with the three trial clappers.
  for (let j = 0; j < 3; j++) {
    const z = 0.524 * (j - 1)
    const h = 0.718 + j * 0.211
    b.box(1.041, 0.351, z, 0.639, 0.139, 0.473, ink, M.paint)
    b.tube(1.043, 0.421, z, 0.057, h, iron, M.iron, 12)
    jewel(b, 1.043, h + 0.373, z, 0.147 + j * 0.016, 0.187, primer, M.copper, n, k === 2 ? 9 : 4)
  }
}
export function lathe(b, k) {
  skid(b, k)
  b.box(0, 0.648, -0.098, 2.872, 0.711, 1.112, 0xe2e3db, S.glaze)
  b.box(-0.898, 1.47, -0.169, 0.847, 1.219, 1.244, grey, M.steel)
  b.box(0.907, 1.36, -0.203, 0.633, 0.942, 0.893, ink, M.paint)
  if (!k) return
  const n = k === 2 ? 17 : 8
  for (let a of bm) b.box(0, 1.038, a * 0.257, 2.382, 0.137, 0.163, chrome, M.steel)
  b.box(0, 1.166, 0.241, 0.512, 0.139, 0.921, grey, M.steel)
  b.box(0, 1.276, 0.464, 0.276, 0.129, 0.236, iron, M.iron)
  b.box(0, 1.377, 0.554, 0.073, 0.309, 0.075, chrome, M.steel)
  pipe(
    b,
    [
      [-0.945, 1.564, -0.132],
      [1.289, 1.564, -0.132],
    ],
    0.082,
    chrome,
    M.steel,
    n,
  )
  pipe(
    b,
    [
      [-0.514, 1.564, -0.132],
      [-0.243, 1.564, -0.132],
    ],
    0.309,
    black,
    M.iron,
    n,
  )
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    b.box(-0.227, 1.564 + sin(a) * 0.129, -0.132 + cos(a) * 0.129, 0.126, 0.117, 0.117, brass, M.brass)
  }
  pump(b, k, 1.019, 1.857, -0.292, ink)
  for (let i of [-1, 0, 1]) {
    const x = i * 0.893,
      y = i === 0 ? 1.067 : 1.458,
      z = i === 0 ? 0.774 : 0.548
    circle(b, x, y, z, 0.161, 0.041, 0.071, i === 0 ? oxide : black, M.iron, n)
    roundZ(b, x, y, z - 0.103, 0.046, 0.282, brass, M.brass, n)
    for (let a of [0, 2.094, 4.189]) {
      b.beam([x, y, z], [x + 0.161 * cos(a), y + 0.161 * sin(a), z], 0.038, grey, M.steel)
    }
    if (k === 2) {
      roundZ(b, x, y - 0.138, z + 0.06, 0.035, 0.112, ink, M.paint, 7)
      b.box(x, 0.711, 0.46, 0.649, 0.433, 0.082, iron, M.paint)
      for (let j = -2; j <= 2; j++) b.box(x, 0.71 + j * 0.064, 0.505, 0.521, 0.024, 0.028, black, M.iron)
    }
  }
  b.box(-0.921, 1.878, 0.441, 0.676, 0.253, 0.122, ink, M.paint)
  b.box(-1.061, 1.879, 0.511, 0.253, 0.166, 0.031, 0x7fb8ac, S.frost)
  for (let j = 0; j < 3; j++)
    roundZ(
      b,
      -0.86 + j * 0.085,
      1.882,
      0.529,
      0.033,
      0.073,
      [flame, oxide, verdigris][j],
      j === 0 ? M.bulb : M.paint,
      n,
    )
  if (k === 2) {
    // Seal and aluminium stops across the carriage.
    for (let i = 0; i < 11; i++) {
      const x = 0.05 * i - 0.25
      b.tube(x, 1.226, 0.711, 0.013, 0.043, chrome, M.steel, 6)
    }
    pipe(
      b,
      [
        [-1.16, 1.322, -0.788],
        [-1.138, 1.079, -0.899],
        [-0.908, 1.263, -0.976],
        [0.628, 0.594, -0.919],
        [1.01, 1.154, -0.594],
      ],
      0.042,
      black,
      M.iron,
      7,
    )
  }
}
export function stockDraw(draw) {
  for (let [key, build] of Object.entries({ spokes, barrels, lathe, cable, headers, kettle }))
    draw(key, build, [
      [2, 8.72, 3.38, 0, 0],
      [1, 23.86, 11.58, 10.763, 5.643],
      [0, 132, 71, 59, 26],
    ])
}
