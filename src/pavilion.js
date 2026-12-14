import { ground, hash } from './land.js'
import { square, stands, varieties, dining } from './market.js'

const pair = [-1, 1],
  wood = 0x986647,
  honey = 0xc8935d,
  canvas = 0xf6e8c6,
  brass = 0xb28447,
  ink = 0x273530,
  iron = 0x46534e,
  bulb = 0xffda92
export function plaque(B, x, y, z, w, m) {
  const h = w * 0.25
  B.box(x, y, z - 0.035, w + 0.064, h + 0.084, 0.07, wood, 1)
  B.quad(
    [x - w * 0.5, y - h * 0.5, z + 0.002],
    [x + w * 0.5, y - h * 0.5, z + 0.002],
    [x + w * 0.5, y + h * 0.5, z + 0.002],
    [x - w * 0.5, y + h * 0.5, z + 0.002],
    0xffffff,
    m,
  )
}
function frame(B, d) {
  const { type, height: h, seed, n } = d
  const [, , col, trim] = varieties[type]
  B.origin(d.a, d.floor, d.b, d.turn)
  const w = 1.842,
    l = 1.344
  B.shelter(w * 2, h, l * 2)
  for (const s of pair) {
    for (const k of pair) {
      const [x, z] = d.point(w * k, s * l)
      const y = ground(x, z) - d.floor
      B.tube(w * k, y - 0.031, s * l, 0.045, h - y + 0.096, iron, 15, 8)
      B.tube(w * k, y - 0.072, s * l, 0.109, 0.129, ink, 15, 7)
      B.column(k * w, h * 0.49, s * l, 0.065, h)
      if (s === 1) B.tube(w * k, 0.24, s * l, 0.054, 0.681, col, 14, 7)
      B.box(w * k, h - 0.305, l * s, 0.111, 0.161, 0.11, brass, 15)
      B.beam([w * k, h - 0.406, l * s], [(w - 0.35) * k, h, l * s], 0.048, iron, 15)
      B.beam([w * k, h, l * s], [0, h + 0.864, 0], 0.061, iron)
    }
    B.box(0, h, s * l, 3.756, 0.083, 0.071, iron)
    B.box(w * s, h, 0, 0.079, 0.099, 2.77, ink)
    B.beam([-w * 0.806, h - 0.032, s * l], [w * 0.806, h - 0.282, s * l], 0.028, iron, 15)
    B.beam([-w * 0.806, h - 0.282, s * l], [w * 0.806, h - 0.032, s * l], 0.028, iron, 15)
  }
  const top = h + 0.781 + 0.194 * seed
  const rows = 7,
    count = 12
  // Tension lines run between each pole and the ridge. Alternating
  // faces share their hem points, even with the baked ripples.
  function edge(side, a, t, dir) {
    const u = (a / count - 0.5) * 2
    const folds = Math.cos(3.142 * a) * 0.019
    const sag = 0.117 * Math.sin(Math.PI * t) * (1 - u * u)
    const y = top + (h - top) * t - sag + 0.021 + (1 - u * u) * folds * t
    const x = side === 0 ? u * 1.984 * t : dir * t * 1.984
    const z = side === 0 ? dir * t * 1.512 : u * 1.512 * t
    return [x, y, z]
  }
  for (const k of pair) {
    for (let side = 0; side < 2; side++)
      for (let i = 0; i < count; i++) {
        const color = type === 6 || n % 3 === 0 ? (i % 2 ? col : canvas) : col
        const point = (j, t) => edge(side, i + j, t, k)
        let a = point(0, 0),
          b = point(1, 0)
        for (let r = 1; r <= rows; r++) {
          const t = r / rows
          const c = point(1, t),
            f = point(0, t)
          B.quad(a, b, c, f, color, 182, 0.321, 0.276, 0.913 - 0.113 * (t * t))
          a = f
          b = c
        }
        // A folded, scalloped valance protects the cross bracing.
        const lip = (a) => [a[0], a[1] - 0.296, a[2]]
        const center = lip(a.map((q, j) => 0.5 * (q + b[j])))
        center[1] -= 0.053
        center[side === 0 ? 2 : 0] += 0.045 * k
        const mid = a.map((q, j) => 0.5 * (q + b[j]))
        B.quad(a, mid, center, lip(a), color, 183, 0.15, 1)
        B.quad(mid, b, lip(b), center, color, 183, 0.15, 1)
      }
    B.box(k * 0.617, h - 0.218, 1.573, 0.047, 0.371, 0.052, brass, 15)
    B.tube(k * 1.308, h - 0.531, 0.621, 0.018, 0.544, iron, 0, 5)
    B.tube(k * 1.308, h - 0.593, 0.621, 0.164, 0.124, trim, 15, 9, 0.048)
    B.tube(k * 1.308, h - 0.628, 0.621, 0.049, 0.052, bulb, 68, 8, 0.077)
  }
  B.tube(0, top - 0.01, 0, 0.067, 0.125, brass, 15, 9, 0.034)
  plaque(B, 0, h - 0.31, 1.616, 1.69, 174 + type)
  // A waist-height rear workbench, back rail and a woven windbreak.
  if (type !== 5) {
    B.box(0, 0.854, -1.098, 3.422, 0.083, 0.52, honey, 1)
    B.block(0, 0.425, -1.098, 3.45, 0.903, 0.52)
    for (const k of pair) {
      B.box(k * 1.439, 0.388, -1.106, 0.094, 1.053, 0.359, wood, 1)
      B.box(0, k === 1 ? 0.293 : 0.68, -1.32, 3.671, 0.091, 0.064, iron)
    }
  }
  if (n % 3 !== 1) {
    for (let i = 0; i < 9; i++) {
      const u = -w + (2 * w * i) / 9,
        v = u + (w * 2) / 9
      const a = -1.31 + 0.037 * Math.sin(i * 1.682),
        b = -1.31 + 0.037 * Math.sin((i + 1) * 1.682)
      B.quad(
        [u, 0.187, a],
        [v, 0.187, b],
        [v, 1.633, b],
        [u, 1.633, a],
        n % 2 ? col : trim,
        182,
        0.415,
        1.482,
        0.725,
      )
    }
  }
}
function trestle(B, d) {
  const { table, type } = d
  const [, , col, trim] = varieties[type]
  B.origin(d.a, table, d.b, d.turn)
  for (let k of pair) {
    B.beam([k * 1.463, -1.142, 0.717], [k * 1.463, -0.022, 1.327], 0.096, wood, 1)
    B.beam([k * 1.463, -1.142, 1.299], [k * 1.463, -0.022, 0.693], 0.096, wood, 1)
    B.box(k * 1.463, -0.087, 1.014, 0.139, 0.129, 0.869, wood, 1)
  }
  B.box(0, -0.041, 1.013, 3.481, 0.083, 0.869, honey, 1)
  B.block(0, -0.523, 1.013, 3.471, 1.091, 0.854)
  B.box(0, -0.817, 0.946, 3.067, 0.097, 0.12, wood, 1)
  const N = 28
  const tip = (i, high) => [
    -1.738 + (i * 3.476) / N,
    high ? 0.003 : -0.653 + 0.023 * Math.sin(i * 1.39),
    1.458 + (high ? 0 : 0.081 + 0.044 * Math.cos(i * 1.768)),
  ]
  for (let i = 0; i < N; i++) {
    const shade = 0.614 + 0.252 * Math.pow(Math.cos(i * 0.927), 2)
    B.quad(
      tip(i, 1),
      tip(i + 1, 1),
      tip(i + 1, 0),
      tip(i, 0),
      i === 1 || i === N - 2 ? trim : col,
      182,
      0.12,
      0.68,
      shade,
    )
  }
}

