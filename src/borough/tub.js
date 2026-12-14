import { C, M, jewel, stud } from '../bell/iron.js'
import { bevel } from '../craft.js'
import { rng } from '../land.js'
import { S } from './patina.js'

const { PI, cos, sin, sqrt, abs } = Math,
  tau = 2 * PI
function bloom(b, x, y, z, id, k) {
  let n = k === 2 ? 7 : 4
  const X = 0.34 * sin(id),
    Z = 0.36 * cos(id)
  const P = (a, r, h) => [
    x + r * cos(a) + X * h,
    y + h - r * (cos(a) * X + sin(a) * Z),
    z + r * sin(a) + Z * h,
  ]
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + id
    let c = k === 2 ? 0xffe3cc : 0xffd086
    const p = P(a, 0.007, -0.004)
    const left = P(a - 0.479, 0.024, 0.01),
      right = P(a + 0.479, 0.024, 0.011)
    const tip = P(a, 0.037, 0.015 + sin(i * 4 + id) * 0.004)
    b.quad(p, left, tip, right, c, S.petals)
    if (k === 2)
      b.quad(left, P(a - 0.179, 0.038, 0.019), P(a + 0.161, 0.039, 0.018), right, 0xfffff7, S.petals)
  }
  if (k === 2) jewel(b, x, y + 0.004, z, 0.012, 0.009, 0xf5ae21, M.fruit, 5, 2)
}
function blade(b, org, a, r, h, c, k) {
  let x = 0.52 * r * cos(a),
    z = 0.52 * r * sin(a),
    w = 0.17 * r
  const p = (f, t, q) => [
    org[0] + x * f + t * w * sin(a),
    org[1] + h * f * 0.5 + q,
    org[2] + z * f - t * w * cos(a),
  ]
  const left = p(1, -1, 0.023),
    right = p(1, 1, 0.023),
    tip = p(2, 0, -0.028)
  if (k === 2) {
    const mid = p(1, 0, 0.042)
    b.quad(org, left, tip, mid, c, M.leaf)
    b.quad(org, mid, tip, right, c, M.leaf, 1, 1, 0.863)
  } else b.quad(org, left, tip, right, c, M.leaf)
}
export function planter(b, k) {
  if (!k) {
    b.box(0, 0.263, 0, 1.371, 0.537, 0.623, C.iron, M.iron)
    b.box(0, 0.618, 0, 1.291, 0.21, 0.537, 0x456831, M.leaf)
    return
  }
  const w = 1.414,
    d = 0.664
  if (k === 2) bevel(b, 0, 0.277, 0, 1.364, 0.436, 0.612, 0.039, C.rail, M.iron)
  else b.box(0, 0.277, 0, 1.364, 0.436, 0.612, C.rail, M.iron)
  for (let j of [-1, 1]) {
    b.box(0.68 * j, 0.519, 0, 0.054, 0.086, d, C.iron, M.iron)
    b.box(0, 0.519, 0.309 * j, w, 0.086, 0.054, C.iron, M.iron)
    for (let s of [-1, 1]) {
      b.box(0.583 * s, 0.051, 0.209 * j, 0.169, 0.221, 0.131, C.iron, M.iron)
      b.box(0.669 * s, 0.288, 0.296 * j, 0.067, 0.436, 0.064, C.tide, M.iron)
      if (k === 2) {
        for (let h of [0.177, 0.427]) stud(b, 0.669 * s, h, 0.325 * j, 0.0112)
        b.tube(0.669 * s, 0.552, 0.296 * j, 0.023, 0.039, C.mould, M.brass, 9, 0.033)
      }
    }
    if (k === 2) {
      b.box(0, 0.492, 0.334 * j, 1.329, 0.009, 0.007, C.brass, M.brass)
      for (let i = 0; i < 17; i++)
        b.box((i - 8) * 0.072, 0.282, 0.307 * j, 0.066, 0.352, 0.026, 0x375c4e, M.iron)
    }
  }
  b.box(0, 0.507, 0, 1.312, 0.047, 0.594, 0x372f25, M.dirt)
  const random = rng(25367)
  for (let i = 0; i < (k === 2 ? 54 : 35); i++) {
    const x = (random() - 0.5) * 1.224,
      z = (random() - 0.5) * 0.491
    let y = 0.562 + 0.176 * random() + 0.072 * (0.44 - abs(x))
    let a = random() * tau
    const head = [x + cos(a) * 0.069, y + 0.028, z + sin(a) * 0.059]
    b.beam([x, 0.523, z], head, k === 2 ? 0.0064 : 0.0104, 0x3c6925, M.leaf)
    for (let j = 0; j < (k === 2 ? 9 : 6); j++) {
      const row = random()
      let col = [0x476825, 0x758830, 0x65803a, 0x354e21][Math.floor(random() * 4)]
      blade(
        b,
        [x + row * cos(a) * 0.061, 0.54 + row * (y - 0.53), z + row * sin(a) * 0.055],
        j * 2.43 + i,
        (0.079 + 0.102 * random()) * (k === 2 ? 1 : 1.136),
        0.137 * random(),
        col,
        k,
      )
    }
    if (i % 4 !== 2) bloom(b, ...head, a, k)
  }
}
