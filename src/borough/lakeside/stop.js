import { C, M, circle, disc, jewel, plate, spline } from '../../bell/iron.js'
import { bevel, pivot, pipe, turned, patch } from '../../craft.js'
import { L } from './varnish.js'
import {
  bay,
  platformBack,
  seatOffset,
  canopyRadius as r,
  ridgeOffset as ridge,
  canopySpan as width,
} from './platform.js'
import { platforms } from '../line.js'
import { boardLevel } from '../embedded.js'
import { step } from '../axis.js'
import { placement } from '../placements.js'
import { bell } from '../../bell/survey.js'
import {
  both,
  globe,
  bezel,
  casing,
  signClock,
  calendar,
  validator,
  nut,
  iron,
  bottle,
  dresden,
  brass,
} from './fittings.js'
const { PI } = Math
const rise = 0.437
const top = 3.419
const fine = { coarse: true }

function bench(B, k, x) {
  pivot(B, x, 0.0, 0.0, 0, () => {
    const w = 2.257
    if (!k) {
      B.box(0, 0.454, 0.431, w, 0.094, 0.543, C.oak, M.wood)
      B.box(0, 0.771, 0.159, w, 0.445, 0.079, C.teak, M.wood)
      for (let s of both) B.box(s * 0.868, 0.191, 0.374, 0.107, 0.491, 0.313, iron, M.iron)
      return
    }
    const beams = [0x9d5b30, 0xb27241, 0x985331, 0xa75f35, 0x975032, 0x995d35]
    for (let j = 0; j < 6; j++) {
      const z = 0.209 + j * 0.084,
        y = 0.452 + 0.021 * ((j - 2) / 3) ** 2
      const yy = 0.55 + j * 0.083,
        zz = 0.157 - j * 0.011
      if (k > 1) {
        bevel(B, 0, y, z, w, 0.043, 0.078, 0.01, beams[j], M.wood, fine)
        bevel(B, 0, yy, zz, w, 0.076, 0.047, 0.009, beams[5 - j], M.wood, { tilt: -0.13, coarse: true })
        for (let s of [-0.938, 0.938]) {
          jewel(B, s, y + 0.021, z, 0.009, 0.003, C.mould, M.brass, 6, 2)
          disc(B, s, yy, zz + 0.025, 0.009, C.mould, M.brass, 6)
        }
      } else {
        B.box(0, y, z, w, 0.043, 0.077, beams[j], M.wood)
        B.box(0, yy, zz, w, 0.076, 0.046, beams[5 - j], M.wood)
      }
    }
    B.box(0, 0.31, 0.309, 1.913, 0.071, 0.045, iron, M.iron)
    for (let s of both) {
      const u = 0.938 * s
      B.box(u, 0.402, 0.428, 0.071, 0.077, 0.529, iron, M.iron)
      B.beam([u, 0.018, 0.222], [u, 0.94, 0.048], 0.052, iron, M.iron)
      B.beam([u, 0.013, 0.596], [u, 0.428, 0.487], 0.068, iron, M.iron)
      if (k > 1) {
        for (let v of [0.212, 0.588]) {
          B.box(u, 0.036, v, 0.172, 0.074, 0.144, bottle, M.iron)
          B.box(u, 0.079, v, 0.134, 0.026, 0.112, brass, M.brass)
          for (let f of both) nut(B, u + f * 0.061, 0.073, v, 0.012, C.mould)
        }
        spline(
          B,
          [u, 0.092, 0.243],
          [u, 0.197, 0.392],
          [u, 0.283, 0.561],
          [u, 0.367, 0.535],
          0.019,
          dresden,
          M.iron,
          7,
          5,
        )
        spline(
          B,
          [u, 0.16, 0.53],
          [u, 0.279, 0.41],
          [u, 0.372, 0.263],
          [u, 0.402, 0.19],
          0.021,
          brass,
          M.brass,
          7,
          5,
        )
      }
      const t = s * 1.059
      spline(
        B,
        [t, 0.774, 0.101],
        [t, 0.751, 0.706],
        [t, 0.673, 0.777],
        [t, 0.412, 0.684],
        0.028,
        iron,
        M.iron,
        k > 1 ? 13 : 6,
        6,
      )
      if (k > 1) {
        spline(
          B,
          [t, 0.753, 0.243],
          [t, 0.752, 0.307],
          [t, 0.737, 0.478],
          [t, 0.68, 0.599],
          0.037,
          brass,
          M.brass,
          9,
          8,
        )
        spline(
          B,
          [t, 0.493, 0.666],
          [t, 0.548, 0.52],
          [t, 0.614, 0.711],
          [t, 0.578, 0.706],
          0.014,
          brass,
          M.brass,
          7,
          6,
        )
        B.box(t, 0.412, 0.633, 0.052, 0.071, 0.161, bottle, M.iron)
      }
    }
  })
}
function support(B, k, x) {
  if (!k) {
    B.box(x, 1.481, 0, 0.152, 3.187, 0.164, bottle, M.iron)
    B.beam([x, 2.218, 0], [x, 2.986, 1.703], 0.087, iron, M.iron)
    return
  }
  const n = k > 1 ? 14 : 8
  B.tube(x, 0.422, 0, 0.085, 2.713, iron, M.iron, n, 0.072)
  B.tube(x, -0.076, 0, 0.135, 0.529, bottle, M.iron, n, 0.127)
  B.tube(x, 0.433, 0, 0.133, 0.147, dresden, M.iron, n, 0.092)
  B.tube(x, 2.227, 0, 0.112, 0.671, dresden, M.iron, n, 0.124)
  for (let h of [0.121, 0.417, 0.531, 1.017, 2.211, 2.437, 2.867]) {
    const size = h < 0.48 ? 0.144 : h < 2.203 ? 0.105 : 0.139
    B.tube(x, h, 0, size, 0.047, brass, M.brass, n)
    if (k > 1) {
      B.tube(x, h - 0.018, 0, size - 0.007, 0.021, C.mould, M.iron, n)
      B.tube(x, h + 0.041, 0, size - 0.003, 0.012, C.bright, M.brass, n)
    }
  }
  if (k > 1) {
    B.box(x, 0.017, 0, 0.341, 0.082, 0.33, iron, M.iron)
    for (let s of both) for (let t of both) nut(B, x + s * 0.128, 0.057, t * 0.113, 0.021, C.steel)
    for (let h of [0.673, 1.091, 1.963, 2.167]) {
      B.box(x, h, -0.004, 0.228, 0.043, 0.093, iron, M.iron)
      for (let i of both) nut(B, x + i * 0.094, h, 0.047, 0.012)
    }
    turned(
      B,
      x,
      2.799,
      0,
      [
        [0.112, 0],
        [0.151, 0.029],
        [0.172, 0.081],
        [0.162, 0.111],
        [0.131, 0.137],
        [0.12, 0.183],
        [0.202, 0.221],
        [0.205, 0.267],
      ],
      iron,
      M.iron,
      14,
    )
    B.tube(x, 2.987, 0, 0.211, 0.036, brass, M.brass, 12)
    for (let j = 0; j < 8; j++)
      pivot(B, x, 0, 0, (j * PI) / 4, () => {
        B.beam([0, 0.613, 0.084], [0, 2.171, 0.074], 0.016, dresden, M.iron)
        jewel(B, 0, 2.671, 0.116, 0.019, 0.09, brass, M.brass, 5, 4)
      })
  }
  // Swan's neck with a second ogee casting. X in this frame is the
  // horizontal reach across the boarding strip.
  pivot(B, x, 0, 0, -PI / 2, () => {
    spline(
      B,
      [0.068, 2.264, 0],
      [0.341, 2.997, 0],
      [1.21, 3.127, 0],
      [2.073, 2.978, 0],
      0.048,
      iron,
      M.iron,
      k > 1 ? 16 : 8,
      k > 1 ? 8 : 5,
    )
    if (k > 1) {
      spline(
        B,
        [0.129, 2.571, 0],
        [0.221, 2.874, 0],
        [0.686, 2.973, 0],
        [1.363, 3.024, 0],
        0.017,
        brass,
        M.brass,
        12,
        6,
      )
      spline(
        B,
        [0.09, 2.843, 0],
        [0.336, 3.177, 0],
        [0.529, 2.737, 0],
        [0.289, 2.843, 0],
        0.023,
        iron,
        M.iron,
        13,
        6,
      )
      circle(B, 0.723, 3.096, 0, 0.143, 0.025, 0.071, dresden, M.iron, 16)
      circle(B, 1.437, 3.166, 0, 0.114, 0.026, 0.069, dresden, M.iron, 14)
      for (let s of both)
        for (let [u, v] of [
          [0.723, 3.096],
          [1.437, 3.166],
        ]) {
          jewel(B, u, v, 0.026 * s, 0.043, 0.044, brass, M.brass, 7, 3)
          B.box(u, v, 0, 0.019, 0.288, 0.053, iron, M.iron)
        }
      B.box(1.079, 3.207, 0, 0.039, 0.322, 0.094, iron, M.iron)
      B.box(1.77, 3.131, 0, 0.044, 0.214, 0.061, iron, M.iron)
    }
  })
}

