// Ampère. A battery of enamel insulators around the foot of a vertical
// axis turbine. Each twisted blade has a round nose and a thin return.
import { spin } from './bearing.js'
import { S } from '../patina.js'
import { M, tau, jewel } from '../../bell/iron.js'
import { turned, pivot, pipe, pathOf, patch } from '../../craft.js'
import { bm, ink, iron, black, chrome, brass, grey, flame, chalk } from './works.js'
const { PI, cos, sin } = Math
const patina = 0x326960,
  copper = 0xbc6736,
  light = 0xedd2a4,
  slate = 0x284044,
  gold = 0xf8c466,
  silk = 0xf5edd3,
  glass = 0x547e81,
  teal = 0x4a9796
export function generator(s) {
  s.place('generator')
  spin(s, 'helix', 0, 0, 0, 1.371, 0.48)
  spin(s, 'flux', 0, 0, 0, -2.742, 0.37)
  s.post(0, 0, 5.227, 0.344)
  s.post(0, 0, 2.687, 4.136)
  s.post(0, 0, 3.524, 19.126, 4.042)
  s.post(0, 0, 0.26, 22.236, 18.741)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const x = 3.922 * sin(a),
      z = 3.922 * cos(a)
    s.post(x, z, 0.411, 2.426)
    s.light(x, 0.797, z, 0.421)
    s.shade(x, z, 1.371, 0.451)
  }
  s.light(0, 4.239, 0, 1.649)
  s.light(0, 18.319, 0, 1.579)
  s.shade(0, 0, 4.841, 0.597)
}
function ring(b, n, r, h, c, m = M.brass, w = 0.159, d = 0.134) {
  turned(
    b,
    0,
    h,
    0,
    [
      [r - w, -d * 0.5],
      [r, -d * 0.5],
      [r, d * 0.5],
      [r - w, d * 0.5],
      [r - w, -d * 0.5],
    ],
    c,
    m,
    n,
  )
}
function terminal(b, k, g) {
  b.tube(0, 0.211, 0, 0.343, 0.487, black, M.iron, k === 2 ? 19 : 8)
  b.tube(0, 0.659, 0, 0.174, 1.341, silk, S.porcelain, k === 2 ? 22 : 8)
  if (k) {
    for (let j = 0; j < (k === 2 ? 7 : 4); j++) {
      const y = 0.711 + (1.104 * j) / (k === 2 ? 7 : 4)
      turned(
        b,
        0,
        y,
        0,
        [
          [0.158, 0.001],
          [0.302, 0.0],
          [0.291, 0.066],
          [0.173, 0.127],
        ],
        j % 2 ? 0x90b3a8 : chalk,
        S.porcelain,
        k === 2 ? 14 : 7,
      )
    }
    ring(b, 12, 0.351, 0.541, brass)
    ring(b, 12, 0.244, 1.93, chrome, M.steel)
  }
  jewel(
    b,
    0,
    2.162,
    0,
    0.242,
    0.245,
    g % 3 ? brass : flame,
    g % 3 ? M.brass : M.bulb,
    [5, 9, 17][k],
    [3, 5, 8][k],
  )
  if (k === 2) {
    b.tube(0, 2.351, 0, 0.124, 0.156, black, M.iron, 10)
    jewel(b, 0, 2.481, 0, 0.106, 0.109, chrome, M.steel, 10, 6)
  }
}
export function alternator(b, k) {
  const n = [13, 27, 52][k]
  turned(
    b,
    0,
    0,
    0,
    k
      ? [
          [5.224, -0.429],
          [5.224, 0.171],
          [5.162, 0.213],
          [5.016, 0.231],
          [4.964, 0.328],
          [2.469, 0.328],
          [2.431, 0.401],
          [2.421, 0.801],
          [2.16, 0.801],
        ]
      : [
          [5.21, -0.413],
          [5.21, 0.292],
          [2.431, 0.295],
          [2.431, 0.8],
          [0, 0.8],
        ],
    0x948b7c,
    M.concrete,
    n,
  )
  if (k) {
    ring(b, n, 5.241, 0.116, ink, M.iron, 0.149, 0.111)
    ring(b, n, 4.802, 0.331, gold, M.brass, 0.163, 0.029)
    ring(b, n, 4.539, 0.33, iron, M.iron, 0.032, 0.017)
    ring(b, n, 4.064, 0.33, patina, M.copper, 0.329, 0.017)
    ring(b, n, 3.128, 0.331, black, M.iron, 0.049, 0.015)
    ring(b, n, 2.543, 0.633, slate, M.iron, 0.318, 0.173)
  }
  const duct = [
    [2.04, 0.748],
    [2.241, 0.897],
    [2.239, 1.144],
    [1.863, 1.499],
    [1.831, 2.83],
    [2.108, 3.108],
    [2.173, 3.453],
    [2.043, 3.597],
    [0.791, 3.611],
    [0.636, 4.748],
    [0, 4.762],
  ]
  turned(
    b,
    0,
    0,
    0,
    k
      ? duct
      : [
          [2.218, 0.659],
          [1.897, 1.449],
          [2.067, 3.377],
          [0.648, 3.396],
          [0, 5.16],
        ],
    ink,
    M.iron,
    n,
  )
  if (k) {
    ring(b, n, 2.256, 1.161, copper, M.copper, 0.276, 0.166)
    ring(b, n, 2.287, 1.094, brass, M.brass, 0.233, 0.061)
    ring(b, n, 2.217, 3.327, brass, M.brass, 0.224, 0.248)
    ring(b, n, 2.259, 3.399, light, M.bulb, 0.191, 0.057)
    ring(b, n, 2.181, 3.116, gold, M.brass, 0.289, 0.047)
    ring(b, n, 1.132, 3.617, brass, M.brass, 0.562, 0.211)
    ring(b, n, 0.873, 3.793, chrome, M.steel, 0.311, 0.067)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const at = (a, r, h) => [r * sin(a), h, r * cos(a)]
    pivot(b, 0, 0, 0, a, () => {
      pivot(b, 0, 0, 3.922, 0, () => terminal(b, k, i))
      if (k) {
        b.box(0, 2.143, 1.789, 0.737, 1.533, 0.176, patina, M.copper)
        b.box(0, 2.142, 1.92, 0.618, 1.321, 0.197, iron, M.iron)
        b.box(0, 2.116, 2.034, 0.513, 0.794, 0.104, grey, S.louver)
        b.box(0, 2.657, 2.036, 0.471, 0.184, 0.097, flame, M.bulb)
        for (let d of bm) {
          b.box(d * 0.381, 2.146, 1.991, 0.076, 1.478, 0.149, copper, M.copper)
          if (k === 2)
            for (let j = 0; j < 6; j++)
              jewel(b, d * 0.38, 1.571 + j * 0.223, 2.079, 0.034, 0.034, brass, M.brass, 7, 3)
        }
        if (k === 2) {
          for (let j of [1.432, 2.837]) jewel(b, 0, j, 1.927, 0.077, 0.077, brass, M.brass, 7, 3)
          b.box(0, 0.414, 2.82, 0.266, 0.13, 0.811, black, M.iron)
          for (let j of bm) b.box(j * 0.087, 0.486, 2.86, 0.036, 0.053, 0.82, copper, M.copper)
        }
      }
    })
    for (let h of k === 2 ? [1.733, 1.886] : [1.886])
      pipe(
        b,
        pathOf(k === 2 ? 11 : k ? 7 : 2, (t) => at(a + (t * PI) / 6, 3.922, h - 0.218 * sin(PI * t))),
        h > 1.8 ? 0.024 : 0.014,
        black,
        M.iron,
        k ? 6 : 3,
      )
  }
  for (let h of [4.359, 18.381]) {
    ring(b, n, 3.374, h, brass, M.brass, 0.391, 0.349)
    ring(b, n, 3.411, h, light, M.bulb, 0.319, 0.109)
    if (k) ring(b, n, 3.328, h + 0.213, iron, M.iron, 0.23, 0.126)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      b.beam([0.3 * cos(a), h, 0.3 * sin(a)], [3.235 * cos(a), h, 3.235 * sin(a)], 0.156, ink, M.iron)
      if (k)
        b.beam(
          [0.267 * cos(a), h + (h > 10 ? 0.768 : -0.685), 0.267 * sin(a)],
          [3.275 * cos(a), h, 3.275 * sin(a)],
          0.12,
          copper,
          M.copper,
        )
    }
  }
  turned(
    b,
    0,
    0,
    0,
    [
      [0.0, 18.169],
      [0.781, 18.169],
      [0.618, 18.924],
      [0.381, 19.164],
      [0.08, 19.384],
      [0.073, 21.764],
      [0.018, 22.379],
    ],
    black,
    M.iron,
    n,
  )
  jewel(b, 0, 21.691, 0, 0.163, 0.239, 0xff4727, M.bulb, 9, 4)
}
export function flux(b, k) {
  const n = [8, 15, 25][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [0.489, 4.626],
      [0.47, 4.952],
      [0.217, 5.371],
      [0.217, 17.153],
      [0.499, 17.657],
      [0.479, 18.187],
    ],
    chrome,
    M.steel,
    n,
  )
  if (k)
    for (let j = 0; j < 21; j++)
      ring(b, n, 0.296, 5.652 + j * 0.556, j % 2 === 0 ? ink : brass, M.iron, 0.102, 0.216)
  // A counter-rotating inner vane is visible between the broad sails.
  for (let e of bm) {
    patch(
      b,
      k ? 34 : 16,
      1,
      (u, v) => {
        const a = e * PI * 0.5 + u * 2.634 * tau
        const r = 0.288 + 0.76 * v
        return [[sin(a) * r, 5.088 + 12.364 * u, cos(a) * r], null, u * 12, v]
      },
      e === 1 ? copper : brass,
      M.copper,
    )
    if (k)
      pipe(
        b,
        pathOf(k === 2 ? 66 : 36, (u) => {
          const a = e * PI * 0.5 + u * 2.634 * tau
          return [1.049 * sin(a), 5.089 + 12.363 * u, 1.049 * cos(a)]
        }),
        0.04,
        0x95e3d5,
        M.bulb,
        5,
      )
  }
}
export function turbine(b, k) {
  const n = [8, 19, 44][k]
  for (let i = 0; i < 3; i++) {
    const theta = (i * tau) / 3
    const at = (u, p, r = 2.667) => {
      const a = theta + u * tau * 0.388
      // Closed airfoil section sweeps a little under half a turn.
      const w = 0.633 + 0.21 * sin(PI * u)
      const h = (1 + cos(p)) * 0.5
      const s = sin(p) * (0.14 - 0.063 * cos(p))
      const tip = w * (2 * h - 1)
      return [(r + s) * sin(a) + tip * cos(a), 4.856 + 13.065 * u, (r + s) * cos(a) - tip * sin(a)]
    }
    patch(
      b,
      n,
      [5, 12, 21][k],
      (u, v) => {
        const p = v * tau
        const q = at(u, p)
        const a = theta + u * tau * 0.388
        const x = 0.203 * cos(p),
          z = sin(p)
        return [q, [x * cos(a) + z * sin(a), 0.178 * sin(p), z * cos(a) - x * sin(a)], u * 13, v * 1.453]
      },
      i === 1 ? copper : patina,
      M.copper,
    )
    for (let j of [0, 1]) {
      b.beam([0, 4.856 + 13.065 * j, 0], at(j, PI / 2), 0.173, iron, M.steel)
      const c = at(j, PI / 2)
      b.beam(at(j, 0.17), at(j, PI), 0.221, brass, M.brass)
      if (k) {
        jewel(b, ...c, 0.241, 0.212, iron, M.iron, k === 2 ? 12 : 6, k === 2 ? 7 : 3)
        for (let t of bm) b.beam(at(j, t * PI * 0.369), at(j, PI), 0.059, brass, M.brass)
      }
    }
    if (k) {
      for (let p of [0, PI]) {
        pipe(
          b,
          pathOf(n, (u) => at(u, p)),
          0.061,
          brass,
          M.brass,
          k === 2 ? 9 : 4,
        )
        if (k === 2)
          pipe(
            b,
            pathOf(n, (u) => at(u, p + 0.193)),
            0.034,
            0xffda95,
            M.bulb,
            6,
          )
      }
      for (let j = 0; j <= 6; j++) {
        const h = j / 6
        pipe(
          b,
          pathOf(12, (v) => at(h, tau * v)),
          0.031,
          j % 2 === 0 ? chrome : ink,
          M.iron,
          4,
        )
      }
    }
  }
}
export const motorParts = { generator: alternator, helix: turbine, flux }
export function faraday(draw) {
  for (let [key, build] of Object.entries(motorParts))
    draw(
      key,
      build,
      [
        [2, 24, 9, 0, 0],
        [1, 81, 38, 48, 19],
        [0, 747, 408, 197, 98],
      ],
      undefined,
      { live: key !== 'generator', pad: 0.547 },
    )
}
