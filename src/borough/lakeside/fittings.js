import { C, M, circle, disc, jewel, plate, spline } from '../../bell/iron.js'
import { bevel, pivot, pipe, turned } from '../../craft.js'
import { L } from './varnish.js'
const { PI } = Math
const fine = { coarse: true }
export const iron = 0x174138
export const bottle = 0x0e3933
export const dresden = 0x285651
export const brass = 0xc9994f
export const plateWhite = 0xffffff
export const both = [-1, 1]

export function nut(B, x, y, z, r = 0.009, color = C.brass) {
  jewel(B, x, y, z, r, r, color, M.brass, 6, 3)
}
// Flush-mounted enamel with a rolled rim, a dark lip and four heads.
export function casing(B, k, x, y, z, w, h, mat, frame = 0.031, colour = brass) {
  const t = Math.min(0.045, frame * 0.91)
  B.box(x, y, z - t * 0.5, w + 2 * frame, h + 2 * frame, t, colour, M.brass)
  if (k) B.box(x, y, z + 0.001, w + frame * 0.47, h + frame * 0.47, 0.004, C.black, M.rubber)
  plate(B, x, y, z + 0.004, w, h, plateWhite, mat)
  if (k > 1) {
    for (let i of both) {
      B.box(
        x,
        y + i * (h * 0.5 + frame * 0.77),
        z + 0.002,
        w + frame * 2,
        0.25 * frame,
        0.008,
        C.bright,
        M.brass,
      )
      B.box(
        x + i * (w * 0.5 + frame * 0.77),
        y,
        z + 0.002,
        0.25 * frame,
        h + frame * 2,
        0.008,
        C.bright,
        M.brass,
      )
      if (w > 0.52)
        for (let j of both)
          nut(
            B,
            x + i * (w * 0.5 + frame * 0.54),
            y + j * (h * 0.5 + frame * 0.54),
            z + 0.006,
            Math.min(0.012, frame * 0.27),
            C.mould,
          )
    }
  }
}
// Centred at the glass. Concentric rings in depth allow reflected
// highlights to travel over the rim even at a grazing angle.
export function bezel(B, k, x, y, z, r, mat, back = C.iron) {
  const n = k > 1 ? 36 : k ? 20 : 12
  disc(B, x, y, z - 0.014, r * 1.127, back, M.iron, n)
  disc(B, x, y, z, r, plateWhite, mat, n)
  circle(B, x, y, z - 0.019, r * 1.054, r * 0.124, 0.069, brass, M.brass, n)
  if (k) {
    circle(B, x, y, z + 0.013, r * 1.009, r * 0.027, 0.012, C.bright, M.brass, n)
    circle(B, x, y, z + 0.013, r * 1.102, r * 0.027, 0.014, C.copper, M.brass, n)
    circle(B, x, y, z - 0.042, r * 1.136, r * 0.051, 0.04, back, M.iron, n)
  }
  if (k > 1) {
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4
      nut(B, x + Math.sin(a) * r * 1.051, y + Math.cos(a) * r * 1.051, z + 0.016, r * 0.017, C.mould)
    }
  }
}

export function calendar(B, k, x, y, z, sides = 2) {
  if (k > 1) bevel(B, x, y, z, 1.391, 0.439, 0.128, 0.039, iron, M.iron, fine)
  else B.box(x, y, z, 1.391, 0.439, 0.128, iron, M.iron)
  for (let i = 0; i < sides; i++)
    pivot(B, x, y, z, i * PI, () => {
      casing(B, k, -0.184, 0, 0.081, 0.692, 0.269, L.print + 52, 0.024)
      B.box(0.394, 0, 0.081, 0.38, 0.231, 0.043, C.black, M.rubber)
      for (let a of [0, 1]) {
        const u = 0.31 + a * 0.168
        plate(B, u, 0, 0.105, 0.158, 0.177, plateWhite, L.tens + a)
        if (k > 1) {
          for (let s of both) {
            B.box(u + s * 0.075, 0, 0.109, 0.014, 0.017, 0.009, C.rail, M.steel)
            nut(B, u + s * 0.075, 0, 0.115, 0.004, C.mould)
          }
        }
      }
      jewel(B, -0.607, 0, 0.083, 0.036, 0.036, C.lamp, L.boarding, k ? 10 : 5, k ? 5 : 3)
      if (k) {
        circle(B, -0.607, 0, 0.081, 0.045, 0.018, 0.051, C.mould, M.brass, 10)
        for (let s of both) {
          B.box(0, s * 0.182, 0.064, 1.314, 0.012, 0.014, brass, M.brass)
          B.box(s * 0.647, 0, 0.064, 0.015, 0.327, 0.016, brass, M.brass)
          if (k > 1) for (let j of both) nut(B, j * 0.643, s * 0.176, 0.074, 0.012)
        }
      }
    })
}

