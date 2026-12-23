import { counterPlan } from '../downtown/display/plan.js'
import { parade } from '../downtown/parade.js'
import { suburbs } from './form.js'
import { lots } from './lots.js'
import { roofing } from '../roofing.js'

// Family palettes are mixed again within one block. Similar slates
// survive roof renewals, shopkeepers repaint only the lowest floor.
const marl = [
  0xa25638, 0x935640, 0x984d30, 0xb77452, 0xb58355, 0x7b4b3a, 0x974836, 0x85503d, 0xad6650, 0x9a5938,
  0x9b7256, 0xa45336,
]
const lime = [
  0xd2c9b6, 0x859681, 0xbeb8a1, 0xb7bcb5, 0x9aabae, 0xb0a38d, 0xb88c6e, 0xc3bca8, 0xb5a975, 0xb9c2b9,
  0x6c898a, 0xcabcd0,
]
const tile = [
  0x685248, 0x656462, 0x676864, 0x534c4b, 0x546069, 0x525654, 0x575454, 0x4d5252, 0x5e5a54, 0x8d533b,
  0x6c5752, 0x7a4a39,
]
const paint = [
  0x27413f, 0x5a3829, 0x384942, 0x703828, 0x424d55, 0x9d421e, 0x20464e, 0x1c4142, 0x252c3b, 0x573336,
  0x953727, 0x5e6144, 0x254856, 0x775133, 0x673840, 0x3d4a37,
]
const light = [0xe8e2cc, 0xb8b2a5, 0xa4a8a3, 0xe6d3b5, 0xdbc2a2, 0xe0dcca, 0xeee5d7, 0xc0b69c]
export const tar = 0x303537,
  zinc = 0x666b68,
  stone = 0xa9a193,
  tan = 0xa48963
