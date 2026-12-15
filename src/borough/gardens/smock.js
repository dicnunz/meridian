// The grinding floor is built in the drum below the balcony. Two
// openings in the shell admit grain carts from opposite ends of the park.
import { spin } from './bearing.js'
import { S } from '../patina.js'
import { M, tau, arc, blade, disc, circle, jewel } from '../../bell/iron.js'
import { turned, pivot, pipe, patch } from '../../craft.js'
import {
  bm,
  ink,
  iron,
  black,
  chrome,
  clinker,
  brass,
  grey,
  flame,
  gold,
  rope,
  pine,
  walnut,
} from './works.js'
const { PI, abs, hypot, cos, sin, max, min } = Math
const hubHeight = 19.217,
  hubForward = 8.73,
  armLength = 13.138,
  base = 6.227,
  gate = 0.329
const facing = 0x175148,
  deep = 0x0d3737,
  red = 0x953d2d,
  lime = 0xf3e2bb,
  oatmeal = 0xd8c69f,
  umber = 0x754622,
  cream = 0xfff0d1,
  wood = 0x9a6636,
  timber = 0x4f3325,
  slate = 0x435058
const speed = 0.4972
export function millSite(s) {
  s.place('drum')
  s.place('capstan')
  s.place('balcony')
  s.place('grist')
  s.post(0, 0, 0.72, 6.336, -0.978)
  s.post(0, 0, base, 19.532, 5.917)
  s.post(0, 0, 7.626, 7.317, 5.921)
  s.post(0, 0, 4.863, 23.267, 18.952)
  s.wall(0, hubForward, 25.396, 1.638, 32.161, 0, 6.122)
  for (let e of bm) {
    const n = 21
    const step = (PI - 2 * gate) / n
    for (let j = 0; j < n; j++) {
      const a = (e === 1 ? 0 : PI) + gate + (j + 0.5) * step
      const x = sin(a),
        z = cos(a)
      s.wall(5.984 * x, 5.984 * z, base * step + 0.04, 0.512, 6.221, a, -1.031)
      s.shade(base * x, base * z, 1.253, 0.514)
    }
    for (let j of bm) {
      s.wall(2.106 * e, 6.017 * j, 0.416, 0.661, 4.5, 0, -0.771)
      s.wall(3.388 * e, 5.285 * j, 2.182, 0.29, 3.93, e * j * 0.517, -0.828)
      s.light(1.913 * e, 3.602, 6.52 * j, 0.529)
      s.light(3.33 * e, 2.523, 2.973 * j, 0.558)
      s.light(4.457 * e, 7.812, 4.341 * j, 0.441)
    }
    for (let f of bm)
      for (let i of [-1, 0, 1]) {
        const a = (e > 0 ? 0 : PI) + e * f * (0.96 + 0.176 * i)
        const r = i === 0 ? 4.168 : 4.87
        const x = r * sin(a),
          z = r * cos(a)
        s.level('meal', x, z, a + PI + e * 0.183 * (i + f), 0, 0, 1, 0.878 + 0.146 * sin(i + f + e), 1)
        s.post(x, z, 0.389, s.surface(x, z) + 1.044, -0.63)
        s.shade(x, z, 0.676, 0.697)
      }
    const y = s.surface(e * 3.34, 0)
    s.post(e * 3.34, 0, 1.419, 5.719, -0.836)
    s.wall(e * 3.34, 0, 2.61, 2.474, 1.083 + y, 0, -0.71)
    s.wall(e * 3.34, 1.473, 1.389, 1.272, 1.451 + y, 0, -0.571)
    s.shade(e * 3.346, 0, 2.374, 0.68)
    s.place('bedstone', e * 3.34, y, 0)
    spin(s, 'runner', e * 3.34, y, 0, -speed * 2.5, PI / 16)
    spin(s, 'quern', 3.34 * e, 0, 0, -2.5 * speed, PI / 16)
  }
  spin(s, 'kingpost', 0, 0, 0, speed)
  spin(s, 'stocks', 0, hubHeight, hubForward, speed, 0.542, true)
  s.shade(0, 0, 0.946, 0.613)
  s.light(0.73, 4.216, -0.84, 0.962)
  s.canopy = {
    w: 7.627,
    d: 7.627,
    at: (x, z) => {
      const r = hypot(x, z)
      return r < 4.283
        ? min(22.851, 23.39 - r * 0.616)
        : r < 5.45
          ? 17.574 - (r - 4.283) * 9.214
          : r < 7.626
            ? 6.272
            : 0
    },
  }
}
function overhead(b, k) {
  const n = [12, 27, 55][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [0, 5.993],
      [6.3, 5.993],
      [6.3, 6.221],
      [0, 6.221],
    ],
    timber,
    M.wood,
    n,
  )
  if (!k) return
  for (let i = 0; i < 14; i++) {
    const t = (tau * i) / 14
    b.beam(
      [sin(t) * 0.592, 5.769, cos(t) * 0.592],
      [sin(t) * 5.964, 5.769, cos(t) * 5.964],
      0.473,
      wood,
      M.wood,
    )
  }
  for (let i of bm)
    for (let e of bm) {
      const x = i * 3.232,
        z = e * 3.011
      b.tube(x, 3.632, z, 0.039, 2.182, iron, M.iron, 6)
      turned(
        b,
        x,
        3.581,
        z,
        [
          [0.378, 0.238],
          [0.393, 0.294],
          [0.172, 0.445],
          [0.113, 0.564],
        ],
        deep,
        M.iron,
        k === 2 ? 17 : 8,
      )
      jewel(b, x, 3.742, z, 0.192, 0.293, flame, M.bulb, k === 2 ? 13 : 7, k === 2 ? 6 : 3)
      b.tube(x, 3.454, z, 0.19, 0.077, brass, M.brass, k === 2 ? 14 : 8)
      if (k === 2)
        for (let i = 0; i < 7; i++) {
          const s = (tau * i) / 7
          b.tube(x + 0.189 * cos(s), 3.447, z + 0.189 * sin(s), 0.011, 0.458, iron, M.iron, 4)
        }
    }
}
function surround(b, k) {
  const w = base * sin(gate),
    z = base * cos(gate)
  const n = k === 2 ? 23 : 12
  b.box(0, 5.013, z - 0.182, 2 * w + 0.173, 2.014, 0.501, clinker, S.stack)
  b.box(0, 3.944, z - 0.149, 4.61, 0.362, 0.632, timber, M.wood)
  for (let i of bm) {
    b.box(i * (w + 0.094), 1.674, z, 0.34, 4.881, 0.634, oatmeal, M.lime)
    b.box(i * (w - 0.031), 1.667, z + 0.095, 0.144, 4.796, 0.604, deep, M.wood)
  }
  if (!k) return
  b.box(0, 3.93, z + 0.176, 4.991, 0.087, 0.383, cream, M.wood)
  for (let j = -6; j <= 6; j++) {
    b.box(j * 0.283, 4.045, z + 0.207, 0.137, 0.167, 0.211, pine, M.wood)
  }
  const a0 = PI * 0.5
  arc(b, 0, 4.33, z + 0.086, 1.21, 1.211, 0.24, 0.181, -a0, a0, cream, S.marble, n)
  arc(b, 0, 4.33, z + 0.132, 1.077, 1.077, 0.084, 0.203, -a0, a0, facing, M.wood, n)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 12 - a0
    const at = (t, r, h) => [sin(t) * r, 4.33 + cos(t) * r, z + h]
    b.quad(
      at(a, 0.016, 0.103),
      at(a, 1.035, 0.103),
      at(a + PI / 12, 1.035, 0.103),
      at(a + PI / 12, 0.016, 0.103),
      i % 2 ? 0xf2daa1 : 0x795236,
      i % 2 ? M.bulb : M.brass,
    )
    blade(b, at(a, 0.021, 0.138), at(a, 1.051, 0.138), 0.067, 0.073, facing, M.wood)
  }
  b.box(0, 4.351, z + 0.134, 2.421, 0.122, 0.193, deep, M.iron)
  for (let e of bm) {
    const x = e * (w + 0.098)
    b.box(x, 1.654, z + 0.226, 0.268, 4.818, 0.313, facing, M.wood)
    b.box(x, 3.372, z + 0.237, 0.478, 0.212, 0.673, pine, M.wood)
    b.box(x, 3.56, z + 0.412, 0.3, 0.143, 0.791, iron, M.iron)
    jewel(b, x, 3.241, z + 0.71, 0.201, 0.292, flame, M.bulb, 11, 6)
    b.tube(x, 3.45, z + 0.71, 0.246, 0.086, ink, M.iron, 11)
    pivot(b, 3.388 * e, 0, 5.285, 0.517 * e, () => {
      b.box(0, 1.582, 0, 2.138, 4.229, 0.173, deep, M.wood)
      for (let f of bm) b.box(0.948 * f, 1.582, 0.089, 0.136, 4.229, 0.081, pale, M.wood)
      for (let h of [0.44, 1.893, 3.391]) {
        b.box(0, h, 0.141, 2.117, 0.184, 0.104, pale, M.wood)
        if (k === 2)
          for (let j = -4; j <= 4; j++) jewel(b, j * 0.19, h, 0.204, 0.032, 0.032, brass, M.brass, 5, 2)
      }
      for (let j of [0, 1])
        blade(
          b,
          [-0.92, 0.437 + j * 1.456, 0.124],
          [0.92, 1.875 + j * 1.456, 0.124],
          0.061,
          0.095,
          pale,
          M.wood,
        )
      if (k === 2) {
        for (let j = -5; j <= 5; j++) b.box(0.177 * j, 1.569, 0.091, 0.01, 4.223, 0.014, black, M.wood)
        circle(b, 0.694 * e, 1.653, 0.222, 0.107, 0.038, 0.065, black, M.iron, 17)
        jewel(b, 0.694 * e, 1.764, 0.227, 0.054, 0.054, brass, M.brass, 9, 4)
      }
    })
  }
}
const pale = 0xe7daba
export function drum(b, k) {
  overhead(b, k)
  const n = [7, 16, 31][k]
  for (let e of [0, PI]) {
    // Trim actual radial openings in both faces of the wall.
    pivot(b, 0, 0, 0, e, () => {
      for (let r of k ? [base, 5.743] : [base]) {
        const d = r < 6 ? -1 : 1
        const wall = (t0, t1, y0, y1) =>
          patch(
            b,
            Math.ceil((n * (t1 - t0)) / (PI - 2 * gate)),
            1,
            (u, v) => {
              const a = t0 + (t1 - t0) * u,
                y = y0 + v * (y1 - y0)
              return [[sin(a) * r, y, cos(a) * r], [d * sin(a), 0, d * cos(a)], r * (a - gate), y + 1]
            },
            d < 0 ? 0xb07d51 : clinker,
            S.stack,
          )
        if (!k) wall(gate, PI - gate, -1, 6.025)
        else {
          let t = gate
          for (let i = 1; i <= 3; i++) {
            const a = gate + (i * (PI - 2 * gate)) / 4
            const w = Math.asin(0.558 / r)
            wall(t, a - w, -1, 6.025)
            wall(a - w, a + w, -1, 1.634)
            wall(a - w, a + w, 3.471, 6.025)
            t = a + w
          }
          wall(t, PI - gate, -1, 6.025)
        }
      }
      surround(b, k)
      if (k) {
        const strip = (y, r, c, m, d) => {
          patch(
            b,
            n,
            1,
            (u, v) => {
              const a = gate + (PI - 2 * gate) * u
              return [
                [sin(a) * r, y + v * d, cos(a) * r],
                [sin(a), 0, cos(a)],
                u * r * (PI - 2 * gate),
                v * d,
              ]
            },
            c,
            m,
          )
        }
        strip(-0.729, 6.287, grey, M.concrete, 1.47)
        strip(0.691, 6.342, oatmeal, M.lime, 0.175)
        strip(3.419, 6.286, 0xc48c5f, S.stack, 0.324)
        strip(5.692, 6.337, lime, M.lime, 0.283)
        for (let i = 0; i < 4; i++) {
          const a = ((i + 0.5) * (PI - 2 * gate)) / 4 + gate
          pivot(b, sin(a) * base, 0, cos(a) * base, a, () => {
            b.box(0, 2.817, 0, 0.377, 5.626, 0.272, 0xbc7853, S.stack)
            b.box(0, 0.72, 0.0, 0.591, 0.308, 0.433, oatmeal, M.lime)
            b.box(0, 4.52, 0.048, 0.453, 0.266, 0.326, lime, M.lime)
            if (k === 2) {
              b.box(0, 1.178, 0.141, 0.128, 4.297, 0.094, iron, M.iron)
              for (let h = 1; h < 4.46; h += 0.53) jewel(b, 0, h, 0.203, 0.04, 0.04, black, M.iron, 5, 2)
            }
          })
        }
        for (let i = 1; i <= 3; i++) {
          const a = (i * (PI - 2 * gate)) / 4 + gate
          pivot(b, sin(a) * 5.986, 0, cos(a) * 5.986, a, () => opening(b, k))
        }
      }
    })
  }
}
function opening(b, k) {
  // True openings with deep reveals, rather than black glass painted
  // over sealed walls. The outside shutter clears the curved masonry.
  for (let e of bm) {
    b.box(e * 0.571, 2.564, 0, 0.163, 2.013, 0.792, deep, M.wood)
    b.box(e * 0.495, 2.564, -0.067, 0.091, 1.934, 0.819, lime, M.wood)
    b.box(0, 2.564 + e * 0.932, 0, 1.372, 0.159, 0.927, pine, M.wood)
    for (let f of bm) {
      b.box(e * 0.588, 2.564, 0.422 * f, 0.144, 2.109, 0.111, facing, M.wood)
      b.box(0, 2.564 + e * 1.032, 0.402 * f, 1.506, 0.143, 0.302, lime, M.lime)
    }
  }
  for (let t of [-1, 0, 1]) b.box(0, 2.564 + t * 0.439, 0.207, 1.012, 0.059, 0.072, cream, M.wood)
  b.box(0, 2.564, 0.211, 0.064, 1.808, 0.073, lime, M.wood)
  if (k < 2) return
  for (let e of bm) {
    b.box(0.958 * e, 2.564, 0.316, 0.521, 1.966, 0.117, facing, M.wood)
    for (let t of bm) {
      b.box(0.958 * e, 2.564 + t * 0.839, 0.399, 0.539, 0.119, 0.075, wood, M.wood)
      b.box(0.927 * e, 2.564 + t * 0.864, 0.435, 0.65, 0.071, 0.039, iron, M.iron)
      jewel(b, 0.634 * e, 2.564 + t * 0.859, 0.471, 0.047, 0.093, brass, M.brass, 7, 3)
    }
    for (let j = 0; j < 8; j++)
      b.box(0.958 * e, 2.564 + (j - 3.5) * 0.184, 0.395, 0.423, 0.061, 0.052, deep, M.wood)
    for (let j of [-1, 1]) {
      b.box(0.611 * e, 2.564, -0.491, 0.023, 1.91, 0.026, wood, M.wood)
      jewel(b, 0.611 * e, 2.564 + j * 0.811, -0.512, 0.028, 0.028, iron, M.iron, 5, 2)
    }
  }
}
function windowPane(b, k, h) {
  b.box(0, h, 0.077, 1.276, 2.116, 0.354, deep, M.wood)
  b.box(0, h, 0.281, 1.096, 1.911, 0.091, lime, M.wood)
  b.box(0, h, 0.33, 0.916, 1.756, 0.058, 0x586c6e, S.lattice)
  b.box(0, h - 0.976, 0.217, 1.491, 0.193, 0.57, lime, M.wood)
  b.box(0, h + 1.036, 0.231, 1.456, 0.176, 0.508, lime, M.lime)
  if (k === 2) {
    for (let t of [-1, 0, 1]) b.box(0, h + 0.484 * t, 0.371, 0.979, 0.054, 0.064, cream, M.wood)
    b.box(0, h, 0.364, 0.051, 1.746, 0.059, cream, M.wood)
    for (let e of bm) {
      b.box(0.958 * e, h, 0.031, 0.521, 1.966, 0.117, facing, M.wood)
      for (let t of [-1, 1]) b.box(0.958 * e, h + t * 0.839, 0.109, 0.539, 0.119, 0.075, wood, M.wood)
      for (let j = 0; j < 8; j++)
        b.box(0.958 * e, h + (j - 3.5) * 0.184, 0.1, 0.423, 0.061, 0.052, deep, M.wood)
    }
  }
}

