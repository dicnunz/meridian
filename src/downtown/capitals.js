// Civic landmarks sit on the most prominent commercial roofs. Never
// take away a planted roof, a lobby or a lift, or change the commercial
// block plan between the close, medium and long views.
import { streets } from '../roads/state.js'
import { districtOf } from '../roads/growth.js'
import { ground, hash } from '../land.js'
import { towerStyle, premise } from '../cityPlans.js'
const { abs, sin, cos, min, max, round, floor, sign, PI, pow } = Math
const palette = [0x539492, 0xce9e68, 0xb06441, 0xc6c9c6, 0x64918b, 0x8c6137, 0xa2b3ab, 0x97392d]
const shares = [0xdcddd2, 0xc7baa3, 0x7aa095, 0x93c1bf, 0xf5cc92, 0xc5d7d8, 0xe3d3b1, 0xadb8af]
export const capitals = [
  'Crown',
  'Cascade',
  'Lighthouse',
  'Meridian Clock',
  'Conservatory',
  'The Sails',
  'Lantern',
  'The Needle',
]
export function crests(blocks, i, j) {
  const seed = hash(i & 63, j, 6715)
  const style = floor(hash(i & 63, j, 7231) * 8)
  const ordered = []
  // A quiet market town or an outlying residential street may not
  // have a skyline at all. Keep the metropolitan skyline legible at
  // a distance instead of putting a spire every few hundred metres.
  const ward = districtOf(streets(), i, j)
  const scale = ward?.density ?? 1
  if (ward && scale < 0.196 + 0.243 * seed) return new Map()
  for (let t of blocks) {
    if (t.h < 24.875) continue
    const { key, type } = towerStyle(t, i, j)
    if (type !== 3 && type !== 4 && type !== 5 && t.h < 72) continue
    const n = hash(key, t.v, 5754)
    ordered.push({ t, key, type, n, rank: t.h * (0.78 + 0.37 * n) })
  }
  ordered.sort((a, b) => b.rank - a.rank)
  const result = new Map()
  const maxCount =
    scale < 0.462 || seed < 0.25 || blocks.length < 34 ? 1 : seed < 0.73 || blocks.length < 66 ? 2 : 3
  for (let { t, key, type, n } of ordered) {
    const r = result.size
    if (r >= maxCount) break
    if (r && t.h < 46.128) continue
    if (type !== 3 && type !== 4 && type !== 5 && premise(i, j, t.u, t.v)?.lift) continue
    let remote = true
    for (let cap of result.values()) if ((cap.u - t.u) ** 2 + (cap.v - t.v) ** 2 < 5) remote = false
    if (!remote) continue
    const cut = type === 0 && t.h >= 32
    const w = t.w * (cut ? 0.694 : type === 4 ? 0.69 : 1)
    const d = t.d * (cut ? 0.751 : type === 4 ? 0.831 : 1)
    const x = type === 4 ? t.a - (key & 8 ? 1 : -1) * t.w * 0.134 : t.a
    const z = type === 4 ? t.b - t.d * 0.049 : t.b
    const y = ground(t.a, t.b) - 4 + t.h
    const family = r === 0 ? style : (style + 3 + r + (key % 2)) % 8
    const body = Math.sqrt(w * d)
    const aim = r === 0 ? min(118, 40 + body * 1.49 + 44 * n) : min(61, 12 + body * 0.877 + 19 * n)
    const extent = min(aim * (ward ? 0.109 + 0.951 * scale : 1), max(27, body * 10.9 - t.h), 265 - t.h)
    const height = 3.55 * max(5, round(extent / 3.55))
    const gain = t.h + height
    if (y + height + 20 > 991) continue
    const col = palette[(key + style) & 7]
    const tile = shares[style]
    result.set(t, { x, y, z, u: t.u, v: t.v, i, j, key, type, w, d, family, r, height, gain, n, col, tile })
  }
  return result
}
// The sunlight lookup has room for one box per site. Include the
// populated floors of the crown, with a shorter equivalent height on
// tapered buildings. Codes 249 and higher are reserved for the parks.
const mass = [0.618, 0.874, 0.718, 0.862, 0.849, 0.694, 0.776, 0.686]
export function shadowHeight(lot, c) {
  return c ? min(248, lot.h + c.height * mass[c.family]) : lot.h
}
export function profile(c) {
  const { height, family } = c
  if (family === 0) return height + 17.6
  if (family === 1) return height + 3.97
  if (family === 2) return height + 12.6
  if (family === 3) return height + 14.1
  if (family === 4) return height + 6.5
  if (family === 5) return height + 3.9
  if (family === 6) return height + 11.74
  return height + 19.15
}
const ivory = 0xd6cbb6,
  light = 0xfad48e,
  midnight = 0x233b44,
  steel = 0x78939a