function gantry(B, sign) {
  const a = square.x + 20.413 * sign,
    b = square.z,
    h = ground(a, b)
  B.origin(a, h, b, (sign * Math.PI) / 2)
  for (const k of pair) {
    const y = ground(a, b + k * 2.54) - h
    B.box(k * 2.54, 1.838, 0, 0.214, 4.112, 0.214, ink, 15)
    B.block(k * 2.54, 1.891, 0, 0.288, 4.372, 0.288)
    B.box(k * 2.54, y + 0.138, 0, 0.458, 0.342, 0.458, 0xbab199, 14)
    B.box(k * 2.54, y + 0.317, 0, 0.319, 0.042, 0.319, brass, 15)
    B.box(k * 2.54, 3.752, 0, 0.37, 0.216, 0.371, brass, 15)
    B.tube(k * 2.54, 3.89, 0, 0.163, 0.27, bulb, 68, 11, 0.11)
    B.beam([k * 2.54, 2.176, 0], [k * 1.54, 3.206, 0], 0.138, ink, 15)
    for (const m of pair) B.beam([k * 2.54, 2.94, 0], [k * 1.956, 3.525, m * 0.134], 0.082, brass, 15)
  }
  B.box(0, 3.321, 0, 5.67, 0.241, 0.269, ink, 15)
  B.box(0, 3.716, 0, 5.985, 0.108, 0.573, ink, 15)
  B.box(0, 3.785, 0, 6.048, 0.069, 0.597, brass, 15)
  plaque(B, 0, 3.281, 0.195, 3.89, 28)
  for (const k of pair) B.tube(k * 1.287, 2.68, 0.038, 0.104, 0.053, bulb, 68, 9, 0.162)
}
function festoon(B, from, to, n) {
  const step = (t) => from.map((p, j) => p + (to[j] - p) * t - (j === 1 ? 0.54 * 4 * t * (1 - t) : 0))
  let prev = from
  for (let i = 1; i <= n; i++) {
    const q = step(i / n)
    B.beam(prev, q, 0.019, ink)
    if (i < n) {
      const [x, y, z] = q
      B.tube(x, y - 0.138, z, 0.027, 0.146, ink, 15, 5)
      B.tube(x, y - 0.217, z, 0.064, 0.083, bulb, 68, 6, 0.04)
      B.tube(x, y - 0.256, z, 0.031, 0.047, bulb, 68, 6, 0.064)
    }
    prev = q
  }
}
function bunting(B) {
  const { x, z } = square
  B.origin(x, 0, z)
  for (const s of pair) {
    let prev = [-20.413, ground(x - 20.413, z) + 3.697, s * 2.54]
    for (const k of [-2, 0, 2, 4]) {
      const u = k === 4 ? 20.413 : k * 4.31
      const next = [u, ground(x + u, z) + 3.825, s * (k === 4 ? 2.54 : 3.101)]
      if (k < 4) {
        B.tube(u, next[1] - 3.401, next[2], 0.027, 3.451, iron, 15, 6)
        B.tube(u, next[1] - 0.033, next[2], 0.054, 0.12, brass, 15, 6)
      }
      festoon(B, prev, next, 12)
      prev = next
    }
  }
  for (let j = -2; j <= 2; j++) {
    const u = j * 8.62
    const y = ground(x + u, z) + 3.739
    const point = (t) => [u + t * 1.3 - 0.65, y - 1.826 * t * (1 - t), -2.96 + 5.92 * t]
    let edge = point(0)
    for (let i = 0; i < 15; i++) {
      const q = point((i + 1) / 15)
      const col = varieties[Math.floor(hash(j, i, 897) * 8)][2]
      B.beam(edge, q, 0.012, ink)
      const a = point((i + 0.093) / 15),
        b = point((i + 0.9) / 15)
      const tip = point((i + 0.48) / 15)
      tip[1] -= 0.351 + 0.101 * hash(i, 21, j)
      tip[0] += 0.086
      B.quad(a, b, [...tip], tip, i % 4 === 0 ? canvas : col, 184, 0.262, 1)
      edge = q
    }
  }
}
export function pavilion(B, detail, display) {
  for (const d of stands) {
    frame(B, d)
    if (d.type !== 5) trestle(B, d)
    else {
      B.origin(d.a, d.floor, d.b, d.turn)
      B.block(0, 0.667, 0.936, 2.14, 1.72, 1.07)
    }
    display(detail, d)
  }
  for (const s of pair) gantry(B, s)
  bunting(B)
  for (const [a, b, rot] of dining) {
    const x = a + square.x,
      z = b + square.z
    B.origin(x, ground(x, z), z, rot)
    B.block(0, 0.426, 0, 0.751, 0.847, 1.652)
  }
}