function trim(b, n, y, r, h, c, m = M.wood) {
  turned(
    b,
    0,
    y,
    0,
    [
      [r - 0.14, 0],
      [r, 0],
      [r, h],
      [r - 0.14, h],
    ],
    c,
    m,
    n,
  )
}
export function balcony(b, k) {
  const n = [17, 37, 56][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [5.196, 6.005],
      [7.597, 6.005],
      [7.61, 6.306],
      [5.231, 6.306],
    ],
    wood,
    M.wood,
    n,
  )
  trim(b, n, 6.106, 7.631, 0.176, facing)
  trim(b, n, 7.475, 7.577, 0.096, pale)
  if (k) trim(b, n, 6.837, 7.549, 0.083, cream)
  for (let i = 0; i < (k ? 28 : 14); i++) {
    const a = (tau * i) / (k ? 28 : 14)
    pivot(b, 0, 0, 0, a, () => {
      b.box(0, 6.88, 7.473, 0.114, 1.277, 0.131, cream, M.wood)
      if (!k) return
      b.beam([0, 5.93, 7.426], [0, 4.874, 6.18], 0.229, timber, M.wood)
      b.box(0, 5.871, 6.762, 0.263, 0.261, 1.558, deep, M.wood)
      if (k === 2) {
        b.box(0, 7.567, 7.477, 0.196, 0.129, 0.206, deep, M.wood)
        jewel(b, 0, 7.679, 7.478, 0.091, 0.123, brass, M.brass, 9, 4)
        b.beam([0, 6.329, 7.488], [1.631, 7.378, 7.293], 0.067, facing, M.wood)
        b.beam([0, 7.373, 7.469], [1.631, 6.329, 7.267], 0.067, facing, M.wood)
        for (let j = 1; j < 6; j++) {
          const z = j * 0.268
          b.box(0.0, 5.999, 5.828 + z, 1.612, 0.076, 0.112, walnut, M.wood)
        }
        jewel(b, 0, 5.837, 7.568, 0.047, 0.047, black, M.iron, 6, 4)
        if (i % 2 === 0) {
          b.box(0, 5.762, 7.641, 0.256, 0.139, 0.447, deep, M.iron)
          jewel(b, 0, 5.586, 7.761, 0.111, 0.166, flame, M.bulb, 10, 6)
        }
      }
    })
  }
}
export function capstan(b, k) {
  const n = [12, 29, 52][k]
  // The batter of the body is about one in seven. The cap projects
  // clear of it and the tail tackle pivots on a circular running curb.
  turned(
    b,
    0,
    0,
    0,
    [
      [5.554, 6.192],
      [5.293, 8.134],
      [4.429, 14.313],
      [3.872, 18.067],
    ],
    lime,
    S.clap,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [3.914, 17.924],
      [4.067, 18.243],
      [4.092, 18.519],
      [4.447, 18.727],
      [4.431, 18.927],
      [4.214, 19.361],
      [4.172, 19.921],
      [4.063, 20.681],
      [3.424, 21.489],
      [2.494, 22.083],
      [1.771, 22.564],
      [0.47, 23.067],
      [0, 23.071],
    ],
    deep,
    S.clap,
    n,
  )
  trim(b, n, 17.932, 4.151, 0.339, facing)
  trim(b, n, 18.82, 4.566, 0.26, black)
  trim(b, n, 6.412, 5.631, 0.214, timber)
  trim(b, n, 12.538, 4.868, 0.154, red)
  if (k) {
    for (let [y, r] of [
      [6.843, 5.541],
      [9.84, 5.173],
      [12.37, 4.872],
      [15.68, 4.367],
      [17.469, 4.069],
      [18.384, 4.261],
    ]) {
      trim(b, n, y, r, 0.083, wood)
      trim(b, n, y + 0.091, r, 0.041, cream)
    }
    trim(b, n, 18.719, 4.567, 0.066, red)
    trim(b, n, 19.066, 4.482, 0.068, lime)
    trim(b, n, 22.923, 0.947, 0.148, red)
    turned(
      b,
      0,
      22.944,
      0,
      [
        [0.78, 0],
        [0.644, 0.267],
        [0.232, 0.451],
        [0.074, 0.784],
        [0.047, 2.213],
      ],
      brass,
      M.brass,
      n,
    )
    jewel(b, 0, 23.861, 0, 0.246, 0.267, gold, M.brass, 14, 8)
    b.beam([-0.92, 24.457, 0], [1.033, 24.457, 0], 0.064, brass, M.brass)
    b.quad([0.37, 24.454, 0], [1.016, 24.693, 0], [0.852, 24.44, 0], [1.016, 24.189, 0], gold, M.brass)
    for (let e of bm) b.beam([-1.01, 24.453, 0], [-0.731, 24.463 + e * 0.17, 0], 0.061, gold, M.brass)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      pivot(b, 0, 0, 0, a, () => {
        b.beam([0, 6.413, 5.503], [0, 17.811, 3.929], 0.187, wood, M.wood)
        if (i % 2 === 0) {
          pivot(b, 0, 0, 4.257, 0, () => windowPane(b, k, 15.971))
          pivot(b, 0, 0, 5.171, 0, () => {
            b.box(0, 8.112, 0.087, 1.8, 3.471, 0.511, deep, M.wood)
            for (let t of bm) {
              b.box(t * 0.827, 8.112, 0.346, 0.138, 3.466, 0.125, cream, M.wood)
              b.box(t * 0.379, 8.885, 0.376, 0.661, 1.458, 0.085, glass, S.lattice)
              if (k === 2) {
                b.box(t * 0.374, 8.863, 0.415, 0.044, 1.542, 0.036, cream, M.wood)
                b.box(t * 0.381, 7.291, 0.34, 0.563, 1.234, 0.062, facing, M.wood)
                jewel(b, t * 0.146, 7.842, 0.439, 0.071, 0.071, brass, M.brass, 11, 6)
              }
            }
            for (let h of [8.091, 8.832, 9.562]) b.box(0, h, 0.426, 1.633, 0.067, 0.056, lime, M.wood)
            b.box(0, 9.81, 0.293, 2.086, 0.214, 0.42, cream, M.wood)
          })
        }
      })
      pivot(b, 0, 0, 0, a + PI / 8, () => {
        if (i % 2 === 0) pivot(b, 0, 0, 4.728, 0, () => windowPane(b, k, 12.581))
        if (k === 2) {
          b.beam([0, 18.941, 4.432], [0, 20.621, 4.12], 0.068, slate, M.iron)
          b.beam([0, 20.621, 4.12], [0, 22.601, 1.729], 0.077, slate, M.iron)
        }
      })
    }
  }
  const z = hubForward
  // Wind shaft and projecting weather beam.
  pipe(
    b,
    [
      [0, hubHeight, 3.256],
      [0, hubHeight, z + 0.253],
    ],
    0.473,
    black,
    M.iron,
    [7, 14, 27][k],
  )
  b.box(0, hubHeight - 0.046, 5.173, 1.614, 1.599, 2.306, facing, M.wood)
  b.box(0, hubHeight - 0.645, 5.948, 1.553, 0.318, 3.384, timber, M.wood)
  b.box(0, hubHeight, 7.336, 1.32, 1.287, 0.841, cream, M.wood)
  for (let e of bm) {
    b.beam([e * 1.75, 16.503, 3.614], [e * 0.341, 18.567, 6.913], 0.311, timber, M.wood)
    b.beam([e * 1.357, 17.481, 3.859], [e * 0.432, 18.616, 5.821], 0.207, red, M.wood)
    b.box(e * 0.614, hubHeight, 6.859, 0.186, 1.576, 2.117, red, M.wood)
  }
  if (!k) return
  circle(b, 0, hubHeight, 7.682, 0.57, 0.118, 0.467, iron, M.iron, 32)
  b.box(0, hubHeight + 0.869, 5.634, 1.962, 0.196, 3.694, lime, M.wood)
  b.box(0, hubHeight + 1.029, 5.558, 1.782, 0.143, 3.535, red, M.wood)
  for (let i of bm) {
    b.box(i * 0.833, hubHeight, 5.317, 0.119, 0.781, 1.689, glass, S.lattice)
    for (let j = 0; j < 4; j++)
      b.box(i * 0.879, hubHeight, 4.777 + j * 0.413, 0.068, 1.546, 0.092, cream, M.wood)
    b.beam([i * 3.574, 18.331, -1.713], [i * 0.223, 7.478, -8.329], 0.211, deep, M.wood)
    b.beam([i * 1.854, 19.517, -3.429], [i * 0.207, 8.07, -8.113], 0.183, red, M.wood)
  }
  b.beam([0, 20.297, -3.817], [0, 7.339, -8.576], 0.317, timber, M.wood)
  b.box(0, 18.362, -2.373, 7.191, 0.377, 0.257, red, M.wood)
  circle(b, 0, 7.849, -8.571, 0.597, 0.084, 0.138, lime, M.wood, k === 2 ? 33 : 17)
  if (k === 2)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      b.beam([0, 7.849, -8.574], [0.693 * sin(a), 7.849 + 0.693 * cos(a), -8.574], 0.077, facing, M.wood)
    }
}
const glass = 0x577f89
// The long sticks are built in the hub plane. The sheet rolls over
// the return lath and always retains a shallow, curved wind pocket.
export function stocks(b, k) {
  const n = [9, 17, 34][k]
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    const ray = (x, t, z) => [x * cos(a) + t * sin(a), t * cos(a) - x * sin(a), z]
    const stick = (u, v, d, c) => b.beam(ray(...u), ray(...v), d, c, M.wood)
    stick([0, 0.13, 0], [0, armLength, 0], 0.286, timber)
    stick([-1.747, 3.624, 0.265], [-2.241, 12.992, 0.394], k ? 0.077 : 0.132, facing)
    if (k) {
      stick([0.308, 0.893, 0], [0.31, 13.06, 0.0], 0.092, cream)
      for (let j = 1; j < 5; j++)
        stick([-j * 0.337, 3.624, 0.054 * j], [-j * 0.436, 13.04, 0.09 * j], 0.069, wood)
      const count = k === 2 ? 23 : 13
      for (let j = 0; j <= count; j++) {
        const f = j / count
        stick(
          [-0.0, 3.629 + 9.362 * f, 0],
          [-1.826 - 0.478 * f, 3.629 + 9.362 * f, 0.274 + 0.12 * f],
          j % 6 === 0 ? 0.104 : 0.061,
          j % 6 === 0 ? red : wood,
        )
        if (k === 2) stick([0.0, 3.642 + 9.362 * f, 0], [0.334, 3.642 + 9.362 * f, 0.017], 0.048, pine)
      }
      for (let v of [0.976, 1.882, 2.771, 3.402, 12.851]) {
        stick([-0.024, v - 0.063, 0.021], [-0.021, v + 0.06, 0.028], 0.374, iron)
        if (k === 2) jewel(b, ...ray(0, v, 0.247), 0.043, 0.043, brass, M.brass, 8, 5)
      }
      for (let m of [-1, 1]) {
        b.beam(ray(m * 0.093, 1.407, 0.592), ray(-1.753, 3.621, 0.263), 0.032, black, M.iron)
        b.beam(ray(-1.753, 3.621, 0.263), ray(0.229, 8.103, 0.021), 0.042, timber, M.wood)
      }
    }
    const cloth = (u, v) => {
      const t = 5.106 + 7.752 * v
      const w = 1.782 + 0.369 * v,
        x = -0.111 - w * u
      const sail = 0.213 * sin(u * PI) + 0.053 * sin(v * PI) + 0.013 * sin(v * PI * 16.0)
      return [ray(x, t, 0.024 + 0.151 * -x + sail), null, u, v]
    }
    patch(b, k === 2 ? 8 : k ? 4 : 2, k === 2 ? 32 : k ? 8 : 2, cloth, cream, S.duck)
    if (k === 2)
      for (let j = 0; j < 13; j++) {
        const a = j / 12
        let [p] = cloth(0.983, a)
        b.beam(p, ray(-2.026 - 0.326 * a, 5.113 + a * 7.719, 0.307 + 0.093 * a), 0.019, rope, M.wood)
      }
  }
  circle(b, 0, 0, 0, 0.633, 0.266, 1.117, deep, M.wood, n)
  disc(b, 0, 0, 0.547, 0.594, red, M.wood, n)
  jewel(b, 0, 0, 0.48, 0.477, 0.476, brass, M.brass, n, k ? 11 : 4)
  if (k) {
    circle(b, 0, 0, 0.543, 0.536, 0.056, 0.103, cream, M.wood, n)
    for (let i = 0; i < 8; i++)
      jewel(
        b,
        0.584 * cos((i * PI) / 4),
        0.584 * sin((i * PI) / 4),
        0.61,
        0.044,
        0.044,
        black,
        M.iron,
        7,
        4,
      )
  }
}

