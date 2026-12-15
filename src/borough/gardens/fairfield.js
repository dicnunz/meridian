import { M, tau, jewel, deck } from '../../bell/iron.js'
import { turned, pipe, pivot, pathOf } from '../../craft.js'
import { S } from '../patina.js'
import { bill } from './bill.js'
import { bm, brass, ink, chrome, black, rope, grey, flame, pine, iron } from './works.js'
import { bell } from '../../bell/survey.js'
const { PI, max, sin, cos, abs } = Math
export const rimCourt = 8.146,
  fenceZ = 16.556,
  turfY = 0.059
export const gateSegments = [
  [-fenceZ, -12.415],
  [-12.415, -8.27],
  [-8.27, -4.14],
  [-4.14, -3.624],
  [-1.851, 0],
  [0, 1.851],
  [3.624, 4.14],
  [4.14, 8.27],
  [8.27, 12.415],
  [12.415, fenceZ],
]
export const fenceRise = (z) => (abs(z) >= 12 ? 3.056 : abs(z) >= 8 ? 1.943 : 1.171)
const woven = 0x153b32,
  white = 0xf8f2db,
  olive = 0x6d8146,
  signal = 0xb14225,
  ball = 0xe4ef59
export function lawnClub(plan, s) {
  const i = s.pad.x < 0 ? 0 : 1
  s.ground = () => turfY
  const lot = {
    x: s.x + bell.x,
    z: s.z + bell.z,
    y: s.y + turfY,
    kind: 3,
    civic: true,
    index: i,
    clay: i === 1,
    seed: 0.42631 + 0.306 * i,
  }
  ;(plan.fairfield ??= [])[i] = lot
  s.place('championship', 0, 0, 0, 0, 0, 0, 0, 0, i)
  s.place('courtGrass', 0, 0, 0, 0, 0, 0, 0, 0, i)
  s.place('umpire', 7.384, turfY, 0, -PI * 0.5)
  s.place('scoring', -7.584, turfY, 0, PI * 0.5, 0, 0, 0, 0, i)
  s.place(i ? 'clayBoard' : 'grassBoard', -7.584, turfY, 0, PI * 0.5, 0, 0, 0, 0, i)
  s.place('racked', 6.883, turfY, -1.124, -0.096)
  s.wall(-7.584, 0, 0.239, 2.444, 2.062)
  s.wall(7.432, 0, 1.352, 0.918, 2.148)
  s.wall(6.883, -1.124, 0.697, 0.592, 1.036, -0.096)
  s.wall(0, 0, 13.077, 0.105, 1.051)
  for (let sign of bm) {
    const x = rimCourt * sign
    for (let [a, b] of gateSegments)
      s.wall(x, (a + b) / 2, 0.09, b - a, turfY + max(fenceRise(a), fenceRise(b)))
    s.wall(0, fenceZ * sign, 16.371, 0.105, 3.15)
    s.place('backboard', 0, turfY, fenceZ * sign, sign > 0 ? PI : 0, 0, 0, 0, 0, i)
    s.shade(x * 0.837, 0, 0.97, 0.57)
    for (let v of bm) {
      const z = v * 13.797
      s.post(x * 0.969, z, 0.161, 7.641)
      s.place('flood', x * 0.969, turfY, z, Math.atan2(-x, -z))
      s.light(6.332 * sign, 5.871, z * 0.847, 0.926)
      s.light(3.85 * sign, 2.531, z * 0.689, 0.932)
      s.shade(sign * 8.088, v * 3.642, 0.37, 0.448)
    }
    s.light(sign * 6.73, 1.74, 0, 0.64)
  }
}
function endboards(b, k) {
  for (let e of bm) {
    for (let i = 0; i < 3; i++) {
      const x = e * (0.469 + i * 2.606 + 1.293)
      b.box(x, 0.892, 0.012, 2.596, 1.203, 0.056, woven, M.seat)
      if (i === 1 && k) {
        bill(b, 4, x, 0.891, 0.045, 2.014, 0.987)
        pivot(b, x, 0, -0.019, PI, () => bill(b, 4, 0, 0.891, 0.036, 2.014, 0.987))
      }
      for (let a of bm) {
        b.box(x, 0.89 + 0.576 * a, 0.042, 2.57, 0.019, 0.012, white, M.paint)
        if (k === 2)
          for (let j = -3; j <= 3; j++)
            jewel(b, x + j * 0.386, 0.89 + 0.539 * a, 0.049, 0.019, 0.019, brass, M.brass, 6, 3)
      }
    }
  }
}
function fencing(b, k) {
  b.box(0, -0.009, 0, 16.525, 0.108, 33.38, 0x74706a, M.concrete)
  for (let e of bm) {
    const x = rimCourt * e
    b.box(x, 0.074, 0, 0.165, 0.071, 33.223, grey, M.iron)
    b.box(0, 0.074, e * fenceZ, 16.343, 0.071, 0.168, grey, M.iron)
    const post = (x, z, h) => {
      const y = h * 0.5 + turfY
      b.box(x, y, z, 0.089, h + 0.038, 0.089, woven, M.iron)
      if (k) {
        b.box(x, 0.126, z, 0.189, 0.158, 0.191, black, M.iron)
        b.box(x, h + 0.052, z, 0.105, 0.052, 0.109, ink, M.iron)
        if (k === 2) {
          jewel(b, x, h + 0.088, z, 0.055, 0.059, woven, M.iron, 8, 4)
          for (let h0 of [0.213, h - 0.11]) b.box(x, h0, z, 0.107, 0.063, 0.108, chrome, M.iron)
        }
      }
    }
    for (let z of [
      -fenceZ,
      -12.415,
      -8.27,
      -4.14,
      -3.624,
      -1.851,
      0,
      1.851,
      3.624,
      4.14,
      8.27,
      12.415,
      fenceZ,
    ])
      post(x, z, fenceRise(z))
    for (let [a, d] of gateSegments) {
      b.beam([x, fenceRise(a) + turfY, a], [x, fenceRise(d) + turfY, d], 0.059, woven, M.iron)
      if (k) b.box(x, 0.141, (a + d) * 0.5, 0.04, 0.044, d - a, woven, M.iron)
    }
    for (let j = -1; j <= 1; j++) post(j * rimCourt * 0.5, e * fenceZ, 3.056)
    b.box(0, 3.056 + turfY, e * fenceZ, 2 * rimCourt, 0.067, 0.066, woven, M.iron)
    if (k) b.box(0, 1.72, e * fenceZ, 2 * rimCourt, 0.051, 0.051, woven, M.iron)
    const pole = 6.47 * e,
      h = 1.095 + turfY
    turned(
      b,
      pole,
      0,
      0,
      [
        [0.119, 0],
        [0.119, 0.117],
        [0.077, 0.153],
        [0.077, h],
        [0.103, h],
        [0.103, h + 0.039],
        [0.0, h + 0.039],
      ],
      woven,
      M.iron,
      k ? 12 : 5,
    )
    if (k) {
      jewel(b, pole, h + 0.064, 0, 0.072, 0.06, brass, M.brass, k === 2 ? 14 : 8, 5)
      b.box(pole, 0.547, 0.135, 0.088, 0.164, 0.152, iron, M.iron)
      pipe(
        b,
        pathOf(16, (u) => [pole + sin(u * tau) * 0.108, 0.556 + cos(u * tau) * 0.108, 0.213]),
        0.014,
        brass,
        M.brass,
        5,
      )
      b.box(pole, 0.556, 0.213, 0.211, 0.024, 0.024, brass, M.brass)
      b.box(pole + 0.096, 0.556, 0.258, 0.024, 0.024, 0.089, black, M.iron)
      pipe(
        b,
        [
          [pole, 0.664, 0.126],
          [pole, 1.116, 0.126],
          [pole, h + 0.014, 0],
        ],
        0.008,
        rope,
        M.paint,
        5,
      )
    }
    if (k === 2)
      for (let v of bm) {
        const zz = v * 3.64
        b.box(x, 0.987, zz, 0.145, 0.082, 0.114, brass, M.brass)
        pipe(
          b,
          [
            [x, 0.892, zz],
            [x + 0.121 * e, 0.892, zz],
            [x + 0.121 * e, 1.043, zz],
            [x, 1.043, zz],
          ],
          0.016,
          woven,
          M.iron,
          6,
        )
      }
  }
  const top = (x) => turfY + 0.914 + 0.161 * (x / 6.47) ** 2 + 0.022
  // Sag follows the same parabola as the physics solver.
  for (let i = -7; i < 7; i++) {
    const x = i * 0.924,
      z = x + 0.924
    b.beam([x, top(x) - 0.026, 0], [z, top(z) - 0.026, 0], 0.054, white, M.paint)
    if (k) b.box((x + z) / 2, 0.103, 0, 0.926, 0.018, 0.023, black, M.iron)
  }
  b.box(0, 0.524, 0, 0.052, 0.951, 0.061, white, M.paint)
  b.box(0, 0.129, 0, 0.079, 0.069, 0.079, brass, M.brass)
}
function turf(b, k) {
  const n = k ? 6 : 2
  for (let i = 0; i < n; i++) {
    const w = 16.441 / n
    deck(b, w * (i + 0.5) - 8.2205, turfY, 0, w, 33.209, white, 0)
  }
}
function score(b, k) {
  for (let x of bm) {
    b.box(x * 1.095, 0.965, 0, 0.102, 2.011, 0.122, black, M.iron)
    b.box(x * 1.095, 0.081, 0, 0.217, 0.166, 0.267, chrome, M.iron)
    if (k) {
      b.box(0, 1.443 + x * 0.583, 0, 2.394, 0.048, 0.183, brass, M.brass)
      b.box(x * 1.178, 1.443, 0, 0.053, 1.161, 0.18, brass, M.brass)
      for (let d of bm) jewel(b, x * 1.13, 1.44 + d * 0.515, 0.111, 0.019, 0.019, brass, M.brass, 7, 5)
    }
    if (k === 2) {
      pipe(
        b,
        [
          [x * 0.853, 1.939, 0],
          [x * 0.853, 2.148, 0],
          [x * 0.853, 2.148, 0.288],
          [x * 0.853, 2.114, 0.31],
        ],
        0.027,
        ink,
        M.iron,
        7,
      )
      b.box(x * 0.853, 2.11, 0.31, 0.489, 0.089, 0.114, ink, M.iron)
      b.box(x * 0.853, 2.061, 0.31, 0.46, 0.024, 0.1, flame, M.bulb)
    }
  }
  b.box(0, 1.443, 0, 2.371, 1.155, 0.146, woven, M.iron)
}
function counter(b, i) {
  bill(b, 2 + i, 0, 1.443, 0.078, 2.32, 1.16)
  pivot(b, 0, 0, 0, PI, () => bill(b, i, 0, 1.443, 0.078, 2.32, 1.16))
  for (let e of bm) {
    const x = e * 0.512
    b.quad(
      [x - 0.177, 1.218, 0.081],
      [x + 0.177, 1.218, 0.081],
      [x + 0.177, 1.669, 0.081],
      [x - 0.177, 1.669, 0.081],
      e > 0 ? 0xfffffe : 0x101010,
      S.gamescore,
    )
  }
}
function markerGrass(b, k) {
  counter(b, 0)
}
function markerClay(b, k) {
  counter(b, 1)
}
function chair(b, k) {
  const y = 1.917
  for (let e of bm) {
    const x = e * 0.294
    b.beam([x, 0, -0.571], [x, y, -0.229], 0.068, white, M.paint)
    b.beam([x, 0, 0.591], [x, y, 0.271], 0.068, white, M.paint)
    b.box(x, 1.433, 0, 0.041, 0.058, 0.714, woven, M.iron)
    b.box(x, 0.236, 0, 0.059, 0.08, 1.08, white, M.paint)
    b.box(x, 2.161, 0, 0.053, 0.047, 0.669, woven, M.iron)
    for (let v of bm) b.box(x, 2.041, v * 0.254, 0.043, 0.272, 0.041, woven, M.iron)
    if (k) {
      b.beam([x, 1.79, -0.21], [x, 2.55, -0.389], 0.041, white, M.paint)
      b.beam([x, 0.24, 0.55], [x, 1.409, -0.319], 0.041, woven, M.iron)
      b.box(x, 0.067, 0.599, 0.099, 0.134, 0.104, black, M.iron)
      b.box(x, 0.067, -0.575, 0.1, 0.134, 0.104, black, M.iron)
      pipe(
        b,
        [
          [x, 0.266, 0.547],
          [x, 1.921, 0.33],
          [x, 2.147, 0.34],
          [x, 2.187, 0.217],
        ],
        0.017,
        brass,
        M.brass,
        6,
      )
    }
  }
  for (let i = 1; i < 8; i++) {
    b.box(0, i * 0.229, 0.599 - i * 0.039, 0.641, 0.061, 0.147, pine, M.wood)
    if (k) b.box(0, i * 0.229 + 0.016, 0.665 - i * 0.039, 0.642, 0.036, 0.024, chrome, M.iron)
  }
  b.box(0, 1.886, 0, 0.64, 0.085, 0.604, woven, M.iron)
  b.box(0, 1.962, 0, 0.561, 0.094, 0.542, 0x07564b, M.seat)
  b.box(0, 1.514, -0.458, 0.663, 3.027, 0.051, woven, M.iron)
  b.box(0, 2.973, -0.042, 1.074, 0.084, 1.014, white, M.paint)
  if (k) {
    b.box(0, 2.309, -0.27, 0.59, 0.271, 0.112, woven, M.seat)
    for (let e of bm) b.beam([e * 0.281, 2.581, -0.45], [e * 0.281, 2.961, 0.301], 0.035, white, M.iron)
    for (let j = 0; j < 9; j++)
      b.box(0.118 * (j - 4), 3.0165, -0.042, 0.117, 0.019, 1.013, j % 2 ? white : woven, M.seat)
    for (let j = 0; j < 9; j++)
      b.box(0.118 * (j - 4), 2.932, 0.474, 0.117, 0.173, 0.024, j % 2 ? white : woven, M.seat)
  }
}
function basket(b, k) {
  const weft = 0x837760
  for (let e of bm) {
    const x = 0.258 * e
    for (let v of bm) {
      const z = 0.202 * v
      b.box(x, 0.49, z, 0.022, 0.877, 0.024, chrome, M.iron)
      jewel(b, x, 0.041, z, 0.045, 0.043, black, M.iron, k ? 9 : 4, 4)
    }
    b.box(x, 0.806, 0, 0.033, 0.037, 0.443, signal, M.paint)
    b.box(0, 0.806, e * 0.209, 0.554, 0.041, 0.031, signal, M.paint)
    if (k === 2) {
      for (let j = -7; j <= 7; j++) b.box(j * 0.035, 0.641, e * 0.201, 0.006, 0.287, 0.006, weft, M.iron)
      for (let j = -5; j <= 5; j++) b.box(e * 0.254, 0.641, j * 0.038, 0.006, 0.287, 0.006, weft, M.iron)
      for (let j = 0; j < 4; j++) {
        b.box(0, 0.531 + j * 0.066, e * 0.201, 0.493, 0.006, 0.006, chrome, M.iron)
        b.box(e * 0.254, 0.531 + j * 0.066, 0, 0.006, 0.006, 0.407, chrome, M.iron)
      }
    }
  }
  b.box(0, 0.487, 0, 0.526, 0.033, 0.411, woven, M.iron)
  if (k < 2) b.box(0, 0.615, 0, 0.483, 0.214, 0.37, olive, M.flat)
  else
    for (let layer = 0; layer < 4; layer++)
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 5; j++) {
          if (layer === 1 || layer === 2) if (i > 0 && i < 6 && j > 0 && j < 4) continue
          const h = 0.541 + layer * 0.0684 + 0.003 * sin(i * 48 + j * 67)
          const x = (i - 3) * 0.0675 + sin(731 * i + 31 * j + layer * 31) * 0.006,
            z = (j - 2) * 0.0678 + 0.019 * cos(layer * 3.144)
          jewel(
            b,
            x,
            h,
            z,
            0.0338,
            0.0338,
            layer === 3 ? ball : 0xbec74d,
            M.seat,
            layer === 3 ? 8 : 6,
            layer === 3 ? 5 : 4,
          )
        }
  if (k)
    pipe(
      b,
      [
        [-0.235, 0.81, -0.206],
        [-0.235, 0.936, -0.248],
        [0.235, 0.936, -0.248],
        [0.235, 0.81, -0.206],
      ],
      0.018,
      chrome,
      M.iron,
      7,
    )
}
function lights(b, k) {
  turned(
    b,
    0,
    0,
    0,
    [
      [0.159, -0.133],
      [0.159, 0.203],
      [0.114, 0.307],
      [0.099, 1.131],
      [0.074, 1.31],
      [0.068, 6.841],
      [0.071, 7.41],
      [0, 7.41],
    ],
    ink,
    M.iron,
    k ? 11 : 6,
  )
  b.box(0, 6.848, 0, 1.787, 0.092, 0.165, iron, M.iron)
  b.box(0, 7.386, 0, 1.778, 0.092, 0.161, iron, M.iron)
  for (let j = -1; j <= 1; j++)
    for (let i = 0; i < 2; i++) {
      const x = 0.674 * j,
        y = 6.841 + i * 0.541
      b.box(x, y, 0.16, 0.613, 0.452, 0.287, woven, M.iron)
      b.box(x, y, 0.326, 0.527, 0.369, 0.064, flame, M.bulb)
      if (k) {
        for (let d of bm) {
          b.box(x + 0.293 * d, y, 0.352, 0.036, 0.439, 0.131, ink, M.iron)
          b.box(x, y + d * 0.208, 0.352, 0.587, 0.031, 0.12, ink, M.iron)
        }
        if (k === 2)
          for (let a = -5; a <= 5; a++) b.box(x + 0.047 * a, y, 0.365, 0.007, 0.367, 0.011, chrome, M.iron)
      }
    }
}
export const pairWorks = {
  championship: fencing,
  umpire: chair,
  scoring: score,
  racked: basket,
  backboard: endboards,
  flood: lights,
}
export const pairSigns = { grassBoard: markerGrass, clayBoard: markerClay }
export const carpet = turf
