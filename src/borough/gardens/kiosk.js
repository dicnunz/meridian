import { turned, bevel, pipe, pathOf } from '../../craft.js'
import { M, jewel } from '../../bell/iron.js'
import { S } from '../patina.js'
const { sin, cos, PI, sqrt } = Math
const cream = 0xf6d3aa,
  white = 0xffffff,
  blue = 0x1b302f,
  brass = 0xd3a869,
  wood = 0xad794a,
  oak = 0xbd925f,
  umber = 0x7b502e,
  brushed = 0x978976
const both = [-1, 1]
const w = 2.063,
  d = 1.834
const top = 3.591,
  lip = 2.641,
  peak = 0.47
function face(b, x, y, z, width, height, tint, m) {
  b.quad(
    [x - width * 0.5, y - height * 0.5, z],
    [x + width * 0.5, y - height * 0.5, z],
    [x + width * 0.5, y + height * 0.5, z],
    [x - width * 0.5, y + height * 0.5, z],
    tint,
    m,
  )
}
function cloth(b, k, tent) {
  const n = 17
  const at = (x, t, side) => {
    const g = (x / w) ** 2
    const width = tent ? 1 - (1 - peak / w) * t : 1
    const y = (tent ? lip : lip + 0.126) + (tent ? top - lip : 0.418) * t
    const crease = (0.027 + 0.011 * sin(x * 5.822)) * sin(t * PI)
    return [x * width, y - 0.076 * (1 - g) * (1 - t) - crease, side * d * (1 - t)]
  }
  for (let sign of both) {
    for (let j = 0; j < n; j++) {
      const u = ((j * 2) / n - 1) * w,
        v = u + (w * 2) / n
      const col = j % 2 ? cream : white
      const count = k === 2 ? 4 : k ? 2 : 1
      for (let i = 0; i < count; i++) {
        const h = i / count,
          g = (i + 1) / count
        b.quad(
          at(u, h, sign),
          at(v, h, sign),
          at(v, g, sign),
          at(u, g, sign),
          col,
          S.cotton,
          0.241,
          1 / count,
        )
      }
      if (!k) {
        const a = at(u, 0, sign),
          e = at(v, 0, sign)
        b.quad([a[0], a[1] - 0.213, a[2]], [e[0], e[1] - 0.213, e[2]], e, a, col, S.cotton)
        continue
      }
      const steps = k === 2 ? 7 : 3
      const hem = (z, t) => {
        const q = at(z, 0, sign)
        return [q[0], q[1] - 0.176 - 0.118 * sin(t * PI), q[2] + sign * (0.013 + 0.018 * sin(t * PI))]
      }
      for (let i = 0; i < steps; i++) {
        const s = i / steps,
          t = (i + 1) / steps,
          x = u + (v - u) * s,
          y = u + (v - u) * t
        let a = hem(x, s),
          e = hem(y, t)
        b.quad(a, e, at(y, 0, sign), at(x, 0, sign), col, S.cotton)
        if (k === 2) {
          const edge = (p) => [p[0], p[1] + 0.016, p[2] + 0.004 * sign]
          b.quad(a, e, edge(e), edge(a), 0xddb870, S.bunting)
        }
      }
    }
    let x = w * sign
    for (let j = 0; j < 9; j++) {
      const u = (j * 2) / 9 - 1,
        v = u + 2 / 9
      let a = [x, lip + (tent ? 0 : 0.126) - 0.049, d * u],
        c = [x, lip + (tent ? 0 : 0.126) - 0.049, d * v]
      let g = tent ? [sign * peak, top, 0] : [x, lip + 0.544, 0]
      let l = tent ? g : [x, lip + 0.126 + 0.418 * (1 - Math.abs(v)), d * v]
      let r = tent ? g : [x, lip + 0.126 + 0.418 * (1 - Math.abs(u)), d * u]
      b.quad(a, c, l, r, j % 2 ? cream : white, S.cotton)
    }
  }
  const H = tent ? 3.163 : 3.098
  if (k) {
    bevel(b, 0, H, d - 0.068, 1.673, 0.768, 0.091, 0.042, brass, M.brass)
    for (let i of both) {
      b.box(i * 0.619, 2.904, d - 0.171, 0.049, 0.783, 0.051, blue, M.iron)
      if (k === 2)
        for (let j of both)
          jewel(b, 0.762 * i, H + 0.309 * j, d + 0.006, 0.017, 0.031, brass, M.brass, 6, 4)
    }
  }
  face(b, 0, H, d - 0.016, 1.609, 0.719, white, S.merchant)
  if (k === 2) face(b, 0, H, d - 0.116, -1.611, 0.702, white, S.merchant)
}
function pole(b, x, z, k) {
  if (k) {
    turned(
      b,
      x,
      0,
      z,
      [
        [0.096, -0.028],
        [0.096, 0.046],
        [0.071, 0.061],
        [0.064, 0.286],
        [0.047, 0.301],
        [0.039, 2.497],
        [0.061, 2.533],
        [0.048, 2.631],
      ],
      blue,
      M.iron,
      k === 2 ? 8 : 5,
    )
    if (k === 2)
      for (let y of [0.266, 0.358, 2.074, 2.492]) b.tube(x, y, z, 0.067, 0.037, brass, M.brass, 8)
  } else b.box(x, 1.281, z, 0.082, 2.636, 0.082, blue, M.iron)
}
function serving(b, k) {
  const z = 1.041
  b.box(0, 0.839, z, 3.549, 0.097, 1.019, wood, M.wood)
  b.box(0, 0.449, z + 0.386, 3.423, 0.766, 0.134, white, S.enamel)
  if (!k) return
  for (let s of both) {
    b.box(1.641 * s, 0.423, z, 0.133, 0.784, 0.886, umber, M.wood)
    for (let u of both) {
      b.box(s * 1.711, 0.429, z + u * 0.414, 0.092, 0.863, 0.101, umber, M.wood)
      b.box(s * 1.72, 0.445, z + u * 0.431, 0.081, 0.879, 0.083, brass, M.brass)
    }
  }
  for (let v of [0.108, 0.703]) b.box(0, v, z + 0.467, 3.453, 0.052, 0.036, oak, M.wood)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.674
    b.box(x, 0.404, z + 0.463, 0.042, 0.571, 0.042, brass, M.brass)
    if (k === 2) {
      for (let y of [0.109, 0.714]) jewel(b, x, y, z + 0.488, 0.013, 0.024, 0xe7b879, M.brass, 6, 3)
      for (let s of [-1, 1])
        b.beam([x, 0.145, z + 0.462], [x + 0.228 * s, 0.364, z + 0.462], 0.021, 0xecc383, M.brass)
    }
  }
  if (k === 2) {
    // Low shelf on the merchant's side, with cash tin and order book.
    b.box(0, 0.282, 1.027, 3.212, 0.046, 0.831, oak, M.wood)
    b.box(0.981, 0.43, 0.918, 0.518, 0.254, 0.481, blue, M.iron)
    b.box(0.981, 0.573, 0.918, 0.538, 0.034, 0.487, brushed, M.steel)
    b.box(0.981, 0.461, 0.669, 0.121, 0.05, 0.03, brass, M.brass)
    for (let i = 0; i < 4; i++)
      b.box(0.431, 0.354 + 0.081 * i, 0.96, 0.416, 0.072, 0.58, i % 2 ? 0xc6ac83 : 0xaf8057, M.wood)
  }
}
function back(b, k) {
  const z = -1.216
  b.box(0, 0.879, z, 3.539, 0.069, 0.593, wood, M.wood)
  for (let s of both) {
    b.box(s * 1.714, 0.416, z, 0.117, 0.878, 0.489, wood, M.wood)
    b.box(s * 1.749, 1.311, z - 0.243, 0.064, 2.556, 0.063, blue, M.iron)
  }
  if (!k) return
  for (let h of [0.236, 1.391, 1.87]) {
    b.box(0, h, z, 3.491, 0.051, 0.527, oak, M.wood)
    b.box(0, h + 0.052, z - 0.212, 3.476, 0.094, 0.044, wood, M.wood)
    for (let s of both)
      if (k === 2) {
        b.beam([s * 1.741, h - 0.291, z - 0.243], [s * 1.741, h - 0.029, z + 0.186], 0.038, blue, M.iron)
        b.box(s * 1.744, h, z, 0.081, 0.08, 0.575, brass, M.brass)
      }
  }
  // The fabric behind the shelves catches a rectangle of backlight.
  face(b, 0, 1.296, z - 0.277, 3.496, 2.487, cream, S.cotton)
  for (let x of [-1.31, 0, 1.31]) {
    const y = x ? 2.292 : 2.431
    const a = x ? -0.37 : -0.097
    b.tube(x, y, 0.37, 0.014, 3.078 - y, blue, M.iron, 4)
    jewel(b, x, y, 0.37, 0.086, 0.173, 0xffc274, M.bulb, k ? 9 : 6, 5)
    turned(
      b,
      x,
      y,
      0.37,
      [
        [0.19, 0.013],
        [0.187, 0.044],
        [0.08, 0.14],
        [0.063, 0.182],
      ],
      brass,
      M.brass,
      k === 2 ? 12 : 6,
    )
  }
}
function stall(b, k, tent) {
  for (let s of both) {
    for (let t of both) {
      pole(b, 1.897 * s, 1.566 * t, k)
      if (k) {
        b.beam([1.897 * s, 2.084, 1.566 * t], [1.431 * s, 2.527, 1.566 * t], 0.043, blue, M.iron)
        b.beam([1.897 * s, 2.103, 1.566 * t], [1.897 * s, 2.531, 0.969 * t], 0.038, blue, M.iron)
        if (k === 2)
          b.beam(
            [1.896 * s, 2.57, 1.566 * t],
            [(tent ? 0.47 : 1.906) * s, tent ? 3.544 : 3.132, 0],
            0.047,
            wood,
            M.wood,
          )
      }
    }
    b.box(0, 2.541, 1.569 * s, 3.893, 0.067, 0.069, wood, M.wood)
    b.box(1.897 * s, 2.567, 0, 0.077, 0.086, 3.161, blue, M.iron)
  }
  serving(b, k)
  back(b, k)
  cloth(b, k, tent)
}
export const canopy = (b, k) => stall(b, k, true)
export const kiosk = (b, k) => stall(b, k, false)

