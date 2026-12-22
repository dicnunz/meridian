// Tins, loose fruit and preserves. The recessed crates hold a full
// lower row and a small pyramid which moves with the day's stock.
import { ink, ivory, steel, ash, oak, gilt, silver, plum, tea, pair, pick, paper } from './kit.js'
import { basket } from './baker.js'
const tones = [0xbb382a, 0xf08328, 0x8f2520, 0xe1ad44, 0x95ad39, 0xe8b33b, 0x692747, 0xabb440]
const names = ['Apples', 'Oranges', 'Plums', 'Pears', 'Limes', 'Lemons', 'Figs', 'Apples']
function apple(S, x, y, z, r, id, seed) {
  const colour = tones[id]
  const pear = id === 3 || id === 6
  const a = seed % 2 ? 1 : -1
  const u = y + 0.083
  S.disc(x, u, z, r, colour, 14, 10, pear ? r * 1.157 : r * 0.9, r * 0.713)
  S.disc(x - r * 0.23, u + r * 0.363, z + r * 0.619, r * 0.382, colour, 14, 6, r * 0.263, r * 0.153)
  if (pear) S.disc(x + r * 0.041, u + r * 0.91, z, 0.64 * r, colour, 14, 7, 0.581 * r, 0.58 * r)
  if (seed % 3 && id !== 1 && id !== 5) {
    const v = u + r * (pear ? 1.344 : 0.812)
    S.bar(x, v - 0.014, x + r * 0.218, v + 0.042, z + 0.006, 0.012, oak)
    const pos = (dx, dy) => [x + a * r * dx, v + r * dy, z + 0.011]
    S.quad(
      pos(0, 0.123),
      pos(0.456, 0.053),
      pos(0.794, 0.453),
      pos(0.357, 0.474),
      a > 0 ? 0x4b6437 : 0x668638,
      78,
    )
  }
}
function tray(S, x, y, w, id, key, double) {
  const n = 4 + (key & 1)
  const height = 0.141
  basket(S, x, y, 0, w, 2, height)
  for (let j = 0; j < n; j++) {
    const u = x + ((j - (n - 1) * 0.5) * w * 0.813) / n
    apple(
      S,
      u,
      y + height * 0.537,
      0.039 + S.r() * 0.049,
      ((w * 0.438) / n) * (0.938 + S.r() * 0.122),
      id,
      j + key,
    )
  }
  if (double) {
    for (let j = -1; j <= 1; j++) apple(S, x + j * w * 0.191, y + 0.181, -0.014, 0.089, id, j + key + 3)
  }
  S.stencil(x, y + 0.102, 0.221, w * 0.457, 0.127, names[id], key & 1 ? ink : ivory, key & 1 ? 916 : 918)
}
function peel(S) {
  const k = S.variant
  const upper = k === 1 || k === 5 || k === 6
  const h = 0.206 + 0.217 * S.r()
  S.stand(0, h, 1.826, 0.497)
  if (upper) {
    S.poles(1.624)
    S.table(0, h + 0.575)
  }
  for (let j = 0; j < (upper ? 2 : 1); j++) {
    for (let p of pair) {
      const key = S.key + (p === 1 ? 5 : 0) + j * 2
      tray(S, 0.44 * p, h + 0.575 * j, 0.818, key & 7, key, true)
    }
  }
  const x = k % 2 === 0 ? -0.383 : 0.451
  if (upper) {
    S.stencil(0, h + 0.528, 0.241, 0.719, 0.116, S.card.brand, S.colour, 916)
    S.lip(0, h + 1.21, -0.234, 0.693, 0.059, 0.087, S.trim)
    S.lip(0, h + 0.834, -0.246, 0.049, 0.718, 0.039, S.trim)
    S.stencil(
      0,
      h + 1.218,
      -0.185,
      0.991,
      0.219,
      k === 1 ? 'IN SEASON' : k === 6 ? 'ORCHARD' : 'FRESH TODAY',
      S.colour,
      916,
    )
  } else {
    const id = [619, 621, 623, 625, 627, 628, 631]
    S.lip(x, h + 0.789, -0.269, 0.048, 1.557, 0.068, steel)
    S.plaque(x, h + 1.021, -0.136, 0.523, 1.042, id[k])
    S.lip(-x, h + 0.376, -0.224, 0.043, 0.769, 0.064, steel)
    S.stencil(-x, h + 0.828, -0.197, 0.657, 0.257, S.card.brand, S.back, 916)
  }
}
export function preserve(S, x, y, z, r, id, col, big) {
  const h = r * (big ? 2.79 : 2.223)
  S.lathe(
    x,
    y,
    z,
    r,
    h,
    [
      [0, 0.831],
      [0.093, 1],
      [0.763, 1],
      [0.861, 0.809, gilt],
      [0.96, 0.876],
      [1, 0.81, silver],
      [1, 0],
    ],
    col,
    14,
    8,
  )
  const a = 1.556 * r
  S.face(x, y + h * 0.444, z + r * 0.962, a, a, ivory, 304 + id)
  S.face(x - r * 0.718, y + h * 0.48, z + r * 0.742, 0.011, h * 0.499, 0xf8dbc3)
}
function provisions(S) {
  const k = S.variant
  const h = 0.116 + S.r() * 0.243
  const n = k % 2 ? 3 : 2
  S.poles(1.466)
  for (let j = 0; j < n; j++) {
    const y = h + j * (n === 2 ? 0.718 : 0.52)
    S.table(0, y, 1.842)
    const layer = (k + j) % 4
    if (layer === 1) {
      for (let p of pair) tray(S, p * 0.434, y, 0.798, (S.key + p + j) & 7, S.key + j, p === 1)
      continue
    }
    if (layer === 3 && n === 2) {
      for (let i = -2; i < 3; i++) {
        const x = i * 0.339
        preserve(S, x, y, -0.024, 0.138, (S.key + i + j + 12) % 12, pick(paper, i + S.key), true)
      }
    } else {
      for (let i = -2; i < 3; i++) {
        const a = (S.key + 3 * i + 2 * j + 12) % 12
        const z = 0.143 + 0.041 * S.r()
        const u = i * 0.322,
          h = 0.293 + 0.142 * S.r()
        S.lip(u, y + h * 0.5, z, 0.262, h, 0.248, pick([ash, plum, S.back, ink, oak], i + j + k), 51)
        S.face(u, y + h * 0.511, z + 0.009, 0.226, 0.226, ivory, 304 + a)
        S.face(u, y + h - 0.017, z + 0.01, 0.251, 0.014, tea)
      }
    }
    S.ticket(j % 2 ? -0.589 : 0.392, y, 0.211, S.key + j, 3, 13)
  }
}
function bonbons(S) {
  const k = S.variant
  const golds = [0x953e31, 0xd9a850, 0x7da7a3, 0x6d5039, 0x594456, 0x434b58, 0xd9bc81]
  const v = 0.175 + 0.276 * S.r()
  S.stand(0, v)
  const label = ['PRALINE', 'NOUGAT', 'COCOA', 'FUDGE', 'TOFFEE', 'MINT', 'CHERRY']
  if (k === 2 || k === 5) {
    S.poles(1.587)
    S.table(0, v + 0.642)
    for (let j = 0; j < 2; j++) {
      const y = v + j * 0.642
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.397,
          t = (i + k + j * 2) % 7
        S.lathe(
          x,
          y,
          0,
          0.166,
          0.501,
          [
            [0, 0.733],
            [0.103, 1],
            [0.539, 0.962],
            [0.716, 0.891],
            [0.765, 0.706, ivory],
            [0.811, 1, gilt],
            [0.889, 0.904],
            [0.94, 0.261, ivory],
            [1, 0.217],
          ],
          golds[t],
          14,
          9,
        )
        S.stencil(x, y + 0.181, 0.172, 0.232, 0.09, label[t])
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.545
      const n = 2 + ((k + i) % 3)
      for (let j = 0; j < n; j++) {
        const y = v + 0.174 * j,
          w = 0.497 - 0.024 * j
        const colour = pick(golds, k + 5 * i + j)
        const l = label[(j + 3 * i + k) % 7]
        S.lip(x, y + 0.073, 0.155, w, 0.147, 0.312, colour, 55)
        S.lip(x, y + 0.146, 0.167, w + 0.022, 0.055, 0.336, colour)
        S.face(x, y + 0.125, 0.173, w, 0.009, gilt)
        for (let d of pair) S.face(x + d * w * 0.356, y + 0.085, 0.181, 0.024, 0.173, ivory)
        S.text(x, y + 0.067, 0.168, w * 0.53, 0.039, l, colour, 916, 0)
      }
    }
    S.lip(0, 0.921, -0.247, 0.043, 1.834, 0.078, S.trim)
    if (k === 1 || k === 6) {
      S.lip(0, 1.518, -0.167, 1.119, 0.413, 0.099, gilt)
      S.stencil(0, 1.518, -0.141, 1.097, 0.379, S.card.brand, plum, 916)
    } else if (k === 4) {
      S.lip(0, 1.538, -0.168, 0.955, 0.507, 0.191, 0x35464f)
      S.stencil(0, 1.633, -0.147, 0.877, 0.188, 'MILK & DARK', ink, 916)
      S.stencil(0, 1.411, -0.147, 0.642, 0.136, 'CHOCOLATE', ink, 916)
    } else S.plaque(0, 1.529, -0.107, 0.344, 0.711, k === 3 ? 628 : 620)
  }
}
export function fresh(S) {
  const t = S.card.genre
  if (t === 'produce') peel(S)
  else if (t === 'confection') bonbons(S)
  else provisions(S)
}
