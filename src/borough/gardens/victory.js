// At the procession gate every course has a return. From underneath,
// the gold fan on the face continues as ribs sewn through the barrel.
import { turned, bevel, pivot, pipe, patch, pathOf } from '../../craft.js'
import { tau, M, arc, jewel } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { rosette } from './council.js'
const { abs, cos, sin, max, min, PI } = Math
const marble = S.marble,
  lime = 0xe5d5b6,
  stone = 0xc4b393,
  white = 0xf2e6ca,
  warm = 0xceac84,
  dark = 0x203232,
  copper = 0x35726b,
  blue = 0x244746,
  bas = 0x344751,
  shadow = 0x4d4134,
  gold = 0xc49048,
  bright = 0xf2c476,
  light = 0xffe5a8
const side = [-1, 1]
const cr = 4.56,
  cy = 7.15,
  cap = 12.61,
  hw = 8.695,
  depth = 2.292
const angle = PI * 0.5

export function promise({ g, outline, type, sheet, rect, circle, poly }) {
  const foil = '#e7b875',
    ink = '#213836',
    vanilla = '#f9deb0'
  for (let j of [0, 1])
    sheet(56 + j, ink, () => {
      outline(10, 10, 492, 236, 4, foil, 3)
      outline(17, 17, 478, 222, 3, foil, 1)
      type(j ? 'WEST  PIER' : 'EAST  PIER', 256, 59, 17, foil, 'Arial', 600, 420, 5)
      type(j ? 'We carried the names' : 'The far shore', 256, 114, 44, vanilla, 'Georgia', 500, 426)
      type(j ? 'of the water.' : 'came to us.', 256, 162, 44, vanilla, 'Georgia', 500, 426)
      type('THE  FIRST  CROSSING', 256, 209, 16, foil, 'Arial', 600, 426, 3.74)
      for (let x of [32, 480])
        for (let y of [32, 224]) {
          circle(x, y, 7, foil)
          rect(x - 4, y, 8, 1, ink)
        }
    })
  sheet(
    58,
    ink,
    () => {
      outline(8, 10, 1008, 236, 4, foil, 4)
      outline(17, 18, 990, 220, 4, foil, 1)
      type('VICTORY', 512, 158, 109, vanilla, 'Georgia', 500, 840, 28)
      for (let x of [109, 915]) {
        circle(x, 126, 40, foil, 2.1)
        circle(x, 126, 31, foil, 2)
        for (let i = 0; i < 8; i++) {
          let a = (i * PI) / 4,
            p = (s, r) => [x + sin(a + s) * r, 126 + cos(a + s) * r]
          poly([p(0, i % 2 ? 24 : 32), p(0.37, 6), p(0, 1), p(-0.37, 6)], foil)
        }
      }
    },
    2,
  )
}
export function victory(s) {
  s.place('victory')
  for (let a of side) {
    s.wall(a * 6.63, 0, 4.386, 5.293, 14.795)
    s.wall(a * 6.63, 0, 4.907, 5.914, 0.486)
    s.wall(a * 6.63, 0, 4.68, 5.614, 1.084)
    for (let i of side) {
      s.shade(a * 6.63, i * 2.496, 2.371, 0.657)
      s.shade(a * 4.48, i * 1.831, 0.794, 0.42)
      s.light(a * 6.63, 3.683, i * 3.192, 0.762)
      s.light(a * 6.63, 13.114, i * 2.67, 1.174)
      s.light(3.362 * a, 5.639, 1.795 * i, 0.394)
    }
    s.wall(a * 3.237, 0, 2.897, 4.58, 13.69, 0, 10.257)
  }
  s.wall(0, 0, 18.31, 5.691, 15.464, 0, 11.743)
  s.light(0, 10.91, 0, 1.529)
  s.canopy = { w: 9.14, d: 2.864, at: (x, z) => (abs(x) < 9.14 && abs(z) < 2.864 ? 14.807 : 0) }
}