export function checkout(b, k) {
  // Each crate has four actual corners. Lip boards are only on the
  // visible face at distance.
  b.box(0, 0.017, 0, 0.758, 0.033, 0.731, wood, M.wood)
  const l = 0.386
  b.box(0, 0.091, l, 0.782, 0.12, 0.033, oak, M.wood)
  for (let s of both) b.box(0.374 * s, 0.086, 0, 0.035, 0.141, 0.794, wood, M.wood)
  if (k) {
    b.box(0, 0.091, -l, 0.782, 0.12, 0.033, oak, M.wood)
    if (k === 2) {
      for (let sign of both) {
        b.box(0, 0.181, sign * l, 0.782, 0.041, 0.029, wood, M.wood)
        b.box(0.372 * sign, 0.18, 0, 0.032, 0.041, 0.797, oak, M.wood)
        for (let u of both) {
          b.box(sign * 0.331, 0.111, l * u * 0.89, 0.048, 0.218, 0.048, oak, M.wood)
          for (let i of [0.082, 0.18])
            jewel(b, sign * 0.331, i, (l + 0.016) * u, 0.008, 0.014, brushed, M.steel, 5, 3)
        }
      }
    }
  }
  if (k === 2) bevel(b, 0, 0.107, 0.421, 0.204, 0.18, 0.021, 0.008, blue, M.iron)
  face(b, 0, 0.107, 0.434, 0.196, 0.172, white, S.fare)
}
