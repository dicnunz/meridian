// Street window fittings use the dye order of the station tailor.
// The front placket and collar follow the same cross-sections as the
// shoulder and waist. A lapel is folded back on top of a second fabric.
import { ink, ivory, steel, ash, oak, gilt, black, plum, shadow, pair, pick } from './kit.js'
import { colours } from '../../closet.js'
const { sin, cos, PI } = Math
const dye = (k) => pick(colours, k)[1]
function pressed(S, x, y, z, w, n, j) {
  for (let i = 0; i < n; i++) {
    const a = y + i * 0.073,
      c = dye(i * 7 + j)
    const shift = x + (S.r() - 0.5) * 0.027
    S.lip(shift, a + 0.038, z, w, 0.069, 0.291, c, 316 + ((i + j) & 3), 1)
    S.face(shift, a + 0.028, z + 0.007, w, 0.007, ink)
    S.face(shift + w * 0.319, a + 0.034, z + 0.012, 0.054, 0.066, ivory)
    S.face(shift + w * 0.318, a + 0.041, z + 0.016, 0.032, 0.008, black)
  }
}
function fedora(S, x, y, z, r, key) {
  const h = r * (key & 1 ? 0.811 : 0.688)
  const tone = pick([ash, shadow, 0xd1b278, 0x34434c, 0x625041, 0x564244, 0xc49a64], key)
  const ribbon = pick([plum, black, 0x3f4c39, 0x5d4639], key)
  const high = key & 1 ? 0.711 : 0.526
  const round = key % 3 === 0
  S.lathe(
    x,
    y,
    z,
    r,
    h,
    [
      [0, 0.437],
      [0.13, 1],
      [0.187, 0.987],
      [0.219, high, ribbon, 55],
      [0.397, high],
      [0.862, high * 0.924],
      [1, high * 0.746],
      [round ? 1 : 0.873, 0.237],
      [0.827, 0],
    ],
    tone,
    key % 2 ? 54 : 57,
    14,
    0.9,
  )
  S.lip(x + r * 0.273, y + h * 0.299, z + r * high * 0.847, r * 0.25, h * 0.153, 0.031, ribbon)
  S.face(x + r * 0.243, y + h * 0.31, z + r * high * 0.851 + 0.022, 0.027, 0.027, gilt)
}
function form(S, x, y, key, suit, hat) {
  const colour = suit ? pick([ink, shadow, 0x3b5066, 0x61514e], key) : dye(key)
  const silk = suit ? 56 : key % 2 ? 317 : 54
  const tie = dye(key + 5)
  const profile = [
    [0, 0.207, 0.141],
    [0.084, 0.218, 0.131],
    [0.311, 0.169, 0.128],
    [0.533, 0.183, 0.134],
    [0.647, 0.235, 0.148],
    [0.732, 0.244, 0.118],
    [0.769, 0.176, 0.104],
    [0.802, 0.078, 0.086],
  ]
  const n = 13
  const at = (i, p) => [x + p[1] * sin((2 * PI * i) / n), y + p[0], p[2] * cos((2 * PI * i) / n)]
  for (let j = 0; j < profile.length - 1; j++) {
    const p = profile[j],
      q = profile[j + 1]
    for (let i = 0; i < n; i++) {
      const u = S.st.length
      S.quad(
        at(i, p),
        at(i + 1, p),
        at(i + 1, q),
        at(i, q),
        colour,
        silk,
        0.113,
        q[0] - p[0],
        0.849 + 0.257 * cos((2 * PI * (i + 2)) / n),
      )
      // Continuous warp and weft across adjacent curved panels.
      S.st[u] = S.st[u + 6] = i * 0.097
      S.st[u + 2] = S.st[u + 4] = (i + 1) * 0.097
      S.st[u + 1] = S.st[u + 3] = p[0]
      S.st[u + 5] = S.st[u + 7] = q[0]
    }
  }
  S.lathe(
    x,
    y + 0.751,
    -0.011,
    0.084,
    0.177,
    [
      [0, 1],
      [0.53, 0.881],
      [0.64, 1, gilt, 922],
      [0.762, 0.397],
      [0.849, 0.573],
      [1, 0],
    ],
    ash,
    54,
    10,
  )
  if (hat) fedora(S, x, y + 0.897, 0, 0.207, key)
  for (const sign of pair) {
    const f = (u, h, z) => [x + u * sign, y + h, z]
    const widths = [0.048, 0.048, 0.066, 0.075, 0.064, 0.041]
    const u = [0.288, 0.284, 0.253, 0.212, 0.198, 0.18]
    const v = [0.068, 0.142, 0.399, 0.649, 0.721, 0.754]
    const point = (i, j) =>
      f(u[j] + widths[j] * sin(i * PI * 0.25), v[j], (0.058 + 0.021 * (j > 2)) * cos(i * PI * 0.25) + 0.017)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 8; i++) {
        S.quad(
          point(i, j),
          point(i + 1, j),
          point(i + 1, j + 1),
          point(i, j + 1),
          j === 0 && !suit ? ivory : colour,
          silk,
          0.08,
          v[j + 1] - v[j],
          0.761 + 0.331 * cos((i - 2) * 0.641),
        )
      }
    S.disc(x + 0.294 * sign, y + 0.097, 0.084, 0.012, suit ? ivory : steel, 14, 6)
    if (suit) {
      S.quad(
        f(0, 0.438, 0.168),
        f(0.128, 0.693, 0.143),
        f(0.071, 0.798, 0.067),
        f(0, 0.789, 0.119),
        ivory,
        54,
      )
      S.quad(
        f(0.004, 0.399, 0.171),
        f(0.166, 0.626, 0.136),
        f(0.128, 0.684, 0.158),
        f(0.092, 0.686, 0.175),
        colour,
        55,
        0.193,
        0.356,
        1.4,
      )
      S.quad(
        f(0.092, 0.686, 0.175),
        f(0.182, 0.698, 0.132),
        f(0.091, 0.795, 0.094),
        f(0.069, 0.767, 0.124),
        colour,
        55,
        0.149,
        0.14,
        1.29,
      )
      S.bar(x + sign * 0.092, y + 0.196, x + sign * 0.173, y + 0.171, 0.141, 0.029, shadow, 55)
    }
    S.quad(
      f(0, 0.754, 0.167),
      f(0.062, 0.67, 0.157),
      f(0.116, 0.778, 0.104),
      f(0.057, 0.813, 0.082),
      ivory,
      54,
    )
  }
  S.bar(x, y + 0.024, x, y + 0.416, 0.161, 0.009, suit ? black : ivory)
  const nButton = suit ? 3 : 6
  for (let j = 0; j < nButton; j++)
    S.disc(x, y + 0.121 + 0.111 * j, 0.168, 0.012, suit ? gilt : ivory, 14, 6)
  if (suit) {
    S.quad(
      [x - 0.028, y + 0.461, 0.173],
      [x + 0.031, y + 0.459, 0.173],
      [x + 0.012, y + 0.729, 0.173],
      [x - 0.014, y + 0.729, 0.173],
      tie,
      55,
    )
    S.disc(x, y + 0.734, 0.178, 0.032, tie, 54, 6, 0.031)
    S.bar(x + 0.079, y + 0.582, x + 0.166, y + 0.597, 0.166, 0.021, ivory)
  }
}
export function fashion(S) {
  const t = S.card.genre,
    k = S.variant
  const y = 0.182 + 0.108 * S.r()
  if (t === 'silk') {
    const bolts = 5 + (k % 3)
    const w = 1.673 / bolts
    S.poles(1.471)
    S.table(0, y)
    S.table(0, y + 0.613)
    for (let j = 0; j < bolts; j++) {
      const u = (j - (bolts - 1) * 0.5) * w
      const h = 0.643 + 0.316 * S.r()
      S.lip(u, y + 0.613 + h * 0.5, 0.087, w * 0.919, h, 0.251, dye(S.key + j), 316 + ((j + S.frame) & 3))
      S.lip(u, y + 0.638, 0.108, w * 0.939, 0.045, 0.284, S.wood, 51)
      S.lip(u, y + 0.548 + h, 0.113, w * 0.944, 0.096, 0.292, 0xe2cf9d)
      S.text(
        u,
        y + 0.547 + h,
        0.126,
        w * 0.742,
        0.039,
        ['SILK', 'WOOL', 'LINEN', 'COTTON'][(j + k) & 3],
        0xe2cf9d,
        918,
        0,
      )
    }
    for (let j = -1; j <= 1; j++) pressed(S, j * 0.534, y, 0.147, 0.461, 3 + ((k + j + 2) % 4), S.key + j)
    S.ticket(0.396, y, 0.219, S.key, 6, 22)
  } else if (t === 'hats') {
    const series = k === 1 || k === 2 || k === 6
    const n = series ? 2 : 3
    S.stand(0, y)
    if (series) {
      S.poles(1.197)
      S.table(0, y + 0.641)
    }
    for (let j = 0; j < (series ? 2 : 1); j++)
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) * 0.5) * (n === 2 ? 0.749 : 0.569)
        const base = y + 0.641 * j
        const h = series ? 0.209 + 0.098 * S.r() : 0.427 + 0.467 * (i === 1) + 0.344 * S.r()
        S.lip(u, base + h * 0.5, 0, 0.022, h, 0.027, steel)
        S.lip(u, base + 0.038, 0.118, 0.208, 0.076, 0.233, S.wood, 51)
        S.lip(u, base + h - 0.051, 0.069, 0.129, 0.109, 0.136, oak, 51)
        fedora(S, u, base + h, 0.013, series ? 0.256 : 0.217, S.key + 3 * j + i)
      }
    S.ticket(0.567, y, 0.196, S.key, 43, 117)
  } else {
    S.stand(0, y)
    const both = k === 0 || k === 3 || k === 5
    const d = k % 2 === 0 ? -1 : 1
    for (let i of pair) {
      const x = i * 0.422
      if (both || i === d) {
        const h = 0.372 + 0.186 * S.r()
        S.lip(x, y + h * 0.5, 0.041, 0.043, h, 0.053, S.trim)
        S.tube(x, y, 0.012, 0.131, 0.071, oak, 51, 9)
        form(S, x, y + h, S.key + i, i === d ? k !== 4 : k === 5, k === 2 || (k === 3 && i === 1))
        S.ticket(x + i * 0.143, y, 0.194, S.key + i, 68, 196)
      } else {
        for (let j of pair) S.lip(x + 0.281 * j, 0.536, -0.118, 0.037, 1.096, 0.05, S.trim)
        for (let j = 0; j < 3; j++) {
          const a = y + j * 0.375
          if (j) S.table(x, a, 0.642, 0.052, 0.409)
          if (j === 2 && k === 1) fedora(S, x, a, -0.006, 0.221, S.key)
          else pressed(S, x, a, 0.138, 0.469, 3 + (j % 2), S.key + 5 * j)
        }
      }
    }
  }
}
