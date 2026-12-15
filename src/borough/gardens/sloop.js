import { S } from '../patina.js'
import { M, jewel } from '../../bell/iron.js'
import { patch, turned, pathOf, pipe } from '../../craft.js'
import { bm, black, iron, brass, gold, chrome, walnut } from './works.js'
import { navy, teak, bone, scarlet } from './club.js'
const { PI, sin, cos, max } = Math
const step = -0.163,
  stay = -0.839
function shell(b, k) {
  const width = (t) => 0.268 * (1 - (2 * t - 1) ** 2) * (0.953 + 0.488 * (t - 0.5)) + 0.106 * t * t + 0.013
  const depth = (t) => 0.193 + 0.063 * (1 - 2 * t) ** 4 - 0.069 * t
  const at = (t, v) => {
    const a = v * PI * 0.526
    const x = sin(a) * width(t),
      y = depth(t) - (0.257 + 0.117 * (1 - t)) * cos(a)
    const z = t * 1.81 - 0.927 + 0.092 * max(0, 0.4 - t) * cos(a)
    return [x, y, z]
  }
  const n = [8, 16, 31][k],
    m = [4, 7, 13][k]
  for (let e of bm) {
    patch(
      b,
      n,
      m,
      (u, v) => {
        const pt = at(u, e * v),
          A = at(u + 0.0005, e * v),
          B = at(u, e * (v + 0.0005))
        const ax = A[0] - pt[0],
          ay = A[1] - pt[1],
          az = A[2] - pt[2]
        const bx = B[0] - pt[0],
          by = B[1] - pt[1],
          bz = B[2] - pt[2]
        const l = -e * 1e7
        const norm = [l * (ay * bz - az * by), l * (az * bx - ax * bz), l * (ax * by - ay * bx)]
        return [pt, norm, 1.841 * u, 0.469 * v]
      },
      (i, j) => (j === m - 1 ? bone : j === m - 2 ? navy : 0xffffff),
      (i, j) => (j >= m - 2 ? M.paint : S.race),
    )
    if (!k) continue
    pipe(
      b,
      pathOf(n, (t) => at(t, e)),
      0.021,
      teak,
      M.wood,
      k === 2 ? 7 : 4,
    )
    const nTrim = k === 2 ? 6 : 3
    pipe(
      b,
      pathOf(nTrim, (t) => at(1, e * t)),
      0.019,
      brass,
      M.brass,
      4,
    )
  }
  patch(
    b,
    n,
    k === 2 ? 9 : 2,
    (t, v) => {
      const edge = at(t, 1)
      return [[(v * 2 - 1) * edge[0], edge[1] + 0.014 * sin(v * PI), edge[2]], [0, 1, 0], t * 1.81, v]
    },
    teak,
    S.staves,
  )
  patch(b, 1, m, (t, v) => [at(1, (t * 2 - 1) * v), null, t, v], bone, M.wood)
  b.tube(0, 0.16, step, 0.016, 2.358, bone, M.iron, k === 2 ? 9 : 5)
  b.box(0, 0.228, 0.278, 0.292, 0.082, 0.467, bone, M.wood)
  b.box(0, 0.267, 0.301, 0.233, 0.044, 0.372, navy, M.paint)
  if (!k) return
  b.box(0, 0.286, 0.327, 0.197, 0.017, 0.262, teak, M.wood)
  b.tube(0, 0.229, 0.657, 0.042, 0.092, brass, M.brass, 8)
  b.box(0, 0.331, 0.657, 0.149, 0.029, 0.046, black, M.iron)
  b.tube(0, 0.214, step, 0.052, 0.167, chrome, M.steel, 7)
  const wire = (a, f, d = 0.005) => b.beam(a, f, d, 0x888273, M.iron)
  wire([0, 0.266, stay], [0, 2.113, step])
  wire([0, 2.382, step], [0, 0.213, 0.841])
  for (let e of bm) {
    wire([0.269 * e, 0.227, 0.019], [0, 1.672, step], 0.004)
    b.box(0.219 * e, 0.228, 0.031, 0.101, 0.032, 0.073, gold, M.brass)
    if (k === 2) {
      wire([e * 0.191, 1.338, step], [0, 2.194, step], 0.005)
      wire([e * 0.191, 1.338, step], [e * 0.251, 0.211, 0.104], 0.005)
      wire([e * 0.191, 1.338, step], [0, 1.338, step], 0.014)
      for (let j of bm) {
        const x = 0.157 * e,
          z = 0.44 + j * 0.072
        b.tube(x, 0.203, z, 0.022, 0.079, brass, M.brass, 8)
        b.tube(x, 0.268, z, 0.031, 0.012, chrome, M.steel, 8)
      }
      pipe(
        b,
        pathOf(11, (t) => [0.105 * e, 0.292 + 0.015 * sin(PI * t), 0.242 + 0.142 * t]),
        0.011,
        bone,
        M.wood,
        5,
      )
    }
  }
  if (k === 2) {
    b.box(0, 0.052, 0.862, 0.017, 0.337, 0.156, iron, M.iron)
    b.tube(0.0, 0.257, 0.793, 0.025, 0.081, black, M.rubber, 8)
    b.beam([0, 0.293, 0.684], [0, 0.31, 0.817], 0.024, brass, M.brass)
    jewel(b, 0, 2.517, step, 0.035, 0.047, scarlet, M.paint, 9, 4)
    for (let j = -2; j <= 2; j++) b.box(0, 0.309, 0.329 + j * 0.042, 0.177, 0.016, 0.014, walnut, M.wood)
  }
}
function sails(b, k, main) {
  const n = k === 2 ? 13 : k ? 7 : 3,
    m = k === 2 ? 17 : k ? 9 : 4
  // UVs span the rectangular sail loft, preserving the letter height
  // and the widths of real panels as the leech draws in.
  patch(
    b,
    n,
    m,
    (u, v) => {
      const a = main ? step : stay
      const x = main ? (1.052 - 0.987 * v + 0.048 * sin(v * PI)) * u : 0.506 * u * (1 - v) + 0.649 * v
      const h = main ? 0.398 + 0.132 * u * (1 - v) + v * 1.991 : 0.355 + 0.024 * u * (1 - v) + v * 1.681
      const z = a + (main ? 0.019 : 0) + x
      return [[0, h, z], [1, 0, 0], main ? x : x - 0.649 * v, v]
    },
    bone,
    main ? S.mainsail : S.jib,
  )
  if (main) {
    b.beam([0, 0.363, step], [0, 0.493, 0.946], 0.026, navy, S.boom)
    if (k === 2) {
      for (let j = 0; j < 6; j++) {
        let y = 0.376 + 0.024 * j,
          z = step + 0.183 * j
        b.box(0, y, z, 0.034, 0.031, 0.027, gold, S.boom)
      }
    }
  }
}
function yacht(b, k) {
  shell(b, k)
  sails(b, k, true)
  sails(b, k, false)
}
function mark(b, k) {
  const n = k === 2 ? 24 : k ? 12 : 7
  turned(
    b,
    0,
    0,
    0,
    [
      [0, -0.121],
      [0.254, -0.113],
      [0.292, 0.059],
      [0.249, 0.175],
      [0.098, 0.331],
      [0, 0.333],
    ],
    0xffffff,
    S.buoy,
    n,
  )
  b.tube(0, 0.075, 0, 0.294, 0.062, bone, M.rubber, n)
  b.tube(0, 0.306, 0, 0.08, 0.183, black, M.iron, n)
  b.tube(0, 0.454, 0, 0.097, 0.146, bone, S.beacon, n)
  if (!k) return
  b.tube(0, 0.59, 0, 0.11, 0.029, brass, M.brass, n)
  b.tube(0, 0.418, 0, 0.118, 0.047, brass, M.brass, n)
  if (k === 2) {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      b.tube(0.093 * sin(a), 0.437, 0.093 * cos(a), 0.009, 0.162, navy, M.iron, 4)
    }
    turned(
      b,
      0,
      0,
      0,
      [
        [0.292, 0.132],
        [0.263, 0.168],
        [0.247, 0.164],
      ],
      gold,
      M.brass,
      n,
    )
  }
}
export const sailingModels = { sloop: yacht, portBuoy: mark }
export function yachtClub(draw) {
  const scope = [0, 1.129, 0, 12.209, 1.471, 37.131]
  for (let [key, b] of Object.entries(sailingModels)) {
    draw(
      key,
      b,
      [
        [2, 8.417, 2.145, 0, 0],
        [1, 49.165, 23.427, 24.733, 15.275],
        [0, 266, 141, 126, 67],
      ],
      undefined,
      { scope, live: true },
    )
  }
}
