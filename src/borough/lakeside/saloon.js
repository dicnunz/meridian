import { C, M, plate, disc, circle, deck, jewel, spline } from '../../bell/iron.js'
import { pivot, patch, bevel, pipe, turned } from '../../craft.js'
import { both, brass, bottle, iron, dresden, nut, casing, bezel, globe } from './fittings.js'
import { L } from './varnish.js'
import {
  part,
  flank,
  leading,
  endPane,
  endWall,
  glassRail,
  railFloor,
  porch,
  barWidth,
  strapLevel,
} from './carriage.js'
import { timber, gilt, edge, chalk, joint, sideLight } from './coachwork.js'
import { returnPoint } from './lampHouse.js'
const { sin, cos, PI } = Math
const fine = { coarse: true }
const rust = 0x924425
const board = 0x59381e
const leather = 0x783319
const mahogany = 0x64301e
const rib = 0x4b3322
const stain = 0x212a26
const painted = 0x446750
const centre = 1.907
export const seatPitch = 0.627
export const leatherHeight = railFloor + 0.449
export const chairX = 0.827
export const chairs = both.flatMap((side, row) =>
  Array.from({ length: 10 }, (_, j) => ({
    x: chairX * side,
    z: (j - 4.5) * seatPitch,
    side,
    angle: -side * PI * 0.5,
    index: j + row * 10,
  })),
)