function railing(B, k, s) {
  const red = 0x752d1d
  pivot(B, s * bay * 2, 0, -0.071, 0, () => {
    const span = 1.972
    for (let h of k ? [0.173, 0.871, 1.041] : [0.55, 1.041]) {
      B.box(s * 1.5 * span, h, 0, 3 * span, 0.039, 0.054, h > 1 ? brass : bottle, h > 1 ? M.brass : M.iron)
    }
    for (let j = 1; j <= 3; j++) {
      let x = s * j * span
      if (k) {
        B.tube(x, -0.086, 0, 0.048, 1.167, iron, M.iron, k > 1 ? 10 : 6)
        B.tube(x, 1.012, 0, 0.063, 0.062, C.mould, M.brass, 8)
        B.tube(x, 0.078, 0, 0.089, 0.058, dresden, M.iron, 8)
        jewel(B, x, 1.124, 0, 0.068, 0.081, brass, M.brass, k > 1 ? 14 : 8, k > 1 ? 8 : 4)
        for (let f = 1; f < 10; f++) {
          let u = x - s * (f / 10) * span
          B.box(u, 0.53, 0, 0.021, 0.726, 0.023, iron, M.iron)
          if (f % 2 && k > 1) {
            B.box(u, 0.774, 0, 0.033, 0.057, 0.035, C.copper, M.copper)
            B.box(u, 0.271, 0, 0.037, 0.041, 0.038, brass, M.brass)
          }
        }
      } else B.box(x, 0.46, 0, 0.086, 1.211, 0.086, iron, M.iron)
      if (k > 1)
        for (let side of both)
          pivot(B, x - s * span * 0.5, 0.496, side * 0.031, side > 0 ? 0 : PI, () => {
            bezel(B, 1, 0, 0, 0.027, 0.153, L.crest, red)
          })
    }
  })
}

