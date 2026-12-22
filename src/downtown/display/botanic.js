// Shaded leaves fold along the midrib. The outer whorl of petals
// cups towards the stem, with separate size, pitch and colour for the
// flower head. Nothing in the case takes the gust on the pavement.
import { ink, ivory, steel, ash, oak, gilt, plum, tea, shadow, pair, pick, paper } from './kit.js'
import { vessel } from './kiln.js'
const { sin, cos, PI } = Math
const blossoms = [0xda7253, 0xe8c861, 0xf2e3ae, 0xc3628c, 0x975c9c, 0xfdf1e4, 0xe79871, 0xc43849]
const foliage = [0x344732, 0x597c41, 0x609447, 0x7f984b, 0x45674a, 0x465d29, 0x508353, 0x6f8f42]
function daisy(S, x, y, z, r, p, shade, n) {
  const tone = blossoms[shade & 7],
    roll = 0.492 + 0.409 * S.r()
  for (let j = 0; j < n; j++) {
    const a = (2 * PI * j) / n + p
    const u = r * cos(a),
      v = r * sin(a) * roll
    const at = (dx, dy, dz) => [x + dx * u - dy * v, y + dx * v + dy * u, z + r * dz]
    S.quad(
      at(0.107, 0, -0.046),
      at(0.609, -0.333, 0.102),
      at(0.968, 0.035, 0.123),
      at(0.669, 0.381, 0.036),
      tone,
      14,
      r,
      r,
      0.89 + 0.195 * cos(a + 0.807),
    )
    if (r > 0.069)
      S.quad(
        at(0.521, -0.311, 0.095),
        at(0.883, -0.236, 0.208),
        at(1.061, 0.131, 0.137),
        at(0.735, 0.362, 0.066),
        tone,
        14,
        r,
        r,
        1.012 + 0.119 * cos(a + 0.686),
      )
  }
  S.disc(x, y, z + 0.212 * r, r * 0.317, shade % 3 === 2 ? plum : tea, 14, 7, r * 0.294, r * 0.157)
}
function leaf(S, x, y, z, a, w, l, h, shade) {
  const u = cos(a),
    v = sin(a)
  const tip = [x + u * l, y + h, z + v * l * 0.614]
  const middle = [x + u * l * 0.513, y + h * 0.767 + 0.015, z + v * l * 0.318]
  const q = [x, y, z]
  for (let d of pair) {
    const side = [middle[0] + d * v * w, middle[1] - 0.037, middle[2] - d * u * w]
    S.quad(q, side, tip, middle, foliage[shade & 7], 14, l, w, d > 0 ? 1.13 : 0.892)
  }
}
function grow(S, x, y, z, r, h, phase, bloom, shade) {
  const trunk = foliage[5]
  if (bloom) {
    const n = 8 + (shade & 3)
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.39996
      const q = r * (0.334 + 0.703 * S.r())
      const u = x + q * cos(a),
        v = z + q * 0.637 * sin(a)
      const high = y + h * (0.653 + 0.347 * S.r())
      S.beam([x + 0.049 * cos(a), y, z + 0.049 * sin(a)], [u, high, v], 0.012, trunk, 14)
      const y0 = y + (high - y) * 0.522
      for (let side of pair)
        leaf(
          S,
          x + (u - x) * 0.515,
          y0 + 0.052 * side,
          z + (v - z) * 0.515,
          a + side * 0.76,
          0.061,
          0.131,
          0.134,
          shade + i,
        )
      daisy(S, u, high, v, r * (0.247 + 0.157 * S.r()), a, shade + (i < n - 2 ? 0 : 2), 6 + (shade & 3))
    }
  } else {
    S.beam([x, y, z], [x, y + 0.762 * h, z], 0.024, trunk, 14)
    for (let i = 0; i < 23; i++) {
      const a = i * 2.39996 + phase
      const w = i / 23
      const l = (0.656 + 0.34 * S.r()) * r * (1 - w * w * 0.356)
      leaf(S, x, y + 0.72 * h * w, z, a, 0.047 + 0.059 * S.r(), l, h * (0.097 + 0.193 * S.r()), shade + i)
    }
  }
}
export function flowers(S) {
  const k = S.variant
  const y = 0.167 + 0.219 * S.r()
  const step = k === 5 || k === 1
  const green = k === 2 || k === 5
  const poster = k === 4 || k === 6 || k === 0
  const s = k % 2 ? -1 : 1
  const big = k === 3
  S.stand(0, y, 1.837, 0.527)
  if (poster) {
    S.lip(0.461 * s, 0.811, -0.207, 0.047, 1.603, 0.058, S.trim)
    S.plaque(0.461 * s, 1.193, -0.125, 0.416, 0.788, 680 + ((S.key >>> 4) & 15))
  }
  const n = big ? 1 : poster ? 2 : 3
  for (let j = 0; j < n; j++) {
    const x = big ? 0 : poster ? s * (j === 0 ? -0.479 : 0.461) : 0.587 * (j - 1)
    const elevated = step && j === 1
    const level = y + (elevated ? 0.348 : 0)
    if (elevated) S.lip(0, y + 0.174, 0.192, 0.397, 0.348, 0.377, S.wood, 51)
    const small = poster && j === 1
    const tall = big || (poster && j === 0)
    const size = tall ? 0.224 : small ? 0.119 : 0.141 + 0.035 * S.r()
    const h = tall ? 0.475 : small ? 0.179 : 0.262 + 0.118 * S.r()
    vessel(S, x, level, 0, size, h, big ? 7 : small ? 1 : k % 3, k === 3, tall ? 13 : 9)
    const height = big ? 0.872 : tall ? 0.771 : small ? 0.267 : 0.426 + 0.284 * S.r()
    const bloom = !small && !green && (n < 3 || j === 1 || (k % 2 === 0 && j === 0))
    grow(
      S,
      x,
      level + h * 0.936,
      0,
      big ? 0.414 : tall ? 0.331 : small ? 0.206 : 0.289,
      height,
      2 * PI * S.r(),
      bloom,
      S.key + j * 3,
    )
    if (j === 0) S.ticket(x + size * 0.761, level, 0.287, S.key, 7, 28)
  }
  if (big) {
    for (let j of pair) {
      const u = 0.659 * j
      vessel(S, u, y, 0.011, 0.137, 0.276, 6, false, 9)
      grow(S, u, y + 0.259, 0.011, 0.191, 0.467, 3 * j, false, S.key)
    }
  }
}
const brown = [0x7c361c, 0x8f531f, 0x325a4b, 0x614730, 0x28414b]
const apothecary = ['ALOE', 'MENTHOL', 'THYME', 'BALM', 'TONIC', 'IODINE', 'ZINC', 'SALTS']
function bottle(S, x, y, h, r, key) {
  const col = pick(brown, key)
  S.lathe(
    x,
    y,
    0,
    r,
    h,
    [
      [0, 0.866],
      [0.066, 1],
      [0.642, 0.994],
      [0.763, 0.886],
      [0.831, 0.498, shadow],
      [0.941, 0.487, gilt, 922],
      [1, 0.551],
      [1, 0],
    ],
    col,
    920,
    8,
  )
  const label = apothecary[key & 7]
  S.stencil(x, y + h * 0.416, r + 0.009, r * 1.728, h * 0.242, label)
  S.face(x, y + h * 0.234, r + 0.014, r * 1.23, 0.012, gilt)
}
export function remedies(S) {
  const k = S.variant
  const h = 0.117 + 0.281 * S.r()
  const key = S.key
  if (k % 3 === 0) {
    S.poles(1.532)
    for (let j = 0; j < 3; j++) {
      const y = h + j * 0.51
      S.table(0, y, 1.899)
      const packages = (k + j) % 2 === 0
      const n = packages ? 8 : 5
      for (let i = 0; i < n; i++) {
        const u = ((i - (n - 1) * 0.5) * 1.711) / n
        if (packages)
          S.pack(
            u,
            y,
            0.13,
            0.169,
            0.292 + 0.097 * S.r(),
            0.182,
            pick(paper, key + i + j),
            apothecary[(i + key) & 7],
            25 * (j + 1) + ' ml',
            i,
          )
        else bottle(S, u, y, 0.41, 0.134, key + i + 5 * j)
      }
    }
  } else {
    const d = k % 2 === 0 ? -1 : 1
    S.stand(0, h)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.337
      bottle(S, x, h, 0.318 + S.r() * 0.124, 0.131, i + key)
    }
    S.poles(h + 1.449, 0.691, -0.249)
    S.table(0, h + 0.579)
    if (k === 1 || k === 4) {
      // A brass apothecary balance, sling pans and a set of turned weights.
      const a = h + 0.609
      const u = k === 1 ? 0.195 : -0.132
      S.lip(u, a + 0.065, 0.192, 1.174, 0.128, 0.389, oak, 51)
      S.lathe(
        u,
        a + 0.123,
        0,
        0.122,
        0.944,
        [
          [0, 1],
          [0.089, 0.916],
          [0.212, 0.224],
          [0.868, 0.171],
          [0.937, 0.381],
          [1, 0],
        ],
        gilt,
        922,
        10,
      )
      S.lip(u, a + 0.888, 0.028, 0.993, 0.022, 0.043, gilt)
      S.disc(u, a + 0.888, 0.062, 0.061, gilt, 14, 11, 0.061, 0.027)
      for (let sign of pair) {
        const x = u + sign * 0.459
        const y = a + 0.267 + 0.047 * sign
        S.lathe(
          x,
          y,
          0,
          0.224,
          0.137,
          [
            [0, 0.231],
            [0.144, 0.538],
            [0.543, 0.872],
            [1, 1],
            [0.965, 0.924, gilt],
            [0.39, 0.436, oak],
            [0.33, 0],
          ],
          gilt,
          922,
        )
        for (let end of pair)
          S.beam([x, a + 0.882, 0.015], [x + 0.201 * end, y + 0.129, 0.078], 0.011, steel)
        S.beam([x, a + 0.88, 0.008], [x, y + 0.129, -0.196], 0.009, steel)
      }
      for (let i = -1; i <= 1; i++) {
        const h1 = 0.068 + 0.044 * (i + 1)
        S.lathe(
          u + i * 0.124,
          a + 0.124,
          0.106,
          0.043,
          h1,
          [
            [0, 1],
            [0.72, 1],
            [0.84, 0.391],
            [0.964, 0.652],
            [1, 0],
          ],
          S.trim,
          922,
          7,
        )
      }
      S.stencil(u, a + 0.058, 0.203, 0.542, 0.095, S.card.brand, ink, 916)
      return
    }
    if (k === 5) {
      // A bowl with a pestle and two high-necked bottles.
      const y = h + 0.578
      S.lathe(
        -0.286,
        y,
        0,
        0.283,
        0.391,
        [
          [0, 0.493],
          [0.071, 0.577],
          [0.193, 0.423],
          [0.519, 0.856],
          [0.979, 1],
          [1, 0.911, 0x786451],
          [0.461, 0.448],
          [0.411, 0],
        ],
        ivory,
        921,
        13,
      )
      S.beam([-0.289, y + 0.186, 0.024], [0.084, y + 0.744, 0], 0.089, ash)
      S.disc(0.084, y + 0.751, 0.031, 0.063, ash, 14, 12)
      for (let p of pair) bottle(S, 0.531 + p * 0.15, y, p < 0 ? 0.471 : 0.693, 0.14, key + 19 + p)
      S.stencil(0, h + 0.519, 0.297, 0.898, 0.134, 'HERBAL BLENDS', S.colour, 916)
      return
    }
    const u = -d * 0.421
    const v = h + 1.015
    S.lip(u, v, -0.123, 0.816, 0.31, 0.132, 0x2e7859)
    S.lip(u, v, -0.114, 0.301, 0.792, 0.141, 0x2e7859)
    S.face(u, v, -0.103, 0.716, 0.242, 0xc4edd7, 68)
    S.face(u, v, -0.099, 0.237, 0.695, 0xc4edd7, 68)
    S.lip(u, h + 0.703, -0.21, 0.078, 0.317, 0.054, ink)
    S.lip(d * 0.424, v, -0.116, 0.576, 0.789, 0.061, S.colour)
    S.plaque(d * 0.424, v, -0.06, 0.357, 0.658, 680 + (key & 15))
    S.stencil(0, h + 0.525, 0.306, 0.752, 0.145, S.card.brand, S.colour, 916)
  }
}
