import { X, Z, ground, hash, shift, townSeed, urban } from './land.js'
import { allot, residentTrees } from './downtown/mews.js'
const signs = [-1, 1]

// Small cities use the outside blocks for public recreation. Keep the
// physical surfaces in the same plot coordinates as the survey texture.
const plots = new Map()
export function greens(i, j) {
  const key = i + 256 * j
  if (plots.has(key)) return plots.get(key)
  const result = []
  if (urban(i, j)) {
    const extent = 3 + Math.floor(4 * townSeed(i, j)())
    for (let u = -5; u <= 5; u++)
      for (let v = -6; v <= 6; v++) {
        if (!u || !v || Math.max(Math.abs(u), Math.abs(v)) <= extent) continue
        const z = j * Z + v * 56,
          x = i * X + shift(z) + u * 64
        const y = ground(x, z)
        if (y <= 4.43) continue
        const seed = hash(u + 16 * v, (i & 63) + j * 64, 491)
        const kind = seed < 0.28 ? 1 : seed < 0.65 ? 2 : seed < 0.863 ? 3 : 4
        let flat = 0
        if (kind >= 3) {
          for (let side of signs)
            for (let sign of signs) {
              flat = Math.max(flat, Math.abs(y - ground(x + side * 15, z + sign * 9)))
            }
        }
        const site = { x, z, y, u, v, kind: flat > 1.65 ? 1 : kind, seed }
        site.build = allot(i, j, site)
        result.push(site)
      }
  }
  plots.set(key, result)
  return result
}
export function parkTrees(i, j, a, b, width, add) {
  const plant = (x, z, h, type) => {
    if (x >= a && x < a + width && z >= b && z < b + width) add(x, z, h, type, true)
  }
  for (const lot of greens(i, j)) {
    const { x, z, kind, seed } = lot
    if (x < a - 27 || x > a + width + 27 || z < b - 24 || z > b + width + 24) continue
    if (lot.build) {
      residentTrees(lot, plant)
      continue
    }
    for (let side of signs)
      for (let end of signs) {
        const s = hash(end, side, seed * 451)
        if (kind < 3) {
          plant(x + side * (12.24 + s * 2.1), z + end * 5.4, 10.3 + 5.4 * s, s < 0.67 ? 0 : 1)
          plant(x + side * 4.69, z + end * (11.58 + 2 * s), 8.68 + 6.412 * s, s < 0.63 ? 0 : 2)
          if (kind === 1) plant(x + side * 9.17, z + end * 10.6, 8.31 + 7.21 * s, 3)
        } else {
          plant(x + side * (9.4 + 4 * s), z + end * 13.461, 8.41 + 3.93 * s, s < 0.4 ? 1 : 0)
        }
      }
  }
}
const dark = 0x203235,
  oak = 0xb17b51,
  steel = 0x989690,
  cream = 0xeee6ca