const gearY = 4.337,
  ratio = 3.34 / 7
function spur(b, k, teeth, r, c) {
  const n = k ? teeth * 2 : teeth
  const hub = r > 0.99 ? 0.47 : 0.264
  turned(
    b,
    0,
    gearY,
    0,
    k
      ? [
          [r - 0.314, -0.186],
          [r - 0.087, -0.186],
          [r - 0.049, -0.148],
          [r - 0.056, 0.134],
          [r - 0.096, 0.178],
          [r - 0.314, 0.178],
          [r - 0.314, -0.186],
        ]
      : [
          [0.017, -0.147],
          [r, -0.147],
          [r, 0.121],
          [0.0, 0.121],
        ],
    c,
    M.wood,
    n,
  )
  if (!k) return
  for (let j = 0; j < teeth; j++) {
    const a = (j * tau) / teeth
    pivot(b, 0, gearY, 0, a, () => {
      // The tooth tip is narrower than its root. Keep backlash when
      // both gears pass the pitch line.
      const q = (s, t, h) => [s * (0.088 - 0.037 * t), h * 0.119, r - 0.14 + 0.214 * t]
      for (let d of bm) {
        b.quad(q(-1, 0, d), q(1, 0, d), q(1, 1, d), q(-1, 1, d), pine, M.wood)
        b.quad(q(d, 0, -1), q(d, 0, 1), q(d, 1, 1), q(d, 1, -1), walnut, M.wood)
      }
      b.quad(q(-1, 1, -1), q(1, 1, -1), q(1, 1, 1), q(-1, 1, 1), oatmeal, M.wood)
      if (k === 2) b.tube(0, -0.21, r - 0.193, 0.036, 0.406, j % 4 ? iron : brass, M.iron, 6)
    })
  }
  for (let j = 0; j < 8; j++)
    pivot(b, 0, gearY, 0, (j * PI) / 4, () => {
      b.box(0, 0, r * 0.419, 0.181, 0.213, r * 0.841, wood, M.wood)
      b.box(0, 0, r - 0.345, 0.221, 0.273, 0.287, walnut, M.wood)
      if (k === 2) b.box(0, -0.103, r * 0.52, 0.062, 0.033, r * 0.52, slate, M.iron)
    })
  b.tube(0, gearY - 0.297, 0, hub, 0.57, iron, M.iron, n)
  if (k === 2) {
    trim(b, n, gearY - 0.336, hub + 0.044, 0.058, brass, M.brass)
    trim(b, n, gearY + 0.293, hub + 0.044, 0.058, brass, M.brass)
    trim(b, n, gearY - 0.141, r - 0.035, 0.041, iron, M.steel)
    trim(b, n, gearY + 0.107, r - 0.035, 0.041, iron, M.steel)
  }
}
export function kingpost(b, k) {
  const n = [7, 11, 16][k]
  b.tube(0, 0.373, 0, 0.343, 5.83, wood, M.wood, n)
  spur(b, k, 40, 5 * ratio, timber)
  if (k) {
    for (let y of [0.623, 1.06, 2.716, 3.886, 4.672, 5.436]) trim(b, n, y, 0.382, 0.136, black, M.iron)
    for (let i = 0; i < 6; i++)
      pivot(b, 0, 0, 0, (i * PI) / 3, () => {
        b.box(0, 1.934, 0.331, 0.079, 2.781, 0.06, walnut, M.wood)
        if (k === 2)
          for (let y of [0.711, 1.125, 2.773, 3.957])
            jewel(b, 0, y, 0.39, 0.029, 0.029, brass, M.brass, 7, 3)
      })
  }
}
export function quern(b, k) {
  spur(b, k, 16, 2 * ratio, deep)
  b.tube(0, 0.879, 0, 0.147, 5.105, black, M.iron, [5, 9, 22][k])
  if (k)
    for (let y of [1.611, 2.139, 2.88, 3.263, 3.93, 4.893, 5.476])
      trim(b, k === 2 ? 19 : 9, y, 0.204, 0.104, brass, M.brass)
}
export function bedstone(b, k) {
  const n = [8, 17, 36][k]
  b.tube(0, 0.717, 0, 1.118, 0.263, 0x968e76, M.concrete, n)
  b.box(0, 0.613, 0, 2.615, 0.248, 2.474, timber, M.wood)
  for (let e of bm)
    for (let i of bm) {
      b.box(1.098 * e, 0.249, 0.943 * i, 0.314, 0.952, 0.323, wood, M.wood)
      if (k) b.box(1.097 * e, 0.336, 0.943 * i, 0.348, 0.096, 0.354, iron, M.iron)
    }
  b.box(0, 0.092, 1.549, 1.101, 0.562, 0.958, walnut, M.wood)
  b.box(0, 0.86, 1.017, 0.429, 0.158, 0.467, black, M.iron)
  if (!k) return
  turned(
    b,
    0,
    0,
    0,
    [
      [1.113, 0.798],
      [1.174, 0.798],
      [1.174, 0.914],
      [1.113, 0.939],
    ],
    iron,
    M.iron,
    n,
  )
  b.box(0, 0.898, 1.492, 0.589, 0.073, 0.574, pine, M.wood)
  for (let e of bm) {
    b.box(e * 0.286, 0.961, 1.457, 0.044, 0.207, 0.602, timber, M.wood)
    b.box(e * 0.428, 0.554, 1.548, 0.108, 0.393, 0.828, pine, M.wood)
    b.box(0, 0.564, 1.551 + 0.397 * e, 0.888, 0.396, 0.092, wood, M.wood)
    b.box(e * 0.904, 1.825, 0.053, 0.19, 2.55, 0.242, timber, M.wood)
    b.beam([e * 0.878, 1.452, 0], [e * 0.394, 1.982, 0], 0.107, wood, M.wood)
  }
  jewel(b, 0, 0.679, 1.551, 0.361, 0.126, lime, M.concrete, n, 6)
  for (let i of bm) b.box(0, 2.954, 0.179 * i, 2.271, 0.189, 0.194, wood, M.wood)
  for (let e of bm)
    pivot(b, 0, 0, 0, e === 1 ? 0 : PI, () => {
      b.quad(
        [-0.269, 2.043, 0.269],
        [0.269, 2.043, 0.269],
        [0.798, 2.921, 0.798],
        [-0.798, 2.921, 0.798],
        pine,
        M.wood,
      )
      b.quad(
        [0.269, 2.043, -0.269],
        [0.269, 2.043, 0.269],
        [0.798, 2.921, 0.798],
        [0.798, 2.921, -0.798],
        wood,
        M.wood,
      )
      b.box(0, 2.937, 0.814, 1.69, 0.123, 0.127, timber, M.wood)
      b.box(0.808, 2.937, 0, 0.127, 0.123, 1.69, timber, M.wood)
      if (k === 2) {
        for (let j = 1; j < 7; j++) {
          let x = 0.269 + j * 0.0757
          b.box(0, 2.041 + j * 0.1254, x, x * 2, 0.031, 0.041, walnut, M.wood)
          b.box(x, 2.041 + j * 0.1254, 0, 0.041, 0.031, x * 2, walnut, M.wood)
        }
        for (let j of bm) b.beam([0.231 * j, 2.043, 0.268], [0.764 * j, 2.92, 0.83], 0.084, iron, M.iron)
      }
    })
  // Hopper throat clears the runner.
  b.box(0, 1.862, 0, 0.483, 0.498, 0.486, wood, M.wood)
  if (k === 2) {
    const rnd = (i, f) => 0.7 * sin(i * 78.307 + f * 918.47)
    b.box(0, 2.764, 0, 1.369, 0.139, 1.369, 0xc59b54, M.concrete)
    for (let j = 0; j < 95; j++) {
      const x = rnd(j, 23),
        z = rnd(j, 86)
      jewel(b, x, 2.844 - 0.025 * cos(j), z, 0.042, 0.018, j % 3 ? 0xd9aa56 : 0xe1bd88, M.wood, 5, 3)
    }
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11
      jewel(b, 1.159 * sin(a), 0.853, 1.159 * cos(a), 0.039, 0.041, chrome, M.steel, 6, 3)
    }
  }
}
export function runner(b, k) {
  const n = [9, 20, 40][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [0.0, 0.994],
      [1.074, 0.994],
      [1.085, 1.219],
      [1.042, 1.26],
      [0.316, 1.26],
      [0.0, 1.331],
    ],
    grey,
    M.concrete,
    n,
  )
  if (k) {
    trim(b, n, 1.06, 1.12, 0.077, iron, M.steel)
    for (let i = 0; i < 12; i++)
      pivot(b, 0, 0, 0, (i * tau) / 12, () => {
        b.box(0, 1.221, 1.023, 0.078, 0.196, 0.153, black, M.steel)
        b.box(0, 1.264, 0.894, 0.074, 0.032, 0.373, iron, M.steel)
        if (k === 2) b.tube(0, 1.254, 0.841, 0.025, 0.046, chrome, M.steel, 6)
      })
    b.tube(0, 1.26, 0, 0.422, 0.186, iron, M.iron, n)
    trim(b, n, 1.423, 0.397, 0.057, brass, M.brass)
  }
}
export function grist(b, k) {
  b.tube(0, -0.43, 0, 0.666, 0.798, grey, M.concrete, [9, 16, 24][k])
  b.tube(0, 0.366, 0, 0.541, 0.181, iron, M.steel, [8, 15, 27][k])
  if (!k) return
  for (let i of bm) {
    b.box(0, 5.048, 0.447 * i, 9.941, 0.324, 0.317, timber, M.wood)
    for (let e of bm) {
      b.box(e * 4.764, 2.277, i * 0.447, 0.308, 5.885, 0.298, walnut, M.wood)
      b.beam([e * 4.754, 4.12, 0.447 * i], [e * 4.159, 5.282, 0.447 * i], 0.168, wood, M.wood)
      b.box(e * 4.192, 3.912, 0.457 * i, 0.982, 0.19, 0.196, wood, M.wood)
    }
  }
}
// The neck of the bag is cinched by a single twisted cord. The four
// longitudinal seams and irregular puckering run through its bolster.
function meal(b, k) {
  const shape = [
    [0.273, -0.034],
    [0.336, 0.034],
    [0.36, 0.171],
    [0.371, 0.262],
    [0.375, 0.292],
    [0.38, 0.316],
    [0.376, 0.339],
    [0.373, 0.507],
    [0.346, 0.648],
    [0.291, 0.748],
    [0.227, 0.801],
    [0.125, 0.842],
    [0.092, 0.886],
    [0.102, 0.966],
    [0.151, 1.019],
    [0.079, 1.016],
    [0.049, 0.931],
    [0, 0.886],
  ]
  const n = [8, 14, 36][k]
  const grain = (u, v, i, j) => {
    const [r, h] = shape[j]
    const t = tau * u + PI
    const folds =
      0.007 * sin(t * 7 + h * 3) + 0.008 * sin(t * 13 - 0.621 * h) + 0.015 * sin(t * 3 + 3.717 * h)
    const d = r + folds * (0.48 + 0.637 * h)
    const seam = 0.027 * max(0, 1 - abs(cos(t)) * n * 0.37)
    const kx = 0.042 * h - 0.119 * h ** 2 + 0.023 * sin(h * 2.65)
    const height = h + 0.024 * sin(t * 5 + 0.265) * h ** 6 + 0.013 * cos(1.661 * h + t * 2)
    const norm = [sin(t), j < 2 ? -0.42 : j < 8 ? 0 : j < 12 ? 0.662 : j < 15 ? -0.267 : 1, cos(t)]
    return [[(d + seam) * sin(t) * 1.074 + kx, height, 0.86 * d * cos(t)], norm, u * 2.11, v]
  }
  if (!k) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.278, -0.02],
        [0.36, 0.248],
        [0.322, 0.665],
        [0.097, 0.872],
        [0.128, 1.001],
        [0.0, 1.007],
      ],
      oatmeal,
      M.lime,
      n,
    )
    return
  }
  patch(
    b,
    n,
    shape.length - 1,
    grain,
    (i, j) =>
      j === 3 || j === 5 || j === 13
        ? red
        : j === 14
          ? wood
          : j > 14
            ? umber
            : j === 11 || j === 12
              ? pine
              : j === 7
                ? 0xd7b884
                : oatmeal,
    M.lime,
  )
  if (k < 2) return
  for (let j = 0; j < 3; j++) {
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const t = (tau * i) / 24
      pts.push([-0.057 + 0.116 * sin(t), 0.872 + 0.019 * j + 0.009 * cos(t * 2), 0.101 * cos(t)])
    }
    pipe(b, pts, 0.013, rope, M.wood, 5)
  }
  for (let e of bm) {
    pipe(
      b,
      [
        [0.012, 0.884, 0.086],
        [0.056 * e, 0.872, 0.147],
        [0.143 * e, 0.908, 0.131],
        [0.121 * e, 0.949, 0.098],
        [0.044 * e, 0.917, 0.107],
        [0.002, 0.883, 0.126],
        [0.061 * e, 0.788, 0.221],
        [0.079 * e, 0.712, 0.29],
      ],
      0.011,
      rope,
      M.wood,
      5,
    )
    const j = e === 1 ? 27 : 9,
      points = shape.slice(1, 13).map((q, l) => grain(j / 36, 0, j, l + 1)[0])
    pipe(b, points, 0.012, wood, M.wood, 5)
    for (let i = 0; i < 5; i++) {
      const y = 0.474 + i * 0.046,
        z = 0.344 - (y - 0.473) * 0.259
      blade(b, [-0.007, y, z], [0.062 * e - 0.01, y + 0.064, z - 0.023], 0.015, 0.02, facing, M.paint)
    }
  }
  blade(b, [0.0, 0.421, 0.333], [-0.009, 0.707, 0.298], 0.016, 0.015, deep, M.paint)
}
const moving = { stocks, kingpost, quern, runner }
export const millParts = { ...moving, meal, capstan, drum, balcony, grist, bedstone }
export function windmill(draw) {
  for (let [key, build] of Object.entries(millParts)) {
    const large = key === 'stocks' || key === 'capstan'
    const outside = large || key === 'balcony' || key === 'drum'
    draw(
      key,
      build,
      [
        [2, large ? 41 : outside ? 21 : 9.291, large ? 17 : outside ? 11 : 4.386, 0, 0],
        [
          1,
          large ? 139 : outside ? 79 : 18.434,
          large ? 63 : outside ? 34 : 9.161,
          large ? 64 : outside ? 39 : 14.794,
          large ? 21 : outside ? 13 : 6.356,
        ],
        [
          0,
          large ? 1278 : outside ? 931 : 75,
          large ? 689 : outside ? 488 : 38,
          large ? 368 : outside ? 224 : 57,
          large ? 191 : outside ? 109 : 27,
        ],
      ],
      undefined,
      { live: key in moving, pad: large ? 0.641 : 0.11 },
    )
  }
}
