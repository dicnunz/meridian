// Glass Market. The aisles and the raised strip over the nave have
// separate gutters. Roof, rain volumes, columns and ribs all follow the
// same setting out. +z faces the square with the vine planters.
import { M, jewel, arc, circle, blade, tau } from '../../bell/iron.js'
import { bevel, turned, pivot, pipe, pathOf } from '../../craft.js'
import { board } from '../engraving.js'
const { sin, cos, PI, hypot } = Math
const leftRight = [-1, 1]
export const marketSize = { bay: 32.22 / 7, breadth: 9.538, aisle: 18.806, depth: 16.11, eaves: 4.933 }
const { bay: D, breadth: X, aisle: W, depth: Z, eaves: B } = marketSize
const teal = 0x185149,
  green = 0x2d7160,
  blue = 0x132e34,
  patina = 0x428276,
  bronze = 0x995431,
  gold = 0xeabc65,
  cream = 0xe6cf94,
  glass = 0xbbf0f7,
  scarlet = 0x8d392b,
  marble = 0xc8ae7a,
  white = 0xffe4c8
const y0 = 8.244
const y1 = 6.848
const y2 = 11.389
const y3 = 12.414
const y4 = 13.751
const skylight = 2.507
const stringHeight = 5.843
export function pitchMarket(s) {
  s.canopy = {
    w: W,
    d: Z + 0.19,
    at(u, v) {
      u = Math.abs(u)
      if (u > W || Math.abs(v) > Z + 0.19) return 0
      if (u < skylight) return y4 - ((y4 - y3) * u) / skylight
      if (u < X) return y2 - ((y2 - y0) * (u - skylight)) / (X - skylight)
      return y1 - ((y1 - B) * (u - X)) / (W - X)
    },
  }
  s.place('ledger')
  s.place('panes')
  s.shade(0, 0, 19.712, 0.092)
  for (let j = -3.5; j <= 3.5; j++) {
    const z = j * D
    s.place('tie', 0, 0, z)
    const festoon = Math.abs(j) % 2 === 0.5
    if (festoon) {
      s.place('garland', 0, 0, z)
      s.light(0, 5.589, z, 1.151)
    }
    for (let a of leftRight) {
      s.place('post', a * X, 0, z, 0, 0, 0, 0, 0, 0, 1, 1, 1)
      s.place('post', a * W, 0, z, 0, 0, 0, 0, 0, 0, 0.927, B / y0, 0.927)
      for (let x of [X, W]) {
        const u = a * x,
          h = x === X ? y0 : B
        s.post(u, z, 0.434, 1.027)
        s.post(u, z, 0.235, h)
        s.shade(u, z, 0.879, 0.642)
        if (festoon) {
          s.light(u, 3.113, z, 0.893)
        }
      }
      if (j < 3.5) {
        s.place('bay', a * W, 0, z + D * 0.5, a * PI * 0.5)
        s.place('upper', a * X, 0, z + D * 0.5, a * PI * 0.5)
      }
    }
  }
  for (let sign of leftRight) {
    const a = sign > 0 ? 0 : PI
    s.place('front', 0, 0, Z * sign, a)
    s.place('rose', 0, 7.9262, (Z + 0.273) * sign, a)
    s.place('roseSeal', 0, 7.9262, (Z + 0.271) * sign, a)
    s.light(0, 5.313, 15.822 * sign, 1.093)
    for (let side of leftRight) {
      s.place('arch', (X + W) * 0.5 * side, 0, sign * Z, a)
      s.light((X + W) * 0.5 * side, 3.723, sign * Z, 0.891)
    }
  }
  // Upper limits stop the player reaching the middle of a beam from
  // below when on a high vehicle. The pedestrians use the full aisles.
  s.wall(0, 0, 2 * skylight, 2 * Z, 13.818, 0, y2)
  s.wall(0, 0, 2 * X, 2 * Z, y2 + 0.01, 0, y0 - 0.19)
  for (let a of leftRight) s.wall(a * (W + X) * 0.5, 0, W - X, 2 * Z, y1, 0, B - 0.091)
}
export function column(b, k) {
  if (!k) {
    b.box(0, 0.464, 0, 0.625, 0.912, 0.625, teal, M.iron)
    b.box(0, 4.471, 0, 0.253, 7.483, 0.253, green, M.iron)
    b.box(0, y0 - 0.338, 0, 0.474, 0.641, 0.474, gold, M.brass)
    return
  }
  const n = k === 2 ? 20 : 10
  b.box(0, 0.043, 0, 0.701, 0.161, 0.701, marble, M.lime)
  b.box(0, 0.142, 0, 0.648, 0.076, 0.648, blue, M.iron)
  if (k === 2) {
    bevel(b, 0, 0.495, 0, 0.566, 0.645, 0.566, 0.044, teal, M.iron)
    for (let i = 0; i < 4; i++)
      pivot(b, 0, 0, 0, (i * PI) / 2, () => {
        b.box(0, 0.502, 0.289, 0.396, 0.51, 0.022, blue, M.iron)
        const pt = [
          [0, 0.736, 0.309],
          [0.171, 0.503, 0.309],
          [0, 0.267, 0.309],
          [-0.171, 0.503, 0.309],
        ]
        for (let j = 0; j < 4; j++) blade(b, pt[j], pt[(j + 1) % 4], 0.013, 0.019, gold, M.brass)
        circle(b, 0, 0.504, 0.313, 0.092, 0.017, 0.021, patina, M.iron, 13)
        jewel(b, 0, 0.504, 0.313, 0.043, 0.056, gold, M.brass, 7)
        for (let u of leftRight)
          for (let v of leftRight)
            jewel(b, 0.228 * u, 0.502 + 0.273 * v, 0.285, 0.017, 0.019, bronze, M.copper, 6, 3)
      })
  } else b.box(0, 0.495, 0, 0.566, 0.645, 0.566, teal, M.iron)
  b.box(0, 0.848, 0, 0.634, 0.113, 0.634, gold, M.brass)
  turned(
    b,
    0,
    0,
    0,
    [
      [0.297, 0.883],
      [0.312, 0.927],
      [0.267, 1.002],
      [0.267, 1.104],
      [0.193, 1.21],
      [0.157, 1.46],
      [0.131, 7.556],
      [0.196, 7.697],
      [0.26, 7.804],
      [0.279, 7.903],
      [0.396, 7.998],
    ],
    teal,
    M.iron,
    n,
  )
  for (let [y, r, h, col] of [
    [1.052, 0.279, 0.039, gold],
    [1.201, 0.204, 0.071, bronze],
    [1.453, 0.176, 0.032, gold],
    [7.558, 0.169, 0.053, gold],
    [7.815, 0.282, 0.066, gold],
  ]) {
    b.tube(0, y, 0, r, h, col, M.brass, n)
  }
  if (k > 1)
    for (let i = 0; i < 12; i++) {
      let x = sin((i * PI) / 6),
        z = cos((i * PI) / 6)
      pipe(
        b,
        [
          [0.153 * x, 1.479, 0.153 * z],
          [0.138 * x, 5.277, 0.138 * z],
          [0.128 * x, 7.556, 0.128 * z],
        ],
        0.013,
        green,
        M.iron,
        5,
      )
      pipe(
        b,
        [
          [0.141 * x, 7.4, 0.141 * z],
          [0.177 * x, 7.662, 0.177 * z],
          [0.269 * x, 7.8, 0.269 * z],
          [0.35 * x, 7.768, 0.35 * z],
        ],
        0.023,
        bronze,
        M.copper,
        5,
      )
    }
  b.box(0, y0 - 0.189, 0, 0.754, 0.154, 0.754, green, M.iron)
  b.box(0, y0 - 0.095, 0, 0.791, 0.081, 0.791, gold, M.brass)
}
function bar(b, ab, cd, z, r, t, col, m = M.iron) {
  blade(b, [...ab, z], [...cd, z], t, r, col, m)
}
function inset(b, x, y, z, w, h, col, m) {
  b.quad(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    col,
    m,
    w,
    h,
  )
}
function lance(b, x, y, z, k, t = 1) {
  const p = [
    [0.212, 0],
    [0.198, 0.206],
    [0.287, 0.266],
    [0.175, 0.423],
    [0.11, 0.671],
    [0.063, 0.986],
    [0.067, 1.232],
    [0, 1.674],
  ].map(([u, h]) => [u * t, h * t])
  turned(b, x, y, z, p, patina, M.copper, k ? 11 : 5)
  if (k) {
    jewel(b, x, y + 1.136 * t, z, 0.142 * t, 0.233 * t, gold, M.brass, 10, 6)
    b.tube(x, y + 0.279 * t, z, 0.263 * t, 0.066 * t, gold, M.brass, 11)
  }
}
const course = [
  [0, y4],
  [skylight, y3],
  [skylight, y2],
  [X, y0],
  [X, y1],
  [W, B],
]
// Sawtooth roof on a frame independent of the glass skin. The circular
// lights in the gables are glazed from the outside in a separate plane.
export function glassRows(b, k) {
  const back = -Z - 0.18,
    front = Z + 0.18
  for (let side of leftRight) {
    for (let j = 0; j < course.length - 1; j++) {
      const [ax, y] = course[j],
        [bx, t] = course[j + 1]
      const l = hypot(ax - bx, t - y),
        px = ax * side,
        qx = bx * side
      b.quad(
        [px, y, back],
        [qx, t, back],
        [qx, t, front],
        [px, y, front],
        j === 1 || j === 3 ? 0x6da795 : glass,
        0,
        l,
        front - back,
      )
    }
    pivot(b, 0, 0, side * (Z + 0.083), side > 0 ? 0 : PI, () => {
      for (let dir of leftRight) {
        for (let j of [0, 2, 4]) {
          const [ax, y] = course[j],
            [bx, t] = course[j + 1]
          const px = ax * dir,
            qx = bx * dir
          const h = j === 0 ? y2 : j === 2 ? 6.316 : 4.342
          b.quad(
            [px, y, 0],
            [qx, t, 0],
            [qx, h, 0],
            [px, h, 0],
            j ? glass : 0x81bea7,
            0,
            bx - ax,
            (y + t) * 0.5 - h,
          )
        }
      }
      b.quad(
        [-skylight, 6.316, 0],
        [skylight, 6.316, 0],
        [skylight, y2, 0],
        [-skylight, y2, 0],
        glass,
        0,
        skylight * 2,
        y2 - 6.316,
      )
    })
  }
}
export function glazingBars(b, k) {
  let span = Z * 2 + 0.431
  b.box(0, y4, 0, 0.273, 0.222, span, teal, M.iron)
  if (k) b.box(0, y4 + 0.158, 0, 0.106, 0.092, span + 0.11, gold, M.brass)
  for (let s of leftRight) {
    for (let [x, y] of course.slice(1)) {
      b.box(x * s, y, 0, 0.218, 0.273, span, teal, M.iron)
      if (k) {
        b.box((x + 0.099) * s, y - 0.091, 0, 0.08, 0.049, span + 0.056, gold, M.brass)
        b.box((x + 0.128) * s, y + 0.08, 0, 0.074, 0.101, span + 0.035, green, M.iron)
      }
    }
    for (let i of [0, 2, 4]) {
      const [x, y] = course[i],
        [u, v] = course[i + 1]
      const count = i === 0 ? 2 : i === 2 ? 5 : 6
      if (k)
        for (let j = 1; j < count; j++) {
          const w = j / count
          b.box((x + (u - x) * w) * s, y + (v - y) * w, 0, 0.057, 0.053, span, patina, M.iron)
        }
      const stripes = k === 2 ? 28 : 14
      for (let j = 1; j < stripes; j++) {
        if (j % (stripes / 7) === 0) continue
        const z = Z * ((j * 2) / stripes - 1)
        bar(b, [x * s, y], [u * s, v], z, 0.055, 0.061, blue)
      }
    }
    if (k)
      for (let i = 0; i < 7; i++) {
        const z = -Z + D * (i + 0.5)
        const r = k === 2 ? 6 : 3
        for (let j = 1; j < r; j++)
          b.box(s * skylight, (y3 + y2) * 0.5, z + D * (j / r - 0.5), 0.051, y3 - y2, 0.061, teal, M.iron)
        if (k === 2) b.box(s * skylight, (y3 + y2) * 0.5, z, 0.04, 0.052, D, teal, M.iron)
      }
    const rZ = s * (Z + 0.046)
    lance(b, 0, y4, rZ, k, 1.173)
    for (let side of leftRight) {
      lance(b, side * X, y0, rZ, k, 0.864)
      lance(b, side * W, B, rZ, k, 0.671)
      if (k) lance(b, side * skylight, y3, rZ, k, 0.645)
    }
  }
  if (k)
    for (let i = -19; i <= 19; i++) {
      const z = i * 0.785
      const lift = 0.347 + (i % 5 === 0 ? 0.428 : 0)
      b.tube(0, y4 + 0.143, z, 0.065, lift, teal, M.iron, 6, 0.016)
      if (k === 2) jewel(b, 0, y4 + 0.142 + lift * 0.894, z, 0.068, 0.089, gold, M.brass, 6, 3)
    }
}
export function rib(b, k) {
  const base = 6.508,
    rise = 4.4
  b.box(0, base, 0, X * 2, 0.182, 0.178, teal, M.iron)
  if (k) b.box(0, base + 0.123, 0, X * 2, 0.041, 0.216, gold, M.brass)
  for (let s of leftRight) {
    for (let i = 0; i < course.length - 1; i++) {
      const [x, y] = course[i],
        [u, v] = course[i + 1]
      bar(b, [s * x, y], [s * u, v], 0, 0.213, 0.207, teal)
      if (k === 2 && i % 2 === 0)
        bar(b, [s * x, y - 0.138], [s * u, v - 0.138], 0, 0.028, 0.228, cream, M.brass)
    }
    if (k) {
      bar(b, [s * W, B - 0.44], [s * X, y1 - 0.45], 0, 0.079, 0.094, green)
      for (let i = 0; i < 9; i++) {
        const p = (t) => [(X + t * (W - X)) * s, y1 - (y1 - B) * t]
        const m = p((i + 0.5) / 9)
        m[1] -= 0.44
        for (let d = 0; d < 2; d++) bar(b, p((i + d) / 9), m, 0, 0.053, 0.054, green)
      }
      bar(b, [s * X, 5.104], [s * (X + 2.176), 6.018], 0, 0.167, 0.16, teal)
      bar(b, [s * W, 3.523], [s * (W - 1.717), 4.791], 0, 0.143, 0.167, teal)
    }
  }
  if (!k) return
  const count = k === 2 ? 38 : 20
  arc(b, 0, base, 0, X, rise, 0.171, 0.179, -PI / 2, PI / 2, green, M.iron, count)
  arc(b, 0, base, 0, X - 0.614, rise - 0.553, 0.073, 0.126, -PI / 2, PI / 2, teal, M.iron, count)
  if (k === 2) arc(b, 0, base, 0, X - 0.1, rise - 0.11, 0.041, 0.182, -PI / 2, PI / 2, gold, M.brass, count)
  const pt = (t, o) => [sin(t) * (X - 0.614 * o), base + cos(t) * (rise - 0.553 * o)]
  const n = k === 2 ? 32 : 16
  for (let j = 0; j < n; j++) {
    const a = PI * (j / n - 0.5)
    const d = PI / n
    bar(b, pt(a, 0), pt(a + d * 0.5, 1), 0, 0.051, 0.084, green)
    bar(b, pt(a + d, 0), pt(a + d * 0.5, 1), 0, 0.051, 0.084, green)
    if (j % 2 === 0 && j > 0) {
      const p = pt(a, 0)
      bar(b, p, [p[0], base], 0, 0.031, 0.035, teal)
    }
  }
  for (let s of leftRight) {
    const [u, t] = pt(s * 0.78, 0)
    bar(b, [s * X, y0 - 0.063], [u, t], 0, 0.098, 0.129, teal)
    bar(b, [s * skylight, base], [s * skylight, y3], 0, 0.101, 0.121, teal)
    if (k > 1) bar(b, [0, y2 - 0.371], [s * skylight, y3 - 0.054], 0, 0.049, 0.071, patina)
  }
  b.box(0, (y4 + base) * 0.5, 0, 0.097, y4 - base, 0.097, teal, M.iron)
}

