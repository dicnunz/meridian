import { C, M } from '../../bell/iron.js'
import { rng } from '../../land.js'
import { tint } from '../bond.js'
const { sin, cos } = Math
const alter = 154,
  cloth = 155,
  petal = 156
const leaf = [0x395325, 0x354620, 0x43672c, 0x6b893f, 0x354f29, 0x486d33]
// Trailing bedding plants. Each stem winds down round the front edge,
// with paired leaves and individual five-petal clusters on short necks.
function bed(B, k, high) {
  const length = high ? 1.19 : 1.73
  const z = high ? 0.918 : 0.272
  const span = length * 0.5,
    rand = rng(high ? 4076 : 7748)
  const vessel = high ? 0x98553e : 0x715f48
  if (!k) {
    B.quad(
      [-span, 0, z + 0.133],
      [span, 0, z + 0.133],
      [span, 0.235, z + 0.133],
      [-span, 0.235, z + 0.133],
      vessel,
      M.ceramic,
    )
    B.quad([-span, 0.199, z], [span, 0.199, z], [span, 0.393, z], [-span, 0.393, z], 0x4a642a, M.flat)
    B.quad(
      [-span, 0.292, z - 0.186],
      [span, 0.292, z - 0.186],
      [span, 0.292, z + 0.186],
      [-span, 0.292, z + 0.186],
      0x5a7839,
      M.flat,
    )
    return
  }
  B.box(0, 0.109, z, length, 0.207, 0.254, vessel, high ? M.ceramic : M.wood)
  B.box(0, 0.214, z, length + 0.047, 0.042, 0.286, tint(vessel, 1.291), M.block)
  B.box(0, 0.234, z, length - 0.096, 0.012, 0.174, 0x2d241c, M.dirt)
  for (let s of [-1, 1]) {
    const x = span * 0.751 * s
    if (!high) {
      B.box(x, -0.018, 0.217, 0.057, 0.057, 0.424, C.night, M.iron)
      B.beam([x, -0.202, 0], [x, -0.042, 0.356], 0.036, C.iron, M.iron)
    } else B.box(x, -0.04, z, 0.053, 0.113, 0.24, C.iron, M.iron)
    if (k > 1) B.box(x, 0.116, z + 0.135, 0.045, 0.213, 0.019, C.night, M.iron)
  }
  const number = k > 1 ? 83 : 19
  for (let i = 0; i < number; i++) {
    let u = i / number
    const y = 0.25 + rand() * 0.069
    const x = length * (u - 0.5),
      a = rand() * 6.283
    const l = 0.08 + 0.069 * rand(),
      w = 0.031 + 0.053 * rand()
    const up = i % 2 === 0 ? 1 : -1
    const colour = leaf[i % 6]
    const tx = x + l * cos(a),
      ty = y + 0.012 + up * l,
      tz = z + (0.073 + l) * sin(a)
    let v = [x, y, z],
      tip = [tx, ty, tz]
    let left = [x * 0.5 + tx * 0.5 + w * sin(a), (0.073 + y + ty) * 0.5, (z + tz) * 0.5 - w * cos(a)]
    let right = [x * 0.5 + tx * 0.5 - w * sin(a), (0.073 + y + ty) * 0.5, (z + tz) * 0.5 + w * cos(a)]
    B.quad(v, left, tip, right, colour, M.flat)
    if (i % 5 === 0) {
      let q = [x, y + 0.112, z + sin(a) * 0.111]
      let n = k === 2 ? 5 : 2
      if (k > 1) B.beam(v, q, 0.005, 0x44512b, M.flat)
      for (let j = 0; j < n; j++) {
        let p = a + (j * 6.283) / n,
          s = 0.027 + rand() * 0.022
        const at = (dx, t, dy) => [
          q[0] + dx * cos(p) + dy * sin(p),
          q[1] + t,
          q[2] + dx * sin(p) - dy * cos(p),
        ]
        B.quad(
          q,
          at(s * 0.55, 0.017, 0.018),
          at(s, 0.034, 0),
          at(s * 0.55, 0.023, -0.017),
          i % 3 === 1 ? 0xf8e2bb : 0xefb58b,
          petal,
        )
      }
      if (k > 1) B.tube(q[0], q[1] + 0.003, q[2], 0.011, 0.019, 0xffbc50, M.flat, 5, 0.008)
    }
  }
  if (k < 2) return
  for (let i = 0; i < 6; i++) {
    let x = (rand() - 0.5) * length * 0.931
    let p = [x, 0.289, z + 0.157]
    const count = 4 + Math.floor(8 * rand())
    for (let j = 0; j < count; j++) {
      let v = [p[0] + (rand() - 0.5) * 0.057, p[1] - 0.033, p[2] + 0.016 * cos(j * 2.83)]
      B.beam(p, v, 0.004, 0x435421, M.flat)
      let side = (j % 2 === 0 ? 1 : -1) * (0.036 + 0.04 * rand())
      B.quad(
        v,
        [v[0] + side * 0.81, v[1] + 0.008, v[2] + 0.016],
        [v[0] + side, v[1] - 0.051, v[2] + 0.031],
        [v[0] + 0.2 * side, v[1] - 0.041, v[2] + 0.039],
        leaf[j % 6],
        M.flat,
      )
      p = v
    }
  }
}
export const ledge = (B, k) => bed(B, k, false)
export const pots = (B, k) => bed(B, k, true)
export function cane(B, k) {
  // Folding café chair, watering can, rolled mat and herb pot.
  const metal = 0x47372d
  B.origin(-0.409, 0.036, 0.442, -0.472)
  B.box(0, 0.393, 0, 0.462, 0.041, 0.427, 0xae653b, M.wood)
  if (k > 1) for (let i = -3; i <= 3; i++) B.box(0.062 * i, 0.416, 0, 0.054, 0.012, 0.431, 0xa55d32, M.wood)
  for (let s of [-1, 1]) {
    B.beam([0.191 * s, 0, 0.196], [0.191 * s, 0.861, -0.251], 0.031, metal, M.steel)
    B.beam([0.191 * s, 0.013, -0.216], [0.191 * s, 0.386, 0.176], 0.024, metal, M.steel)
  }
  for (let i = 0; i < 3; i++)
    B.box(0, 0.593 + i * 0.096, -0.138 - i * 0.057, 0.453, 0.084, 0.048, 0xab633a, M.wood)
  B.origin(0, 0, 0)
  B.tube(0.644, 0.047, 0.469, 0.166, 0.301, 0xb35d43, M.ceramic, k === 1 ? 6 : 11, 0.222)
  B.tube(0.644, 0.339, 0.469, 0.233, 0.052, 0xcd7653, M.ceramic, k === 1 ? 6 : 11)
  for (let j = 0; j < (k === 1 ? 6 : 19); j++) {
    const u = j * 2.4
    let x = 0.22 * cos(u),
      z = 0.22 * sin(u),
      h = 0.43 + (0.331 * (j % 7)) / 6
    B.quad(
      [0.644, 0.381, 0.469],
      [0.644 + x * 0.6 + z * 0.31, h, 0.469 + z * 0.6 - x * 0.31],
      [0.644 + x, h + 0.11, 0.469 + z],
      [0.644 + x * 0.6 - z * 0.31, h, 0.469 + z * 0.6 + x * 0.31],
      leaf[j % 6],
      M.flat,
    )
  }
  if (k > 1) {
    B.tube(0.186, 0.037, 0.61, 0.087, 0.132, C.sage, alter, 11)
    B.beam([0.211, 0.08, 0.61], [0.363, 0.213, 0.61], 0.033, C.mint, M.iron)
    B.beam([0.138, 0.12, 0.61], [0.092, 0.238, 0.61], 0.019, C.mint, M.iron)
    B.beam([0.088, 0.238, 0.61], [0.206, 0.147, 0.61], 0.019, C.mint, M.iron)
  }
}
export function cooling(B, k) {
  const fan = 0x383b35
  B.box(0, 0, 0.201, 0.876, 0.599, 0.363, 0xc9c0a8, M.steel)
  for (let x of [-0.321, 0.321]) {
    B.box(x, -0.322, 0.193, 0.046, 0.033, 0.427, C.steel, M.steel)
    B.beam([x, -0.556, 0], [x, -0.326, 0.341], 0.027, C.iron, M.steel)
  }
  if (!k) return
  B.box(-0.131, 0.019, 0.391, 0.472, 0.483, 0.037, fan, M.iron)
  if (k > 1) {
    for (let j = 0; j < 21; j++)
      B.box(-0.131, 0.223 - 0.021 * j, 0.419, 0.472, 0.008, 0.011, 0x898980, M.steel)
    B.box(0.219, 0.163, 0.386, 0.154, 0.054, 0.011, C.pool, M.paint)
    B.box(0.226, 0.157, 0.393, 0.082, 0.017, 0.004, C.ivory, M.paint)
    for (let y of [-0.133, -0.195]) {
      B.beam([0.432, y, 0.142], [0.482, y, 0.142], 0.021, C.copper, M.copper)
      B.beam([0.482, y, 0.142], [0.491, y - 0.087, 0], 0.021, C.copper, M.copper)
    }
  }
}
const hem = (x) => -0.147 + (0.147 * x * x) / 16
const wardrobe = [0xe1d4b8, 0xeda578, 0xb4c1c2, 0xb6cba7, 0xf9e9ca, 0xf2dbc1, 0x8c9aa6]
export function clothes(B, k) {
  const peak = (x) => [x, hem(x), 0.0]
  const n = k === 2 ? 24 : k === 1 ? 9 : 3
  for (let i = 0; i < n; i++)
    B.beam(peak((i * 8) / n - 4), peak(((i + 1) * 8) / n - 4), k ? 0.012 : 0.022, C.brown, M.wood)
  if (k)
    for (let x of [-4, 4]) {
      B.box(x, 0, 0, 0.198, 0.164, 0.088, C.iron, M.iron)
      B.box(x, -0.074, 0.0, 0.093, 0.122, 0.095, C.steel, M.steel)
    }
  for (let i = 0; i < 7; i++) {
    const x = i - 0.5 * 6
    const w = [0.65, 0.773, 0.848, 0.731, 0.915, 0.665, 0.671][i]
    const height = [0.876, 0.764, 1.199, 0.742, 1.361, 0.776, 0.551][i]
    const colour = wardrobe[i]
    const top = hem(x)
    const shirt = i === 1 || i === 3 || i === 5
    const neck = (a) => Math.max(0, 1 - (a / 0.145) ** 2)
    const loc = (a, b, t = 0.0) => {
      const bend = sin(15 * a + 0.78 * b + 0.61 * i)
      const u = w * a * (shirt ? 1 - 0.145 * sin(3.26 * b) : 1) + 0.044 * sin(i * 3.1) * b * b
      return [
        x + u,
        hem(x + u) -
          b * height -
          0.018 * b * bend -
          (shirt ? 0.078 * neck(a) * Math.pow(1 - b, 9) : 0.006 * cos(a * 6.34)),
        t + 0.048 * bend * (0.099 + 0.917 * b) + 0.071 * b * b * cos(i * 4.36),
      ]
    }
    if (k)
      for (let m of [-1, 1])
        B.box(x + w * 0.307 * m, top + 0.006, 0.019, 0.047, 0.093, 0.039, C.maple, M.wood)
    const rep = k === 2 ? 12 : k === 1 ? 4 : 1
    for (let j = 0; j < rep; j++) {
      let a = j / rep - 0.5,
        v = (j + 1) / rep - 0.5
      if (shirt) {
        a *= 0.674
        v *= 0.674
      }
      const panels = k === 2 ? 5 : 1
      for (let p = 0; p < panels; p++) {
        let low = p / panels,
          high = (p + 1) / panels
        B.quad(loc(a, low), loc(v, low), loc(v, high), loc(a, high), colour, cloth)
      }
      if (k === 2 && shirt) {
        const cuff = tint(colour, 0.742)
        for (let y of [0, 0.978])
          B.quad(
            loc(a, y, 0.006),
            loc(v, y, 0.006),
            loc(v, y + 0.022, 0.006),
            loc(a, y + 0.022, 0.006),
            cuff,
            cloth,
          )
      }
      if (k === 2 && !shirt) {
        for (let r of [0.093, 0.908])
          B.quad(
            loc(a, r, 0.009),
            loc(v, r, 0.009),
            loc(v, r + 0.027, 0.009),
            loc(a, r + 0.027, 0.009),
            tint(colour, 0.6),
            cloth,
          )
      }
    }
    if (shirt && k) {
      for (let s of [-1, 1]) {
        B.quad(
          loc(s * 0.294, 0.0),
          loc(s * 0.521, 0.11),
          loc(s * 0.478, 0.299),
          loc(s * 0.258, 0.226),
          colour,
          cloth,
        )
        if (k === 2)
          B.quad(
            loc(s * 0.524, 0.105, 0.008),
            loc(s * 0.477, 0.298, 0.008),
            loc(s * 0.443, 0.278, 0.008),
            loc(s * 0.491, 0.094, 0.008),
            tint(colour, 0.741),
            cloth,
          )
      }
    }
  }
}