function windscreens(B, k, glass) {
  for (let i of [-2, -1, 0, 1]) {
    let u = (i + 0.5) * bay
    if (glass) {
      plate(B, u, 1.579, -0.016, bay - 0.168, 2.085, C.pane, L.prism)
      continue
    }
    B.box(u, 0.264, 0, bay, 0.534, 0.11, iron, M.iron)
    B.box(u, 2.791, 0, bay, 0.224, 0.121, bottle, M.iron)
    if (k) {
      for (let h of [0.081, 0.477, 0.563, 2.601, 2.874]) {
        B.box(
          u,
          h,
          0,
          bay,
          0.051,
          0.143,
          h === 0.563 || h === 2.874 ? brass : dresden,
          h === 0.563 || h === 2.874 ? M.brass : M.iron,
        )
      }
      for (let a of [-1, 1]) B.box(u + 0.844 * a, 1.593, -0.019, 0.042, 2.081, 0.069, dresden, M.iron)
      if (k > 1) {
        for (let s of both)
          for (let f of [-1, 0, 1]) {
            const x = u + 0.917 * f
            B.box(x, 0.273, s * 0.06, 0.837, 0.284, 0.023, C.rail, M.iron)
            B.box(x, 0.273, s * 0.073, 0.779, 0.236, 0.016, bottle, M.iron)
            for (let j of both) nut(B, x + j * 0.348, 0.278, s * 0.086, 0.013)
          }
        for (let f = -3; f <= 3; f++) {
          const x = u + f * 0.381
          circle(B, x, 2.766, 0.065, 0.092, 0.017, 0.019, brass, M.brass, 10)
          nut(B, x, 2.766, 0.074, 0.031)
        }
      }
    }
  }
}

