import {
  P,
  M,
  pi,
  tau,
  pivot,
  remap,
  turned,
  jewel,
  both,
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
  oak,
  brown,
  milk,
  tint,
} from './palette.js'
import { pipe, patch } from '../../craft.js'
import { wrap } from './pantry.js'
const { sin, cos, pow, abs, max, round } = Math
const white = 0xffffff,
  green = 0x385e54,
  coral = 0xe18352,
  sand = 0xc69a64,
  glass = 0xcddabb

// Southern pottery. Profiles run back into the hollow of each vessel.
function carafe(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.041, 0],
      [0.057, 0.009],
      [0.076, 0.049],
      [0.08, 0.107],
      [0.071, 0.145],
      [0.042, 0.196],
      [0.032, 0.219],
      [0.037, 0.248],
      [0.043, 0.264],
      [0.039, 0.269],
      [0.033, 0.265],
      [0.027, 0.24],
      [0.025, 0.185],
      [0.01, 0.178],
    ],
    white,
    P.slip,
    14,
  )
  pipe(
    B,
    [
      [0.04, 0.228, 0],
      [0.068, 0.24, 0],
      [0.1, 0.238, 0],
      [0.117, 0.201, 0],
      [0.101, 0.154, 0],
      [0.07, 0.106, 0],
    ],
    0.011,
    white,
    P.slip,
    6,
  )
  B.tube(0, 0.085, 0, 0.0806, 0.011, 0xe5d2b0, P.glaze, 14)
}
function bowl(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.056, 0],
      [0.061, 0.01],
      [0.095, 0.026],
      [0.133, 0.061],
      [0.146, 0.084],
      [0.142, 0.091],
      [0.133, 0.079],
      [0.108, 0.055],
      [0.083, 0.037],
      [0.001, 0.024],
    ],
    white,
    P.slip,
    16,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.14, 0.069],
      [0.146, 0.085],
      [0.142, 0.091],
    ],
    sand,
    M.brass,
    16,
  )
  B.tube(0, 0.0, 0, 0.059, 0.009, 0xa9896b, M.ceramic, 11)
}
function teapot(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.059, 0.0],
      [0.077, 0.007],
      [0.104, 0.052],
      [0.11, 0.097],
      [0.089, 0.131],
      [0.061, 0.141],
      [0.055, 0.148],
    ],
    white,
    P.slip,
    14,
  )
  pipe(
    B,
    [
      [-0.054, 0.031, 0],
      [-0.113, 0.039, 0],
      [-0.154, 0.069, 0],
      [-0.168, 0.119, 0],
      [-0.132, 0.141, 0],
      [-0.078, 0.119, 0],
    ],
    0.012,
    white,
    P.slip,
    7,
  )
  patch(
    B,
    9,
    4,
    (u, t, i, j) => {
      const [x, y, r, l] = [
        [0.063, 0.046, 0.041, 0.853],
        [0.113, 0.078, 0.029, 0.69],
        [0.144, 0.122, 0.019, 0.41],
        [0.16, 0.146, 0.016, 0.676],
        [0.173, 0.149, 0.018, 0.946],
      ][j]
      let a = tau * u,
        dx = cos(a) * cos(l),
        dy = -cos(a) * sin(l),
        dz = sin(a)
      return [[x + r * dx, y + r * dy, r * dz], [dx, dy, dz], u * 0.16, t * 0.13]
    },
    white,
    P.slip,
  )
  turned(
    B,
    0,
    0.141,
    0,
    [
      [0.066, 0],
      [0.063, 0.011],
      [0.048, 0.023],
      [0.014, 0.031],
    ],
    white,
    P.slip,
    13,
  )
  B.tube(0, 0.142, 0, 0.067, 0.004, gilt, M.brass, 14)
  jewel(B, 0, 0.175, 0, 0.021, 0.019, gilt, M.brass, 8, 4)
}
function vase(B, tall = false) {
  const shape = tall
    ? [
        [0.045, 0],
        [0.048, 0.009],
        [0.068, 0.062],
        [0.08, 0.153],
        [0.069, 0.193],
        [0.04, 0.219],
        [0.034, 0.276],
        [0.044, 0.318],
        [0.043, 0.329],
        [0.037, 0.328],
        [0.031, 0.304],
        [0.022, 0.231],
        [0.001, 0.204],
      ]
    : [
        [0.05, 0],
        [0.057, 0.016],
        [0.083, 0.026],
        [0.113, 0.092],
        [0.114, 0.14],
        [0.096, 0.158],
        [0.071, 0.165],
        [0.058, 0.174],
        [0.061, 0.19],
        [0.049, 0.198],
        [0.046, 0.177],
        [0.006, 0.142],
      ]
  turned(B, 0, 0, 0, shape, white, P.slip, 16)
  const last = tall ? 0.328 : 0.195
  turned(
    B,
    0,
    0,
    0,
    tall
      ? [
          [0.044, 0.318],
          [0.044, 0.33],
          [0.037, 0.331],
        ]
      : [
          [0.062, 0.187],
          [0.058, 0.196],
          [0.048, 0.199],
        ],
    bone,
    P.glaze,
    16,
  )
  if (tall)
    turned(
      B,
      0,
      0,
      0,
      [
        [0.079, 0.136],
        [0.081, 0.149],
        [0.079, 0.164],
      ],
      green,
      P.glaze,
      16,
    )
}
function lantern(B) {
  B.tube(0, 0.001, 0, 0.092, 0.027, bronze, M.brass, 12, 0.083)
  B.tube(0, 0.024, 0, 0.084, 0.027, 0x445045, M.iron, 12)
  turned(
    B,
    0,
    0.051,
    0,
    [
      [0.066, 0],
      [0.081, 0.028],
      [0.076, 0.103],
      [0.056, 0.179],
      [0.053, 0.221],
    ],
    0xe8af60,
    P.shell,
    12,
  )
  for (let s of both) {
    B.beam([s * 0.086, 0.044, 0], [s * 0.07, 0.266, 0], 0.013, ink, M.iron)
  }
  turned(
    B,
    0,
    0.268,
    0,
    [
      [0.076, 0],
      [0.084, 0.014],
      [0.048, 0.041],
      [0.046, 0.063],
      [0.016, 0.071],
    ],
    ink,
    M.iron,
    12,
  )
  B.tube(0, 0.309, 0, 0.047, 0.009, gilt, M.brass, 12)
  const line = []
  for (let j = 0; j <= 9; j++) {
    const t = (j / 9 - 0.5) * pi
    line.push([0.084 * sin(t), 0.293 + 0.121 * cos(t), 0])
  }
  pipe(B, line, 0.0067, brass, M.brass, 5)
}
function libraryLamp(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.112, 0],
      [0.114, 0.014],
      [0.109, 0.028],
      [0.067, 0.044],
      [0.05, 0.051],
      [0.014, 0.065],
      [0.013, 0.337],
    ],
    brass,
    M.brass,
    14,
  )
  const hood = 0.331
  for (let j of both) {
    B.beam([0, hood - 0.041, 0], [j * 0.157, hood, 0], 0.017, bronze, M.brass)
    jewel(B, 0.155 * j, hood, 0, 0.023, 0.023, brass, M.brass, 8, 3)
  }
  patch(
    B,
    3,
    12,
    (u, t) => {
      const a = (t - 0.5) * pi * 1.317,
        s = sin(a),
        c = cos(a)
      const x = u - 0.5
      const r = 0.093 - 0.071 * x * x
      return [[x * 0.291, hood + 0.033 + c * r, s * r], [x * 0.5, c, s], u * 0.291, t * 0.38]
    },
    green,
    P.glaze,
  )
  jewel(B, 0, 0.344, 0.011, 0.051, 0.046, cream, P.lamp, 10, 5)
  B.beam([0.133, hood, 0.0], [0.121, 0.164, 0.005], 0.0036, gilt, M.brass)
  jewel(B, 0.121, 0.161, 0.005, 0.009, 0.011, gilt, M.brass, 7, 4)
  B.tube(0, 0.043, 0, 0.061, 0.011, ink, M.iron, 13)
}
function reading(B, round = false) {
  const h = 0.262
  turned(
    B,
    0,
    0,
    0,
    [
      [0.091, 0],
      [0.102, 0.013],
      [0.084, 0.029],
      [0.04, 0.038],
      [0.021, 0.074],
      [0.031, 0.092],
      [0.014, 0.191],
      [0.021, 0.218],
      [0.012, h],
    ],
    brass,
    M.brass,
    13,
  )
  B.tube(0, h - 0.014, 0, 0.031, 0.038, bronze, M.brass, 10)
  if (round) {
    jewel(B, 0, h + 0.082, 0, 0.123, 0.121, 0xf9dca1, P.shell, 16, 9)
    for (let i of both)
      turned(
        B,
        0,
        h + 0.082,
        0,
        [
          [0.119, i * 0.047],
          [0.116, i * 0.056],
        ],
        gilt,
        M.brass,
        16,
      )
    jewel(B, 0, h + 0.207, 0, 0.019, 0.021, gilt, M.brass, 8, 4)
  } else {
    const shape = [
      [0.147, 0.218],
      [0.096, 0.401],
    ]
    patch(
      B,
      24,
      1,
      (u, t, i, j) => {
        const [r, y] = shape[j],
          a = u * tau,
          s = sin(a),
          c = cos(a)
        const rad = r + (i % 2 ? 0.005 : -0.005)
        return [[s * rad, y, c * rad], [s, 0.21, c], u * 0.81, t * 0.18]
      },
      (i) => (i % 2 ? 0xeacb95 : 0xf7da9b),
      P.shell,
    )
    for (let [r, y] of shape)
      turned(
        B,
        0,
        y,
        0,
        [
          [r + 0.003, -0.007],
          [r + 0.003, 0.005],
        ],
        bronze,
        M.brass,
        24,
      )
    jewel(B, 0, 0.306, 0, 0.051, 0.073, cream, P.lamp, 10, 5)
    for (let j of both) B.beam([0, 0.398, 0], [j * 0.093, 0.398, 0], 0.006, brass, M.brass)
    B.tube(0, h, 0, 0.007, 0.156, brass, M.brass, 7)
    jewel(B, 0, 0.414, 0, 0.019, 0.018, gilt, M.brass, 9, 4)
  }
}
export const wheel = {
  carafe,
  bowl,
  teapot,
  urn: (B) => vase(B),
  vase: (B) => vase(B, true),
  lantern,
  libraryLamp,
  shade: (B) => reading(B),
  opal: (B) => reading(B, true),
}
