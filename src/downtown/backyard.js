// The quiet side of a terrace. The lane is public for its entire
// length. Stairs, bins and garden borders are confined to the setback
// left over after reserving the path and space for a pair of walkers.
import { hash, ground } from '../land.js'
import { course } from './materials.js'
import { spray } from './verandah.js'
const { min, max, ceil, floor, round, abs, PI, sin, cos } = Math
const sides = [-1, 1]
const lead = 0x515754,
  black = 0x242b2c,
  limestone = 0xaca89c,
  sand = 0xc9bdad,
  dark = 0x353331,
  brass = 0xc7a16a,
  iron = 0x656f73,
  light = 0xffdf9c
const flower = [0xe2c262, 0xdbc8cc, 0xbe5741, 0x918992, 0xefad75, 0xfceabc]
const tubs = [0x34544b, 0x294247, 0x566e4a, 0x474750, 0x394956, 0x405043, 0x2c3932, 0x41444a]
const litter = [0xb8a66e, 0x755c38, 0x544a2a, 0x6f7033, 0x95672e, 0x575d37, 0x8b764b]
const flags = [0x95a2a2, 0x807062, 0x736c63, 0xc6c3b7, 0xb09e8c, 0x9f9e89]
function stoop(B, b, c, t, fine, meter) {
  const { door: x, rear: r } = b
  if (!r) return
  const a = b.seed & 1 ? c.door : lead
  if (!fine) {
    course(B, x, 1.141, t + 0.091, 1.211, 2.293, 0.113, c.trim)
    course(B, x, 1.097, t + 0.119, 1.019, 2.241, 0.049, dark)
    course(B, x, 1.091, t + 0.154, 0.959, 2.182, 0.061, a, 51)
    course(B, x, 1.547, t + 0.17, 0.733, 0.956, 0.033, 0x364449, 12)
    course(B, x, 2.31, t + 0.29, 1.354, 0.156, 0.307, lead)
    for (let k = 0; k < r.steps; k++) {
      const z = t + r.inset + k * r.tread
      const l = k ? r.tread : r.inset
      const y = -k * r.rise
      const h = (r.steps - k) * r.rise + 0.196
      course(B, x, y - h * 0.5, z, 1.245, h, l + 0.006, c.plinth, 61)
      B.block(x, y - h * 0.5, z - l * 0.5, 1.245, h, l + 0.002)
      course(B, x, y - 0.03, z + 0.02, 1.266, 0.063, l + 0.021, limestone, 14, false)
    }
    const reach = b.court - 1.37
    const n = ceil((reach - 0.64) / 0.62)
    const p = (e, z) => [x + e * 0.587, meter(x + e * 0.587, z) + 0.024, t + z]
    for (let k = 0; k < n; k++) {
      const z = 0.64 + ((reach - 0.64) * k) / n,
        v = 0.64 + ((reach - 0.64) * (k + 1)) / n
      B.quad(
        p(-1, z),
        p(-1, v),
        p(1, v),
        p(1, z),
        flags[(b.seed + k) % flags.length],
        61,
        v - z,
        1.174,
        0.843,
      )
    }
    return
  }
  for (const s of sides) {
    course(B, x + 0.167 * s, 1.547, t + 0.19, 0.027, 1.017, 0.038, a)
    course(B, x + 0.207 * s, 0.598, t + 0.181, 0.346, 0.671, 0.036, a, 51)
    for (let h of [1.431, 1.73]) course(B, x + 0.495 * s, h, t + 0.147, 0.038, 0.103, 0.052, brass)
  }
  course(B, x, 1.523, t + 0.18, 0.739, 0.043, 0.051, a)
  course(B, x + 0.33, 1.016, t + 0.246, 0.187, 0.036, 0.107, brass)
  const shade = x - 0.767 * b.dir
  course(B, shade, 1.947, t + 0.213, 0.192, 0.272, 0.273, black)
  course(B, shade, 1.954, t + 0.241, 0.139, 0.154, 0.184, light, 68)
  for (let y of [1.951, 2.018]) course(B, shade, y, t + 0.26, 0.173, 0.011, 0.077, lead)
}
// A tapered wheelie bin with a hinged lid. One shadow and one footprint
// cover the pair when out of sight across the street.
export function can(B, x, y, z, key, fine) {
  const body = tubs[key & 7],
    lid = key % 5 === 0 ? 0xa7a854 : tubs[key % 8]
  if (!fine) {
    for (const k of sides) {
      const d = k * 0.311,
        w = k * 0.281
      B.quad(
        [-w * 0.828 + x, y + 0.083, z + d * 0.846],
        [w * 0.828 + x, y + 0.083, z + d * 0.846],
        [x + w, y + 0.958, z + d],
        [x - w, y + 0.958, z + d],
        body,
        14,
        0.548,
        0.879,
        0.711 + 0.198 * k,
      )
      B.quad(
        [x + w * 0.828, y + 0.083, z + d * 0.846],
        [x + w * 0.828, y + 0.083, z - d * 0.846],
        [x + w, y + 0.958, z - d],
        [x + w, y + 0.958, z + d],
        body,
        14,
        0.622,
        0.879,
        0.856 - 0.161 * k,
      )
    }
    B.box(x, y + 0.964, z, 0.607, 0.084, 0.679, lid, 14)
    B.block(x, y + 0.459, z, 0.558, 1.082, 0.618)
    return
  }
  course(B, x, y + 0.91, z + 0.336, 0.588, 0.034, 0.061, black)
  course(B, x, y + 1.013, z + 0.304, 0.491, 0.031, 0.546, body)
  for (let s of sides) {
    B.box(x + s * 0.207, y + 0.992, z - 0.372, 0.084, 0.073, 0.131, black, 14)
    B.box(x + s * 0.192, y + 1.027, z + 0.051, 0.021, 0.023, 0.353, lid, 14)
    const u = x + s * 0.253,
      v = z - 0.219
    for (let k = 0; k < 8; k++) {
      const q = k * PI * 0.25
      const at = (k, a) => [u + a, y + 0.084 + 0.109 * sin(k), v + 0.098 * cos(k)]
      B.quad(at(q, 0.024), at(q, -0.024), at(q + PI * 0.25, -0.024), at(q + PI * 0.25, 0.024), black, 14)
      B.quad(
        at(q, 0.024 * s),
        at(q + PI * 0.25, 0.024 * s),
        [u + 0.024 * s, y + 0.084, v],
        [u + 0.024 * s, y + 0.084, v],
        black,
        14,
      )
    }
  }
  if (key % 3 === 0) course(B, x, y + 0.637, z + 0.299, 0.176, 0.088, 0.028, limestone)
}
function utility(B, b, c, t, fine, meter) {
  const { w, dir, h, seed } = b
  const x = -(w * 0.5 - 0.193) * dir
  const start = meter(x, 0.197)
  const st = seed % 7 < 3 ? lead : c.plinth
  if (!fine) {
    course(B, x, (start + h) * 0.5, t + 0.171, 0.107, h - start + 0.127, 0.152, st)
    course(B, x, start + 0.226, t + 0.211, 0.147, 0.619, 0.194, lead)
    course(B, 0, h - 0.113, t + 0.354, w, 0.137, 0.368, st, 14, false)
    if ((seed & 7) < 6) {
      const u = x + 0.317 * dir
      course(B, u, start + 1.46, t + 0.187, 0.338, 0.441, 0.206, iron, 9)
      course(B, u, start + 0.605, t + 0.101, 0.051, 1.394, 0.091, lead)
    }
    return
  }
  course(B, x, start + 0.108, t + 0.37, 0.153, 0.17, 0.266, iron)
  course(B, x, start + 0.101, t + 0.375, 0.127, 0.132, 0.033, dark)
  for (let y = start + 0.788; y < h - 0.301; y += 2.276)
    course(B, x, y, t + 0.19, 0.213, 0.079, 0.227, iron)
  if ((seed & 7) < 6) {
    const u = x + 0.317 * dir
    course(B, u, start + 1.534, t + 0.203, 0.204, 0.118, 0.027, black)
    course(B, u, start + 1.54, t + 0.209, 0.164, 0.043, 0.012, sand)
  }
}
function rack(B, b, c, t, fine, meter) {
  const { seed, h, w, bays } = b,
    width = w / bays
  const x = -b.door
  const y = h / b.levels
  // Balcony wash lines hang under their supports. Exclude adjacent
  // clothes pegs independently so the outline changes from home to home.
  const warm = seed % 5 < 2 && b.levels >= 3
  const z = t + 0.782
  const span = width * 0.866
  if (warm) {
    const u = x * 0.383,
      H = y * 1.66
    if (!fine) {
      for (let sign of sides)
        B.beam([u + sign * span, H, t], [u + sign * span, H + 0.132, z + 0.083], 0.04, iron, 14)
      B.beam([u - span, H + 0.121, z], [u + span, H + 0.121, z], 0.023, black, 14)
    } else {
      const linens = [
        0xf7f5f0, 0xcac6be, 0x668598, 0xc48f7e, 0xe5e7da, 0x44667a, 0xaca38b, 0x68544e, 0xe1945a,
      ]
      const n = round((2 * span) / 0.816)
      for (let k = 0; k < n; k++) {
        if (hash(seed, k, 914) < 0.197) continue
        const u0 = u + span * (((k + 0.5) * 2) / n - 1),
          W = (span * 1.617) / n
        const l = 0.512 + 0.732 * hash(seed, k, 177)
        const col = linens[(seed + 5 * k) % linens.length]
        const step = PI * 4 + (seed % 3) * 2
        const face = (a, v) => [
          u0 + W * (a - 0.5) * (1 + 0.094 * v),
          H + 0.118 - l * v - 0.057 * sin(a * PI) * (1 - v),
          z + 0.04 * sin(a * step - 0.78 * v) + 0.227 * v * v,
        ]
        for (let j = 0; j < 7; j++) {
          const a = j / 7,
            d = (j + 1) / 7
          const shade = 0.961 + 0.11 * sin(a * step + 1.714)
          if (k % 2 === 0) {
            B.quad(face(a, 0), face(d, 0), face(d, 0.882), face(a, 0.882), col, 13, W / 7, l * 0.882, shade)
            B.quad(
              face(a, 0.882),
              face(d, 0.882),
              face(d, 0.93),
              face(a, 0.93),
              dark,
              13,
              W / 7,
              0.041,
              0.74,
            )
            B.quad(face(a, 0.93), face(d, 0.93), face(d, 1), face(a, 1), col, 13, W / 7, 0.056, shade)
          } else B.quad(face(a, 0), face(d, 0), face(d, 1), face(a, 1), col, 13, W / 7, l, shade)
        }
        for (let p of sides) course(B, u0 + p * W * 0.483, H + 0.096, z + 0.054, 0.028, 0.094, 0.117, brass)
      }
    }
  }
}
function border(B, b, c, t, fine, meter) {
  const { seed, w, dir } = b
  const reach = b.court - 1.777

  const length = min(3.147, w * 0.434)
  const x = -dir * (0.5 * w - 0.404 - length * 0.5)
  const outside = reach > 0.921 && seed % 5 !== 1
  const v = outside ? reach : 0.487,
    z = t + v
  const base = meter(x, v),
    left = meter(x - 0.5 * length, v),
    right = meter(x + 0.5 * length, v)
  const h = max(base, left, right) + 0.419
  const detail = b.group % 3 === 0 ? c.plinth : b.group % 3 === 1 ? 0x9b6347 : lead
  if (!fine) {
    const foot = min(base, left, right) - 0.094
    B.box(x, 0.5 * (foot + h), z, length, h - foot, 0.439, detail, 61)
    B.box(x, h, z, length + 0.054, 0.056, 0.477, c.trim, 14)
    B.block(x, 0.5 * (foot + h) + 0.133, z, length, h - foot + 0.267, 0.453)
    B.box(x, h + 0.037, z, length - 0.063, 0.038, 0.342, 0x392f27, 63)
  }
  if (fine) {
    const count = round(length / 0.432)
    for (let k = 0; k < count; k++) {
      const u = x + length * ((k + 0.5) / count - 0.5)
      const f = (seed + 23 * k) % 29
      const size = 0.377 + 0.047 * (f % 7)
      spray(B, u, h + 0.068, z + 0.079 * sin(f), size, seed + 17 * k, f % 5 === 0, flower[f % 6], 0.443)
    }
  }
}
export function yard(B, b, c, fine) {
  const { s, w, seed, dir } = b
  const t = b.d * 0.5
  B.origin(b.x, b.y, b.z, s === 1 ? PI : 0)
  const meter = (u, f) => ground(b.x - s * u, b.z - s * (t + f)) - b.y
  stoop(B, b, c, t, fine, meter)
  utility(B, b, c, t, fine, meter)
  rack(B, b, c, t, fine, meter)
  const bins = seed % 7,
    offset = -dir * (w * 0.5 - 0.904)
  if (bins < 2) {
    for (let k = 0; k <= bins; k++) {
      const u = offset + dir * k * 0.711,
        f = 0.687 + hash(seed, k, 901) * 0.175
      can(B, u, meter(u, f), t + f, seed + k * 13, fine)
    }
  } else if (bins < 6) border(B, b, c, t, fine, meter)
  if (fine) {
    // Wind-blown leaves collect against the wall and on the grass
    // margin. They are seated on the slope under the matching lamp.
    let hue = (seed >>> 1) % 7
    for (let k = 0; k < 14; k++) {
      const u = w * (hash(seed, k, 86) - 0.5),
        v = 0.11 + hash(seed, k, 105) ** 2 * (b.court - 1.4)
      const y = meter(u, v) + 0.024
      const a = hash(seed, k, 41) * 6.283
      const r = 0.036 + 0.072 * hash(seed, k, 345)
      const at = (a1, d, h) => [u + d * cos(a1), y + h, t + v + d * sin(a1)]
      B.quad(
        at(a, r, 0.0),
        at(a + 1.16, r * 0.623, 0.013),
        at(a + PI, r, 0.0),
        at(a - 1.17, r * 0.582, 0.017),
        litter[(k + hue) % 7],
        564,
        0.112,
        0.078,
        0.852,
      )
    }
  }
}