function canopy(B, k, glass) {
  const n = k > 1 ? 16 : k ? 10 : 6
  if (glass) {
    patch(
      B,
      8,
      n,
      (u, v) => {
        const t = v * 2 - 1
        const z = ridge + r * t
        const y = top - rise * t * t
        return [[width * (2 * u - 1), y, z], [0, 1, (2 * rise * t) / r], u * width * 2, v * r * 2]
      },
      C.sky,
      M.pane,
    )
    return
  }
  for (let s of both) {
    const z = ridge + s * r
    B.box(0, 2.946, z, 2 * width + 0.033, 0.162, 0.097, bottle, M.iron)
    if (k) {
      B.box(0, 2.882, z, 2 * width + 0.057, 0.031, 0.143, brass, M.brass)
      B.box(0, 3.018, z, 2 * width + 0.067, 0.048, 0.151, dresden, M.iron)
      B.box(0, 2.84, z, 2 * width, 0.082, 0.051, iron, M.iron)
      if (k > 1) {
        B.box(0, 2.841, z + s * 0.03, 2 * width, 0.013, 0.018, C.mould, M.brass)
        for (let i = -20; i <= 20; i++) {
          const x = i * 0.306
          B.box(x, 2.945, z + s * 0.049, 0.031, 0.105, 0.019, dresden, M.iron)
          if (s > 0) nut(B, x, 2.946, z + 0.066, 0.014)
        }
      }
    }
  }
  const count = k ? 8 : 2
  for (let i = -count; i <= count; i++) {
    const x = (bay * 2 * i) / count
    const heavy = i % (count / 2) === 0,
      end = Math.abs(i) === count
    const path = Array.from({ length: n + 1 }, (_, j) => {
      const t = (2 * j) / n - 1
      return [x, top - rise * t * t, ridge + r * t]
    })
    pipe(B, path, heavy ? 0.055 : 0.027, heavy ? bottle : dresden, M.iron, k ? 7 : 4)
    if (k > 1 && heavy) {
      pipe(
        B,
        path.map(([x, y, z]) => [x, y + 0.038, z]),
        0.029,
        brass,
        M.brass,
        6,
      )
      if (end)
        pipe(
          B,
          path.map(([x, y, z]) => [x + Math.sign(i) * 0.052, y, z]),
          0.016,
          C.bright,
          M.brass,
          6,
        )
    }
    if (end) {
      B.box(x, 3.003, ridge, 0.091, 0.097, r * 2, iron, M.iron)
      for (let h of k ? [-3, -2, -1, 0, 1, 2, 3] : [0]) {
        const z = ridge + r * h * 0.236
        B.beam([x, 3.012, z], [x, top - rise * (h * 0.236) ** 2, z], 0.029, brass, M.brass)
      }
      B.tube(x, top - 0.011, ridge, 0.066, 0.169, dresden, M.iron, k ? 9 : 5, 0.047)
      if (k) jewel(B, x, top + 0.174, ridge, 0.061, 0.113, brass, M.brass, 10, 6)
    }
  }
  for (let t of k ? [-0.789, -0.32, 0, 0.32, 0.789] : [0]) {
    B.box(
      0,
      top - rise * t * t,
      ridge + r * t,
      width * 2,
      t === 0 ? 0.081 : 0.025,
      t === 0 ? 0.12 : 0.037,
      t === 0 ? iron : dresden,
      M.iron,
    )
  }
}

