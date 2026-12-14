import {
  C,
  M,
  PI,
  tau,
  arc,
  blade,
  circle,
  flash,
  globeLamp,
  jewel,
  spline,
  plate,
  stud,
  disc,
} from './iron.js'
import { pivot, pipe, pathOf, turned } from '../craft.js'
import { print, prints } from './press.js'
import { bell } from './survey.js'

export function framePrint(B, x, y, z, w, h, title, lit = false, body = C.iron, r = 0.047, d = 0.124) {
  B.box(x, y, z, w + 2 * r, h + 2 * r, d, body, M.iron)
  print(B, x, y, z + d * 0.5 + 0.0051, w, h, title, lit)
  const l = Math.min(0.047, r * 0.536)
  for (const k of [-1, 1]) {
    flash(B, x, y + k * (h + r) * 0.5, z + d * 0.5 - 0.006, w + r * 1.72, l, 0.054)
    flash(B, x + k * (w + r) * 0.5, y, z + d * 0.5 - 0.006, l, h + r * 1.72, 0.054)
  }
}
export function suspended(B, x, y, z, w, h, top, title, back = title, rot = 0) {
  pivot(B, x, y, z, rot, () => {
    for (const s of [-1, 1]) {
      const u = w * 0.411 * s
      B.box(u, (top - y) * 0.5, 0, 0.054, top - y, 0.054, C.iron, M.iron)
      B.box(u, top - y - 0.073, 0, 0.231, 0.164, 0.201, C.rail, M.iron)
      turned(
        B,
        u,
        h * 0.5,
        0,
        [
          [0.103, 0.039],
          [0.103, 0.131],
          [0.055, 0.156],
          [0.054, 0.327],
        ],
        C.brass,
        M.brass,
        8,
      )
    }
    framePrint(B, 0, 0, 0, w, h, title, true)
    pivot(B, 0, 0, 0, PI, () => print(B, 0, 0, 0.0675, w, h, back, true))
  })
}
// Turn-of-the-century canopy over the exterior arcade. The upper glass
// is braced separately from the fascia, leaving the plaster mouldings
// visible on the approach from the square.
function porteCochere(B, G) {
  const h = 6.571
  for (let i = -3; i <= 3; i++) {
    const x = i * 3
    B.beam([x, h + 0.239, 0.04], [x, h - 0.491, 5.974], 0.167, C.iron, M.iron)
    B.beam([x, h + 0.171, 0.04], [x, h - 0.508, 5.977], 0.114, C.rail, M.iron)
    if (i === 3) continue
    G.quad(
      [x, h + 0.224, 0],
      [x + 3, h + 0.224, 0],
      [x + 3, h - 0.47, 5.936],
      [x, h - 0.47, 5.936],
      C.sky,
      M.pane,
      3,
      6,
    )
    B.beam([x + 1.5, h + 0.236, 0], [x + 1.5, h - 0.481, 5.908], 0.071, C.sage, M.iron)
  }
  for (let j = 1; j <= 4; j++) {
    const d = j * 1.486
    B.box(0, h + 0.228 - j * 0.176, d, 18.1, 0.109, 0.109, C.rail, M.iron)
  }
  for (let x of [-9, -3, 3, 9]) {
    B.beam([x, h + 2.477, 0.181], [x, h - 0.388, 5.779], 0.091, C.iron, M.iron)
    B.beam([x, h + 2.534, 0.209], [x, h + 0.266, 2.468], 0.068, C.copper, M.brass)
    for (let [u, v] of [
      [0.521, 2.294],
      [2.74, 1.177],
      [5.521, -0.219],
    ])
      B.tube(x, h + v - 0.097, u, 0.112, 0.185, C.brass, M.brass, 9)
    spline(
      B,
      [x, h - 1.376, 0.096],
      [x, h + 0.326, 0.661],
      [x, h - 0.321, 2.19],
      [x, h - 0.274, 4.491],
      0.093,
      C.iron,
      M.iron,
      12,
      6,
    )
    B.box(x, h - 0.904, 0.401, 0.297, 1.822, 0.297, C.iron, M.iron)
    globeLamp(B, x, h - 0.853, 4.791, 0.191)
    B.tube(x, h - 0.589, 4.791, 0.038, 0.283, C.copper, M.brass, 8)
  }
  B.box(0, h - 0.616, 5.891, 18.481, 0.411, 0.277, C.iron, M.iron)
  for (let k of [-1, 1]) {
    flash(B, 0, h - 0.619 + k * 0.212, 5.891, 18.593, 0.079, 0.354)
    B.box(k * 9.017, h - 0.222, 3.032, 0.206, 0.324, 5.94, C.rail, M.iron)
  }
  for (let i = -20; i <= 20; i++) {
    const u = i * 0.446
    B.box(u, h - 0.621, 6.043, 0.095, 0.295, 0.076, C.sage, M.iron)
    if (i % 3 === 0) stud(B, u, h - 0.617, 6.121, 0.059)
  }
}
function gable(B, G) {
  framePrint(B, 0, 8.918, 0.528, 15.213, 1.845, 'name', true, C.night, 0.184, 0.377)
  for (let k of [-1, 1]) {
    // Overlapping louvers at the end of the lantern and the two
    // high corner pedestals. Visible against the cylinder from the street.
    const x = 15 * k
    B.box(x, 13.546, 0, 1.26, 1.156, 1.323, C.brick, M.brick)
    B.box(x, 13.981, 0, 1.671, 0.313, 1.67, C.warm, M.lime)
    turned(
      B,
      x,
      14.114,
      0,
      [
        [0.678, 0],
        [0.639, 0.163],
        [0.48, 0.251],
        [0.286, 0.481],
        [0.249, 0.713],
        [0.417, 0.957],
        [0.396, 1.04],
      ],
      C.rail,
      M.iron,
      14,
    )
    jewel(B, x, 15.392, 0, 0.276, 0.277, C.brass, M.brass, 12, 7)
    turned(
      B,
      x,
      15.527,
      0,
      [
        [0.126, 0],
        [0.069, 0.321],
        [0.024, 0.891],
      ],
      C.copper,
      M.brass,
      8,
    )
    for (const u of [3, 9]) B.box(u * k, 8.941, 0.372, 0.256, 2.631, 0.16, C.rail, M.iron)
  }
  for (let i = 0; i < 4; i++) B.box(0, 26.007 + 0.272 * i, 0.17, 5.13, 0.072, 0.233, C.iron, M.iron)
  turned(
    B,
    0,
    28.204,
    0,
    [
      [0.229, 0],
      [0.241, 0.234],
      [0.118, 0.316],
      [0.046, 1.717],
    ],
    C.brass,
    M.brass,
    12,
  )
  jewel(B, 0, 29.939, 0, 0.121, 0.157, C.brass, M.brass, 10, 5)
  pivot(B, 0, 0, 0, PI, () => {
    framePrint(B, 0, 8.841, 0.518, 13.639, 1.653, 'garden', false, C.iron, 0.126, 0.237)
  })
  porteCochere(B, G)
}
function rail(B) {
  // Embedded girder rail, two flangeways and regular rail bonds.
  // Datum is also the contact patch of the tram's wheels.
  const x = bell.rail
  for (let k of [-1, 1]) {
    for (let j = -68; j < 68; j += 8) {
      const w = 8,
        center = j + 4
      B.box(x + k * 0.731, 0.016, center, 0.092, 0.032, w, C.steel, M.rail)
      B.box(x + k * 0.632, 0.013, center, 0.024, 0.026, w, C.rail, M.iron)
      B.box(x + k * 0.671, 0.004, center, 0.043, 0.008, w, C.night, M.flat)
      if (Math.abs(j) < 44) {
        for (let i of [0, 1, 2, 3]) {
          const z = j + i * 2
          B.box(x + k * 0.804, 0.014, z, 0.072, 0.027, 0.144, C.iron, M.iron)
          if (i % 2 === 0) B.box(x + k * 0.791, 0.036, z, 0.046, 0.034, 0.058, C.steel, M.steel)
        }
      }
    }
    B.box(x + 1.997 * k, 0.008, 0, 0.111, 0.016, 96, C.light, M.lime)
    B.box(x + 2.006 * k, 0.017, 0, 0.038, 0.012, 96, C.orange, M.paint)
  }
  // Old ceiling wire runs down into a forked contact.
  for (let z = -42; z <= 42; z += 12) {
    B.beam([-26.68, 7.024, z], [-15, 7.024, z], 0.069, C.iron, M.iron)
    B.beam([-26.51, 8.276, z], [x, 7.07, z], 0.053, C.copper, M.brass)
    B.beam([-15, 8.288, z], [x, 7.07, z], 0.053, C.copper, M.brass)
    B.box(x, 5.89, z, 0.039, 2.209, 0.044, C.rail, M.iron)
    B.box(x, 4.829, z, 0.332, 0.074, 0.162, C.copper, M.brass)
    for (let i = 0; i < 4; i++) B.tube(x, 6.212 + i * 0.123, z, 0.137, 0.057, C.cream, M.ceramic, 8)
  }
  for (let z = -66; z < 66; z += 12) {
    B.box(x, 4.771, z + 6, 0.031, 0.034, 12, C.copper, M.copper)
    B.box(x, 6.061, z + 6, 0.027, 0.026, 12, C.night, M.iron)
  }
}
function hanging(B) {
  for (let k of [-1, 1]) {
    suspended(B, -17.017, 3.827, 30 * k, 3.209, 0.789, 7.079, 'platform')
    suspended(B, -17.014, 3.74, 6 * k, 3.19, 0.791, 7.079, 'platform')
    suspended(B, -24.716, 3.847, k * 18, 3.126, 0.774, 7.079, 'bridge')
    suspended(B, 12.611, 4.857, k * 36, 3.253, 0.783, 10.719, 'gallery')
  }
  suspended(B, 20.991, 4.092, 39, 4.287, 1.043, 5.528, 'falls')
  suspended(B, 20.991, 4.092, -39, 4.287, 1.043, 5.528, 'bridge')
}
export function wayfinding(stock) {
  const f = stock('portico', { max: 318 })
  const g = stock('portico-glass', { max: 318, glass: true, cast: false })
  for (let k of [-1, 1]) {
    for (let q of [f, g]) q.origin(0, 0, 48 * k, k === 1 ? 0 : PI)
    gable(f, g)
  }
  rail(stock('rail', { max: 218 }))
  hanging(stock('board', { max: 139 }))
}