function flooring(B, k) {
  const h = railFloor
  const width = 1.06
  // The recessed tread at the doors meets this floor at x=-.698 m.
  B.box(0.176, h - 0.052, 0, 1.753, 0.104, leading * 2, mahogany, M.wood)
  B.box(-0.89, h - 0.052, 0, 0.373, 0.104, joint * 2, mahogany, M.wood)
  for (let s of both) {
    const back = 4.872
    B.box(-0.89, h - 0.052, s * 0.5 * (back + leading), 0.38, 0.104, leading - back, mahogany, M.wood)
    B.box(0, h - 0.052, s * (leading + 0.348), 1.321, 0.104, 0.719, timber, M.wood)
    if (k)
      for (let right of both) {
        // Triangular fills fan out under the round window corners.
        const n = k === 1 ? 5 : 13
        const cap = [endPane * right, 0, leading * s]
        for (let i = 0; i < n; i++) {
          let [x, z] = returnPoint(right, i / n, -0.089)
          let [u, v] = returnPoint(right, (i + 1) / n, -0.089)
          for (let j of [0, -0.081]) {
            const y = h + j
            B.quad(
              [cap[0], y, cap[2]],
              [x, y, z * s],
              [u, y, v * s],
              [cap[0], y, cap[2]],
              j ? edge : timber,
              M.wood,
              0.67,
              0.71,
            )
          }
        }
      }
  }
  if (k < 2) return
  for (let s of both)
    pivot(B, s * 0.557, 0, 0, PI * 0.5, () => {
      for (let i = 0; i < 5; i++) {
        const x = s * (i - 2) * 0.179
        const c = [0x8d532f, 0x95562f, 0x7d432a, 0x8b4827, 0x8d4f2e][i]
        let len = s < 0 && i > 2 ? 7.317 : 10.976
        B.box(0, h + 0.005, x, len, 0.012, 0.173, c, M.wood)
      }
    })
  deck(B, 0, h + 0.012, 0, 0.866, 10.987, rib, M.wood)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.064
    pivot(B, x, h + 0.02, 0, PI * 0.5, () => {
      B.box(0, 0, 0, 10.768, 0.022, 0.051, i % 2 ? 0x8c562c : 0xa16538, M.wood)
      if (k > 2) {
        B.box(0, 0.009, 0.023, 10.742, 0.009, 0.005, 0xbb854d, M.wood)
        B.box(0, 0.009, -0.023, 10.742, 0.009, 0.005, 0x8b613d, M.wood)
      }
    })
  }
  for (let s of both) {
    B.box(s * 0.437, h + 0.014, 0, 0.023, 0.029, 10.813, brass, M.brass)
    B.box(0, h + 0.017, s * 5.391, 0.923, 0.029, 0.036, brass, M.brass)
    if (k > 2)
      for (let z of [0, 1.648, -1.648, 3.296, -3.296])
        B.box(s * 0.568, h + 0.016, z, 0.211, 0.01, 0.026, brass, M.brass)
  }
}
function cloth(B, k, x) {
  const w = seatPitch - 0.015
  if (k < 2) return
  // Seat and back are both sprung, with a little pressure in the
  // middle. Moquette continues around the piping on each cushion.
  if (k === 3) {
    bevel(B, x, 1.262, 0.78, w, 0.113, 0.509, 0.051, 0xe8dfcf, L.moquette, { plump: 0.013, coarse: true })
    bevel(B, x, 1.601, 1.022, w, 0.568, 0.112, 0.053, 0xebe3db, L.moquette, {
      plump: 0.011,
      tilt: 0.071,
      coarse: true,
    })
    for (let s of both) {
      pipe(
        B,
        [
          [x + s * w * 0.449, 1.316, 0.984],
          [x + s * w * 0.465, 1.316, 0.616],
          [x + s * w * 0.45, 1.283, 0.544],
          [x + s * w * 0.422, 1.234, 0.538],
        ],
        0.007,
        leather,
        L.leather,
        5,
      )
      pipe(
        B,
        [
          [x + s * w * 0.461, 1.357, 0.945],
          [x + s * w * 0.461, 1.824, 0.986],
          [x + s * w * 0.451, 1.865, 1.029],
        ],
        0.007,
        leather,
        L.leather,
        5,
      )
      jewel(B, x + s * 0.121, 1.617, 0.953, 0.017, 0.017, brass, M.brass, 7, 3)
    }
    B.box(x, 1.875, 1.041, w + 0.012, 0.024, 0.074, edge, M.wood)
    pipe(
      B,
      [
        [x - w * 0.49, 1.276, 0.526],
        [x + w * 0.49, 1.276, 0.526],
      ],
      0.007,
      C.oak,
      M.wood,
      5,
    )
  } else {
    B.box(x, 1.272, 0.78, w, 0.109, 0.514, 0xdccfc8, L.moquette)
    B.box(x, 1.605, 1.019, w, 0.555, 0.121, 0xf5f5ff, L.moquette)
  }
}
function sofa(B, k, s) {
  pivot(B, 0, 0, 0, s === 1 ? PI * 0.5 : -PI * 0.5, () => {
    const l = seatPitch * 10
    B.box(0, 1.091, 0.86, l, 0.382, 0.403, edge, M.wood)
    B.box(0, 1.176, 0.793, l + 0.087, 0.071, 0.55, timber, M.wood)
    B.box(0, 1.563, 1.075, l + 0.083, 0.68, 0.071, timber, M.wood)
    if (k < 2) {
      B.box(0, 1.542, 0.998, l, 0.625, 0.124, 0x385657, M.seat)
      B.box(0, 1.268, 0.791, l, 0.113, 0.507, 0x3a6161, M.seat)
      return
    }
    for (let i = 0; i < 10; i++) cloth(B, k, (i - 4.5) * seatPitch)
    B.box(0, 1.19, 0.514, l + 0.041, 0.019, 0.017, brass, M.brass)
    B.box(0, 1.146, 0.522, l + 0.099, 0.047, 0.047, mahogany, M.wood)
    B.box(0, 0.947, 0.65, l + 0.098, 0.051, 0.051, mahogany, M.wood)
    B.box(0, 1.911, 1.063, l + 0.119, 0.061, 0.139, mahogany, M.wood)
    B.box(0, 1.931, 1.059, l + 0.136, 0.034, 0.142, brass, M.brass)
    B.box(0, 1.898, 0.992, l + 0.083, 0.024, 0.044, timber, M.wood)
    if (k > 2)
      for (let i = -2; i <= 2; i++) {
        const u = 2 * i * seatPitch
        B.box(u, 1.054, 0.662, 0.913, 0.149, 0.044, stain, M.iron)
        for (let j = 0; j < 5; j++) B.box(u, 0.994 + j * 0.029, 0.636, 0.87, 0.014, 0.014, painted, M.iron)
        for (let v of both) {
          B.box(u + 0.451 * v, 1.049, 0.632, 0.042, 0.169, 0.021, brass, M.brass)
          nut(B, u + 0.451 * v, 1.051, 0.619, 0.009, edge)
        }
      }
    // Pairs share a dividing arm and a polished leather rest.
    for (let j = -5; j <= 5; j += 2) {
      const x = j * seatPitch
      B.box(x, 1.368, 0.824, 0.047, 0.407, 0.413, timber, M.wood)
      B.box(x, 1.395, 0.668, 0.041, 0.296, 0.147, brass, M.brass)
      if (k > 2) {
        bevel(B, x, 1.564, 0.779, 0.077, 0.066, 0.461, 0.027, leather, L.leather, fine)
        bevel(B, x, 1.503, 0.566, 0.066, 0.143, 0.057, 0.017, mahogany, M.wood, fine)
        nut(B, x, 1.531, 0.535, 0.013)
      } else B.box(x, 1.567, 0.782, 0.079, 0.061, 0.421, leather, L.leather)
    }
    for (let j of both) {
      const x = j * (l * 0.5 + 0.042)
      B.box(x, 1.534, 0.829, 0.067, 1.261, 0.593, mahogany, M.wood)
      B.box(x, 2.146, 0.824, 0.077, 0.053, 0.621, C.maple, M.wood)
      B.box(x, 2.148, 0.829, 0.081, 0.018, 0.658, brass, M.brass)
      B.box(x, 1.544, 0.513, 0.074, 1.227, 0.051, edge, M.wood)
      pivot(B, x + 0.064 * j, 1.663, 0.816, j * PI * 0.5, () => {
        B.box(0, 0, -0.021, 0.466, 0.799, 0.026, edge, M.wood)
        B.box(0, 0, 0.003, 0.423, 0.731, 0.023, timber, M.wood)
        casing(B, k - 1, 0, 0.074, 0.021, 0.363, 0.141, L.print + 50, 0.014)
        B.box(0, -0.151, 0.018, 0.164, 0.137, 0.021, brass, M.brass)
        plate(B, 0, -0.151, 0.034, 0.144, 0.118, 0xffffee, L.print + 28)
      })
    }
  })
}
// Brass poles with black collars, suspended handloops and a cord to
// the stop bell. Handloops swing out as the truck turns in a curve.
function straps(B, k) {
  const y = strapLevel
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1
    const x = s * barWidth
    if (k > 1)
      pipe(
        B,
        [
          [x, y, -4.943],
          [x, y, 4.943],
        ],
        0.022,
        brass,
        M.brass,
        k > 2 ? 12 : 6,
      )
    else B.box(x, y, 0, 0.04, 0.042, 9.82, brass, M.brass)
    for (let j of [-1, 1]) {
      const z = j * 3.336
      B.tube(x, railFloor, z, 0.022, y - railFloor + 0.059, brass, M.brass, k > 1 ? 11 : 5)
      if (k > 1) {
        for (let h of [0.93, 2.853, 2.919]) B.tube(x, h, z, 0.041, 0.049, edge, M.wood, 9)
        B.tube(x, 1.613, z, 0.031, 0.279, leather, L.leather, 9)
        for (let h of [1.582, 1.894]) B.tube(x, h, z, 0.036, 0.029, gilt, M.brass, 11)
        const side = j > 0 ? PI : 0
        pivot(B, x, 2.086, z, side, () => {
          B.box(0, 0, 0, 0.112, 0.174, 0.088, bottle, M.iron)
          plate(B, 0, 0.0, 0.051, 0.098, 0.098, 0xffffff, L.print + 28)
        })
      }
    }
    if (k < 2) continue
    for (let j = -3; j <= 3; j++) {
      const z = j * 1.471
      B.tube(x, y, z, 0.019, 0.271, brass, M.brass, 8)
      B.tube(x, y + 0.189, z, 0.037, 0.059, C.mould, M.brass, 8)
      B.tube(x, y - 0.043, z, 0.027, 0.089, edge, M.wood, 8)
    }
    B.group(part.strap + i, () => {
      for (let f = -5; f <= 5; f++) {
        const z = 0.792 * f
        B.box(0, -0.134, z, 0.019, 0.267, 0.042, leather, L.leather)
        // The loop beneath the tab is rolled brass through an
        // ivory grip, fixed with a single headed rivet.
        if (k > 2) {
          pivot(B, 0, -0.294, z, PI * 0.5, () => {
            pipe(
              B,
              Array.from({ length: 24 }, (_, j) => [
                0.077 * sin((2 * PI * j) / 23),
                0.084 * cos((2 * PI * j) / 23),
                0,
              ]),
              0.0116,
              brass,
              M.brass,
              7,
            )
            bevel(B, 0, -0.081, 0, 0.113, 0.026, 0.029, 0.012, C.cream, M.ceramic, fine)
            nut(B, 0, 0.109, 0.016, 0.011, C.bright)
          })
          B.box(0, -0.009, z, 0.059, 0.044, 0.051, brass, M.brass)
        } else {
          B.box(0, -0.23, z, 0.026, 0.031, 0.162, brass, M.brass)
          B.box(0, -0.307, z, 0.026, 0.029, 0.161, C.cream, M.ceramic)
          for (let a of both) B.box(0, -0.271, z + a * 0.067, 0.023, 0.087, 0.023, brass, M.brass)
        }
      }
    })
  }
  if (k > 1)
    B.group(part.handle, () => {
      for (let s of both) {
        const x = s * 0.947
        pipe(
          B,
          [
            [x, 2.763, -4.932],
            [x * 0.978, 2.691, 0],
            [x, 2.763, 4.932],
          ],
          0.009,
          0xd59947,
          M.brass,
          7,
        )
        for (let j of [-1, 0, 1])
          B.tube(j ? x : x * 0.978, 2.663 + 0.061 * Math.abs(j), j * 4.412, 0.018, 0.066, edge, M.wood, 8)
      }
    })
}