// The cast brackets are open below the lintel. One faces each lane of
// the market. A drop light at the key marks the middle of the opening.
function swags(b, k, r, h, base, span) {
  b.box(0, base + h + 0.128, 0, span, 0.245, 0.273, teal, M.iron)
  if (!k) {
    arc(b, 0, base, 0, r, h, 0.184, 0.211, -PI / 2, PI / 2, green, M.iron, 9)
    return
  }
  const n = k > 1 ? 24 : 14
  arc(b, 0, base, 0, r, h, 0.131, 0.208, -PI / 2, PI / 2, green, M.iron, n)
  arc(b, 0, base, 0, r - 0.149, h - 0.187, 0.044, 0.138, -PI / 2, PI / 2, gold, M.brass, n)
  for (let sign of leftRight) {
    b.box(0, base + h + 0.207, sign * 0.157, span, 0.058, 0.071, gold, M.brass)
    b.box(0, base + h + 0.067, sign * 0.142, span, 0.036, 0.071, patina, M.copper)
  }
  for (let s of leftRight) {
    for (let i = 1; i <= 5; i++) {
      const a = (i * PI) / 12
      const u = sin(a) * s
      bar(
        b,
        [r * u, base + h * cos(a)],
        [(r - 0.149) * u, base + (h - 0.183) * cos(a)],
        0,
        0.044,
        0.12,
        patina,
      )
    }
    let x = s * (r - 0.482),
      y = base + h - 0.281
    circle(b, x, y, 0.012, 0.177, 0.063, 0.167, patina, M.copper, 12)
    circle(b, x, y, 0.024, 0.119, 0.053, 0.179, gold, M.brass, 10)
    if (k > 1) {
      const at = (a, t) => [x + s * sin(a) * t, y + cos(a) * t, 0]
      pipe(
        b,
        pathOf(24, (t) => at(0.54 + tau * (1.56 - t * 1.44), 0.05 + 0.258 * t)),
        0.025,
        gold,
        M.brass,
        6,
      )
      for (let d of leftRight) {
        bar(b, [(r - 0.1) * s, base + 0.364], [(r - 0.517) * s, y - 0.111], d * 0.064, 0.053, 0.043, teal)
        bar(b, [(r - 1.567) * s, base + h], [(r - 0.622) * s, y - 0.03], d * 0.064, 0.041, 0.034, teal)
      }
    }
  }
  const lip = base + h - 0.274
  b.box(0, base + h - 0.101, 0, 0.226, 0.314, 0.231, teal, M.iron)
  b.tube(0, lip - 0.1, 0, 0.166, 0.139, gold, M.brass, 10, 0.131)
  jewel(b, 0, lip - 0.213, 0, 0.143, 0.234, white, M.bulb, k === 2 ? 12 : 6, 4)
  if (k === 2) {
    for (let i = 0; i < 6; i++) {
      const x = sin((i * PI) / 3),
        z = cos((i * PI) / 3)
      pipe(
        b,
        [
          [x * 0.058, lip - 0.445, z * 0.058],
          [x * 0.146, lip - 0.24, z * 0.146],
          [x * 0.128, lip - 0.069, z * 0.128],
        ],
        0.011,
        blue,
        M.iron,
        5,
      )
    }
    jewel(b, 0, lip - 0.453, 0, 0.071, 0.079, gold, M.brass, 8, 4)
  }
}
export function wing(b, k) {
  swags(b, k, D * 0.5 - 0.085, 1.227, 3.351, D)
  if (k) {
    for (let x of [-2.136, 2.136]) {
      b.box(x, 4.846, 0, 0.212, 0.251, 0.301, green, M.iron)
      jewel(b, x, 4.846, 0.149, 0.067, 0.073, gold, M.brass, 9, 3)
    }
  }
}
export function portal(b, k) {
  const r = (W - X) * 0.5
  swags(b, k, r - 0.071, 1.679, 2.619, 2 * r)
  if (k) {
    for (let sign of leftRight) {
      const x = sign * 3.1
      bar(b, [x, 4.5], [x, 0.5 * (B + y1) + 0.9], 0.18, 0.061, 0.124, teal)
    }
  }
}
export function clerestory(b, k) {
  b.box(0, (y0 + y1) * 0.5, 0, D, 0.082, 0.104, green, M.iron)
  for (let i = -2; i <= 2; i++) {
    const x = (i * D) / 6
    b.box(x, (y0 + y1) * 0.5, 0, 0.052, y0 - y1, 0.096, teal, M.iron)
    if (k && i % 2 === 0)
      for (let sign of leftRight) {
        bar(b, [x, y0 - 0.055], [x + (sign * D) / 12, (y0 + y1) * 0.5], 0, 0.036, 0.081, gold, M.brass)
        bar(b, [x + (sign * D) / 12, (y0 + y1) * 0.5], [x, y1 + 0.042], 0, 0.036, 0.081, gold, M.brass)
      }
  }
}
export function entrance(b, k) {
  if (k) b.box(0, y2, 0.204, skylight * 2, 0.102, 0.117, gold, M.brass)
  for (let f of leftRight) {
    const a = PI / 2
    const bottom = 3.232
    if (k) {
      for (let h of [0, 0.26]) {
        const y = 6.174 - h
        const r = 3.055 - h
        const col = h ? gold : teal
        arc(
          b,
          (X - r) * f,
          bottom,
          0.174,
          r,
          y - bottom,
          h ? 0.063 : 0.214,
          h ? 0.137 : 0.262,
          Math.min(0, f * a),
          Math.max(0, f * a),
          col,
          h ? M.brass : M.iron,
          k === 2 ? 21 : 11,
        )
      }
      const t = X - 1.122
      circle(b, t * f, 5.601, 0.117, 0.407, 0.1, 0.213, gold, M.brass, 20)
      for (let h of leftRight) {
        bar(b, [t * f - h * 0.292, 5.329], [t * f + h * 0.289, 5.899], 0.089, 0.047, 0.067, patina)
      }
      const z = Z * 0.012
      for (let i = 0; i < 11; i++) {
        const x = ((i + 0.5) * X) / 11
        const H =
          x < skylight
            ? y4 - ((y4 - y3) * x) / skylight
            : y2 - ((y2 - y0) * (x - skylight)) / (X - skylight)
        if (x < 2.463 && H > y2 + 0.18) b.box(x * f, (H + y2) * 0.5, z, 0.053, H - y2, 0.067, green, M.iron)
        const top = Math.min(H, y2 + 0.032)
        b.box(x * f, (top + 6.267) * 0.5, z, 0.055, top - 6.267, 0.058, teal, M.iron)
      }
    }
    b.box(3.873 * f, 5.877, 0.192, 0.083, 1.127, 0.107, gold, M.brass)
    if (k) {
      jewel(b, 3.873 * f, 5.641, 0.211, 0.114, 0.162, gold, M.brass, 11, 4)
      bar(b, [7.282 * f, 6.251], [3.88 * f, 4.706], 0.146, 0.091, 0.103, teal)
      b.box(3.897 * f, 4.77, 0.213, 0.23, 1.753, 0.257, teal, M.iron)
      jewel(b, 3.897 * f, 3.828, 0.213, 0.114, 0.192, gold, M.brass, 10, 4)
      // Lamination above the shutter.
      for (let i = 0; i < 4; i++)
        bar(
          b,
          [(5.641 + i * 0.846) * f, 7.127],
          [(6.481 + i * 0.846) * f, 8.229],
          0.183,
          0.049,
          0.078,
          patina,
        )
    }
  }
  b.box(0, 6.343, 0.231, X * 2, 0.193, 0.196, blue, M.iron)
  b.box(0, 6.226, 0.247, X * 2, 0.063, 0.266, gold, M.brass)
  b.box(0, 4.746, 0.211, 7.71, 1.794, 0.248, blue, M.iron)
  b.box(0, 4.746, 0.224, 7.6, 1.738, 0.284, gold, M.brass)
  board(b, 28, 0, 4.746, 0.372, 7.476, 1.674, true, 2, 1)
  pivot(b, 0, 4.746, 0.076, PI, () => board(b, 28, 0, 0, 0, 7.476, 1.674, true, 2, 1))
  if (k) {
    for (let j of [-1, 1]) {
      b.box(0, 4.746 + j * 0.952, 0.228, 8.14, 0.097, 0.401, teal, M.iron)
      b.box(0, 4.746 + j * 0.962, 0.227, 8.22, 0.047, 0.434, gold, M.brass)
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.696
      pipe(
        b,
        [
          [x, 5.748, 0.41],
          [x, 5.831, 0.629],
          [x, 5.713, 0.771],
        ],
        0.02,
        blue,
        M.iron,
        5,
      )
      jewel(b, x, 5.671, 0.771, 0.056, 0.062, white, M.bulb, 7, 3)
    }
  }
}
const roseR = 2.311
const petals = 16
const spoke = (a, r, z = 0) => [r * sin(a), r * cos(a), z]
export function rose(b, k) {
  const n = k === 2 ? 78 : k ? 49 : 24
  circle(b, 0, 0, 0, roseR, 0.184, 0.232, teal, M.iron, n)
  circle(b, 0, 0, 0.126, roseR, 0.071, 0.052, gold, M.brass, n)
  circle(b, 0, 0, 0.003, 0.663, 0.084, 0.127, green, M.iron, (n / 2) | 0)
  const r = roseR - 0.061
  if (k) {
    circle(b, 0, 0, 0.041, roseR - 0.205, 0.061, 0.099, teal, M.iron, n)
    circle(b, 0, 0, 0.086, 0.586, 0.038, 0.064, gold, M.brass, 28)
    for (let i = 0; i < petals; i++) {
      const theta = tau / petals
      const a = i * theta
      blade(b, spoke(a, 0.628, 0.052), spoke(a, r, 0.052), 0.102, 0.052, blue, M.iron)
      for (let sign of leftRight) {
        const path = pathOf(k > 1 ? 8 : 4, (v) =>
          spoke(a + theta * 0.5 + sign * (0.027 + 0.139 * sin(v * PI) ** 0.66), 0.627 + 1.476 * v, 0.056),
        )
        pipe(b, path, 0.024, gold, M.brass, k > 1 ? 6 : 4)
      }
      if (k > 1) {
        const [x, y] = spoke(a, r)
        jewel(b, x, y, 0.131, 0.036, 0.044, gold, M.brass, 6, 3)
      }
      const step = (t, rr) => spoke(a + theta * t, rr, 0.076)
      b.quad([0, 0, 0.109], step(-0.42, 0.288), step(0, 0.575), step(0.42, 0.288), gold, M.brass)
    }
  }
  jewel(b, 0, 0, 0.099, 0.182, 0.182, white, M.bulb, (n / 4) | 0, k === 2 ? 8 : 4)
}
// Pieces of coloured glass. Each petal catches a distinct warm or cool
// reflection. The glazier's line around its edge is part of the casting.
export function coloured(b, k) {
  const colors = [0x45bcb4, 0xe69c4d, 0xffbf52, 0x9bdfc2]
  const n = petals
  const w = tau / n
  const p = (i, t, r) => spoke(w * (i + t), r)
  for (let i = 0; i < n; i++) {
    const color = colors[i % 4]
    b.quad(p(i, 0, 0.619), p(i, 0, roseR), p(i, 1, roseR), p(i, 1, 0.619), i % 2 ? 0x96331a : 0x0a505b, 2)
    b.quad([0, 0, 0], p(i, 0, 0.619), p(i, 1, 0.619), [0, 0, 0], 0xea7e29, 2)
    const point = (s, t) =>
      spoke(w * (i + 0.5) + s * (0.027 + 0.139 * sin(t * PI) ** 0.66), 0.627 + 1.476 * t, 0.014)
    const m = k ? 8 : 2
    for (let j = 0; j < m; j++) {
      let a = j / m,
        c = (j + 1) / m
      b.quad(point(-1, a), point(1, a), point(1, c), point(-1, c), color, 3)
    }
  }
}
export function garland(b, k) {
  const at = (t) => [t * X, stringHeight + 0.607 - 1.337 * (1 - t * t), 0.2 * cos(t * 2.743)]
  const rope = pathOf(k ? 24 : 12, (f) => at(2 * f - 1))
  pipe(b, rope, 0.022, blue, M.iron, k ? 5 : 4)
  for (let i = -12; i <= 12; i++) {
    const [x, h, z] = at(i * 0.077)
    const y = h - 0.198 - (i % 2 ? 0.126 : 0.0)
    const r = i % 2 ? 0.077 : 0.096
    if (k) {
      b.tube(x, y + 0.107, z, 0.012, h - y - 0.106, blue, M.iron, 5)
      b.tube(x, y + 0.086, z, r * 0.5, 0.071, bronze, M.brass, 6)
    }
    jewel(b, x, y, z, r, 0.138, i % 3 ? white : gold, M.bulb, k > 1 ? 9 : 5, k > 1 ? 4 : 3)
    if (k === 2) {
      turned(
        b,
        x,
        y,
        z,
        [
          [r * 0.372, 0.178],
          [r * 1.357, 0.106],
          [r * 1.134, 0.089],
          [r * 0.417, 0.092],
        ],
        teal,
        M.iron,
        8,
      )
    }
  }
}