function graphics(B, k) {
  const y = 2.589
  for (let s of both) {
    const x = bay * s
    B.box(x, y, 2.194, 2.592, 0.576, 0.097, bottle, M.iron)
    casing(B, k, x, y, 2.259, 2.46, 0.513, L.name, 0.022)
    if (k) pivot(B, x, y, 2.138, PI, () => casing(B, k, 0, 0, 0, 2.458, 0.512, L.name, 0.022))
    pivot(B, x, 2.587, -0.186, PI, () => {
      B.box(0, 0, 0, 2.588, 0.576, 0.079, bottle, M.iron)
      casing(B, k, 0, 0, 0.059, 2.46, 0.512, L.name, 0.022)
    })
    if (k)
      for (let f of both) {
        const z = 2.166
        B.box(x + 1.143 * f, 2.886, z, 0.083, 0.289, 0.145, iron, M.iron)
        nut(B, x + 1.143 * f, 2.962, z + 0.079, 0.027)
        if (k > 1) {
          B.box(x + f * 1.259, y, z + 0.109, 0.031, 0.523, 0.043, C.copper, M.brass)
          jewel(B, x + f * 1.261, y + 0.246, z + 0.127, 0.032, 0.047, C.bright, M.brass, 9, 5)
        }
      }
    const u = seatOffset * s
    B.box(u, 1.729, 0.015, 1.012, 1.461, 0.107, bottle, M.iron)
    casing(B, k, u, 1.735, 0.082, 0.914, 1.371, s > 0 ? L.advert : L.complementary, 0.038)
    pivot(B, u, 1.735, -0.053, PI, () =>
      casing(B, k, 0, 0, 0, 0.913, 1.372, s > 0 ? L.complementary : L.advert, 0.038),
    )
    if (k)
      for (let a of both) {
        B.box(u + 0.463 * a, 1.593, -0.003, 0.043, 2.182, 0.053, iron, M.iron)
        B.box(x + a * 1.3, 2.883, -0.163, 0.043, 0.197, 0.103, iron, M.iron)
      }
    // Read both instruments even dead ahead. Their heads share a
    // transverse bracket just clear of the cast swan's neck.
    if (k) {
      const j = (2 * bay + 0.192) * s
      B.box(j, 2.967, 1.132, 0.088, 0.086, 2.287, iron, M.iron)
      B.box(j + s * 0.042, 2.967, 1.132, 0.018, 0.023, 2.311, brass, M.brass)
      for (let z of [0.18, 1.052, 2.077]) {
        B.box(j - s * 0.089, 2.993, z, 0.256, 0.133, 0.088, iron, M.iron)
        nut(B, j + s * 0.038, 2.991, z, 0.024, brass)
      }
      pivot(B, j, 2.543, 0.429, PI * 0.5, () => {
        B.box(0, 0.367, 0, 0.066, 0.184, 0.079, bottle, M.iron)
        signClock(B, k, 0, 0, 0, 0.244)
      })
      pivot(B, j, 2.528, 1.486, PI * 0.5, () => {
        calendar(B, k, 0, 0, 0)
        for (let i of both) {
          B.box(i * 0.507, 0.321, 0, 0.032, 0.253, 0.034, brass, M.brass)
          if (k > 1) B.tube(i * 0.507, 0.204, 0, 0.032, 0.036, iron, M.iron, 8)
        }
      })
    }
    const a = s * bay * 0.5,
      w = s < 0 ? 1.434 : 1.112,
      h = s < 0 ? 0.717 : 1.251
    B.box(a, 1.624, 0.019, w + 0.12, h + 0.108, 0.104, bottle, M.iron)
    casing(B, k, a, 1.624, 0.086, w, h, s < 0 ? L.line : L.print + 26, 0.039)
    pivot(B, a, 1.624, -0.051, PI, () => casing(B, k, 0, 0, 0, w, h, s < 0 ? L.line : L.print + 26, 0.039))
    if (k)
      for (let f of both)
        B.box(a + (w * 0.5 + 0.014) * f, 1.614, -0.048, 0.036, 2.119, 0.053, bottle, M.iron)
    if (s < 0 && k) {
      B.box(a, 1.066, 0.034, 0.849, 0.304, 0.083, bottle, M.iron)
      casing(B, k, a, 1.066, 0.083, 0.726, 0.265, L.print + 51, 0.012)
    }
  }
  B.box(0, 2.616, 2.216, 1.414, 0.494, 0.041, bottle, M.iron)
  for (let i of both) B.box(i * 0.501, 2.867, 2.168, 0.045, 0.228, 0.113, brass, M.brass)
  calendar(B, k, 0, 2.591, 2.224)
}