const { max, min, floor, abs, hypot, round } = Math
export function pigments(b) {
  const { seed, sector, kind } = b
  const k = (seed + sector * 109) % 12
  const brick = kind === 'row' || (kind === 'shops' ? (seed & 3) > 0 : (sector ^ seed) % 7 > 4)
  const sash = kind === 'works' ? 393 : brick ? 390 : kind === 'villa' ? 394 : seed & 1 ? 391 : 395
  const roof = kind === 'works' ? (seed & 1 ? 0x6b767a : 0x857463) : tile[(k + sector) % 12]
  const wall = brick ? marl[k] : lime[k]
  const ink = paint[(seed >> 6) & 15]
  const chalk = light[(seed >> 11) & 7]
  const stripe = kind === 'works' ? 496 + (seed % 16) : 400 + ((seed + sector * 43) % 96)
  return { brick, sash, roof, wall, ink, chalk, stripe }
}
export function bayWidth(m) {
  return m === 393 ? 4.115 : m === 391 ? 3.273 : m === 394 ? 2.367 : 2.785
}
export function doorway(b, c) {
  if (b.kind === 'works') return b.w * 0.371
  const shop = b.kind === 'shops'
  const n = shop ? round(b.w / 2.123) : max(2, round(b.w / bayWidth(c.sash)))
  const middle = (b.seed % 7 === 4 || n < 4) && n % 2 === 1
  // Replacement doorway occupies the centre of an existing bay.
  const bay = middle ? (n - 1) * 0.5 : b.seed & 4 ? n - 1 - floor(n * 0.237) : floor(n * 0.237)
  return ((bay + 0.5) / n - 0.5) * b.w
}
function band(B, b, y0, y1, wall, m, n = 1, stonework = false, shop = false) {
  const x = b.w * 0.5,
    z = b.d * 0.5
  const pitch = bayWidth(m)
  const u = stonework ? b.w : max(2, round(b.w / pitch))
  const v = stonework ? b.d : max(2, round(b.d / pitch))
  const h = stonework ? y1 - y0 : n
  const lo = [-x, y0, z],
    ro = [x, y0, z],
    rt = [x, y1, z],
    lt = [-x, y1, z]
  const a = [-x, y0, -z],
    c = [x, y0, -z],
    d = [x, y1, -z],
    e = [-x, y1, -z]
  if (shop) {
    // Recess the whole frontage. The window display and its sheet
    // glass are streamed separately, in front of the lit premises.
    const a = [-x, y0, z - 0.715],
      c = [x, y0, z - 0.715],
      d = [x, y1, z - 0.715],
      e = [-x, y1, z - 0.715]
    if (b.tenant && B.profiles) B.quad(a, c, d, e, counterPlan(b.tenant), 926, b.w, y1 - y0)
    else B.quad(a, c, d, e, wall, 392, round(b.w / 2.123), h, 0.918, 2)
    B.quad(lo, ro, c, a, wall, 51, b.w, 0.715, 0.75, 2)
    B.quad(lt, e, d, rt, wall, 14, 0.715, b.w, 0.57, 2)
  } else B.quad(lo, ro, rt, lt, wall, m, u, h, 0.918, 2)
  B.quad(ro, c, d, rt, wall, m, v, h, 1.014, 2)
  B.quad(c, a, e, d, wall, m, u, h, 0.789, 2)
  B.quad(a, lo, lt, e, wall, m, v, h, 0.831, 2)
}
function section(B, x, y, z, w, d, height, l, r, tone, material) {
  const a = [x - w, y, z + d],
    b = [x + w, y, z + d],
    c = [x + w, y, z - d],
    f = [x - w, y, z - d]
  const L = [x - l, y + height, z + r],
    R = [x + l, y + height, z + r],
    U = [x + l, y + height, z - r],
    V = [x - l, y + height, z - r]
  const depth = hypot(height, d - r),
    width = hypot(height, w - l)
  B.quad(a, b, R, L, tone, material, w * 2, depth, 0.98)
  B.quad(b, c, U, R, tone, material, d * 2, width, 0.876)
  B.quad(c, f, V, U, tone, material, w * 2, depth, 0.791)
  B.quad(f, a, L, V, tone, material, d * 2, width, 1.063)
  B.quad(L, R, U, V, tone, material, l * 2, r * 2, 1.04)
}
export function rise(b) {
  if (!b.roof) return 0
  if (b.roof === 4) return 1.236
  if (b.roof === 3) return 2.441
  return min(4.23, (b.roof === 2 ? b.w : b.d) * (0.179 + 0.014 * (b.seed % 5)))
}
function crown(B, b, c, level) {
  const { h, d, w, seed, roof } = b
  const x = w * 0.5,
    z = d * 0.5
  const height = rise(b)
  const top = h + 0.038
  if (roof === 0) {
    const [colour, m] = roofing(w, d, seed, 236 + ((seed >> 5) & 1))
    B.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], colour, m, w, d)
    if (level && seed % 7 > 1) {
      const a = 1.129 + 0.121 * (seed % 5)
      const side = seed & 1 ? 1 : -1
      const fanX = x * 0.493 * side
      B.box(fanX, h + 0.645, -z * 0.419, a, 0.905, a, zinc, 9, roofing(a, a, seed, 240))
      if (level === 2 && d > 12)
        B.box(fanX, h + 0.604, -z * 0.419 + a + 0.175, a, 0.824, a, zinc, 9, roofing(a, a, seed, 240))
    }
    return
  }
  if (roof === 4) {
    // A series of shallow monitor roofs across a machine hall.
    const n = level ? 3 : 1
    for (let j = 0; j < n; j++) {
      const w = x / n
      section(B, -x + w + j * 2 * w, h, 0, w, z, height, 0.116, z * 0.988, c.roof, 9)
      if (level === 2) B.box(-x + w + j * 2 * w, h + height, 0, 0.38, 0.123, d * 0.99, tar, 14)
    }
  } else {
    const side = roof === 1 || roof === 3
    const l = side ? (roof === 1 ? x * 0.474 : x - 1.319) : 0.062
    const r = roof === 2 ? z * 0.813 : roof === 3 ? z - 1.138 : 0.081
    section(B, 0, h, 0, x + 0.239, z + 0.236, height, l, r, c.roof, 2)
    if (level) {
      if (b.kind !== 'shops' || seed % 4 === 0) {
        const flue = seed & 32 ? 0.4 : -0.5
        B.box(
          x * flue,
          h + height * 0.677,
          z * 0.242,
          0.751,
          height * 0.893 + 0.514,
          0.787,
          c.brick ? c.wall : marl[seed % 12],
          18,
        )
      }
    }
  }
}
export function place(B, b) {
  B.x = b.x
  B.y = b.y
  B.z = b.z
  B.a = b.a
  B.b = b.b
}
export function building(B, b, level) {
  const c = pigments(b)
  const { kind, h, w, d, seed } = b
  const shop = kind === 'shops',
    works = kind === 'works'
  const x = w * 0.5,
    z = d * 0.5
  place(B, b)
  B.lease?.(seed)
  B.overview?.mass(
    b.x,
    b.min,
    b.z,
    w,
    b.y + h + rise(b) * 0.67 - b.min,
    d,
    c.wall,
    c.roof,
    1,
    seed,
    b.a,
    b.b,
  )
  if (level) {
    band(B, b, b.min - b.y, 0, stone, 61, 1, true)
    if (shop) {
      band(B, b, 0, b.first, c.ink, c.sash, 1, false, true)
      if (b.floors > 1) band(B, b, b.first, h, c.wall, c.sash, b.floors - 1)
    } else band(B, b, 0, h, c.wall, c.sash, b.floors)
  } else band(B, b, b.min - b.y, h, c.wall, c.sash, b.floors)
  crown(B, b, c, level)
  if (!level) return
  if (b.roof === 0)
    B.box(
      0,
      h,
      0,
      w + 0.55,
      0.416,
      d + 0.55,
      works ? zinc : c.chalk,
      14,
      roofing(w + 0.55, d + 0.55, seed, 236 + ((seed >> 5) & 1)),
    )
  else B.box(0, h - 0.141, 0, w + 0.442, 0.316, d + 0.435, works ? zinc : c.chalk, 14)
  if (works) {
    B.box(0, 2.178, z + 0.031, w * 0.46, 4.491, 0.147, 0x505d63, 9)
    B.box(0, 4.699, z + 0.487, w * 0.598, 0.249, 1.347, 0x45555b, 9)
  } else if (shop) {
    B.box(0, 3.418, z + 0.06, w + 0.314, 0.995, 0.29, c.ink, 14)
    if (!(seed & 8)) B.box(0, 2.901, z + 0.827, w * 0.933, 0.105, 1.854, seed & 4 ? c.ink : c.chalk, 56)
  }
  const entry = doorway(b, c)
  B.box(
    entry,
    1.218,
    z + (shop ? -0.283 : 0.077),
    works ? 1.43 : shop ? 1.674 : 1.466,
    2.505,
    shop ? 1.009 : 0.289,
    c.ink,
    14,
  )
  if (!shop && !works) B.box(entry, 2.542, z + 0.535, 2.146, 0.165, 1.419, c.chalk, 14)
}
export function townBuildings(B, i, j, level) {
  const row = parade(i, j)
  if (row) for (const b of row.plots) building(B, b, level)
  const p = suburbs(i, j)
  if (!p) return
  for (let b of lots(p).plots) building(B, b, level)
}
