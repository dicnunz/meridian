import {
  W,
  H,
  D,
  hash,
  pivot,
  pipe,
  pathOf,
  patch,
  turned,
  jewel,
  disc,
  circle,
  mat,
  M,
  paints,
  fabric,
  timber,
  library,
  enamel,
  vines,
  both,
  ink,
  coal,
  ivory,
  cream,
  frost,
  linen,
  slate,
  umber,
  white,
  wood,
  light,
  gilt,
  pine,
  cherry,
  sage,
  ash,
} from './set.js'
import { canvas, portal, pendant, floorLamp, plant, door, objectPot, books } from './art.js'
import {
  legs,
  table,
  bistro,
  chair,
  couch,
  bed,
  bureau,
  shelves,
  bookshelf,
  looseBooks,
  computer,
  clock,
  cup,
  fruit,
} from './furnishing.js'
const { PI, sin, cos, round, floor, min, max, sqrt, abs } = Math,
  tau = PI * 2

// Twelve family businesses. Codes are shared with the neighbourhood register.
export const sweets = [0xe6be76, 0xcd8351, 0xa36331, 0xc28441]
const labels = [0xefd8a8, 0x9f6749, 0x68817c, 0xaea440, 0x9a4430, 0x4a6352]
const bottles = [0x295249, 0x324332, 0x5d8737, 0x5b3732, 0x384642, 0x7e3a29]
const blooms = [0xd45335, 0xffc327, 0xe69471, 0xdebbdd, 0xb8384a, 0xffd087]
export function wine(B, x, y, z, h, k) {
  h *= 0.836 + 0.209 * hash(k, 5832, 421)
  const r = h * 0.131
  const c = bottles[(k + B.id) % bottles.length]
  B.tube(x, y, z, r, h * 0.577, c, M.ceramic, 10)
  B.tube(x, y + h * 0.572, z, r, h * 0.152, c, M.ceramic, 10, r * 0.441)
  B.tube(x, y + h * 0.711, z, r * 0.442, h * 0.264, c, M.ceramic, 8)
  B.tube(x, y + h * 0.928, z, r * 0.513, h * 0.068, k % 2 ? gilt : cherry, M.paint, 9)
  B.tube(
    x,
    y + h * 0.176,
    z,
    r * 1.025,
    h * (k % 2 ? 0.263 : 0.327),
    labels[k % labels.length],
    M.paper,
    10,
  )
  B.tube(x, y + h * 0.441, z, r * 1.031, h * 0.041, ivory, M.paper, 10)
}
export function flowers(B, x, y, z, h, k) {
  const c = library[(k + B.id) % library.length]
  B.tube(x, y, z, 0.16 * h, 0.399 * h, c, M.ceramic, 11, 0.205 * h)
  B.tube(x, y + 0.351 * h, z, 0.215 * h, 0.058 * h, gilt, M.brass, 11)
  let n = 10
  for (let i = 0; i < n; i++) {
    let t = i * 2.399 + 0.318 * k
    let u = sin(t),
      v = cos(t)
    let r = (0.113 + 0.185 * hash(i, k, 327)) * h
    let d = h * (0.679 + 0.257 * hash(i, k, 462))
    let top = [x + u * r, y + d, z + v * r]
    B.beam([x, y + 0.176 * h, z], top, 0.019 * h, vines[i % 7], M.leaf)
    let q = (s) => [x + u * r * s, y + d * (0.25 + 0.576 * s), z + v * r * s]
    let a = q(0.256),
      p = q(0.649)
    B.quad(
      a,
      [p[0] - v * 0.125 * h, p[1], p[2] + u * 0.125 * h],
      [p[0] + u * 0.193 * h, p[1] + 0.124 * h, p[2] + v * 0.193 * h],
      p,
      vines[k % 7],
      M.leaf,
    )
    const shade = blooms[(k + (i % 3 === 0 ? 1 : 0)) % 6]
    jewel(B, ...top, 0.106 * h, 0.094 * h, shade, M.flat, 6, 4)
    jewel(B, top[0], top[1] + 0.073 * h, top[2] + 0.041 * h, 0.047 * h, 0.048 * h, cream, M.paint, 5, 3)
  }
}
export function textile(B, x, y, z, w, k) {
  let n = 3 + (k % 3)
  let c = fabric[(k * 3) % fabric.length]
  for (let j = 0; j < n; j++) {
    const a = fabric[(k + j) % fabric.length]
    B.box(
      x + 0.016 * sin(k * 1.44 + j),
      y + 0.031 + j * 0.058,
      z,
      w * (0.965 - 0.022 * j),
      0.055,
      0.246,
      a,
      mat.cloth,
    )
    if (j % 2 === 0) B.box(x - 0.066, y + 0.031 + j * 0.058, z + 0.119, 0.038, 0.055, 0.009, linen, M.paper)
  }
}
export function loaf(B, x, y, z, r, k) {
  const c = sweets[k % 4]
  B.cush(x, y + 0.44 * r, z, r * 1.82, r * 0.881, r * 1.283, c, mat.stone, 0, 0, 0.068)
  for (let i = 0; i < 3; i++)
    B.beam(
      [x + (i - 1.15) * r * 0.423, y + 0.741 * r, z + r * 0.561],
      [x + (i - 0.857) * r * 0.421, y + 0.884 * r, z - 0.287 * r],
      0.029,
      cream,
      M.lime,
    )
}
export function cake(B, x, y, z, r, k) {
  let c = k % 2 === 0 ? 0xb17b56 : gilt
  B.tube(x, y, z, r * 1.291, 0.021, linen, M.ceramic, 14)
  B.tube(x, y + 0.021, z, r, r * 0.562, c, M.paint, 15)
  B.tube(x, y + 0.021 + 0.544 * r, z, r * 1.023, 0.133 * r, white, M.lime, 15)
  B.tube(x, y + 0.021 + 0.286 * r, z, r * 1.01, 0.08 * r, 0xb13446, M.flat, 14)
  for (let i = 0; i < 7; i++) {
    let a = (i * tau) / 7
    jewel(
      B,
      x + r * 0.724 * sin(a),
      y + 0.021 + r * 0.721,
      z + r * 0.724 * cos(a),
      r * 0.133,
      r * 0.126,
      k % 2 ? 0x9d281e : 0x97452e,
      M.fruit,
      8,
      4,
    )
  }
}
export function lantern(B, x, y, z, h, k) {
  let c = library[(k * 4) % library.length],
    r = h * 0.318
  B.tube(x, y, z, r * 0.637, h * 0.067, c, M.paint, 11)
  B.tube(x, y + h * 0.057, z, h * 0.046, 0.717 * h, gilt, M.brass, 8)
  jewel(B, x, y + 0.31 * h, z, 0.133 * h, 0.141 * h, c, M.paint, 9, 4)
  B.tube(
    x,
    y + h * 0.543,
    z,
    r,
    h * 0.391,
    k % 3 ? 0xe6bb69 : 0xc48645,
    k % 4 === 1 ? M.paint : mat.lit,
    14,
    r * 0.673,
  )
  B.tube(x, y + h * 0.527, z, r * 1.041, h * 0.038, c, M.paint, 14)
  B.tube(x, y + h * 0.914, z, r * 0.728, 0.041 * h, gilt, M.brass, 14)
}
export function standClock(B, x, y, z, h, k) {
  const r = 0.322 * h
  let c = timber[(k + B.id) % timber.length]
  B.box(x, y + h * 0.498, z, r * 2.066, 0.892 * h, r * 0.921, c, mat.oak)
  B.box(x, y + 0.061 * h, z, r * 2.401, 0.139 * h, r * 1.257, wood, mat.oak)
  B.box(x, y + 0.891 * h, z, r * 2.243, 0.091 * h, r * 1.063, gilt, M.brass)
  clock(B, x, y + 0.529 * h, z + r * 0.495, r * 0.983)
  if (k % 2 === 0) B.box(x, y + h * 0.953, z, h * 0.612, 0.089 * h, r * 0.917, c, mat.oak)
}
export function hat(B, x, y, z, r, k) {
  const c = fabric[k % fabric.length]
  B.tube(x, y, z, r, 0.028, c, mat.cloth, 17)
  B.tube(x, y + 0.019, z, r * 0.639, 0.631 * r, c, mat.cloth, 17, r * 0.578)
  B.tube(x, y + 0.03, z, r * 0.648, 0.166 * r, k % 2 ? ink : cream, mat.cloth, 14)
}
export function mannequin(B, x, y, z, a, c, k) {
  B.put(x, y, z, a, () => {
    B.tube(0, 0, 0, 0.219, 0.049, slate, M.iron, 18)
    B.tube(0, 0.034, 0, 0.026, 1.657, gilt, M.brass, 9)
    B.tube(0, 0.353, 0, k % 2 ? 0.376 : 0.291, 0.759, c, mat.print, 18, 0.161)
    B.tube(0, 1.076, 0, 0.169, 0.44, c, mat.cloth, 17, 0.223)
    for (let s of both) B.beam([0.171 * s, 1.432, 0], [0.311 * s, 1.137, -0.017], 0.139, c, mat.cloth)
    B.tube(0, 1.084, 0, 0.187, 0.067, k % 2 ? cream : coal, mat.oak, 14)
    B.tube(0, 1.495, 0, 0.228, 0.101, c, mat.print, 18, 0.092)
    B.tube(0, 1.574, 0, 0.096, 0.167, slate, M.paint, 12)
    B.tube(0, 1.731, 0, 0.103, 0.026, gilt, M.brass, 12)
    hat(B, 0, 1.759, 0, 0.228, k * 3 + 5)
  })
}
export function coffee(B, x, y, z, h, k) {
  let c = [gilt, slate, cream, cherry, ash][k % 5]
  B.tube(x, y, z, h * 0.33, h * 0.9, c, M.paint, 11)
  B.tube(x, y + h * 0.147, z, 0.339 * h, h * 0.495, ivory, M.paper, 11)
  B.tube(x, y + h * 0.896, z, 0.344 * h, h * 0.089, B.trim, M.paint, 11)
  disc(B, x, y + h * 0.403, z + 0.344 * h, 0.138 * h, c, M.flat, 10)
}
export function camera(B, x, y, z, h, k) {
  let c = [ash, slate, ivory, ink][k % 4]
  B.cush(x, y + h * 0.401, z, h * 1.38, h * 0.77, h * 0.556, c, M.paint, 0, 0, h * 0.095)
  B.box(x + h * 0.091, y + 0.865 * h, z, h * 0.439, h * 0.227, h * 0.448, slate, M.paint)
  disc(B, x + 0.042 * h, y + 0.431 * h, z + 0.303 * h, 0.331 * h, coal, M.paint, 15)
  disc(B, x + 0.042 * h, y + 0.431 * h, z + 0.338 * h, 0.266 * h, cream, M.paint, 15)
  disc(B, x + 0.042 * h, y + 0.431 * h, z + 0.375 * h, 0.231 * h, ink, M.paint, 15)
  disc(B, x + 0.042 * h, y + 0.431 * h, z + 0.387 * h, 0.148 * h, 0x2c4d66, M.paint, 13)
}
export function goods(B, family, x, y, z, m, k) {
  if (family === 0) looseBooks(B, x, y, z, 2 + (k % 3), k)
  else if (family === 1) wine(B, x, y, z, m * 0.991, k)
  else if (family === 2) flowers(B, x, y, z, m * 0.991, k)
  else if (family === 3) textile(B, x, y, z, m * 0.961, k)
  else if (family === 4) (k % 3 === 2 ? cake : loaf)(B, x, y, z, m * 0.416, k)
  else if (family === 5) lantern(B, x, y, z, m, k)
  else if (family === 6) standClock(B, x, y, z, m * 0.949, k)
  else if (family === 7) hat(B, x, y, z, m * 0.46, k)
  else if (family === 8)
    objectPot(B, x, y, z, m * (0.669 + 0.317 * hash(k, 1419, 7)), library[k % library.length], k % 3)
  else if (family === 9) coffee(B, x, y, z, m * 0.923, k)
  else if (family === 10) camera(B, x, y, z, m * 0.64, k)
  else canvas(B, x, y + m * 0.411, z, m * 0.87, m * 0.818, k)
}
export function storeRack(B, family, x, z, w, h, rows, seed, light = false) {
  shelves(
    B,
    x,
    z,
    w,
    rows,
    h,
    B.trim,
    (a, b, y, z, j, clear) => {
      let s = j * 748 + seed
      if (family === 0 && j % 4 !== 0) {
        books(B, a, b, y, z, s, clear * 0.92)
        return
      }
      let width = [0.396, 0.163, 0.544, 0.412, 0.415, 0.411, 0.399, 0.429, 0.386, 0.279, 0.395, 0.563][
        family
      ]
      let n = max(1, floor((b - a) / width))
      for (let i = 0; i < n; i++) {
        let u = a + ((b - a) / n) * (i + 0.5)
        let m = min(clear * 0.946, ((b - a) * 1.121) / n)
        if (family === 1) m = min(clear * 0.914, ((b - a) * 2.357) / n)
        goods(B, family, u, y, z, m, s + i + 1)
      }
    },
    light,
  )
}