export function shelter(B, k) {
  canopy(B, k, false)
  windscreens(B, k, false)
  for (let i = -2; i <= 2; i++) support(B, k, bay * i)
  for (let i of both) {
    bench(B, k, seatOffset * i)
    railing(B, k, i)
    for (let j of [0.5, 1.5]) {
      B.box(i * bay * j, 3.071, 1.316, 0.039, 0.538, 0.051, bottle, M.iron)
      globe(B, k, i * bay * j, 2.784, 1.316)
    }
  }
  graphics(B, k)
  validator(B, k, 0, 0, 0.374)
}
export function shelterGlazing(B, k) {
  canopy(B, k, true)
  windscreens(B, k, true)
}
export function centralDisplay(B, k) {
  for (let s of both) {
    B.box(0.562 * s, 0.482, 0, 0.042, 0.597, 0.051, bottle, M.iron)
    if (k) {
      B.box(0.562 * s, 0.74, 0, 0.073, 0.066, 0.198, brass, M.brass)
      B.box(0.562 * s, 0.279, 0, 0.058, 0.076, 0.069, C.copper, M.copper)
    }
  }
  calendar(B, k, 0, 0, 0)
}

export function depotSurvey(solid, field) {
  const islands = [],
    hall = []
  for (let d of platforms) {
    if (!d.index) {
      for (let s of both) hall.push(placement(-17.014, bell.top + 2.637, s * 6))
      continue
    }
    const point = (x, z = 0) => step(d.p, d.v, -x, platformBack - z)
    const p = point(0)
    const h = boardLevel(p)
    const along = (boardLevel(point(6)) - boardLevel(point(-6))) / 12
    const across = (boardLevel(point(0, 2)) - h) / 2
    const angle = Math.atan2(d.v[1], -d.v[0])
    islands.push(placement(p[0], h, p[1], angle, 0, along, across, d.index))
    // Keep a clear lane for two-way traffic on the yellow line,
    // including the approaches behind and ahead of the shelter.
    const volume = (x, z, w, depth, height, bottom = 0) => {
      const q = point(x, z)
      const pad = 0.015 + Math.abs(w * along * 0.5) + Math.abs(depth * across * 0.5)
      solid.block(q, boardLevel(q) - pad, w, height + 2 * pad, depth, angle, bottom)
    }
    for (let i of [-1, 1]) {
      volume(i * bay, 0, bay * 2 + 0.277, 0.336, 3.16)
      for (let j = 1; j <= 3; j++) volume(i * (bay * 2 + 1.972 * (j - 0.5)), -0.071, 2.059, 0.102, 1.143)
      volume(i * seatOffset, 0.418, 2.273, 0.551, 0.961)
      for (let j of [0.5, 1.5]) {
        const b = point(i * j * bay, 1.312)
        field.glow(b[0], boardLevel(b) + 2.737, b[1], 0.552)
      }
      for (let j = 0; j < 7; j++) field.shade(...point(i * (0.441 + j * 0.916), 0.23), 1.173, 0.214)
      for (let j of [-1, 0, 1]) field.shade(...point(i * seatOffset + j * 0.824, 0.429), 0.776, 0.437)
    }
    volume(0, 0.409, 0.531, 0.592, 1.452)
    // Split the slab above the head to keep it sloped on the banks.
    for (let j = -2; j <= 2; j++) volume(j * 2.507, 0.981, 2.528, 2.39, 0.479, 2.913)
  }
  return { islands, hall }
}
