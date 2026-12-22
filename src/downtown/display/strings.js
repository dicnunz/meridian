// A violin, road-worn solid-body or archtop is carved around a waist.
// Assemble a recessed bridge, frets and tapered headstock on a common
// centre line so the strings run to tuners on either side of the nut.
import { ink, ivory, steel, ash, oak, gilt, black, silver, plum, tea, shadow, pair, pick } from './kit.js'
const { sin, PI, min } = Math
const acoustic = [
  0, 0.137, 0.211, 0.243, 0.253, 0.248, 0.22, 0.181, 0.141, 0.129, 0.14, 0.169, 0.188, 0.19, 0.16, 0.101,
  0.044,
]
const electric = [
  0, 0.122, 0.196, 0.218, 0.223, 0.217, 0.177, 0.14, 0.126, 0.132, 0.145, 0.177, 0.196, 0.156, 0.073,
]
const violin = [
  0, 0.099, 0.152, 0.177, 0.169, 0.146, 0.133, 0.139, 0.148, 0.098, 0.084, 0.083, 0.109, 0.142, 0.125, 0.13,
  0.137, 0.118, 0.082, 0.043,
]
function strings(S, x, y, z, family, base, wide = false) {
  const wood = family === 0,
    fiddle = family === 2
  const r = fiddle ? 0.491 : 0.626
  const shape = fiddle ? violin : wood ? acoustic : electric
  const n = shape.length - 1
  const s = wide ? 1.11 : 1
  const coat = fiddle ? 0xb96531 : wood ? base : pick([plum, ink, S.colour, S.paint], S.frame)
  const edge = wood ? shadow : steel
  const at = (j, k, t, depth) => {
    const horn = !wood && !fiddle && j > 10
    const h = horn && j < 14 ? (k === 1 ? (0.097 * (j - 10)) / 3 : (0.051 * (j - 10)) / 3) : 0
    return [x + k * shape[j] * s * t, y + (j * r) / n + h, z + depth]
  }
  for (let i = 0; i < n; i++) {
    S.quad(
      at(i, -1, 0.899, 0),
      at(i, 1, 0.899, 0),
      at(i + 1, 1, 0.899, 0),
      at(i + 1, -1, 0.899, 0),
      coat,
      wood ? 51 : 14,
      0.37,
      0.051,
      0.839 + sin(((i + 0.45) * PI) / n) * 0.19,
    )
    for (const k of pair) {
      S.quad(
        at(i, k, 0.899, 0),
        at(i, k, 1, -0.019),
        at(i + 1, k, 1, -0.019),
        at(i + 1, k, 0.899, 0),
        fiddle ? oak : wood ? ivory : base,
        14,
        0.037,
        0.05,
        0.81 + (0.31 * i) / n,
      )
      S.quad(
        at(i, k, 1, -0.019),
        at(i, k, 1, -0.129),
        at(i + 1, k, 1, -0.129),
        at(i + 1, k, 1, -0.019),
        edge,
        51,
        0.137,
        0.048,
        0.836,
      )
    }
  }
  const high = fiddle ? 0.799 : 1.073,
    width = fiddle ? 0.064 : 0.085,
    end = fiddle ? 0.889 : 1.221
  S.lip(x, y + (high + 0.33) * 0.5, z + 0.023, width * 1.117, high - 0.343, 0.079, shadow, 51)
  S.face(x, y + (high + 0.389) * 0.5, z + 0.028, width, high - 0.389, black)
  const tail = fiddle ? 0.107 : 0.161
  if (wood) {
    const cy = y + 0.343
    S.disc(x, cy, z + 0.009, 0.091, shadow, 14, 16)
    S.arc(x, cy, z + 0.014, 0.109, 0.109, 0.013, gilt, 24)
    S.arc(x, cy, z + 0.016, 0.086, 0.086, 0.005, ash, 16)
    S.lip(x, y + tail, z + 0.029, 0.211, 0.057, 0.047, shadow, 51)
    S.face(x, y + tail + 0.019, z + 0.037, 0.113, 0.014, ivory)
  } else if (fiddle) {
    for (let k of pair) {
      S.bar(x + k * 0.071, y + 0.169, x + k * 0.056, y + 0.296, z + 0.012, 0.013, black)
      S.arc(
        x + k * 0.079,
        y + 0.185,
        z + 0.012,
        0.026,
        0.026,
        0.012,
        black,
        9,
        k < 0 ? -0.37 : PI - 0.37,
        PI * 1.33,
      )
      S.disc(x + k * 0.053, y + 0.285, z + 0.013, 0.016, black, 14, 6)
    }
    S.lip(x, y + 0.092, z + 0.037, 0.064, 0.15, 0.041, black, 51)
    S.lip(x, y + 0.206, z + 0.043, 0.136, 0.021, 0.042, ash)
    S.disc(x - 0.063, y + 0.046, z + 0.042, 0.064, shadow, 14, 9, 0.037)
  } else {
    for (let i of [0, 1, 2]) {
      const u = y + 0.164 + 0.109 * i
      S.lip(x, u, z + 0.04, 0.17, 0.054, 0.046, i ? ivory : steel)
      for (let j = -2; j <= 2; j++) S.face(x + j * 0.027, u, z + 0.046, 0.009, 0.014, black)
    }
    for (let k = 0; k < 2; k++) S.disc(x + 0.121, y + 0.122 + k * 0.072, z + 0.031, 0.024, gilt, 14, 8)
  }
  if (!fiddle)
    for (let j = 0; j <= 17; j++) {
      const cy = y + high - 0.596 * (1 - 2 ** (-j / 13)) * 1.639
      S.face(x, cy, z + 0.036, width, 0.007, j === 0 ? ivory : silver)
      if ([3, 5, 7, 9, 12, 15].includes(j)) S.disc(x, cy + 0.014, z + 0.037, 0.009, ivory, 14, 6)
    }
  S.lip(x, y + (end + high) * 0.5, z + 0.021, width * 1.34, end - high + 0.021, 0.058, oak, 51)
  const num = fiddle ? 4 : 6
  for (let i = 0; i < num; i++) {
    const j = (i - (num - 1) * 0.5) / (num - 1)
    S.bar(
      x + j * width * 0.988,
      y + tail,
      x + j * width * 0.68,
      y + high,
      z + 0.049,
      0.0035,
      i < 2 ? gilt : silver,
    )
    const dir = i < num * 0.5 ? -1 : 1
    const y0 = y + high + (end - high) * (0.16 + 0.317 * min(i, num - i - 1))
    S.lip(x + dir * 0.063, y0, z + 0.028, 0.05, 0.012, 0.037, steel)
    S.disc(x + dir * (width * 0.919), y0, z + 0.041, 0.013, silver, 14, 6)
    S.bar(x + dir * 0.054, y0, x + j * width * 0.68, y + high, z + 0.041, 0.004, gilt)
  }
  S.lip(x, y + 0.528, z - 0.142, 0.031, 1.057, 0.051, ink)
  S.lip(x, y + 0.014, z + 0.025, 0.211, 0.028, 0.238, ink)
  if (fiddle) {
    S.bar(x + 0.241, y + 0.014, x + 0.184, y + 0.889, z + 0.012, 0.014, ivory)
    S.bar(x + 0.247, y + 0.014, x + 0.209, y + 0.889, z + 0.012, 0.016, oak)
  }
}
function combo(S, x, y, z, c) {
  S.lip(x, y + 0.31, z, 0.611, 0.602, 0.317, c, 56)
  S.face(x, y + 0.288, z + 0.007, 0.573, 0.462, black)
  S.face(x, y + 0.291, z + 0.013, 0.542, 0.431, 0x937b5f, 318)
  S.face(x, y + 0.552, z + 0.014, 0.563, 0.059, ink)
  for (let i = -3; i <= 3; i++) S.disc(x + i * 0.068, y + 0.554, z + 0.028, 0.014, silver, 14, 7)
  S.lip(x, y + 0.647, z - 0.071, 0.237, 0.044, 0.056, ink)
  for (let k of pair) S.lip(x + k * 0.099, y + 0.615, z - 0.071, 0.038, 0.057, 0.055, silver)
  S.stencil(x, y + 0.429, z + 0.019, 0.231, 0.064, 'BRIDGE', black, 916)
}
export function orchestra(S) {
  const k = S.variant,
    shelf = 0.244 + 0.289 * S.r()
  S.stand(0, shelf, 1.821, 0.535)
  if (k % 3 === 0) {
    for (let i of pair) strings(S, 0.353 * i, shelf, 0.084, i === 1 ? 0 : k === 6 ? 2 : 1, S.wood, true)
    S.ticket(0.706, shelf, 0.203, S.key, 240, 998)
  } else {
    const a = k % 2 === 0 ? -1 : 1
    const family = k === 4 ? 2 : k === 5 ? 0 : 1
    strings(S, -a * 0.461, shelf, 0.131, family, tea)
    combo(S, a * 0.354, shelf, 0.231, S.back)
    S.lip(0.363 * a, shelf + 0.627, -0.191, 0.038, 1.259, 0.048, ink)
    S.plaque(a * 0.362, shelf + 1.138, -0.147, 0.396, 0.744, 632 + ((S.key >>> 3) & 15))
    S.ticket(-a * 0.738, shelf, 0.218, S.key, 210, 627)
  }
}