function cornice(b, k, x, y, z, w, h, d, c, m = marble, r = 0.036) {
  if (k === 2) bevel(b, x, y, z, w, h, d, min(r, h * 0.37), c, m)
  else b.box(x, y, z, w, h, d, c, m)
}
function urn(b, k, x, y, z, tall = false) {
  const n = [6, 13, 21][k]
  turned(
    b,
    x,
    y,
    z,
    k
      ? [
          [0.37, 0],
          [0.36, 0.157],
          [0.305, 0.193],
          [0.194, 0.211],
          [0.124, 0.491],
          [0.178, 0.561],
          [0.362, 0.623],
          [0.509, 0.815],
          [0.573, 0.912],
          [0.558, 0.961],
          [0.314, 0.992],
          [0, 0.993],
        ]
      : [
          [0.406, 0],
          [0.168, 0.569],
          [0.523, 0.995],
          [0, 0.995],
        ],
    dark,
    M.iron,
    n,
  )
  if (k) {
    turned(
      b,
      x,
      y,
      z,
      [
        [0.29, 0.142],
        [0.388, 0.202],
        [0.321, 0.266],
      ],
      bright,
      M.brass,
      n,
    )
    turned(
      b,
      x,
      y,
      z,
      [
        [0.43, 0.688],
        [0.511, 0.779],
        [0.544, 0.831],
      ],
      gold,
      M.brass,
      n,
    )
    turned(
      b,
      x,
      y,
      z,
      [
        [0.506, 0.868],
        [0.645, 0.92],
        [0.645, 0.974],
        [0.59, 1.036],
        [0.444, 1.046],
      ],
      bright,
      M.brass,
      n,
    )
  }
  jewel(b, x, y + 1.274, z, 0.347, 0.55, light, M.bulb, n, k ? 7 : 4)
  if (k === 2)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      pipe(
        b,
        pathOf(9, (t) => {
          const r = 0.437 - 0.243 * t + 0.072 * sin(PI * t)
          return [
            x + r * cos(a + t * 0.764),
            y + 0.96 + t * (i % 2 ? 0.381 : 0.661),
            z + r * sin(a + t * 0.764),
          ]
        }),
        (t) => 0.054 * (1.13 - t),
        bright,
        M.brass,
        5,
      )
    }
  if (tall)
    turned(
      b,
      x,
      y,
      z,
      [
        [0.214, 1.674],
        [0.228, 1.807],
        [0.086, 1.861],
        [0.018, 2.571],
      ],
      gold,
      M.brass,
      n,
    )
}

