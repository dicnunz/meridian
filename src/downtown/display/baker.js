// Produce sits down into the crate. The outer layer is turned towards
// the street, the layer at the back stands on packing. Glazed display
// counter, shelves and rolled paper tags have the same standard height.
import { ivory, steel, ash, gilt, plum, pair, pick, paper, white } from './kit.js'
const { sin, cos, PI } = Math
const crust = 0xc07636,
  flour = 0xf5ce91,
  cherry = 0xa52c2c
export function basket(S, x, y, z, w, bands, high, col = S.wood) {
  const d = 0.343
  S.lip(x, y + 0.036, z + 0.181, w, 0.071, d, col, 51)
  for (let k = 1; k < bands; k++)
    S.lip(x, y + 0.037 + (high * k) / bands, z + 0.193, w, 0.052, 0.038, col, 51)
  for (let i of pair) {
    const a = x + i * w * 0.43
    S.lip(a, y + high * 0.5, z + 0.209, 0.034, high, 0.379, ash, 51)
    S.face(a, y + high - 0.031, z + 0.218, 0.011, 0.011, steel)
  }
  S.lip(x, y + high * 0.5, z - 0.123, w - 0.036, high, 0.057, col, 51)
}
function baguette(S, x, y, z, r, h, skew, key) {
  const tone = key & 1 ? crust : 0xb9813f
  const point = (a, t, tip = 1) => [x + skew * h * t + r * tip * cos(a), y + h * t, z + r * tip * sin(a)]
  const n = 8
  for (let i = 0; i < n; i++) {
    const a = PI * i * 0.25,
      b = a + PI * 0.25
    const shade = 0.79 + 0.242 * sin(a + 0.654)
    S.quad(point(a, 0), point(b, 0), point(b, 0.832), point(a, 0.832), tone, 14, r, h, shade)
    S.quad(
      point(a, 0.832),
      point(b, 0.832),
      point(b, 0.961, 0.747),
      point(a, 0.961, 0.747),
      tone,
      14,
      r,
      r,
      shade + 0.121,
    )
    S.quad(
      point(a, 0.961, 0.747),
      point(b, 0.961, 0.747),
      point(b, 1, 0.198),
      point(a, 1, 0.198),
      crust,
      14,
      r,
      r,
      shade,
    )
  }
  for (let j = 0; j < 4; j++) {
    const u = 0.31 + 0.143 * j
    const p = (dx, v) => [x + skew * h * v + dx * r, y + h * v, z + 1.03 * r]
    S.quad(p(-0.597, u), p(0.162, u + 0.052), p(0.638, u + 0.118), p(-0.122, u + 0.076), flour)
  }
}
function roundLoaf(S, x, y, z, r, rye) {
  const cut = rye ? 0x6d3920 : flour
  S.lathe(
    x,
    y,
    z,
    r,
    1.133 * r,
    [
      [0, 0.711, 0x9f6339],
      [0.26, 0.986],
      [0.573, 1],
      [0.883, 0.622],
      [1, 0],
    ],
    rye ? 0xa26743 : crust,
    14,
    9,
    0.778,
  )
  for (let i of [-1, 0, 1]) {
    const u = x + 0.392 * r * i,
      v = y + r * (0.732 - i * i * 0.067)
    S.bar(u - 0.197 * r, v - 0.139 * r, u + 0.123 * r, v + 0.147 * r, z + r * 0.727, 0.09 * r, cut)
    S.bar(u + 0.123 * r, v + 0.147 * r, u + 0.169 * r, v + 0.239 * r, z + r * 0.659, 0.086 * r, cut)
  }
}
export function bread(S) {
  const k = S.variant,
    n = k % 3 === 0 ? 2 : k === 2 ? 0 : 1
  const up = 0.167 + 0.207 * S.r()
  if (n === 2) {
    S.poles(1.392)
    S.table(0, up)
    S.table(0, up + 0.511)
    for (let j = 0; j < 2; j++) {
      const y = up + j * 0.511
      const count = 4 - j
      basket(S, 0, y, 0, 1.697, 1, 0.158)
      for (let i = 0; i < count; i++) {
        const x = ((i - (count - 1) * 0.5) * 1.566) / count
        roundLoaf(S, x, y + 0.061, 0, 0.679 / count, (i + j + S.key) & 1)
      }
    }
    S.plaque(0, up + 1.317, -0.158, 0.301, 0.561, 616)
    S.lip(0, up + 0.912, -0.222, 0.045, 1.112, 0.05, gilt)
    S.ticket(0.436, up, 0.235, S.key, 3, 5)
    S.ticket(-0.364, up + 0.511, 0.235, S.key + 1, 4, 6)
    return
  }
  const dir = k & 1 ? -1 : 1
  const a = 0.489 * dir
  S.stand(0, up)
  for (let side of pair) {
    const u = side * a
    if (side === 1 || n === 0) {
      const h = 0.728 + S.r() * 0.136
      S.stand(u, h, 0.803, 0.412)
      basket(S, u, h, 0.011, 0.829, 4, 0.353)
      for (let i = 0; i < 5; i++) {
        const w = i - 2
        baguette(
          S,
          u + 0.123 * w,
          h + 0.038,
          0.071 - 0.071 * (i & 1),
          0.069,
          0.819 + S.r() * 0.234,
          w * 0.089,
          S.key + i,
        )
      }
      if (n === 0 || k === 1) roundLoaf(S, u, up, 0.027, 0.206, true)
      else S.pack(u, up, 0.124, 0.369, 0.303, 0.201, S.paint, 'Rye', '500 g')
    } else {
      S.lip(u, 0.691, -0.235, 0.041, 1.377, 0.051, S.trim)
      if (k !== 4) S.plaque(u, 1.446, -0.139, 0.461, 0.858, k === 5 ? 620 : 616)
      else S.stencil(u, 1.283, -0.128, 0.767, 0.247, S.card.brand, S.back, 916)
      basket(S, u, up, 0.009, 0.807, 2, 0.207)
      for (let i of pair) roundLoaf(S, u + 0.188 * i, up + 0.071, 0.017, 0.174, i === 1)
    }
  }
  S.ticket(a + 0.232, up, 0.228, S.key, 3, 5)
}
function iced(S, x, y, z, r, n, id) {
  const cocoa = id % 3 === 0
  const frost = pick([ivory, 0xf4dbc9, 0x6c402a, white, 0xe9bfbc], id)
  const fill = pick([cherry, 0xbe7436, plum, 0x964631, 0xe1973d], id)
  const tier = cocoa ? 0x784228 : 0xe8af63
  const h = r * 0.872
  const ry = h * 1.171
  S.lathe(
    x,
    y,
    z,
    r,
    ry,
    [
      [0, 0.483],
      [0.087, 0.553],
      [0.286, 0.152],
      [0.716, 0.137],
      [0.881, 1.155],
      [1, 1.081],
      [1, 0],
    ],
    id & 1 ? ash : ivory,
    14,
    11,
  )
  const base = y + ry
  for (let i = 0; i < n; i++) {
    const w = r * (1 - i * 0.243)
    S.lathe(
      x,
      base + i * h,
      z,
      w,
      h,
      [
        [0, 0.972, tier],
        [0.251, 0.991, fill],
        [0.326, 0.988, tier],
        [0.761, 0.981, frost],
        [0.809, 1.024],
        [0.96, 0.977],
        [1, 0.885],
        [1, 0],
      ],
      frost,
      14,
      12,
    )
  }
  const high = base + n * h
  const top = r * (1 - 0.243 * (n - 1))
  for (let j = 0; j < 6; j++) {
    const a = (PI * j) / 3
    const u = x + cos(a) * top * 0.714
    S.disc(u, high + r * 0.071, z + sin(a) * top * 0.696, r * 0.093, cherry, 14, 7, r * 0.118, r * 0.106)
  }
  S.lathe(
    x,
    high,
    z,
    r * 0.239,
    r * 0.339,
    [
      [0, 1],
      [0.681, 0.572],
      [1, 0],
    ],
    frost,
    14,
    8,
  )
}
export function cakes(S) {
  const k = S.variant
  const y = 0.246 + 0.247 * S.r()
  S.stand(0, y, 1.878, 0.579)
  if (k === 3 || k === 5 || k === 1) {
    const w = k === 3 ? 0.281 : 0.232
    iced(S, 0, y, 0, w, 3, S.key)
    for (let i of pair) {
      const h = y + 0.176 + (i < 0 ? 0.093 : 0)
      S.lip(i * 0.632, (y + h) * 0.5, 0.196, 0.443, h - y, 0.398, S.wood, 51)
      if (k === 3) S.pack(i * 0.636, h, 0.133, 0.371, 0.216, 0.249, S.back, 'MACARONS', i > 0 ? '12' : '6')
      else iced(S, i * 0.635, h, 0, 0.161, 1, S.key + i)
    }
    S.ticket(0.247, y, 0.289, S.key, 36, 71)
  } else {
    const dir = k % 3 ? 1 : -1
    const v = y + 0.182 + 0.08 * (k % 4)
    for (let i of pair) {
      const x = dir * i * 0.426
      const raised = i === 1
      if (raised) S.stand(x, v, 0.786, 0.493)
      iced(S, x, raised ? v : y, 0, raised ? 0.253 : 0.218, raised ? 2 : 1, S.key + i)
      S.ticket(x + 0.261, raised ? v : y, 0.263, S.key + i, 19, 42)
    }
    S.lip(dir * -0.425, y + 0.559, -0.259, 0.047, 1.252, 0.059, S.trim)
    S.lip(-dir * 0.425, y + 1.106, -0.195, 0.809, 0.301, 0.071, S.trim)
    S.stencil(
      -dir * 0.425,
      y + 1.105,
      -0.184,
      0.801,
      0.294,
      k === 0 ? 'PATISSERIE' : k === 4 ? 'CELEBRATION' : S.card.brand,
      S.back,
      916,
    )
  }
}
