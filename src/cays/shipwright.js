// Frame stations run from the transom at -1 to the stem at +1.
// The same continuous sheer line seats the rubbing strake, stanchions,
// line fairleads and deck. A second set of curves rounds the bilge.
import { chalk, slate, gilt, iron, cedar, oiled, cream } from './joiner.js'
import { mooringOffset } from './moorings.js'
const { cos, sin, abs, PI, max, min } = Math
const white = 0xffffff
export const brass = 0xf3bc58,
  chrome = 0xc9d1ce,
  rope = 0xc9ae7f,
  black = 0x192529,
  teak = 0xc99560,
  navy = 0x173845
function form(m, t) {
  const s = abs(t),
    aft = t < 0
  const k = m.name
  if (k === 'wherry')
    return [
      m.b * (1 - 0.958 * s ** 1.843) * (1.0 - 0.063 * t),
      m.h * (0.856 + (aft ? 0.829 : 0.973) * s ** 2.77),
      0.112 * sin(PI * t),
    ]
  if (k === 'barge')
    return [m.b * (1 - (aft ? 0.128 : 0.797) * s ** 6.18), m.h * (1 + (aft ? 0.141 : 0.289) * s ** 5.06), 0]
  if (k === 'packet')
    return [
      m.b * (1 - (aft ? 0.352 : 0.971) * s ** (aft ? 5.3 : 5.743)),
      m.h * (1 + (aft ? 0.01 : 0.237) * s ** 5.1),
      0,
    ]
  if (k === 'ferry') return [m.b * (1 - 0.516 * s ** 5.64), m.h * (1 + 0.008 * s * s), 0]
  if (k === 'sloop')
    return [
      m.b * (1 - (aft ? 0.396 : 0.977) * s ** 2.02),
      m.h * (0.928 + (aft ? 0.149 : 0.281) * s ** 2.27),
      0,
    ]
  if (k === 'prawn')
    return [
      m.b * (1 - (aft ? 0.275 : 0.953) * s ** 3.339),
      m.h * (0.927 + (aft ? 0.165 : 0.392) * s ** 3.913),
      0,
    ]
  return [
    m.b * (1 - (aft ? 0.248 : 0.957) * s ** 2.442),
    m.h * (0.899 + (aft ? 0.051 : 0.222) * s ** 2.372),
    0,
  ]
}
export function rail(m, side, t, u = 1, y = 0) {
  const [w, h, dx] = form(m, t)
  return [dx + side * w * u, h + y, m.l * t]
}
function normal(a, b, c, d) {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    w = b[2] - a[2]
  const x = d[0] - c[0],
    y = d[1] - c[1],
    z = d[2] - c[2]
  return [v * z - w * y, w * x - u * z, u * y - v * x]
}
export function dryDock(f, m, open = false) {
  const cargo = m.name === 'packet',
    wood = m.name === 'lido',
    launch = m.name === 'wherry',
    commuter = m.name === 'ferry'
  const n = f.near ? 48 : f.detail ? 32 : f.mid ? 18 : 8
  const deck = wood
    ? 0xaa502c
    : commuter
      ? 0x9a795c
      : launch
        ? 0x301c16
        : cargo
          ? 0x66534d
          : m.name === 'barge'
            ? 0x8b4a2e
            : teak
  const cap = wood ? chrome : launch ? brass : cargo ? slate : chalk
  const cut = wood ? 0.712 : launch ? 0.818 : open ? 0.527 : 0
  const h = m.h,
    d = m.depth
  // [beam, level, length, colour, surface]
  const strips = [
    [0, -1, 0.766, 0x3d2322, 7],
    [0.491, -0.831, 0.839, 0x462c28, 7],
    [0.722, -0.548, 0.926, 0x672723, 7],
    [0.851, -0.091, 0.971, 0x8c3631, 7],
    [0.887, 0.099, 0.984, 0x9a392e, 7],
    [0.896, 0.151, 0.989, launch ? brass : chalk, 50],
    [0.958, 0.428, 0.993, white, wood ? -54 : -50],
    [0.998, 0.781, 0.997, white, wood ? -54 : -50],
    [1, 0.897, 1, white, wood ? -54 : -50],
    [1.023, 0.912, 1, cap, 1],
    [1.023, 0.961, 1, wood ? chrome : launch ? iron : slate, 7],
    [1, 1, 1, cap, 50],
    [0.921, 1, 1, wood ? brass : cap, 1],
    [0.897, 0.974, 1, oiled, 2],
  ]
  if (open) {
    strips.push(
      [0.863, 0.751, 0.997, oiled, 2],
      [0.76, 0.434, 0.991, cedar, 2],
      [0, 0.431, 0.991, deck, 54],
    )
  }
  const levels = f.detail
    ? strips.map((_, i) => i)
    : f.mid
      ? [0, 3, 4, 5, 8, 10, 12, 13, ...(open ? [15, 16] : [])]
      : [0, 3, 8, 11, 13, ...(open ? [16] : [])]
  for (const s of [-1, 1]) {
    const p = (t, j) => {
      const [w, y, percent] = strips[j]
      const [u, r, dx] = form(m, t)
      return [s * w * u + dx * (w > 0 ? 1 : 0), y < 0 ? d * y : y * r, t * m.l * percent]
    }
    function soft(t, index) {
      const j = levels[index]
      return normal(p(t - 0.00014, j), p(t + 0.00014, j), p(t, max(j - 1, 0)), p(t, min(8, j + 1)))
    }
    for (let i = 0; i < n; i++) {
      const t = (2 * i) / n - 1,
        b = (2 * (i + 1)) / n - 1
      for (let j = 1; j < levels.length; j++) {
        const a = levels[j - 1],
          k = levels[j]
        const [, v, , c, mat] = strips[k]
        f.quad(p(t, a), p(b, a), p(b, k), p(t, k), c, mat, (2 * m.l) / n, abs(v - strips[a][1]) * h)
        if (f.mid && k <= 8) f.soften(soft(t, j - 1), soft(b, j - 1), soft(b, j), soft(t, j))
        if (i === 0 || i === n - 1) {
          const q = i === 0 ? t : b,
            r = p(q, a),
            l = p(q, k)
          f.quad([0, r[1], r[2]], r, l, [0, l[1], l[2]], c, mat, abs(l[0]), abs(l[1] - r[1]))
        }
      }
      // A bow deck and a stern cover leave an open footwell.
      if (!open || t >= cut || b <= -cut) {
        const a = p(t, 13),
          g = p(b, 13)
        const b0 = [0, a[1] + 0.044, a[2]],
          b1 = [0, g[1] + 0.044, g[2]]
        f.quad(a, g, b1, b0, deck, 54, (2 * m.l) / n, abs(a[0]))
      }
    }
    if (f.mid) {
      const c = m.name === 'barge' ? gilt : launch ? 0xb79947 : chalk
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 2 - 1,
          b = ((j + 1) / n) * 2 - 1
        const point = (v, k) => {
          const [w, h, dx] = form(m, v)
          return [s * 0.975 * w + dx, h * (0.461 + k * 0.044), m.l * 0.995 * v]
        }
        if (!wood) f.quad(point(a, 0), point(b, 0), point(b, 1), point(a, 1), c, 50, (2 * m.l) / n, 0.042)
      }
    }
  }
  if (f.detail && !open) {
    const courses = cargo ? 22 : 12
    for (let i = -courses + 1; i < courses; i++) {
      const p = (t) => {
        const [u, r] = form(m, t)
        const h = abs((m.b * i) / courses)
        return [(i * m.b) / courses, r * 0.974 + 0.053 * (1 - h / u), m.l * t]
      }
      for (let j = 0; j < 16; j++) {
        const a = j * 0.125 - 1,
          b = a + 0.125
        if (min(form(m, a)[0], form(m, b)[0]) * 0.891 > abs((m.b * i) / courses))
          f.beam(p(a), p(b), cargo ? 0.048 : 0.009, cargo ? slate : oiled, 2)
      }
    }
  }
  if (!commuter && !m.free) lines(f, m)
}
export function banister(f, m, s, a, b, n, h, bright = true) {
  const size = m.name === 'packet' ? 0.097 : 0.041
  const c = bright ? chrome : chalk
  const point = (t, dh = 0) => rail(m, s, t, 0.931, dh)
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n
    f.beam(point(t, -0.09), point(t, h), size, c, 1)
    if (!i) continue
    const u = a + ((b - a) * (i - 1)) / n
    f.beam(point(u, h), point(t, h), size * 1.176, c, 1)
    if (f.detail) f.beam(point(u, h * 0.482), point(t, h * 0.482), size * 0.661, c, 1)
  }
}
export function ensign(f, x, y, z, w, h, c = white, mat = -13) {
  const n = f.detail ? 12 : f.mid ? 6 : 2
  const p = (u, v) => [
    x + w * u,
    y - h * (v + 0.205 * u * u) + 0.072 * w * sin(u * 5.9) * u,
    z + w * 0.128 * u * sin(u * 6.941),
  ]
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n
    f.quad(p(a, 1), p(b, 1), p(b, 0), p(a, 0), c, mat, b - a, 1)
    for (let j = 0; j < 4; j++) f.st[f.st.length - 8 + j * 2] += a
  }
}
export function buoy(f, x, y, z, r, h, c) {
  const n = f.detail ? 12 : 6
  f.turned(
    x,
    y,
    z,
    [
      [0, 0.299 * r],
      [h * 0.132, 0.827 * r, slate, 7],
      [h * 0.33, r, c, 50],
      [h * 0.686, r, c, 50],
      [h * 0.872, 0.789 * r, c, 50],
      [h * 0.932, 0.57 * r, iron, 7],
      [h, 0.436 * r, oiled, 2],
    ],
    n,
  )
  if (f.detail)
    f.turned(
      x,
      y + h * 0.443,
      z,
      [
        [0, r * 1.003],
        [h * 0.118, r * 1.004, chalk, 50],
      ],
      n,
    )
}
export function halo(f, x, y, z, r, c = cream, colour = iron) {
  f.turned(
    x,
    y,
    z,
    [
      [0, r * 0.787],
      [r * 0.387, r * 0.789, colour, 7],
      [r * 1.573, r * 0.63, c, 3],
      [r * 1.825, r * 0.976, colour, 7],
      [r * 2.056, 0, colour, 7],
    ],
    f.detail ? 12 : 6,
  )
  f.light(x, y + r, z, r * 14.7, c)
}
function lines(f, m) {
  if (!f.mid) return
  const stern = m.name === 'wherry'
  const heavy = m.name === 'packet'
  const small = m.name === 'lido' || stern
  const th = heavy ? 0.101 : small ? 0.036 : 0.052
  const t = heavy ? 0.834 : 0.663
  for (const s of [-1, 1]) {
    const start = rail(m, 1, t * s, 0.941, 0.046)
    const target = [mooringOffset(m) + 0.037, heavy ? 2.384 : 2.351, m.l * (t + 0.242) * s]
    const n = f.detail ? 9 : 4
    let last = start
    for (let j = 1; j <= n; j++) {
      const k = j / n
      const point = target.map((v, i) => start[i] + k * (v - start[i]))
      point[1] -= (heavy ? 0.92 : 0.326) * k * 4 * (1 - k)
      linespan(f, last, point, th, (j - 1) / n, k)
      last = point
    }
    const [x, y, z] = start
    f.box(x, y, z, th * 2.45, th * 5.03, th * 3.32, iron, 7)
    f.box(x, y + th * 2.17, z, th * 3.78, th * 1.16, th * 7.22, gilt, 1)
    const [u, v, w] = target
    f.box(u - 0.146, v, w, 0.352, 0.186, 0.147, slate, 53)
    f.box(u - 0.243, v, w, 0.091, 0.148, 0.483, iron, 53)
    const q = (t) => rail(m, s, t, 1.064)
    if (f.detail || heavy)
      for (const a of [-0.448, 0.341]) {
        const [x, y, z] = q(a),
          h = heavy ? 2.011 : small ? 0.468 : 0.673
        const size = heavy ? 0.36 : small ? 0.093 : 0.136
        buoy(f, x, y - h - 0.114, z, size, h, s > 0 ? 0xe98f32 : chalk)
        f.beam([x, y - 0.121, z], [x - s * 0.162, y + 0.071, z], th * 0.59, rope, 2)
        f.beam([x - s * 0.162, y + 0.071, z], [x - s * 0.329, y - 0.148, z - 0.141], th * 0.59, rope, 2)
      }
  }
}
// Blend the two end frames, so the wall end is fixed even when the
// vessel rolls. The shader consumes a linear weight on each vertex.
function linespan(f, a, b, w, start, end) {
  const i = f.c.length
  f.beam(a, b, w, rope, 53)
  for (let j = i + 3; j < f.c.length; j += 16) {
    f.c[j] = f.c[j + 12] = 52 + start
    f.c[j + 4] = f.c[j + 8] = 52 + end
  }
}
export function lifering(f, x, y, z, r) {
  const n = f.detail ? 24 : 12
  for (let j = 0; j < n; j++) {
    const a = (j * PI * 2) / n,
      b = ((j + 1) * 2 * PI) / n
    const white = cos((a + b) * 2) > 0.5
    f.arc(x, y, z, r * 0.544, r * 0.544, r * 0.411, 0.098, white ? chalk : 0xe04e26, 50, 1, a, b)
  }
  if (f.detail) {
    for (let j = 0; j < 4; j++) {
      const a = j * PI * 0.5
      f.beam(
        [x + r * 0.58 * cos(a), y + r * 0.58 * sin(a), z + 0.034],
        [x + r * 1.167 * cos(a), y + r * 1.167 * sin(a), z + 0.037],
        0.037,
        rope,
        2,
      )
    }
  }
}