export function signClock(B, k, x, y, z, r = 0.264) {
  const n = k > 1 ? 26 : k ? 15 : 8
  circle(B, x, y, z, r * 1.088, r * 0.202, 0.132, bottle, M.iron, n)
  for (let s of [0, 1]) pivot(B, x, y, z, s * PI, () => bezel(B, k, 0, 0, 0.081, r, L.clock, bottle))
  if (k) {
    B.tube(x, y + r * 1.083, z, 0.054, 0.111, iron, M.iron, n)
    B.tube(x, y + r * 1.097, z, 0.067, 0.038, brass, M.brass, n)
  }
}
// The ticket punch stands roughly at elbow height. The lever, slot,
// two roller bearings and catch tray are on the platform side.
export function validator(B, k, x, y, z) {
  pivot(B, x, y, z, 0, () => {
    const steel = 0x595549,
      red = 0xad3722
    B.tube(0, -0.043, 0, 0.084, 1.172, bottle, M.iron, k ? 12 : 6)
    if (k)
      turned(
        B,
        0,
        -0.026,
        0,
        [
          [0.198, 0],
          [0.198, 0.084],
          [0.162, 0.127],
          [0.154, 0.329],
          [0.16, 0.373],
          [0.159, 0.402],
          [0.104, 0.421],
          [0.089, 0.535],
          [0.075, 0.541],
        ],
        iron,
        M.iron,
        13,
      )
    if (k > 1) {
      for (let h of [0.089, 0.34, 0.342, 0.414, 0.597, 0.904, 1.011])
        B.tube(0, h, 0, h < 0.42 ? 0.165 : 0.094, h > 0.414 ? 0.021 : 0.015, brass, M.brass, 15)
      bevel(B, 0, 1.202, 0.017, 0.472, 0.456, 0.332, 0.057, red, M.paint)
      bevel(B, 0, 1.352, 0.017, 0.489, 0.163, 0.336, 0.046, brass, M.brass, fine)
      bevel(B, 0, 1.298, 0.015, 0.49, 0.027, 0.349, 0.011, C.brown, M.wood, fine)
      B.box(0, 1.284, 0.131, 0.398, 0.017, 0.176, C.copper, M.copper)
    } else B.box(0, 1.202, 0, 0.481, 0.453, 0.36, red, M.paint)
    casing(B, k, 0, 1.366, 0.191, 0.277, 0.111, L.print + 54, 0.015)
    B.box(0, 1.174, 0.172, 0.324, 0.117, 0.062, steel, M.steel)
    B.box(0, 1.173, 0.206, 0.251, 0.044, 0.016, C.black, M.rubber)
    B.box(0, 1.139, 0.248, 0.293, 0.017, 0.134, C.steel, M.steel)
    if (k) {
      const handle = [
        [0.201, 1.333, 0.011],
        [0.278, 1.333, 0.011],
        [0.281, 1.348, 0.054],
        [0.281, 1.421, 0.174],
        [0.281, 1.43, 0.21],
      ]
      pipe(B, handle, 0.021, C.copper, M.copper, 8)
      jewel(B, 0.281, 1.435, 0.229, 0.047, 0.058, C.brown, M.wood, 10, 6)
      for (let s of both) {
        pivot(B, s * 0.244, 1.321, 0.018, (s * PI) / 2, () => {
          disc(B, 0, 0, 0.024, 0.042, brass, M.brass, 10)
          circle(B, 0, 0, 0.014, 0.038, 0.014, 0.034, C.mould, M.iron, 10)
          if (k > 1) nut(B, 0, 0, 0.024, 0.015, C.steel)
        })
        B.box(0.146 * s, 1.151, 0.248, 0.012, 0.034, 0.141, brass, M.brass)
        B.box(0.139 * s, 1.171, 0.211, 0.022, 0.048, 0.022, brass, M.brass)
        if (k > 1) for (let h of [1.047, 1.241]) nut(B, 0.182 * s, h, 0.184, 0.008, C.steel)
      }
      B.box(0, 1.032, 0.18, 0.376, 0.016, 0.025, brass, M.brass)
      plate(B, 0, 1.158, 0.237, 0.174, 0.012, C.light, M.paper)
    }
  })
}

export function globe(B, k, x, y, z) {
  if (!k) {
    B.box(x, y, z, 0.177, 0.225, 0.177, C.cream, L.opal)
    return
  }
  B.tube(x, y + 0.065, z, 0.065, 0.121, iron, M.iron, 8)
  jewel(B, x, y, z, 0.124, 0.133, C.lamp, L.opal, k > 1 ? 13 : 8, k > 1 ? 7 : 4)
  B.tube(x, y + 0.089, z, 0.134, 0.064, brass, M.brass, 11, 0.055)
  if (k > 1) {
    B.tube(x, y - 0.143, z, 0.021, 0.025, brass, M.brass, 8, 0.045)
    B.tube(x, y + 0.078, z, 0.141, 0.018, C.copper, M.brass, 12)
    for (let i = 0; i < 4; i++)
      pivot(B, x, y, z, i * PI * 0.5, () => {
        spline(
          B,
          [0.017, -0.133, 0],
          [0.147, -0.092, 0],
          [0.161, 0.017, 0],
          [0.101, 0.089, 0],
          0.005,
          brass,
          M.brass,
          8,
          4,
        )
      })
  }
}