function pillar(b, k) {
  const trim = (y, w, h, d, c, m = marble, r = 0.04) => cornice(b, k, 0, y, 0, w, h, d, c, m, r)
  trim(0.06, 4.907, 0.423, 5.914, stone)
  trim(0.368, 4.814, 0.217, 5.767, lime)
  trim(0.726, 4.68, 0.52, 5.614, stone)
  if (k) {
    trim(0.807, 4.714, 0.119, 5.663, shadow)
    trim(0.89, 4.761, 0.052, 5.693, gold, M.brass)
  }
  trim(1.022, 4.815, 0.203, 5.701, white)
  trim(1.861, 4.04, 1.518, 5.007, stone)
  trim(2.63, 4.387, 0.228, 5.481, white)
  trim(2.819, 4.133, 0.185, 5.193, lime)
  if (k === 2) trim(2.731, 4.284, 0.078, 5.42, gold, M.brass)
  b.box(0, 7.746, 0, 4.112, 9.81, 4.604, k === 2 ? warm : lime, marble)
  if (k === 2) {
    for (let i = 0; i < 17; i++) {
      const y = 2.866 + i * 0.576
      for (let a of side) {
        for (let j = 0; j < 2; j++) {
          const d = (i % 2 ? 0.347 : -0.347) * 2
          b.box(
            2.051 * a,
            y + 0.277,
            j === 0 ? -1.143 + d * 0.5 : 1.143 + d * 0.5,
            0.046,
            0.558,
            j === 0 ? 2.275 + d : 2.275 - d,
            (i + j) % 3 === 1 ? 0xd6c398 : lime,
            marble,
          )
        }
        b.box(0, y + 0.27, a * 2.316, 4.151, 0.562, 0.045, i % 3 === 1 ? 0xd6c498 : lime, marble)
      }
    }
  }
  trim(6.982, 4.443, 0.374, 5.147, white)
  trim(6.709, 4.237, 0.191, 5.106, stone)
  if (k) trim(6.893, 4.587, 0.077, 5.316, gold, M.brass)
  for (let a of side)
    pivot(b, 0, 0, 0, a === 1 ? 0 : PI, () => {
      if (k) {
        b.box(0, 1.839, 2.511, 2.937, 1.414, 0.123, bas, M.iron)
        b.box(0, 1.838, 2.557, 2.811, 1.325, 0.079, gold, M.brass)
        // Each tablet has its own face and a deeply recessed bronze surround.
        board(b, b.x < 0 ? 57 : 56, 0, 1.852, 2.604, 2.613, 1.212)
        for (let e of side) {
          b.box(e * 1.698, 1.842, 2.537, 0.171, 1.314, 0.257, white, marble)
          b.box(e * 1.698, 1.842, 2.675, 0.083, 1.164, 0.034, gold, M.brass)
        }
        b.box(0, 4.8, 2.321, 2.008, 3.739, 0.134, dark, M.iron)
        b.box(0, 4.8, 2.402, 1.79, 3.593, 0.06, copper, M.copper)
        for (let e of side) b.box(e * 0.869, 4.801, 2.441, 0.062, 3.52, 0.082, bright, M.brass)
        b.box(0, 3.457, 2.639, 0.91, 0.317, 0.747, stone, marble)
        b.box(0, 3.635, 2.762, 1.181, 0.188, 0.822, lime, marble)
        b.box(0, 3.742, 2.769, 1.025, 0.064, 0.751, gold, M.brass)
        urn(b, k, 0, 3.771, 2.909)
        rosette(b, 0, 6.076, 2.444, 0.41, k)
        rosette(b, 0.024, 9.623, 2.372, 0.931, k)
        for (let j = 0; j < 3; j++) {
          const r = 1.038 + j * 0.129
          arc(
            b,
            0,
            9.623,
            2.433,
            r,
            r,
            0.052,
            0.108,
            0,
            tau,
            [dark, gold, dark][j],
            M.brass,
            k === 2 ? 45 : 21,
          )
        }
        if (k === 2) {
          for (let w of side) {
            const petal = (t, u, r) => [w * (u + sin(t) * r), 9.621 + cos(t) * r, 2.477 + 0.023 * sin(t)]
            pipe(
              b,
              pathOf(18, (t) => petal(0.124 + 2.906 * t, 0, 1.36)),
              0.036,
              gold,
              M.brass,
              5,
            )
            for (let j = 0; j < 10; j++) {
              const y = 0.124 + (2.906 * (j + 0.47)) / 10
              for (let d of side) {
                const q = (u, v, h) => [
                  w * sin(y - u * 0.634) * (1.36 + (v + u * 0.257) * d),
                  9.621 + cos(y - u * 0.634) * (1.36 + (v + u * 0.257) * d),
                  2.49 + h,
                ]
                b.quad(
                  q(0, 0, 0),
                  q(0.194, -0.083, 0.06),
                  q(0.429, 0.083, 0.107),
                  q(0.164, 0.141, 0.078),
                  d === 1 ? bright : gold,
                  M.brass,
                )
              }
            }
          }
        }
      }
      for (let e of side) {
        const x = 1.539 * e
        if (k) {
          turned(
            b,
            x,
            0,
            2.28,
            [
              [0.441, 2.852],
              [0.46, 3.043],
              [0.321, 3.135],
              [0.297, 6.31],
              [0.353, 6.41],
              [0.46, 6.472],
              [0.489, 6.681],
            ],
            white,
            marble,
            k === 2 ? 19 : 11,
          )
          turned(
            b,
            x,
            0,
            2.28,
            [
              [0.476, 6.418],
              [0.51, 6.49],
              [0.449, 6.539],
            ],
            gold,
            M.brass,
            15,
          )
          turned(
            b,
            x,
            0,
            2.28,
            [
              [0.451, 2.993],
              [0.413, 3.062],
              [0.371, 3.088],
            ],
            gold,
            M.brass,
            15,
          )
          if (k === 2)
            for (let i = -5; i <= 5; i++)
              b.box(
                x + 0.283 * sin(i * 0.29),
                4.773,
                2.33 + 0.276 * cos(i * 0.29),
                0.022,
                3.18,
                0.04,
                stone,
                marble,
              )
        } else b.box(x, 4.753, 2.391, 0.652, 3.87, 0.37, white, marble)
        b.box(x, 9.921, 2.399, 0.482, 5.566, 0.302, white, marble)
        if (k) b.box(x, 9.872, 2.561, 0.159, 5.236, 0.082, stone, marble)
      }
    })
}
function barrel(b, k) {
  const n = [13, 27, 59][k]
  // Smooth inner vault and the two spandrels outside it.
  const at = (a, r, z) => [sin(a) * r, cy + cos(a) * r, z]
  const q = (s) => -angle + PI * s
  patch(
    b,
    n,
    1,
    (u, v) => {
      const a = q(u)
      return [at(a, cr, (v - 0.5) * 2 * depth), [-sin(a), -cos(a), 0], cr * PI * u, v * depth * 2]
    },
    k ? blue : stone,
    k ? M.copper : marble,
  )
  for (let a of side) {
    patch(
      b,
      n,
      1,
      (u, v) => {
        const r = q(u),
          y = cy + cos(r) * cr
        return [[sin(r) * cr, y + (cap - y) * v, depth * a], [0, 0, a], cr * PI * u, v * 3]
      },
      stone,
      marble,
    )
    arc(b, 0, cy, a * depth, cr + 0.327, cr + 0.327, 0.701, 0.353, -angle, angle, lime, marble, n)
    if (k) {
      arc(b, 0, cy, a * 2.443, cr + 0.716, cr + 0.716, 0.141, 0.201, -angle, angle, white, marble, n)
      arc(b, 0, cy, a * 2.489, cr + 0.629, cr + 0.629, 0.046, 0.121, -angle, angle, gold, M.brass, n)
      arc(b, 0, cy, a * 2.463, cr + 0.041, cr + 0.041, 0.128, 0.172, -angle, angle, gold, M.brass, n)
      for (let i = 0; i < 23; i++) {
        const m = (i * PI) / 23 - angle
        arc(
          b,
          0,
          cy,
          2.492 * a,
          cr + 0.341,
          cr + 0.341,
          0.49,
          0.071,
          m + 0.004,
          m + PI / 23 - 0.004,
          i % 2 ? white : warm,
          marble,
          3,
        )
      }
      if (k === 2)
        pivot(b, 0, 0, 0, a === 1 ? 0 : PI, () => {
          for (let i = 0; i < 23; i++) {
            const y = ((i + 0.5) * PI) / 23 - angle
            const [x, h] = at(y, cr + 0.348, 2.536)
            if (i === 11) b.box(0, h + 0.06, 2.584, 0.913, 0.969, 0.29, gold, M.brass)
            rosette(b, x, h, i === 11 ? 2.753 : 2.541, i === 11 ? 0.396 : 0.131, 1)
          }
        })
    }
  }
  if (k)
    for (let z of [-2.104, -1, 0, 1, 2.104]) {
      arc(b, 0, cy, z, cr - 0.039, cr - 0.039, 0.133, 0.153, -angle, angle, bright, M.brass, n)
      if (k === 2) arc(b, 0, cy, z, cr - 0.119, cr - 0.119, 0.048, 0.065, -angle, angle, light, M.bulb, n)
    }
  if (k === 2)
    for (let i = 0; i <= 18; i++) {
      const m = PI * (i / 18 - 0.5)
      b.beam(at(m, cr - 0.056, -2.281), at(m, cr - 0.056, 2.281), 0.08, gold, M.brass)
      if (i < 18)
        for (let z of [-1.549, -0.5, 0.5, 1.549]) {
          const a = m + PI / 36,
            [x, y] = at(a, cr, z)
          const p = (ds, dz, d = 0.014) => [
            x + cos(a) * ds - sin(a) * d,
            y - sin(a) * ds - cos(a) * d,
            z + dz,
          ]
          for (let i = 0; i < 8; i++) {
            const q = (s, r, d) => p(r * cos(s), r * sin(s), d)
            let e = (tau * i) / 8
            b.quad(
              q(e, 0.029, 0.057),
              q(e + 0.284, 0.117, 0.042),
              q(e, i % 2 ? 0.19 : 0.261, 0.022),
              q(e - 0.284, 0.117, 0.042),
              gold,
              M.brass,
            )
          }
          jewel(b, x, y, z, 0.072, 0.072, light, M.bulb, 7, 3)
        }
    }
}
export function gate(b, k) {
  for (let x of side) pivot(b, x * 6.62, 0, 0, 0, () => pillar(b, k))
  barrel(b, k)
  const edge = (y, w, h, d, c, m) => cornice(b, k, 0, y, 0, w, h, d, c, m)
  edge(12.659, 17.966, 0.371, 5.285, white)
  edge(13.539, 17.498, 1.44, 4.884, lime)
  edge(14.367, 18.026, 0.262, 5.311, warm)
  edge(14.605, 18.285, 0.245, 5.719, white)
  edge(14.76, 18.04, 0.103, 5.522, blue, M.copper)
  if (k) {
    edge(12.759, 18.052, 0.068, 5.38, gold, M.brass)
    edge(14.052, 17.681, 0.087, 5.019, stone)
    edge(14.189, 17.743, 0.128, 5.163, dark, M.copper)
    edge(14.481, 18.113, 0.078, 5.598, gold, M.brass)
  }
  for (let j of side) {
    pivot(b, 0, 0, 0, j === 1 ? 0 : PI, () => {
      b.box(0, 13.488, 2.477, 6.491, 1.441, 0.349, blue, M.copper)
      if (k) {
        board(b, 58, 0, 13.485, 2.657, 6.383, 1.407, false, 2)
        for (let a of side) {
          b.box(a * 3.221, 13.481, 2.644, 0.107, 1.419, 0.131, bright, M.brass)
          for (let i = 0; i < 15; i++) {
            let x = a * (3.677 + i * 0.337)
            b.box(x, 13.493, 2.514, 0.131, 0.833, 0.25, white, marble)
            if (k === 2) b.box(x, 13.504, 2.653, 0.044, 0.703, 0.036, stone, marble)
          }
        }
      }
      if (k === 2)
        for (let i = -25; i <= 25; i++) {
          b.box(0.342 * i, 14.278, 2.624, 0.209, 0.202, 0.221, white, marble)
        }
    })
    b.box(j * 6.613, 15.132, 0, 2.567, 0.733, 2.787, lime, marble)
    b.box(j * 6.613, 15.528, 0, 2.864, 0.137, 3.11, gold, M.brass)
    urn(b, k, j * 6.613, 15.596, 0, true)
  }
}