export const ceilingLights = [-5.037, -3.146, -1.542, 0, 1.542, 3.146, 5.037]
function overhead(B, k) {
  for (let z of ceilingLights) {
    if (k > 1) {
      B.tube(0, 3.077, z, 0.174, 0.077, brass, M.brass, 13, 0.129)
      B.tube(0, 3.14, z, 0.101, 0.102, edge, M.wood, 10, 0.166)
      jewel(B, 0, 3.044, z, 0.151, 0.089, C.lamp, L.opal, k > 2 ? 16 : 9, k > 2 ? 8 : 4)
      if (k > 2) {
        B.tube(0, 3.065, z, 0.184, 0.019, C.bright, M.brass, 18)
        for (let i = 0; i < 6; i++)
          pivot(B, 0, 3.051, z, (i * PI) / 3, () => {
            spline(
              B,
              [0.153, 0.026, 0],
              [0.141, -0.064, 0],
              [0.044, -0.11, 0],
              [0, -0.101, 0],
              0.006,
              brass,
              M.brass,
              6,
              4,
            )
          })
        jewel(B, 0, 2.947, z, 0.026, 0.026, brass, M.brass, 8, 4)
      }
    } else B.box(0, 3.089, z, 0.213, 0.166, 0.246, C.lamp, L.opal)
  }
  if (k < 2) return
  // Overhead destination blind above each vestibule. Read the name
  // of the next stop from either direction along the saloon.
  for (let s of both)
    pivot(B, 0, 2.806, -4.933 * s, s === 1 ? 0 : PI, () => {
      B.box(0, 0, 0, 1.593, 0.344, 0.122, bottle, M.iron)
      casing(B, k - 1, -0.084, 0, 0.079, 1.211, 0.183, L.destination, 0.031)
      bezel(B, k - 1, 0.63, 0, 0.091, 0.118, L.badge, bottle)
      // The stop-request lamp lights at both ends when a passenger
      // pulls the cord. The same lens is repeated on the controller.
      disc(B, -0.753, 0, 0.068, 0.032, brass, M.brass, 12)
      disc(B, -0.753, 0, 0.069, 0.026, edge, M.wood, 12)
      jewel(B, -0.753, 0, 0.073, 0.022, 0.022, 0xae2710, L.button, 11, 6)
      pivot(B, 0, 0, -0.081, PI, () => {
        casing(B, k - 1, 0, 0, 0.0, 1.337, 0.199, L.destination, 0.024)
      })
      for (let a of both) {
        B.box(0.558 * a, 0.259, 0, 0.043, 0.232, 0.063, brass, M.brass)
        B.box(0.558 * a, 0.351, 0, 0.106, 0.063, 0.114, edge, M.wood)
      }
    })
  // Printed cards above the view, repeated as pairs on either side.
  for (let side of both)
    pivot(B, side * 1.101, 2.964, 0, -side * PI * 0.5, () => {
      for (let j of [-2, 0, 2]) {
        let x = sideLight * j
        const mat = j === 0 ? L.print + 20 : L.print + (j > 0 ? 50 : 53)
        B.box(x, 0, 0.023, 0.722, 0.224, 0.047, edge, M.wood)
        casing(B, k - 1, x, 0, 0.054, j === 0 ? 0.697 : 0.463, 0.166, mat, 0.016)
      }
    })
}

export function saloon(B, k) {
  flooring(B, k)
  if (!k) return
  for (let s of both) sofa(B, k, s)
  straps(B, k)
  overhead(B, k)
}
