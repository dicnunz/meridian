import {
  P,
  M,
  pi,
  tau,
  disc,
  circle,
  bevel,
  pivot,
  remap,
  lining,
  turned,
  jewel,
  both,
  mask,
  brass,
  gilt,
  ink,
  jet,
  bone,
  slate,
  bronze,
  steel,
  cream,
  deep,
  ivory,
  umber,
} from './palette.js'
import { print, page, sheet, PRESS } from './press.js'
import { patch } from '../../craft.js'
const { sin, cos, floor, max, min } = Math
const white = 0xffffff,
  silver = 0xc1c6c0,
  ebony = 0x1d2022
export function drum(B, x, y, z, r, d, col, mat, n = 14, end = r) {
  patch(
    B,
    B.macro ? Math.max(52, 3 * n) : n,
    1,
    (u, t) => {
      const a = u * tau,
        s = sin(a),
        c = cos(a)
      const v = r + (end - r) * t
      return [[x + v * s, y + v * c, z + t * d], [s * d, c * d, r - end], u * r * tau, t * d]
    },
    col,
    mat,
  )
}
function roundel(B, x, y, z, r, outer = north, n = 18) {
  disc(B, x, y, z, r, outer, M.iron, n)
  disc(B, x, y, z + 0.0007, r * 0.803, white, P.lens, n)
}
const north = 0x182934

