// The glazed street windows have real depth. Cases, labels, frames
// and small goods all sit in front of the parallax interior. Group
// merchandise by trade so a stationer never shows a row of dresses.
import { arrange } from '../downtown/display/stock.js'
import { departments } from '../downtown/licenses.js'
import { rng } from '../land.js'
import { pigments, doorway, place, tar, tan, zinc } from './shell.js'
import { panel, garden } from './doors.js'
import { shopping } from './trade.js'
const { abs, min, max, round, ceil, floor, sin, cos, PI } = Math
const muted = [
  0x7e2d29, 0x39484b, 0x3a6055, 0xc48b3f, 0x224252, 0x5e7046, 0x64334b, 0xa86a41, 0x2c4854, 0xd4b278,
]
const elm = 0x825336,
  oak = 0xad7d53,
  brass = 0xbc965d,
  black = 0x1b2426,
  flax = 0xbf9f73,
  ivory = 0xe9e0c8
const turn = [-1, 1]
export function subject(line) {
  const title = shopping[line - 400].toLowerCase()
  if (
    /book|read|photo|patt|pape|press|print|news|daily|chronicle|post|stationery|almanac|study|library/.test(
      title,
    )
  )
    return 'print'
  if (
    /cafe|coffee|grain|bread|bake|goods|fish|sundial|pie|groc|del[i]|rye|house|kitchen|tea|salt|dairy|market|peach|suns|grain|copper|sunroom|orchard|table/.test(
      title,
    )
  )
    return 'pantry'
  if (/record|music|spindle/.test(title)) return 'album'
  if (/optic|lens|light|mirror|clock|time|glass|iris|moon|hour|radio|electric/.test(title)) return 'music'
  if (/cloth|tail|mercer|silk|wash|laundry|thimble|reed|oak|jade|leather|flax|kin|violet/.test(title))
    return 'silk'
  if (/flor|botan|flower|larkspur|juniper|grow|farm|grove/.test(title)) return 'florist'
  return 'poster'
}
function shelf(B, x, y, z, w, c, lip = brass) {
  B.box(x, y, z, w, 0.062, 0.419, c, 51)
  B.box(x, y - 0.021, z + 0.202, w, 0.048, 0.039, lip, 14)
  for (let s of turn) {
    const r = x + w * 0.394 * s
    B.box(r, y - 0.093, z - 0.157, 0.058, 0.147, 0.075, zinc, 14)
    B.box(r, y - 0.021, z - 0.263, 0.057, 0.064, 0.324, brass, 14)
  }
}
function folio(B, r, x, y, z, w, col) {
  const n = round(w * 8.91)
  const pitch = w / n
  B.box(x, y + 0.176, z - 0.038, w, 0.311, 0.107, col, 51)
  for (let j = 0; j < n; j++) {
    const h = 0.208 + 0.171 * r(),
      cx = x + (j + 0.5 - 0.5 * n) * pitch
    const u = z + r() * 0.024
    const k = 320 + floor(r() * 64)
    B.box(cx, y + h * 0.5, u, pitch - 0.011, h, 0.119, muted[k % 10], 14)
    panel(B, cx, y + h * 0.5, u + 0.064, pitch - 0.018, h * 0.958, col, k)
  }
}
function labels(type, id) {
  const k = id % 16
  return (
    600 +
    k +
    (type === 'music' || type === 'album'
      ? 32
      : type === 'florist'
        ? 80
        : type === 'print'
          ? 96
          : type === 'silk'
            ? 64
            : type === 'pantry'
              ? 16
              : 0)
  )
}
function frame(B, x, y, z, w, h, type, col) {
  B.box(x, y, z, w + 0.092, h + 0.092, 0.076, col, 51)
  B.box(x, y, z + 0.033, w + 0.037, h + 0.037, 0.036, ivory, 13)
  panel(B, x, y, z + 0.059, w, h, ivory, type)
}
function records(B, r, x, y, z, w, col) {
  const id = floor(r() * 32)
  shelf(B, x, y, z, w, elm)
  const n = w > 1.42 ? 4 : 3
  const size = min(0.338, (w * 0.913) / n)
  for (let k = 0; k < n; k++) {
    const u = x + size * (k + 0.5 - n * 0.5)
    B.box(u, y + size * 0.5 + 0.048, z, size - 0.022, size, 0.071, black, 14)
    panel(
      B,
      u,
      y + size * 0.5 + 0.048,
      z + 0.046,
      size - 0.032,
      size - 0.019,
      col,
      712 + ((id + 3 * k) & 31),
    )
  }
  if (r() > 0.53) {
    frame(B, x + w * 0.104, y + 0.956, z - 0.131, 0.904, 0.904, 712 + id, col)
  } else {
    cone(B, x - 0.13 * w, y + 0.894, z - 0.161, w * 0.29, col, 0.962)
    disk(B, x - 0.13 * w, y + 0.894, z - 0.115, 0.136, col)
    disk(B, x - 0.13 * w, y + 0.894, z - 0.102, 0.027, ivory)
    frame(B, x + w * 0.237, y + 0.997, z - 0.044, 0.427, 0.869, 632 + (id % 16), brass)
  }
}
function disk(B, x, y, z, r, tone) {
  for (let j = 0; j < 20; j++) {
    const a = PI * j * 0.1,
      d = a + 0.315
    const p = [x, y, z]
    B.quad(p, [x + r * cos(a), y + r * sin(a), z], [x + r * cos(d), y + r * sin(d), z], p, tone, 14)
  }
}
function newsstand(B, r, x, y, z, w, col) {
  shelf(B, x, y, z, w, elm)
  const display = w * 0.439
  folio(B, r, x - display * 0.52, y + 0.044, z + 0.119, display, col)
  frame(B, x + w * 0.214, y + 0.328, z + 0.142, 0.381, 0.513, r() < 0.54 ? 302 : 303, tar)
  if (r() < 0.44) {
    shelf(B, x, y + 0.798, z, w * 0.833, tan)
    folio(B, r, x, y + 0.831, z + 0.066, w * 0.731, elm)
  } else frame(B, x - w * 0.129, y + 0.935, z - 0.318, w * 0.493, 0.69, 301, col)
}
function dairyman(B, r, x, y, z, w, col) {
  const seed = floor(r() * 12)
  const rows = r() < 0.33 ? 3 : 2
  for (let j = 0; j < rows; j++) {
    const base = y + j * 0.487
    const grain = j === 0 ? oak : elm
    shelf(B, x, base, z, w * 0.96, grain)
    const count = 4 + floor(r() * 3)
    const label = 304 + ((seed + 3 * j) % 12)
    const width = min(0.217, (w * 0.843) / count)
    for (let k = 0; k < count; k++) {
      const size = width - 0.014
      const h = size * (1.17 + 0.323 * r())
      const u = x + width * (k + 0.5 - 0.5 * count)
      const v = z + 0.013 + r() * 0.041
      const body = muted[(label + 1) % 10]
      B.box(u, base + 0.028 + h * 0.49, v, size - 0.006, h, size * 0.803, body, 14)
      B.box(u, base + 0.023 + h, v, size + 0.008, 0.044, size * 0.869, brass, 14)
      panel(
        B,
        u,
        base + 0.028 + h * 0.486,
        v + size * 0.422,
        size - 0.017,
        min(h - 0.023, 0.19),
        ivory,
        label,
      )
    }
  }
  for (let s of turn) {
    const u = x + s * w * 0.393
    B.box(u, y + 0.63, z - 0.193, 0.054, 1.361, 0.082, oak, 52)
  }
  if (rows === 2 && r() < 0.54) frame(B, x, y + 1.29, z - 0.139, 0.492, 0.313, 301, brass)
}
function cone(B, x, y, z, r, col, scale = 0.91) {
  const N = r > 0.26 ? 32 : 16
  for (let j = 0; j < N; j++) {
    const a = (j * 2 * PI) / N,
      d = ((j + 1) * 2 * PI) / N
    const u = x + r * sin(a),
      v = y + r * cos(a),
      w = x + r * sin(d),
      t = y + r * cos(d)
    const c = Math.abs(sin(a))
    B.quad(
      [u, v, z],
      [w, t, z],
      [x + (w - x) * scale, y + (t - y) * scale, z + 0.037],
      [x + (u - x) * scale, y + (v - y) * scale, z + 0.037],
      col,
      14,
      r,
      r,
      0.61 + 0.59 * c,
    )
    B.quad(
      [x + (u - x) * scale, y + (v - y) * scale, z + 0.037],
      [x + (w - x) * scale, y + (t - y) * scale, z + 0.037],
      [x, y, z + 0.021],
      [x, y, z + 0.021],
      black,
      13,
      r,
      r,
      0.74 + 0.81 * c,
    )
  }
}
function radios(B, r, x, y, z, w, col) {
  shelf(B, x, y, z, w, tar)
  const width = w * 0.82
  const pitch = width * 0.268
  B.box(x, y + 0.286, z, width, 0.489, 0.319, elm, 51)
  B.box(x, y + 0.295, z + 0.16, width - 0.052, 0.39, 0.049, 0x373734, 54)
  for (let s of turn) {
    cone(B, x + pitch * 1.093 * s, y + 0.298, z + 0.195, 0.162, brass)
    B.box(x + pitch * 1.093 * s, y + 0.298, z + 0.231, 0.065, 0.065, 0.044, brass, 14)
  }
  B.box(x, y + 0.377, z + 0.184, 0.297, 0.097, 0.039, col, 14)
  B.box(x, y + 0.381, z + 0.207, 0.267, 0.073, 0.014, 0xffc462, 68)
  for (let i = -1; i < 2; i++) B.box(x + i * 0.103, y + 0.195, z + 0.212, 0.066, 0.052, 0.037, zinc, 14)
  B.beam([x - 0.088, y + 0.526, z - 0.103], [x + 0.326, y + 1.247, z], 0.023, zinc, 14)
  B.beam([x + 0.06, y + 0.526, z - 0.103], [x - 0.211, y + 1.32, z], 0.021, tar, 14)
  if (r() > 0.617) frame(B, x + w * 0.21, y + 1.016, z - 0.227, w * 0.326, 0.617, 302, col)
}
function drapery(B, r, x, y, z, w, col) {
  shelf(B, x, y, z, w, elm)
  const tone = muted[floor(r() * 10)]
  const pattern = 316 + floor(r() * 4)
  for (let j = 0; j < 4; j++) {
    B.box(
      x + w * 0.239,
      y + 0.085 + j * 0.138,
      z + 0.021,
      w * 0.342,
      0.123,
      0.387,
      muted[floor(r() * 10)],
      316 + ((j + pattern) % 4),
    )
  }
  const u = x - 0.167 * w
  B.tube(u, y + 0.031, z, 0.19, 0.073, brass, 14, 8, 0.163)
  B.box(u, y + 0.446, z, 0.039, 0.863, 0.069, brass, 14)
  // A fitted bodice with a curved waist, over a turned oak stand.
  const rings = [
    [0.355, 0.29],
    [0.58, 0.238],
    [0.802, 0.196],
    [0.914, 0.202],
    [1.148, 0.274],
    [1.316, 0.28],
    [1.42, 0.099],
  ]
  for (let j = 0; j < 9; j++) {
    const shape = (f, t) => {
      const [b, a] = rings[t],
        phase = (f * 2 * PI) / 9
      return [u + a * cos(phase), y + b, z + a * 0.614 * sin(phase)]
    }
    for (let t = 1; t < rings.length; t++) {
      B.quad(
        shape(j, t - 1),
        shape(j, t),
        shape(j + 1, t),
        shape(j + 1, t - 1),
        tone,
        pattern,
        0.217,
        0.211,
        0.83 + 0.268 * cos(j * 0.69),
      )
    }
  }
  B.tube(u, y + 1.396, z, 0.099, 0.084, oak, 14, 7, 0.084)
  B.tube(u, y + 1.483, z, 0.061, 0.053, brass, 14, 7, 0.033)
  for (let j = 0; j < 4; j++) B.box(u, y + 0.981 + j * 0.079, z + 0.162, 0.029, 0.031, 0.031, brass, 14)
}
function wreath(B, r, x, y, z, w, col) {
  shelf(B, x, y, z, w, flax)
  for (let s of turn) {
    const size = 0.183 + 0.073 * r()
    const a = x + w * 0.213 * s
    B.tube(a, y + 0.032, z, 0.127, size * 1.757, r() > 0.42 ? 0x96472a : col, 14, 8, size)
    B.tube(a, y + size * 1.688, z, size + 0.026, 0.069, tan, 14, 8)
    garden(B, floor(r() * 88374), a, y + 0.041 + size * 1.732, z, size * 1.78, 1)
  }
  shelf(B, x, y + 0.919, z, w * 0.718, oak)
  garden(B, floor(r() * 78719), x, y + 0.98, z, w * 0.561, 0)
}
function prints(B, r, x, y, z, w, col, type = 'poster', id = 0) {
  B.box(x, y + 0.468, z - 0.114, 0.067, 1.236, 0.058, bronze, 14)
  const big = r() < 0.779
  const h = big ? 1.241 : 1.068
  const width = h * 0.539
  frame(B, x, y + 0.729, z - 0.014, width, h, labels(type, id), col)
  if (w > 1.29) {
    const x0 = x + (id % 2 ? 1 : -1) * w * 0.335
    B.box(x0, y + 0.388, z - 0.116, 0.035, 0.777, 0.079, bronze, 14)
    frame(B, x0, y + 0.688, z + 0.086, 0.287, 0.546, labels(type, id + 5), brass)
  }
  shelf(B, x, y, z, w * 0.709, elm)
  B.box(x, y + 0.141, z + 0.061, w * 0.468, 0.184, 0.137, brass, 14)
}
const bronze = 0x76603b
export const fit = {
  album: records,
  print: newsstand,
  pantry: dairyman,
  music: radios,
  silk: drapery,
  florist: wreath,
  poster: prints,
  craft: prints,
}
export function showcase(B, glazing, b, near = true) {
  const c = pigments(b)
  const type = b.tenant ? departments[b.tenant.genre] : subject(c.stripe)
  const u = doorway(b, c)
  const r = rng(b.seed + 491)
  const n = round(b.w / 2.123)
  const d = b.d * 0.5
  const pitch = b.w / n
  const tier = 0.682 + r() * 0.18
  place(B, b)
  if (glazing) place(glazing, b)
  const ink = b.seed & 2048 ? c.ink : elm
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch - b.w * 0.5
    if (abs(x - u) < 0.16) continue
    const w = pitch - 0.272
    const span = w * 0.863
    const lower = d - 0.293
    const light = b.seed & 16 ? brass : c.ink
    if (!near) {
      B.box(x, 2.521, lower, pitch, 0.133, 0.914, ink, 14)
      continue
    }
    const begin = B.profiles.length
    B.box(x, 2.433, lower + 0.041, span * 0.51, 0.061, 0.12, 0xffe29c, 68)
    for (const s of turn) B.box(x + s * span * 0.349, 1.427, lower - 0.39, 0.051, 2.014, 0.101, bronze, 14)
    for (let s of turn) {
      B.box(x + s * (pitch * 0.5 - 0.062), 1.452, lower, 0.089, 2.116, 0.863, ink, 14)
      B.box(x + s * (pitch * 0.5 - 0.068), 1.435, d + 0.113, 0.043, 2.062, 0.081, light, 14)
    }
    B.box(x, 2.397, d + 0.082, pitch - 0.044, 0.061, 0.093, light, 14)
    B.box(x, 0.476, d + 0.083, pitch - 0.077, 0.071, 0.092, light, 14)
    if (
      !b.tenant ||
      !arrange(B, x, 0.544, lower, span, 1.825, 0.688, c.ink, b.seed + 19 * i, b.tenant, i)
    ) {
      fit[type](B, r, x, tier, lower, span, c.ink, type, b.seed + i * 3)
    }
    // Preserve the original material numbers and UVs for print and
    // wood grain. A separate facet flag receives warm case lighting.
    for (let k = begin; k < B.profiles.length; k++) {
      B.profiles[k] = (243 << 16) | (B.profiles[k] & 65535)
    }
    if (glazing) {
      const a = x - pitch * 0.5 + 0.018,
        b = x + pitch * 0.5 - 0.018
      const z = d + 0.072
      glazing.quad([a, 0.441, z], [b, 0.441, z], [b, 2.484, z], [a, 2.484, z], 0xd4e8d9, 0)
    }
  }
}