function bench(B, x, z, s) {
  const y = ground(x, z)
  B.origin(x, y, z, s < 0 ? 0 : Math.PI)
  B.block(0, 0.481, 0, 2.196, 0.991, 0.664)
  for (let a of signs) {
    B.box(a * 0.881, 0.135, -0.017, 0.109, 0.718, 0.507, dark, 14)
    B.box(a * 0.881, 0.687, -0.245, 0.085, 0.696, 0.083, dark, 14)
  }
  for (let i = 0; i < 4; i++) {
    B.box(0, 0.483, -0.197 + i * 0.145, 2.263, 0.067, 0.122, oak, 1)
    if (i > 0) B.box(0, 0.501 + i * 0.154, -0.287, 2.263, 0.123, 0.074, oak, 1)
  }
}
function greensward(B, lot) {
  const { x, z, y } = lot
  B.origin(x, y, z)
  for (let k = 0; k < 12; k++) {
    const point = (r, i) => [r * Math.sin((i * Math.PI) / 6), 0.453, r * Math.cos((i * Math.PI) / 6)]
    const a = point(2.66, k),
      b = point(2.66, k + 1)
    B.quad([0, 0.44, 0], a, b, [0, 0.44, 0], 0x504331, 63)
    B.beam(a, b, 0.135, cream, 61)
    B.quad([a[0], -0.92, a[2]], a, b, [b[0], -0.92, b[2]], 0x9c7d64, 61)
  }
  B.block(0, 0.129, 0, 4.31, 0.779, 4.31)
  // A bronze orbital sculpture with two inclined ellipses.
  B.box(0, 0.711, 0, 1.21, 0.837, 1.21, dark, 14)
  for (let s of signs)
    for (let k = 0; k < 20; k++) {
      const pt = (n) => [
        Math.sin((n * Math.PI) / 10) * 1.631,
        2.41 + Math.cos((n * Math.PI) / 10) * 1.294,
        Math.cos((n * Math.PI) / 10) * s * 0.946,
      ]
      B.beam(pt(k), pt(k + 1), 0.102, s < 0 ? 0xb4894c : 0x6d9187, 14)
    }
  for (let side of signs) for (let end of signs) bench(B, x + side * 4.18, z + end * 3.88, end)
}
function tennis(B, lot) {
  const { x, z, y } = lot
  B.origin(x, y, z)
  const rise = (k) => ground(x, z + k) - y
  for (let i = 0; i < 14; i++) {
    const a = (i - 7) * 0.924,
      b = a + 0.924
    const top = (t) => rise(t) + 0.914 + 0.161 * (t / 6.47) ** 2
    B.beam([0, top(a), a], [0, top(b), b], 0.047, cream)
    if (i % 2 === 0) B.block(0, top(a) - 0.44, b, 0.09, 0.944, 1.843)
  }
  for (let s of signs) {
    const t = 6.47 * s
    B.box(0, rise(t) + 0.45, t, 0.127, 1.36, 0.128, dark, 14)
    B.box(0, rise(t) + 1.11, t, 0.152, 0.051, 0.156, steel, 14)
    for (let k = -2; k <= 2; k++) {
      const b = 4.14 * k,
        x0 = s * 17.43
      const h = ground(x + x0, z + b) - y
      B.box(x0, h + 1.441, b, 0.109, 3.45, 0.109, dark, 14)
      if (k < 2) {
        const h1 = ground(x + x0, z + b + 4.14) - y
        B.beam([x0, h + 3.055, b], [x0, h1 + 3.055, b + 4.14], 0.087, dark)
        B.block(x0, h + 1.43, b + 2.07, 0.116, 3.271, 4.141)
      }
    }
  }
  for (let s of signs) bench(B, x + 5.1 * s, z + 10.512 * s, s)
}
function garden(B, lot) {
  const { x, z, seed } = lot
  for (let k = -2; k <= 2; k++) {
    if (!k) continue
    for (let j = -1; j <= 1; j++) {
      const a = x + k * 5.253,
        b = z + j * 7.426
      B.origin(a, ground(a, b), b)
      B.block(0, 0.09, 0, 3.924, 0.731, 5.579)
      B.box(0, -0.24, 0, 3.73, 1.17, 5.6, 0x854d32, 1)
      B.box(0, 0.351, 0, 3.54, 0.033, 5.36, 0x48301f, 63)
      for (let side of signs) B.box(side * 1.83, 0.364, 0, 0.121, 0.179, 5.63, oak, 1)
      for (let s = -1; s <= 1; s++) {
        const variant = hash(k + j * 10, s, seed * 232.6)
        B.box(
          s * 1.1,
          0.393 + variant * 0.179,
          0,
          0.739,
          0.142 + variant * 0.36,
          4.91,
          [0x3d6a26, 0x71863e, 0x354f15, 0x708f47][Math.floor(variant * 4)],
          63,
        )
      }
    }
  }
  for (let s of signs) bench(B, x, z + s * 13.53, s)
}
export function commons(B, lot) {
  if (lot.kind === 2) greensward(B, lot)
  else if (lot.kind === 3) tennis(B, lot)
  else if (lot.kind === 4) garden(B, lot)
  else for (let s of signs) bench(B, lot.x + s * 7.17, lot.z + s * 2.75, s)
}