// A rangefinder has a chrome top plate, lens barrel with a raised
// focussing collar, light-gathering finder, wind knob and a rewind knob.
function optics(B, x, y, z, k, macro = false) {
  pivot(B, x, y, z, 0, () => {
    const n = macro ? 18 : 14
    drum(B, 0, 0, 0, 0.042 * k, 0.009 * k, steel, P.glint, n)
    disc(B, 0, 0, 0.009 * k, 0.042 * k, steel, P.glint, n)
    drum(B, 0, 0, 0.008 * k, 0.036 * k, 0.017 * k, ink, M.rubber, n)
    drum(B, 0, 0, 0.016 * k, 0.039 * k, 0.006 * k, gilt, M.brass, n)
    const length = macro ? 0.067 * k : 0.027 * k
    drum(B, 0, 0, 0.024 * k, 0.036 * k, length, ebony, M.iron, n)
    let z = 0.024 * k + length
    drum(B, 0, 0, z - 0.009 * k, 0.0366 * k, 0.008 * k, silver, P.glint, n)
    drum(B, 0, 0, z, 0.038 * k, 0.014 * k, jet, M.iron, n, 0.042 * k)
    disc(B, 0, 0, z + 0.014 * k, 0.042 * k, ink, M.rubber, n)
    disc(B, 0, 0, z + 0.0146 * k, 0.035 * k, steel, P.glint, n)
    roundel(B, 0, 0, z + 0.0153 * k, 0.033 * k, north, n)
    for (let i = 0; i < (macro ? 19 : 9); i++) {
      const t = (i / (macro ? 18 : 8) - 0.5) * 3.839
      const r = 0.038 * k
      B.beam(
        [r * sin(t), r * cos(t), 0.025 * k],
        [r * sin(t), r * cos(t), z - 0.011 * k],
        0.0031 * k,
        ink,
        M.rubber,
      )
    }
    for (let side of both)
      B.box(0.04 * k * side, 0, 0.003 * k, 0.017 * k, 0.012 * k, 0.013 * k, slate, M.iron)
  })
}
function camera(B, kind = 0) {
  const high = kind === 1,
    large = kind === 2
  const top = high ? ink : silver
  const body = large ? umber : 0x262627
  const metal = high ? M.iron : P.glint
  // The camera sits on two small leather blocks.
  for (let sign of both) B.box(0.057 * sign, 0.007, -0.029, 0.029, 0.014, 0.051, jet, M.rubber)
  bevel(B, 0, 0.061, -0.029, 0.179, 0.098, 0.073, 0.017, body, large ? P.grain : M.rubber, { coarse: true })
  B.box(0, 0.019, -0.029, 0.169, 0.009, 0.071, top, metal)
  B.box(0, 0.102, -0.031, 0.174, 0.029, 0.071, top, metal)
  B.box(0, 0.087, -0.03, 0.171, 0.003, 0.073, gilt, M.brass)
  B.box(0, 0.115, -0.03, 0.171, 0.006, 0.069, top, metal)
  B.box(0, 0.064, 0.006, 0.081, 0.084, 0.011, body, M.iron)
  optics(B, 0.009, 0.06, 0.011, 1, high)
  for (let s of both) {
    let x = s * 0.061
    B.tube(x, 0.116, -0.034, 0.019, 0.006, ink, M.iron, 10)
    B.tube(x, 0.122, -0.034, 0.017, 0.009, top, metal, 12)
    B.tube(x, 0.13, -0.034, 0.011, 0.002, gilt, M.brass, 10)
    B.box(x, 0.102, 0.007, 0.027, 0.019, 0.009, jet, M.iron)
    B.box(x, 0.102, 0.012, 0.021, 0.013, 0.004, 0x5496a1, M.pane)
    B.box(x + 0.004, 0.106, 0.015, 0.011, 0.004, 0.002, bone, M.ceramic)
    B.box(0.088 * s, 0.077, -0.024, 0.011, 0.013, 0.017, steel, M.steel)
    B.box(0.089 * s, 0.065, -0.024, 0.007, 0.014, 0.023, bronze, M.brass)
    B.box(0.053 * s, 0.061, -0.064, 0.043, 0.034, 0.007, jet, M.rubber)
  }
  if (high) {
    B.box(0, 0.126, -0.017, 0.057, 0.022, 0.055, ink, M.iron)
    B.box(0, 0.141, -0.025, 0.039, 0.011, 0.041, ink, M.iron)
    B.box(0, 0.146, -0.025, 0.033, 0.004, 0.038, steel, P.glint)
  }
  B.box(-0.039, 0.12, -0.012, 0.011, 0.007, 0.014, ink, M.iron)
  B.tube(-0.039, 0.123, -0.012, 0.006, 0.009, 0xc03d28, M.paint, 9)
  B.box(0, 0.106, 0.01, 0.066, 0.017, 0.012, ink, M.iron)
  print(B, 0, 0.107, 0.0165, 0.057, 0.012, 30, 1, 10)
  B.box(-0.061, 0.057, 0.012, 0.031, 0.058, 0.013, 0x39322c, M.rubber)
  for (let i = 0; i < 5; i++) B.box(-0.072 + i * 0.005, 0.056, 0.018, 0.002, 0.044, 0.005, slate, M.iron)
  B.box(0.068, 0.069, 0.008, 0.026, 0.011, 0.007, bronze, M.brass)
  disc(B, 0.067, 0.054, 0.008, 0.0072, 0xc43722, M.paint, 9)
  B.box(0, 0.088, -0.067, 0.061, 0.038, 0.011, ebony, M.iron)
  B.box(0, 0.094, -0.074, 0.029, 0.019, 0.007, north, M.pane)
}
function tripod(B) {
  const legs = 3
  for (let i = 0; i < legs; i++)
    pivot(B, 0, 0, 0, (2 * pi * i) / legs, () => {
      B.beam([0, 0.012, 0.157], [0, 0.254, 0.023], 0.019, ink, M.iron)
      B.beam([0, 0.092, 0.112], [0, 0.257, 0.024], 0.024, steel, P.glint)
      B.beam([0, 0.161, 0.074], [0, 0.141, 0], 0.011, ink, M.iron)
      B.tube(0, 0, 0.157, 0.015, 0.018, jet, M.rubber, 7)
    })
  B.tube(0, 0.109, 0, 0.013, 0.192, brass, M.brass, 9)
  B.tube(0, 0.236, 0, 0.041, 0.047, slate, M.iron, 11)
  B.beam([0.021, 0.276, 0], [0.128, 0.311, -0.059], 0.021, ink, M.iron)
  B.beam([0.091, 0.298, -0.038], [0.149, 0.319, -0.071], 0.027, brown, M.rubber)
  B.box(0, 0.293, 0, 0.145, 0.023, 0.09, slate, M.iron)
  pivot(B, 0, 0.304, 0.028, 0, () => camera(B, 2))
}
const brown = 0x543428
function telephoto(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.041, 0],
      [0.045, 0.008],
      [0.042, 0.031],
      [0.048, 0.047],
      [0.046, 0.118],
      [0.056, 0.126],
      [0.056, 0.157],
      [0.051, 0.168],
    ],
    ink,
    M.rubber,
    14,
  )
  for (let t of [0.007, 0.033, 0.116, 0.144])
    B.tube(
      0,
      t,
      0,
      t > 0.13 ? 0.059 : 0.048,
      0.008,
      t > 0.081 ? gilt : steel,
      t > 0.081 ? M.brass : P.glint,
      14,
    )
  B.tube(0, 0.16, 0, 0.049, 0.008, north, M.bottle, 14)
  B.tube(0, 0.165, 0, 0.041, 0.006, 0x182128, P.glint, 14)
  for (let j = 0; j < 16; j++) {
    let t = (tau * j) / 16
    B.box(0.046 * sin(t), 0.097, 0.046 * cos(t), 0.005, 0.024, 0.005, slate, M.iron)
  }
  B.box(0, 0.064, 0.044, 0.053, 0.019, 0.008, jet, M.rubber)
  print(B, 0, 0.064, 0.0481, 0.048, 0.014, 30, 1, 12)
}
function contactPrint(B) {
  B.box(0, 0.01, 0, 0.187, 0.02, 0.235, bone, M.paper)
  page(B, 0, 0.0204, -0.013, 0.174, 0.177, 32, 8, 3)
  B.box(0.001, 0.022, 0.099, 0.163, 0.002, 0.009, ivory, M.paper)
}
function slideCase(B) {
  bevel(B, 0, 0.074, 0, 0.264, 0.137, 0.173, 0.018, 0xf3d5b2, P.calf, { coarse: true })
  B.box(0, 0.094, 0, 0.263, 0.019, 0.169, jet, M.rubber)
  B.box(0, 0.1, 0, 0.264, 0.004, 0.171, gilt, M.brass)
  for (let sign of both) {
    let x = sign * 0.081
    B.box(x, 0.076, 0, 0.018, 0.149, 0.179, brown, P.calf)
    B.box(x, 0.082, 0.089, 0.026, 0.043, 0.011, brass, M.brass)
    B.box(x, 0.083, 0.093, 0.016, 0.011, 0.008, gilt, M.brass)
    B.box(x * 0.812, 0.154, 0, 0.021, 0.017, 0.027, gilt, M.brass)
    B.beam([0.064 * sign, 0.15, 0], [0.048 * sign, 0.189, 0], 0.014, bronze, M.brass)
  }
  B.beam([-0.054, 0.183, 0], [0.054, 0.183, 0], 0.023, ink, M.iron)
  B.box(0, 0.065, 0.089, 0.085, 0.031, 0.012, bronze, M.brass)
  print(B, 0, 0.066, 0.096, 0.076, 0.024, 30, 1, 10)
}
function clock(B, alarm = false) {
  let R = 0.127,
    x = 0,
    y = 0.175,
    z = alarm ? 0.041 : 0.064
  if (!alarm) {
    B.box(0, 0.028, 0, 0.366, 0.056, 0.174, umber, P.grain)
    B.box(0, 0.041, 0, 0.372, 0.012, 0.178, brass, M.brass)
    B.box(0, 0.061, 0, 0.334, 0.023, 0.149, umber, M.wood)
    B.box(0, 0.111, 0, 0.289, 0.091, 0.128, 0xcead88, P.calf)
    for (let i of both) {
      B.tube(i * 0.144, 0.062, 0, 0.021, 0.087, bronze, M.brass, 9)
      jewel(B, 0.144 * i, 0.15, 0, 0.022, 0.027, gilt, M.brass, 9, 4)
    }
  } else {
    R = 0.119
    y = 0.136
    for (let i of both) {
      B.beam([i * 0.087, 0.006, 0], [i * 0.051, 0.058, 0], 0.021, steel, P.glint)
      B.beam([i * 0.071, 0.195, 0], [i * 0.084, 0.258, 0], 0.012, brass, M.brass)
      turned(
        B,
        i * 0.078,
        0.226,
        0,
        [
          [0.057, 0],
          [0.058, 0.009],
          [0.049, 0.029],
          [0.026, 0.045],
          [0.008, 0.051],
        ],
        gilt,
        M.brass,
        12,
      )
    }
    B.box(0, 0.266, 0, 0.009, 0.041, 0.013, slate, M.iron)
    B.box(0, 0.283, 0, 0.039, 0.014, 0.023, bronze, M.brass)
  }
  const d = 0.098
  drum(B, x, y, z - d, R + 0.013, d, white, P.lacquer, 23)
  disc(B, x, y, z - d, R + 0.013, ink, M.iron, 22)
  disc(B, x, y, z, R + 0.013, white, P.lacquer, 22)
  circle(B, x, y, z + 0.007, R, 0.016, 0.024, gilt, M.brass, 22)
  disc(B, x, y, z + 0.019, R - 0.006, sheet(56, 4, 4), PRESS, 25)
  B.box(0.002, y, z - d - 0.006, 0.039, 0.031, 0.018, brass, M.brass)
  B.box(0, y, z - d - 0.016, 0.019, 0.012, 0.014, gilt, M.brass)
}
export const optical = {
  rangefinder: (B) => camera(B),
  reflex: (B) => camera(B, 1),
  tripod,
  telephoto,
  contactPrint,
  slideCase,
  mantel: (B) => clock(B),
  alarm: (B) => clock(B, true),
}