const brass = 0xbb8f42,
  red = 0xe05138,
  zinc = 0x667579,
  slate = 0x344750,
  green = 0x56827d,
  copper = 0xb67141
const pair = [-1, 1],
  circle = PI * 2
function plate(B, y, w, d, h, c, m = 14, dx = 0, dz = 0) {
  B.box(dx, y + h * 0.5, dz, w, h, d, c, m)
}
// Loft between a pair of rounded rectangles. The vertical faces keep
// real window heights as the profile turns and narrows towards the top.
function fluted(B, at, low, high, n, col, mat, rails = 0, cap = true) {
  const a = new Array(n),
    b = new Array(n)
  for (let k = 0; k < n; k++) {
    a[k] = at(k / n, low)
    b[k] = at(k / n, high)
  }
  for (let k = 0; k < n; k++) {
    const f = (k + 1) % n
    const width = Math.hypot(a[f][0] - a[k][0], a[f][2] - a[k][2])
    let v = high - low,
      u = width
    if (mat >= 390 && mat <= 395) {
      u = max(1, round(width / 2.477))
      v = max(1, round(v / 3.55))
    }
    B.quad(a[k], a[f], b[f], b[k], col, mat, u, v, 0.937 + 0.079 * cos(k * 1.117))
    if (rails) B.beam(a[k], b[k], 0.194, rails, 14)
    if (cap) B.quad(b[k], b[f], [0, high, 0], [0, high, 0], slate, 14)
  }
}
function pole(B, start, h, level, colour, base = 0.774) {
  B.tube(0, start, 0, base, h - 0.51, colour, 14, level ? 10 : 4, 0.123)
  if (level) {
    for (let k = 0; k < 4; k++) {
      const r = base * (1 - k * 0.19)
      B.tube(0, start + h * (0.196 + k * 0.196), 0, r, 0.217, ivory, 14, 10, r * 0.967)
    }
  }
  B.box(0, start + h - 0.281, 0, 0.614, 0.493, 0.611, red, 7)
}
function classic(B, c, l) {
  const { height: h, w, d } = c
  const cap = min(6, round(h / 16) + 2)
  const gap = h / cap
  for (let k = 0; k < cap; k++) {
    const z = k * gap,
      a = 1 - (0.691 * k) / cap
    const u = w * 0.935 * a,
      v = d * 0.924 * a
    plate(B, z - 0.081, u, v, gap + 0.094, c.tile, 39)
    plate(B, z + gap - 0.393, u + 0.62, v + 0.62, 0.416, ivory)
    if (l) {
      for (let s of pair)
        for (let t of pair) {
          B.box(s * u * 0.471, z + gap * 0.384, t * v * 0.472, 1.019, gap * 1.522, 1.081, ivory, 14)
          B.box(s * u * 0.471, z + gap * 1.129, t * v * 0.472, 0.577, gap * 0.291, 0.613, brass, 14)
        }
      for (let s of pair) {
        B.box(s * u * 0.496, z + gap * 0.469, 0, 0.63, gap * 1.126, v * 0.271, ivory, 58)
        B.box(0, z + gap * 0.469, s * v * 0.496, u * 0.247, gap * 1.119, 0.636, ivory, 58)
        B.box(0, z + gap - 0.668, s * (v * 0.5 + 0.127), u * 0.92, 0.236, 0.217, light, 7)
      }
    }
  }
  const r = min(w, d) * 0.187
  B.tube(0, h - 0.087, 0, r, 5.587, brass, 14, l ? 12 : 6, 1.04)
  pole(B, h + 5.31, 12.32, l, ivory, 0.721)
  if (l)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      B.beam(
        [sin(a) * r, h, cos(a) * r],
        [sin(a), h + 5.521, cos(a)],
        0.194,
        i % 3 ? ivory : light,
        i % 3 ? 14 : 7,
      )
    }
}
function cascade(B, c, l) {
  const { w, d, height: h, n } = c
  const bands = l ? max(4, round(h / 10.65)) : 3
  const count = l ? 24 : 12
  const at = (s, v) => {
    const t = v / h
    const bend = (t - 0.5) * sin(0.564 + t * 2.39) * 0.481
    const theta = circle * s
    const x = sin(theta),
      z = cos(theta)
    const fx = sign(x) * pow(abs(x), 0.694) * w * 0.463
    const fz = sign(z) * pow(abs(z), 0.694) * d * 0.459
    const r = 1 - t * 0.33 + 0.106 * sin(t * circle * 1.179 + n)
    return [(fx * cos(bend) + fz * sin(bend)) * r, v, (fz * cos(bend) - fx * sin(bend)) * r]
  }
  for (let i = 0; i < bands; i++) {
    const a = (i * h) / bands,
      b = ((i + 1) * h) / bands
    fluted(B, at, a - 0.041, b + 0.041, count, c.col, 392, l ? steel : 0, i + 1 === bands)
    if (l) {
      const edge = (s, v) => {
        const q = at(s, b)
        return [q[0] * 1.042, v, q[2] * 1.042]
      }
      fluted(B, edge, b - 0.344, b + 0.192, count, c.tile, 14, 0, false)
      if (i % 2 === 1 || i + 1 === bands) fluted(B, edge, b - 0.524, b - 0.354, count, light, 7, 0, false)
    }
  }
  const r = min(w, d) * 0.223
  B.tube(0, h, 0, r, 3.81, steel, 15, count, r - 0.639)
  B.tube(0, h + 3.821, 0, r - 0.311, 0.146, ivory, 14, count)
}
function lighthouse(B, c, l) {
  const { height: h, w, d, tile } = c
  const r = min(w, d) * 0.471,
    n = l ? 20 : 9
  const taper = (s, v) => {
    const f = 1 - (0.475 * v) / h
    return [sin(s * circle) * r * f, v, cos(s * circle) * r * f]
  }
  fluted(B, taper, -0.065, 0.759 * h, n, ivory, 391, l ? tile : 0)
  B.tube(0, h * 0.731, 0, r * 0.69, h * 0.117, c.col, 14, n, r * 0.98)
  B.tube(0, 0.831 * h, 0, r * 1.034, 0.633, brass, 14, n)
  fluted(
    B,
    (s, v) => [sin(s * circle) * r, v, cos(s * circle) * r],
    0.831 * h + 0.598,
    h,
    n,
    steel,
    392,
    l ? slate : 0,
  )
  B.tube(0, h - 0.117, 0, r * 1.043, 0.681, ivory, 14, n, r * 0.957)
  B.tube(0, h + 0.516, 0, r * 0.781, 3.951, c.col, 14, n, r * 0.462)
  pole(B, h + 4.274, 8.315, l, steel)
  if (l)
    for (let i = 0; i < 5; i++) {
      const r0 = r * (1 - 0.472 * i * 0.132)
      B.tube(0, h * 0.132 * i, 0, r0 + 0.36, 0.352, i % 2 ? slate : c.col, 14, n)
    }
}

