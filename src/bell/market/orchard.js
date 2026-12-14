import { counters, seedling, hallPt } from './address.js'
import { C, M, PI, tau, circle, flash, jewel, plate, disc, stud, arc, spline } from '../iron.js'
import { framePrint } from '../wayfinding.js'
import { patch, pipe, turned, pivot } from '../../craft.js'
import { bill, price, shade, grip, panel, warmLight, pastryBag } from './fixture.js'
import { print } from '../press.js'

const persimmon = 0xbc4924,
  petrol = 0x175551
function wheel(B, T) {
  // The old handcart is steered from behind the left axle.
  for (let Q of [B, T])
    for (let s of [-1, 1]) {
      pivot(Q, s * 1.553, 0.411, 0.011, s * PI * 0.5, () => {
        if (Q === B) {
          circle(Q, 0, 0, 0, 0.377, 0.073, 0.092, C.iron, M.iron, 20)
          circle(Q, 0, 0, 0.047, 0.367, 0.033, 0.026, C.teak, M.wood, 20)
          for (let i = 0; i < 6; i++) {
            let a = (i * PI) / 6,
              u = 0.348 * Math.cos(a),
              v = 0.348 * Math.sin(a)
            Q.beam([u, v, 0], [-u, -v, 0], 0.025, C.rust, M.iron)
          }
          Q.beam([0, 0, -0.169], [0, 0, 0.077], 0.102, C.iron, M.iron)
        } else {
          for (let i = 0; i < 12; i++) {
            let a = (i * PI) / 6
            stud(Q, 0.361 * Math.cos(a), 0.361 * Math.sin(a), 0.066, 0.013)
          }
          circle(Q, 0, 0, 0.049, 0.078, 0.043, 0.074, C.copper, M.brass, 10)
          jewel(Q, 0, 0, 0.068, 0.058, 0.06, C.brass, M.brass, 8, 4)
        }
      })
    }
}
function awning(B, T) {
  // Full rolled edge along the spine, opposite pitches fastened on
  // the short, striped return. Enough headroom for the shopkeeper.
  for (let s of [-1, 1]) {
    let x = s * 1.536
    B.tube(x, 0.338, -0.46, 0.039, 2.754, C.teak, M.wood, 9)
    for (let h of [1.124, 2.14, 2.711, 2.883]) B.tube(x, h, -0.46, 0.061, 0.046, C.brass, M.brass, 9)
    turned(
      B,
      x,
      3.017,
      -0.46,
      [
        [0.062, 0.0],
        [0.087, 0.029],
        [0.044, 0.051],
        [0.024, 0.152],
        [0, 0.198],
      ],
      C.brass,
      M.brass,
      9,
    )
    B.beam([x, 2.335, -0.46], [x, 2.663, 0.791], 0.048, C.oak, M.wood)
    B.beam([x, 2.401, -0.46], [x, 2.799, -1.35], 0.043, C.oak, M.wood)
    B.beam([x, 2.925, -0.45], [x, 2.653, 0.931], 0.059, C.oak, M.wood)
    B.beam([x, 2.925, -0.45], [x, 2.72, -1.356], 0.059, C.oak, M.wood)
    B.box(s * 1.051, 2.667, 0.817, 0.039, 0.167, 0.044, C.iron, M.iron)
    warmLight(B, s * 1.051, 2.529, 0.801, 0.171, C.rail)
    pivot(B, x, 2.541, -0.291, s * PI * 0.5, () => {
      framePrint(B, 0, 0, 0, 1.607, 0.394, 'fruit', true, C.copper, 0.029, 0.067)
      B.beam([-0.591, 0.209, 0], [-0.577, 0.382, 0], 0.021, C.brass, M.brass)
      B.beam([0.581, 0.219, 0], [0.581, 0.303, 0], 0.021, C.brass, M.brass)
    })
  }
  B.box(0, 2.973, -0.469, 3.804, 0.073, 0.066, C.teak, M.wood)
  shade(B, 3.803, 2.99, 1.411, 17, persimmon, C.ivory, 0.294, 0.23, -0.459)
  pivot(B, 0, 0, -0.46, PI, () => {
    shade(B, 3.808, 2.977, 0.933, 17, persimmon, C.ivory, 0.222, 0.178)
  })
  // Offset the sign from the canvas to avoid intersection.
  framePrint(B, 0.0, 2.443, 1.076, 1.71, 0.409, 'fruit', true, C.rust, 0.027, 0.084)
  for (let s of [-0.665, 0.665]) B.beam([s, 2.609, 1.083], [s, 2.68, 0.91], 0.028, C.iron, M.brass)
  for (let i = -8; i <= 8; i++) {
    let x = (i * 3.803) / 17
    stud(T, x, 2.643, 0.984, 0.011)
  }
}
export function scales(B, T, x, y, z) {
  for (let Q of [B, T])
    pivot(Q, x, y, z, 0, () => {
      if (Q === B) {
        turned(
          B,
          0,
          0,
          0,
          [
            [0.148, 0],
            [0.154, 0.026],
            [0.125, 0.045],
            [0.068, 0.061],
            [0.055, 0.246],
            [0.038, 0.321],
          ],
          C.tide,
          M.iron,
          10,
        )
        B.tube(0, 0.272, 0, 0.017, 0.11, C.brass, M.brass, 7)
        turned(
          B,
          0,
          0.369,
          0,
          [
            [0.048, 0],
            [0.179, 0.054],
            [0.183, 0.074],
            [0.171, 0.068],
            [0.135, 0.052],
            [0, 0.013],
          ],
          C.steel,
          M.steel,
          16,
        )
        circle(B, 0, 0.208, 0.059, 0.114, 0.036, 0.131, petrol, M.iron, 12)
        disc(B, 0, 0.208, 0.121, 0.121, C.ivory, M.ceramic, 16)
        print(B, 0, 0.208, 0.124, 0.168, 0.168, 'balance')
      } else {
        circle(T, 0, 0.208, 0.12, 0.108, 0.015, 0.017, C.brass, M.brass, 24)
        stud(T, 0, 0.208, 0.13, 0.009)
        T.beam([0, 0.208, 0.123], [-0.034, 0.294, 0.122], 0.004, C.rust, M.iron)
        jewel(T, -0.043, 0.455, 0.022, 0.049, 0.051, 0xffab18, 108, 12, 8)
        jewel(T, 0.043, 0.446, -0.046, 0.044, 0.044, 0xe76e16, 108, 12, 8)
      }
    })
}
const produce = [
  [0xff9a0f, 0xff7917, 0xeb650b, 0xffb011],
  [0x9eae29, 0xe1d249, 0xb1bd31, 0xe2b02d],
  [0x971b16, 0xb93c13, 0xd02a22, 0xda4a1a],
  [0xffce14, 0xffd02f, 0xeab817, 0xebce1b],
]
const prices = ['navels', 'blush', 'pippin', 'lime']
function marketFruit(A, x0, y0, z0, t, seed) {
  const lower = A.distant
  const F = A
  const r = seedling(seed)
  // The outer layer is individually formed. Behind it the less
  // exposed fruit has only a simple rounded skin.
  for (let j = 0; j <= 2; j++) {
    for (let z = 0; z < 6 - j; z++)
      for (let x = 0; x < 5 - j; x++) {
        if (j === 2 && r() < 0.31) continue
        const u = x0 + (x - 2 + j * 0.5) * 0.097 + r.alt() * 0.008,
          v = z0 + (z - 2.5 + j * 0.5) * 0.102 + r.alt() * 0.009
        const y = y0 + 0.082 + j * 0.072 - 0.016 * z + 0.005 * r.alt()
        let color = r.pick(produce[t]),
          w = 0.048 + 0.004 * r.alt(),
          h = w * (t === 1 ? 1.358 : t === 3 ? 1.177 : 1.012)
        if (j === 0) {
          jewel(A, u, y, v, w, h, color, 108, lower ? 5 : 10, lower ? 3 : 6)
          continue
        }
        let a = r.alt() * 0.534,
          ca = Math.cos(a),
          sa = Math.sin(a),
          turn = ([x, y, z]) => [x * ca + y * sa, y * ca - x * sa, z]
        patch(
          F,
          lower ? 6 : 13,
          lower ? 4 : 9,
          (s, f) => {
            const q = tau * s,
              th = PI * (f - 0.5),
              r = Math.cos(th),
              up = Math.sin(th)
            const pear = t === 1 ? 1 - 0.358 * up + 0.092 * Math.cos(4 * f) : 1
            const zest = t === 2 ? 1 + 0.022 * Math.sin(5 * q) : 1
            const zz = Math.cos(q) * r,
              xx = Math.sin(q) * r
            const b = t === 2 ? 0.179 * Math.abs(up) ** 10 : 0
            let p = turn([xx * w * pear * zest, h * up * (1 - b), zz * w * pear * zest])
            return [
              [u + p[0], y + p[1], v + p[2]],
              turn([(xx * h) / w, up + (t === 1 ? 0.261 : 0), (zz * h) / w]),
              s * w * tau,
              f * h * PI,
            ]
          },
          color,
          108,
        )
        let P = [u + sa * h * 0.83, y + ca * h * 0.83, v]
        if (t === 2 || t === 1 || r() < 0.19) {
          const tip = [P[0] + 0.007 + sa * 0.026, P[1] + 0.023 * ca, v + 0.004]
          F.beam(P, tip, 0.0039, 0x623818, M.wood)
          if (r() < 0.48) {
            const k = r() > 0.5 ? 1 : -1
            F.quad(
              tip,
              [tip[0] + k * 0.023, tip[1] + 0.005, v - 0.013],
              [tip[0] + k * 0.041, tip[1] - 0.015, v],
              [tip[0] + k * 0.023, tip[1], v + 0.011],
              r.pick([0x406125, 0x638725, 0x607a1f]),
              M.leaf,
              0.042,
              0.023,
            )
          }
        }
      }
  }
}
function crate(B, T, x, y, z, w, d, fill) {
  B.box(x, y + 0.021, z, w, 0.042, d, C.oak, M.wood)
  for (let k of [-1, 1]) {
    let a = z + k * d * 0.5
    for (let j of [0, 1, 2]) {
      let h = y + 0.049 + j * 0.063
      B.box(x, h, a, w, 0.052, 0.019, j === 1 ? 0xb7753f : 0xce975e, M.wood)
      B.box(x + k * (w * 0.5 - 0.011), h, z, 0.022, 0.052, d, C.maple, M.wood)
      for (let s of [-1, 1]) stud(T, x + s * (w * 0.5 - 0.043), h, a + 0.008, 0.0059)
    }
    for (let s of [-1, 1]) {
      B.box(x + s * (w * 0.5 - 0.045), y + 0.103, a - k * 0.034, 0.054, 0.204, 0.047, C.maple, M.wood)
    }
  }
  if (fill !== undefined) B.box(x, y + 0.087, z, w - 0.07, 0.079, d - 0.06, 0x624431, M.fruit)
}
export function orchard({ body: B, goods: T, fine: F, trim: D }) {
  for (let Q of [B, T, D, F]) Q.origin(...counters.orchard)
  const r = seedling(6390188)
  B.block(0, 0.479, 0, 3.301, 0.929, 1.144)
  for (let s of [-1, 1]) {
    B.box(s * 1.197, 0.311, 0.32, 0.081, 0.604, 0.084, C.teak, M.wood)
    B.box(s * 1.197, 0.067, 0.32, 0.119, 0.134, 0.119, C.copper, M.brass)
    B.box(0, 0.516, s * 0.397, 2.96, 0.251, 0.081, C.oak, M.wood)
  }
  B.box(0, 0.643, 0, 2.971, 0.367, 0.943, C.rust, M.wood)
  for (let k of [-1, 1])
    pivot(B, 0, 0, k * 0.462, k > 0 ? 0 : PI, () => {
      for (let j = -2; j <= 2; j++) panel(B, j * 0.569, 0.617, 0, 0.571, 0.401, 0xb8471e, 0x983416)
    })
  B.box(0, 0.838, 0, 3.207, 0.107, 1.172, 0xcf975f, M.wood)
  B.box(0, 0.836, 0.598, 3.26, 0.027, 0.017, C.brass, M.brass)
  print(B, 0, 0.609, 0.552, 0.231, 0.235, 'seal')
  wheel(B, D)
  awning(B, D)
  for (let j = 0; j < 4; j++) {
    let x = -1.179 + 0.598 * j
    crate(B, D, x, 0.896, 0.116, 0.584, 0.681, produce[j][2])

    price(T, x, 1.086, 0.491, prices[j], 0.253, 0.308)
  }
  scales(B, D, 1.207, 0.893, 0.24)
  for (let j = 0; j < 6; j++) {
    let x = 0.783 + j * 0.134
    pivot(T, x, 0.894, -0.27 + r.alt() * 0.063, r.alt() * 0.138, () =>
      pastryBag(T, 0, 0, 0, 0.216 + r() * 0.05),
    )
  }
  for (let i = 0; i < 4; i++)
    pivot(T, -1.114 + 0.517 * i, 0.941, -0.39, r.alt() * 0.091, () => {
      T.box(0, 0.109, 0, 0.503, 0.221, 0.174, 0x97602f, M.wood)
      T.box(0, 0.142, 0, 0.471, 0.202, 0.15, C.warm, M.paper)
      T.box(0, 0.248, 0, 0.462, 0.019, 0.227, C.teak, M.wood)
      grip(T, 0, 0.106, 0.087, 0.117)
    })
  // Empty crates are being collected at the back.
  B.block(-1.977, 0.316, -0.448, 0.761, 0.636, 0.859)
  for (let i = 0; i < 3; i++) {
    for (let Q of [B, D])
      Q.origin(...hallPt(counters.orchard, -2.017, 0.201 * i, -0.447, 0.168 - i * 0.133))
    crate(B, D, 0, 0, 0, 0.581, 0.727, i === 2 ? 0xd78811 : undefined)
  }
}

export function harvest(stock) {
  for (let lower of [true, false]) {
    const B = stock(lower ? 'harvest' : 'rind', {
      max: 67,
      focus: [-8.13, 1.167, 7.81, 6.87],
      radius: 3.5,
      lower,
      cast: lower,
    })
    B.distant = lower
    B.origin(...counters.orchard)
    for (let j = 0; j < 4; j++) marketFruit(B, -1.179 + 0.598 * j, 1.081, 0.115, j, 5446 + j * 139)
    B.origin(...hallPt(counters.orchard, -2.017, 0.402, -0.447, -0.098))
    marketFruit(B, 0, 0.184, 0, 0, 917702)
  }
}
