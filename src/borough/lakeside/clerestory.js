import { C, M, plate, disc, circle, jewel } from '../../bell/iron.js'
import { patch, pivot, pipe, bevel, turned } from '../../craft.js'
import { L } from './varnish.js'
import { both, brass, bottle, iron, dresden, nut, plateWhite } from './fittings.js'
import { timber, gilt, edge, chalk } from './coachwork.js'
import { part, flank, leading, endPane, endWall, glassRail, railFloor, pickup } from './carriage.js'
const { PI, sin, cos, abs, max, pow, min, sqrt } = Math
const coal = 0x262f2c
const canvas = 0x757468
const lead = 0x5b5e57
const greenCopper = 0x376056
const x0 = flank + 0.071
const rim = 3.101
const deep = 0.229
const fine = { coarse: true }
const share = (x) => 1 - (x / x0) ** 2
const roofTop = (x) => rim + deep * share(x)
const curve = (x) => (2 * x * deep) / (x0 * x0)

// Barrel with two compound ends. Each section follows the winding
// plan of the car at one end, meeting the straight eaves tangentially.
function barrel(B, k, inside) {
  const n = k > 1 ? 23 : k ? 11 : 6,
    steps = k > 1 ? 9 : k ? 5 : 3
  const y = inside ? -0.097 : 0
  const d = inside ? -0.077 : 0.071
  const span = flank + d
  const mat = inside ? L.ceiling : L.roof
  const color = inside ? 0xeed7aa : canvas
  const toward = inside ? -1 : 1
  patch(
    B,
    n,
    1,
    (u, v) => {
      const x = span * (2 * u - 1)
      const z = (v * 2 - 1) * leading
      return [[x, roofTop(x) + y, z], [toward * curve(x), toward, 0], u * span * 2, v * leading * 2]
    },
    color,
    mat,
  )
  for (let s of both) {
    // Cross-sections shrink from the full span towards the flat
    // cutout over the windscreen.
    patch(
      B,
      n,
      steps,
      (u, v) => {
        let a = v * PI * 0.5,
          c = cos(a)
        let t = 2 * u - 1
        let w = endPane + (span - endPane) * c
        let x = t * w
        let y1 = y + rim + deep * share(x) * c * c
        let z = s * (leading + (endWall - leading + d) * sin(a))
        let h = (2 * deep * share(x) * sin(a)) / (endWall - leading + d)
        let N = [toward * curve(x) * c * c, toward, s * h * toward]
        return [[x, y1, z], N, u * span * 2, v * 0.967]
      },
      color,
      mat,
    )
    if (inside) continue
    B.box(span * s, 3.066, 0, 0.059, 0.124, leading * 2, iron, M.iron)
    if (k) B.box(span * s, 3.119, 0, 0.073, 0.026, leading * 2, gilt, M.brass)
    for (let ax of both) {
      const point = (v) => {
        let a = v * PI * 0.5,
          c = cos(a)
        let x = ax * (endPane + (span - endPane) * c)
        let y1 = rim + deep * share(x) * c * c
        return [x, y1, s * (leading + (endWall - leading + d) * sin(a))]
      }
      patch(
        B,
        steps,
        1,
        (u, t) => {
          const [x, y, z] = point(u)
          return [
            [x, 3.04 + t * (y - 3.04), z],
            [ax * cos(u * PI * 0.5), 0, s * sin(u * PI * 0.5)],
            u * 1.219,
            t * 0.097,
          ]
        },
        iron,
        M.iron,
      )
      if (k)
        pipe(
          B,
          Array.from({ length: steps + 1 }, (_, j) => point(j / steps)),
          0.023,
          brass,
          M.brass,
          k > 2 ? 9 : 5,
        )
    }
    B.box(0, rim - 0.039, s * (endWall + d), endPane * 2, 0.082, 0.041, iron, M.iron)
  }
}
function duct(B, k, x, z, large) {
  let r = large ? 0.206 : 0.14
  let t = roofTop(x)
  if (k > 1) {
    const n = k > 2 ? 17 : 10
    turned(
      B,
      x,
      t - 0.043,
      z,
      [
        [r * 1.19, 0],
        [r * 1.23, 0.066],
        [r, 0.081],
        [r * 0.9, 0.172],
        [r * 1.18, 0.174],
        [r * 1.236, 0.198],
        [r * 1.097, 0.259],
        [r * 0.52, 0.287],
        [0, 0.301],
      ],
      lead,
      M.steel,
      n,
    )
    B.tube(x, t + 0.057, z, r * 0.964, 0.054, coal, M.iron, n)
    B.tube(x, t + 0.129, z, r * 1.25, 0.018, greenCopper, M.copper, n)
    if (k > 2)
      for (let i = 0; i < n; i++)
        pivot(B, x, t, z, (2 * PI * i) / n, () => {
          B.box(0, 0.083, r * 0.971, 0.017, 0.093, 0.023, lead, M.iron)
        })
  } else B.box(x, t + 0.067, z, r * 1.869, 0.199, r * 1.869, lead, M.iron)
}
function roofBox(B, k, x, z) {
  const y = 3.408
  const w = 0.852,
    d = 1.332
  if (k < 2) {
    B.box(x, y, z, w, 0.217, d, lead, M.iron)
    return
  }
  bevel(B, x, y, z, w, 0.242, d, 0.042, lead, M.steel, fine)
  B.box(x, y + 0.12, z, w + 0.011, 0.023, d + 0.013, coal, M.iron)
  B.box(x, y + 0.14, z, w, 0.029, d, canvas, M.steel)
  for (let s of both) {
    B.box(x + s * 0.227, y + 0.156, z, 0.026, 0.03, d, greenCopper, M.iron)
    B.box(x + s * w * 0.5, y, z, 0.021, 0.169, d * 0.914, coal, M.iron)
    if (k > 2)
      for (let i = 0; i < 5; i++)
        B.box(x + (w * 0.5 + 0.011) * s, y - 0.058 + i * 0.031, z, 0.039, 0.018, d * 0.896, lead, M.steel)
  }
  if (k > 2)
    for (let s of both) {
      B.box(x + s * 0.401, y + 0.062, z + 0.514, 0.134, 0.051, 0.072, C.copper, M.copper)
      B.box(x + s * 0.417, y + 0.064, z - 0.521, 0.119, 0.047, 0.073, C.copper, M.copper)
      for (let i = 0; i < 6; i++) nut(B, x + s * 0.371, y + 0.156, z + (i / 5 - 0.5), 0.012, steel)
    }
}
const steel = 0x929389
export function clerestory(B, k) {
  barrel(B, k, false)
  if (k >= 1) barrel(B, k, true)
  if (k === 0) return
  roofBox(B, k, 0, 2.026)
  roofBox(B, k, 0, -3.841)
  for (let [x, z, w] of [
    [0, 4.891, true],
    [0, 0.447, false],
    [0.671, -3.333, false],
    [-0.688, 1.883, false],
    [0, -5.17, true],
  ])
    duct(B, k, x, z, w)
  if (k < 2) return
  for (let i = -5; i <= 5; i++) {
    const z = i * 1.024
    const q = (offset, y, n) =>
      Array.from({ length: n + 1 }, (_, j) => {
        let x = offset * ((j / n) * 2 - 1)
        return [x, roofTop(x) + y, z]
      })
    pipe(B, q(1.315, -0.002, 17), 0.019, lead, M.steel, k > 2 ? 7 : 4)
    pipe(B, q(1.081, -0.113, 13), 0.041, edge, M.wood, k > 2 ? 7 : 5)
    if (k > 2) pipe(B, q(1.034, -0.148, 13), 0.011, brass, M.brass, 5)
  }
  for (let s of both) {
    const x = s * 0.867,
      y = roofTop(x)
    B.box(x, y + 0.057, 0, 0.111, 0.024, 10.117, lead, M.iron)
    if (k > 2) {
      for (let f of [-4.832, -3.142, -1.45, 0.531, 2.638, 4.821]) {
        B.box(x, y + 0.018, f, 0.149, 0.079, 0.064, 0x464843, M.iron)
        nut(B, x, y + 0.066, f, 0.024, steel)
      }
      B.box(x, y + 0.079, 0, 0.021, 0.025, 9.866, C.copper, M.copper)
      pipe(
        B,
        [
          [x, y + 0.083, 4.933],
          [x, y + 0.099, 5.108],
          [0.847 * s, y + 0.078, 5.364],
          [0.78 * s, 3.245, 5.623],
          [0.592 * s, 3.174, 6.032],
          [0.59 * s, 3.127, 6.189],
        ],
        0.012,
        coal,
        M.rubber,
        6,
      )
      B.box(x * 1.41, 3.173, 0, 0.044, 0.046, 10.431, greenCopper, M.copper)
    }
    B.box(s * 0.534, 3.335, 0, 0.174, 0.078, 8.951, coal, M.iron)
    B.box(s * 0.537, 3.382, 0, 0.196, 0.033, 8.951, canvas, M.iron)
    for (let i = -6; i <= 6; i++) {
      B.box(s * 0.534, 3.345, 0.697 * i, 0.188, 0.114, 0.029, greenCopper, M.steel)
    }
    B.box(s * 0.867, 3.021, 0, 0.214, 0.059, 10.764, timber, M.wood)
    B.box(s * 0.838, 2.987, 0, 0.143, 0.041, 10.766, edge, M.wood)
    B.box(s * 0.944, 3.036, 0, 0.023, 0.044, 10.766, brass, M.brass)
  }
  for (let s of both) {
    for (let j = 0; j < 5; j++) {
      B.box(s * (0.14 + 0.041 * j), 3.297, 3.541, 0.023, 0.029, 1.473, lead, M.steel)
    }
  }
  if (k > 2) {
    // Braided feed runs to the roof disconnect, then drops into
    // the conduits at the front of the driver's compartment.
    for (let s of both) {
      pipe(
        B,
        [
          [0.049 * s, 3.558, pickup + 0.093],
          [0.087 * s, 3.587, pickup + 0.427],
          [0.293 * s, 3.511, pickup + 0.636],
          [0.359 * s, 3.393, pickup + 0.686],
          [0.399 * s, 3.374, 0.208],
          [0.416 * s, 3.39, 0.933],
          [0.327 * s, 3.431, 1.122],
          [0.266 * s, 3.41, 1.376],
        ],
        0.021,
        s > 0 ? C.copper : coal,
        s > 0 ? M.copper : M.rubber,
        8,
      )
      B.tube(0.347 * s, 3.276, -0.756, 0.048, 0.111, C.light, M.ceramic, 9)
      for (let i = 0; i < 3; i++)
        B.tube(0.347 * s, 3.309 + i * 0.027, -0.756, 0.066, 0.017, C.cream, M.ceramic, 9)
    }
    for (let h of [-0.831, -0.316, 0.877]) B.box(0, 3.365, h, 0.911, 0.026, 0.043, lead, M.steel)
  }
}
