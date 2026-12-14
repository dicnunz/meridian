import { M, remap, disc, circle, jewel, spline } from '../../bell/iron.js'
import { pivot, turned } from '../../craft.js'
import { L } from './coating.js'
const { sin, PI, abs } = Math
const gold = 0xddad61,
  brass = 0xb47b3d,
  white = 0xffffff,
  ivory = 0xf5e6c5,
  cast = 0x202529,
  iron = 0x3a4849,
  bronze = 0x775432,
  black = 0x222025
const both = [-1, 1]

export function mask(B, x, y, z, w, h, m, c = white) {
  let a = x - w * 0.5,
    b = x + w * 0.5,
    t = y + h * 0.5,
    u = y - h * 0.5
  B.quad([a, u, z], [b, u, z], [b, t, z], [a, t, z], c, m)
  remap(B, 0, 1, 1, 1, 1, 0, 0, 0)
}
export function lining(B, x, y, z, w, h, dx, dy, d, c, m) {
  for (let s of both) {
    B.box(x, y + s * (h - dy) * 0.5, z, w, dy, d, c, m)
    B.box(x + s * (w - dx) * 0.5, y, z, dx, h - 2 * dy, d, c, m)
  }
}
function nail(B, x, y, z) {
  disc(B, x, y, z, 0.019, cast, M.iron, 8)
  jewel(B, x, y, z + 0.006, 0.017, 0.015, gold, L.nail, 7, 4)
  B.box(x, y, z + 0.023, 0.018, 0.004, 0.003, bronze, M.copper)
}
// A signboard has a painted face. The two returned ends and the cap
// throw a real shadow down over the door. Unit length X stretches to
// the whole name, while all the depth dimensions stay in metres.
export function fascia(B, k) {
  if (!k) {
    B.box(0, 0.0, 0.114, 1, 1, 0.231, white, L.enamel)
    mask(B, 0, 0, 0.231, 0.951, 0.857, L.name)
    return
  }
  B.box(0, 0, 0.132, 0.981, 0.927, 0.188, white, L.enamel)
  for (let s of both) {
    B.box(s * 0.281, 0.0, -0.053, 0.019, 0.851, 0.271, cast, M.iron)
    B.box(s * 0.494, 0.0, 0.153, 0.015, 0.966, 0.267, white, L.line)
    B.box(s * 0.485, 0.0, 0.242, 0.01, 0.915, 0.066, white, L.enamel)
    B.box(s * 0.477, 0.0, 0.256, 0.005, 0.901, 0.035, gold, M.brass)
    B.box(0.0, 0.439 * s, 0.14, 1.014, 0.061, 0.249, white, L.line)
    B.box(0.0, 0.477 * s, 0.134, 1.024, 0.024, 0.276, white, L.enamel)
    B.box(0.0, 0.412 * s, 0.259, 0.957, 0.018, 0.018, gold, M.brass)
  }
  mask(B, 0, 0, 0.227, 0.947, 0.806, L.name)
  if (k === 2) {
    for (let s of both) {
      B.box(s * 0.497, 0, 0.286, 0.0034, 0.957, 0.015, gold, M.brass)
      B.box(0.0, 0.491 * s, 0.16, 1.035, 0.018, 0.273, bronze, M.copper)
      B.box(0.0, 0.465 * s, 0.27, 1.022, 0.027, 0.037, white, L.enamel)
      for (let t of both) {
        const x = s * 0.488,
          y = t * 0.384
        B.box(x, y, 0.284, 0.008, 0.064, 0.019, gold, M.brass)
        B.box(x, y, 0.298, 0.002, 0.024, 0.009, cast, M.iron)
      }
    }
  }
}
export function caseLight(B, k) {
  B.box(0.0, 0.0, 0.123, 1, 1, 0.18, iron, M.iron)
  B.box(0, 0.0, 0.274, 0.991, 0.931, 0.166, white, L.line)
  mask(B, 0, 0, 0.361, 0.981, 0.891, L.name)
  if (!k) return
  for (let t of both) {
    B.box(0.0, 0.457 * t, 0.352, 0.994, 0.032, 0.042, 0xbbbea1, M.steel)
    B.box(0.496 * t, 0, 0.354, 0.01, 0.913, 0.044, cast, M.iron)
    B.box(0.394 * t, 0.0, -0.056, 0.034, 0.961, 0.265, cast, M.iron)
    if (k === 2) {
      B.box(0.0, 0.499 * t, 0.123, 1.004, 0.016, 0.187, black, M.iron)
      for (let i = 0; i < 6; i++)
        B.box(0.412 * t, 0.285 - 0.109 * i, 0.215, 0.122, 0.033, 0.01, black, M.iron)
      for (let s of both) B.box(0.497 * t, 0.338 * s, 0.38, 0.0047, 0.034, 0.011, ivory, L.chrome)
    }
  }
}
export function sidePlate(B, k) {
  B.box(0, 0, 0.127, 1, 1, 0.257, white, L.enamel)
  mask(B, 0, 0.0, 0.258, 0.944, 0.811, L.trade)
  if (k) {
    for (let s of both) B.box(s * 0.381, 0, -0.075, 0.026, 0.79, 0.231, iron, M.iron)
    lining(B, 0, 0, 0.266, 1.01, 0.986, 0.016, 0.063, 0.054, white, L.line)
    lining(B, 0, 0, 0.263, 0.967, 0.835, 0.004, 0.017, 0.011, brass, M.brass)
  }
}
export function carriageLamp(B, k) {
  B.box(0.0, 0, 0.069, 0.198, 0.246, 0.136, cast, M.iron)
  if (!k) {
    B.beam([0.0, 0.031, 0.106], [0.0, 0.147, 0.568], 0.032, iron, M.iron)
    B.tube(0.0, 0.013, 0.618, 0.151, 0.167, brass, M.brass, 7, 0.036)
    B.tube(0.0, 0.003, 0.618, 0.117, 0.021, ivory, L.amber, 7)
    return
  }
  let c = 0x30514a
  const p1 = [0, 0, 0.144],
    p2 = [0, 0.211, 0.418]
  spline(
    B,
    p1,
    [0, 0.0, 0.289],
    [0, 0.163, 0.318],
    p2,
    0.02,
    black,
    M.iron,
    k === 2 ? 11 : 4,
    k === 2 ? 8 : 5,
  )
  spline(
    B,
    p2,
    [0, 0.286, 0.565],
    [0, 0.268, 0.618],
    [0, 0.151, 0.618],
    0.02,
    black,
    M.iron,
    k === 2 ? 11 : 4,
    k === 2 ? 8 : 5,
  )
  B.tube(0, 0.136, 0.618, 0.037, 0.044, gold, M.brass, 8)
  turned(
    B,
    0,
    0.0,
    0.618,
    [
      [0.148, 0.008],
      [0.147, 0.032],
      [0.093, 0.066],
      [0.084, 0.106],
      [0.068, 0.139],
      [0.034, 0.151],
    ],
    c,
    M.paint,
    k === 2 ? 20 : 10,
  )
  B.tube(0, 0.0, 0.618, 0.158, 0.017, gold, M.brass, k === 2 ? 18 : 11)
  B.tube(0, -0.007, 0.618, 0.143, 0.012, ivory, L.amber, k === 2 ? 19 : 10)
  jewel(B, 0, -0.017, 0.618, 0.046, 0.058, 0xffe984, L.amber, 9, 5)
  if (k === 2) {
    B.box(0, 0, 0.152, 0.144, 0.194, 0.022, bronze, M.brass)
    for (let t of both) nail(B, 0, 0.087 * t, 0.172)
    for (let i = 0; i < 4; i++)
      B.tube(0.0, 0.089 + 0.013 * i, 0.618, 0.079 - 0.004 * i, 0.006, bronze, M.copper, 16)
  }
}
function spur(B, k, depth, w = 1) {
  let x = 0,
    y = 0.577
  B.box(0, y - 0.105, 0.036, 0.154, 0.641, 0.089, cast, M.iron)
  B.box(x, y, 0.5 * depth, 0.064, 0.059, depth, cast, M.iron)
  B.beam([x, y - 0.343, 0.064], [x, y, 0.571 * depth], 0.041, cast, M.iron)
  for (let s of both) {
    const z = 0.756 + s * 0.191 * w
    B.tube(0.0, 0.212, z, 0.012, y - 0.199, gold, M.brass, 6)
    if (k) B.tube(0.0, y - 0.097, z, 0.03, 0.092, bronze, M.copper, 8)
  }
  if (!k) return
  B.box(0, y + 0.036, depth * 0.5, 0.031, 0.014, depth + 0.044, brass, M.copper)
  jewel(B, 0, y, depth, 0.069, 0.058, gold, M.brass, 10, 5)
  let a = [0, y + 0.036, 0.174],
    d = [0, y + 0.034, 0.852 * depth]
  spline(B, a, [0, 0.87, 0.343], [0, 0.842, 0.741], d, 0.016, cast, M.iron, k === 2 ? 18 : 9, 6)
  if (k === 2) {
    for (let i of both) {
      nail(B, 0.0, y - 0.1 + 0.25 * i, 0.089)
      const z = 0.756 + 0.191 * i * w
      B.tube(0.0, 0.361, z, 0.021, 0.076, bronze, M.copper, 9)
      B.tube(0.0, 0.46, z, 0.018, 0.028, gold, M.brass, 9)
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 0.2134
      B.box(0, 0.612, 0.281 + a, 0.025, 0.064, 0.011, gold, M.brass)
    }
  }
}
export function roundel(B, k) {
  spur(B, k, 1.268, 1.36)
  pivot(B, 0, 0, 0.756, PI * 0.5, () => {
    let n = k === 2 ? 36 : k ? 22 : 12
    for (let s of both)
      pivot(B, 0, 0, 0, s < 0 ? PI : 0, () => {
        disc(B, 0, 0.0, 0.059, 0.459, white, L.icon, n)
        if (k) circle(B, 0, 0, 0.07, 0.415, 0.014, 0.014, brass, M.brass, n)
      })
    circle(B, 0, 0, 0, 0.467, 0.039, 0.143, cast, M.iron, n)
    if (k) {
      circle(B, 0, 0, 0, 0.452, 0.019, 0.154, gold, M.brass, n)
      if (k === 2)
        for (let s of both)
          for (let y of both) B.tube(0.211 * s, 0.378 * y - 0.031, 0, 0.021, 0.072, brass, M.brass, 8)
    }
  })
}
export function blade(B, k) {
  spur(B, k, 1.329, 0.86)
  pivot(B, 0, 0, 0.756, PI * 0.5, () => {
    B.box(0, 0.0, 0.0, 0.873, 0.931, 0.104, white, L.line)
    for (let s of both)
      pivot(B, 0, 0, 0, s < 0 ? PI : 0, () => {
        mask(B, 0, 0.092, 0.057, 0.689, 0.678, L.hanging)
        mask(B, 0, -0.331, 0.058, 0.754, 0.178, L.service)
        if (k) {
          lining(B, 0, 0.0, 0.056, 0.883, 0.939, 0.041, 0.041, 0.058, white, L.enamel)
          lining(B, 0, 0.0, 0.086, 0.867, 0.924, 0.01, 0.011, 0.01, gold, M.brass)
          if (k === 2) {
            for (let x of both) for (let t of both) nail(B, 0.422 * x, 0.451 * t, 0.093)
          }
        }
      })
  })
}
export function flag(B, k) {
  const height = 0.761
  B.box(0, 0.51, 0.031, 0.147, 0.549, 0.083, iron, M.iron)
  B.beam([0, height, 0.015], [0.0, height, 1.044], 0.041, cast, M.iron)
  B.beam([0, 0.362, 0.051], [0, height, 0.519], 0.033, cast, M.iron)
  if (k) {
    jewel(B, 0, height, 1.067, 0.047, 0.053, gold, M.brass, 10, 5)
    for (let i = 0; i < 5; i++) B.box(0.0, 0.737, 0.237 + 0.181 * i, 0.052, 0.077, 0.047, bronze, M.brass)
  }
  let high = k === 2 ? 12 : k ? 7 : 3,
    wide = k === 2 ? 8 : k ? 5 : 2
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      let x0 = i / wide,
        x1 = (i + 1) / wide,
        y0 = j / high,
        y1 = (j + 1) / high
      let pt = (x, y) => [
        0.046 * sin(x * 8.773 + y * 2.719) * y,
        0.726 - y * (1.446 - 0.138 * (1 - abs(x * 2 - 1))),
        0.159 + 0.853 * x,
      ]
      B.quad(pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1), white, L.flag)
      remap(B, x0, y0, x1, y0, x1, y1, x0, y1)
    }
}
export function numberPlate(B, k) {
  if (k) {
    B.box(0, 0, 0.053, 0.313, 0.192, 0.05, white, L.line)
    B.box(0.0, 0.0, -0.03, 0.257, 0.143, 0.172, cast, M.iron)
    lining(B, 0, 0, 0.079, 0.312, 0.189, 0.012, 0.012, 0.014, gold, M.brass)
    if (k === 2)
      for (let s of both) {
        B.box(0.122 * s, 0.0, 0.087, 0.024, 0.024, 0.013, brass, M.brass)
        B.box(0.122 * s, 0.0, 0.094, 0.016, 0.004, 0.005, iron, M.iron)
      }
  }
  mask(B, 0.0, 0.0, 0.082, 0.221, 0.132, L.address)
}