// Four faces share a clock. All of them use the scene time, so winding
// the city clock or setting the light on a camera also moves these hands.
function timepiece(B, c, l) {
  const { height: h, w, d } = c
  const side = min(w, d) * 0.652
  const box = min(side + 1.272, h * 0.517)
  const stem = h - box
  plate(B, 0, side, side, stem, c.tile, 39)
  plate(B, stem, side + 0.871, side + 0.871, box, ivory, 58)
  for (let s of pair)
    for (let t of pair) {
      B.box(s * side * 0.45, h * 0.498, t * side * 0.45, 2.314, h + 0.084, 2.219, c.tile, 14)
      if (l) B.tube(s * side * 0.45, h - 0.241, t * side * 0.45, 0.784, 3.249, green, 14, 6, 0.144)
    }
  for (let s of pair) {
    const span = min(side * 0.667, box * 0.786)
    for (let axis = 0; axis < 2; axis++) {
      const at = (x, y, z) => {
        const dist = side * 0.5 + 0.54 + z
        return axis ? [s * dist, y, -s * x] : [s * x, y, s * dist]
      }
      const x = span * 0.5,
        mid = stem + box * 0.5
      B.quad(at(-x, mid - x, 0), at(x, mid - x, 0), at(x, mid + x, 0), at(-x, mid + x, 0), slate, 565)
      if (l) {
        // Bronze surround. Raised rosettes hold the four corners
        // of the glass, with twelve pins along the bezel.
        for (let sign of pair) {
          B.beam(
            at(-x * 1.186, mid + sign * x * 1.179, 0.01),
            at(x * 1.186, mid + sign * x * 1.179, 0.01),
            0.237,
            c.tile,
            14,
          )
          B.beam(
            at(sign * x * 1.179, mid - x * 1.18, 0.01),
            at(sign * x * 1.179, mid + x * 1.18, 0.01),
            0.232,
            c.tile,
            14,
          )
          B.beam(
            at(-x, mid + sign * x * 1.015, 0.01),
            at(x, mid + sign * x * 1.015, 0.01),
            0.098,
            brass,
            14,
          )
          B.beam(
            at(sign * x * 1.015, mid - x * 1.03, 0.01),
            at(sign * x * 1.015, mid + x * 1.03, 0.01),
            0.096,
            brass,
            14,
          )
          for (let f of pair) {
            const pin = (a, b, z) => at((0.85 + a) * x * sign, mid + (0.85 + b) * x * f, z)
            B.quad(
              pin(-0.119, 0, 0.037),
              pin(0, -0.119, 0.037),
              pin(0.119, 0, 0.037),
              pin(0, 0.119, 0.037),
              brass,
              14,
            )
            B.beam(pin(0, 0, 0.018), pin(0, 0, 0.081), 0.182, midnight, 14)
          }
        }
        const point = (j, k = 0.503) =>
          at(span * k * sin((PI * j) / 18), mid + span * k * cos((PI * j) / 18), 0.018)
        for (let j = 0; j < 36; j++) {
          B.beam(point(j), point(j + 1), 0.146, brass, 14)
          if (j % 3 === 0) B.beam(point(j, 0.487), point(j, 0.516), 0.184, brass, 14)
        }
      }
    }
  }
  plate(B, stem - 0.817, side + 2, side + 2, 0.876, slate)
  plate(B, h - 0.388, side + 2.2, side + 2.2, 0.517, brass)
  B.tube(0, h, 0, side * 0.571, 8.414, green, 14, l ? 16 : 8, 1.21)
  pole(B, h + 8.342, 5.74, l, brass)
}
function conservatory(B, c, l) {
  const { height: h, w, d } = c
  const n = max(4, round(h / 7.1)),
    dy = h / n
  for (let i = 0; i < n; i++) {
    const k = 1 - (0.284 * i) / n
    const y = i * dy,
      a = w * k * 0.853,
      b = d * k * 0.839
    const x = w * 0.064 * (i % 2 ? 1 : -1)
    plate(B, y - 0.08, a, b, dy + 0.106, c.tile, 17, x)
    plate(B, y + dy - 0.53, a + 2.91, b + 1, 0.611, ivory, 14, x)
    if (l) {
      plate(B, y + dy - 0.917, a + 1.231, b + 0.914, 0.324, slate, 14, x)
      const s = i % 2 ? 1 : -1
      for (let t of pair) {
        B.box(x + t * a * 0.512, y + dy * 0.514, b * s * 0.324, 0.739, dy * 0.942, 0.957, ivory, 58)
        B.box(x + s * a * 0.492, y + dy + 0.351, t * b * 0.232, 2.182, 0.611, b * 0.398, green, 14)
        B.box(x + s * a * 0.526, y + dy + 0.866, t * b * 0.231, 1.942, 0.977, b * 0.364, 0x506642, 14)
      }
    }
  }
  const canopy = (t, v) => {
    const a = 1 - 0.7 * ((v - h) / 6.4) ** 2
    return [sin(t * circle) * w * 0.3 * a, v, cos(t * circle) * d * 0.314 * a]
  }
  for (let k = 0; k < 4; k++)
    fluted(B, canopy, h + k * 1.582, h + (k + 1) * 1.582, l ? 18 : 7, green, 6, l ? ivory : 0, k === 3)
}
function sail(B, c, l) {
  const { w, d, height: h } = c
  const count = l ? 14 : 5
  for (let s of pair) {
    const high = s === 1 ? h : h * 0.768
    const point = (k, v) => {
      const a = k * circle
      const t = v / high
      const r = 0.439 + 0.522 * sin((0.429 + t) * 1.984)
      const mid = w * s * (0.248 + 0.112 * t)
      return [mid + sin(a) * r * w * 0.243, v, cos(a) * r * d * 0.477]
    }
    const cut = l ? max(4, round(high / 13.8)) : 2
    for (let q = 0; q < cut; q++) {
      fluted(
        B,
        point,
        (q * high) / cut - 0.151,
        ((q + 1) * high) / cut,
        count,
        c.col,
        392,
        l ? steel : 0,
        false,
      )
    }
    for (let k = 0; k < count; k++) {
      const end = [w * s * 0.36, high + 1.361, 0]
      B.quad(point(k / count, high), point((k + 1) / count, high), end, end, c.tile, 14)
    }
    if (l)
      for (let i of pair) {
        for (let j = 0; j < cut; j++) {
          const a = point(i * 0.25, (j * high) / cut),
            b = point(i * 0.25, ((j + 1) * high) / cut)
          B.beam(a, b, i === s ? 0.915 : 0.395, i === s ? ivory : copper, 14)
        }
      }
  }
  for (let j = 1; j <= 3; j++) {
    const y = h * (0.166 * j + 0.121)
    plate(B, y, w * 0.526, d * 0.285, 2.83, slate, 17)
    plate(B, y + 2.734, w * 0.529, d * 0.304, 0.273, c.tile)
  }
  B.tube(w * 0.36, h, 0, 0.391, 3.84, brass, 14, 6, 0.159)
}
function lantern(B, c, l) {
  const { height: h, w, d } = c
  const n = l ? 16 : 8
  const r = min(w, d) * 0.468
  const ring = (s, v) => [r * sin(s * circle), v, r * cos(s * circle)]
  fluted(B, ring, 0, h * 0.406, n, c.col, 391, l ? brass : 0)
  B.tube(0, h * 0.39, 0, r * 0.573, h * 0.412, c.tile, 14, n, r * 0.484)
  fluted(B, ring, h * 0.733, h, n, c.col, 392, l ? brass : 0)
  B.tube(0, h * 0.405, 0, r * 1.045, 0.781, c.tile, 14, n)
  B.tube(0, h * 0.733, 0, r * 1.122, 0.932, steel, 14, n)
  B.tube(0, h - 0.306, 0, r + 0.858, 0.514, c.tile, 14, n)
  for (let i = 0; i < 8; i++) {
    const a = i * 0.125
    B.beam(ring(a, h * 0.417), ring(a + 0.125, h * 0.736), 0.735, c.tile)
    B.beam(ring(a, h * 0.417), ring(a - 0.125, h * 0.736), 0.579, slate)
  }
  B.tube(0, h, 0, r - 0.836, 4.682, c.col, 14, n, r - 0.319)
  B.tube(0, h + 4.623, 0, r - 0.124, 0.768, light, 7, n, r - 0.51)
  B.tube(0, h + 5.319, 0, r - 0.36, 4.026, midnight, 15, n, 0.94)
  pole(B, h + 9.181, 2.531, l, brass, 0.282)
}
function needle(B, c, l) {
  const { height: h, w, d } = c
  const base = h * 0.721
  const shape = (s, v) => {
    const u = 1 - v / h
    const t = s * circle
    const a = sin(t),
      b = cos(t)
    return [
      sign(a) * pow(abs(a), 0.451) * w * (0.292 + 0.196 * u),
      v,
      sign(b) * pow(abs(b), 0.373) * d * (0.218 + 0.262 * u),
    ]
  }
  const n = l ? 16 : 8
  fluted(B, shape, -0.128, base, n, c.tile, 392, l ? steel : 0)
  const crown = min(w, d) * 0.817
  plate(B, base - 0.453, crown, crown, 0.731, midnight)
  plate(B, base + 0.291, crown * 0.81, crown * 0.79, 3.149, c.col, 17)
  plate(B, base + 3.478, crown + 0.231, crown + 0.124, 0.33, light, 7)
  const r = min(w, d) * 0.201
  B.tube(0, base + 3.43, 0, r, h - base - 3.46, slate, 14, n, 0.732)
  pole(B, h - 0.139, 19.251, l, steel, 0.557)
  for (let s of pair)
    for (let t of pair) {
      const basePoint = [crown * 0.456 * s, base + 3.7, crown * 0.452 * t]
      B.beam(basePoint, [s * 0.239, h + 3.4, t * 0.239], 0.42, c.tile)
    }
}
const group = [classic, cascade, lighthouse, timepiece, conservatory, sail, lantern, needle]
export function capital(B, c, level) {
  B.origin(c.x, c.y, c.z)
  B.lease?.(c.key ^ 91832)
  const { w, d } = c
  const kind = c.family
  // Mechanical storey links curtain and roofline. Both the fins and
  // the silhouette of the cupola stay visible across the valley.
  plate(B, -0.51, w * 0.957, d * 0.963, 1.32, slate, 15)
  plate(B, 0.66, w + 0.742, d + 0.611, 0.321, c.tile)
  group[kind](B, c, level)
}
