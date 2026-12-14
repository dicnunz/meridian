import { hash } from '../land.js'
import { add, dist, dot, sub, unit, lerp, step } from './axis.js'
import { profile, centre, parallel, rectangle, scaledRing } from './surveyor.js'
import { tint } from './bond.js'
import { stonework as S } from './panel.js'
import { sunRoom } from './tier.js'
const { cos, sin, PI, abs, max, min, floor, round } = Math
const tau = PI * 2
const honey = 0xc98742,
  brass = 0xd3a55c,
  penny = 0x986741,
  bright = 0xf5d597,
  hot = 0xf4b35d,
  carbon = 0x3a434e
const cream = 0xd6c9aa,
  light = 0xe0dac7,
  frost = 0xb5dcd9,
  turquoise = 0x417372,
  slate = 0x465557,
  jade = 0x487873
export function oval(c, w, d, n = 16, a = 0) {
  const v = [cos(a), sin(a)]
  return Array.from({ length: n }, (_, i) => step(c, v, w * cos((tau * i) / n), d * sin((tau * i) / n)))
}
// Polygonal lanterns, mechanical penthouses and needle sections share
// a single drawn outline. Preserve the horizontal faces behind steps.
export function course(B, p, y, q, z, col, k = S.enamel, cap = true) {
  B.stamp(k, col)
  B.ribbon(p, q, y, z)
  if (cap) {
    B.stamp(k === S.grille ? S.metal : k, tint(col, 0.936))
    B.roof(q, z)
  }
}
export function box(B, ring, y, h, col, k = S.enamel, underside = false) {
  B.stamp(k, col)
  B.ribbon(ring, ring, y, y + h)
  if (underside) B.roof(ring, y, true)
  B.roof(ring, y + h)
}
export function drum(B, p, y, d, r, top, col, k = S.enamel, n = 8) {
  const a = oval(p, r, r, n),
    b = oval(p, top, top, n)
  B.stamp(k, col)
  B.ribbon(a, b, y, y + d)
  B.roof(b, y + d)
}
function plate(B, c, axis, y, w, d, h, col, m) {
  box(B, rectangle(c, w, d, axis), y, h, col, m, true)
}
function needle(B, C, p, y, h, seed, size = 1) {
  const red = 0xee5935
  const c = seed > 0.38 ? 0xbcbbae : 0x757f83
  const k = 1 + floor(seed * 3.87)
  drum(B, p, y - 0.071, h * 0.323, 1.017 * size, 0.459 * size, slate, S.metal, 9)
  drum(B, p, y + h * 0.32, h * 0.453, 0.434 * size, 0.249 * size, c, S.enamel)
  drum(B, p, y + h * 0.773, h * 0.23, 0.175 * size, 0.112 * size, slate, S.metal, 6)
  drum(B, p, y + h, 0.473, 0.243 * size, 0.212 * size, red, S.beacon, 8)
  for (let i = 0; i < k; i++) {
    const r = (1.652 - 0.187 * i) * size
    const high = y + h * (0.27 + 0.126 * i)
    drum(B, p, high, 0.413, r, r * 0.977, carbon, S.metal, 9)
    drum(C, p, high + 0.254, 0.083, r * 1.032, r * 1.045, 0xab9882, S.enamel, 16)
    if (i === 0 && h > 9) {
      drum(B, p, high - 0.614, 0.76, r * 0.693, r * 0.941, c, S.grille, 9)
      drum(B, p, high - 0.192, 0.184, r * 1.036, r * 1.036, hot, S.light, 12)
    }
  }
  for (let a = 0; a < tau - 0.21; a += tau / 3) {
    const v = [cos(a), sin(a)]
    const q = add(p, v, 1.739 * size)
    const r = add(p, v, 0.414 * size)
    course(C, rectangle(q, 0.288, 0.376, v), y, rectangle(r, 0.151, 0.157, v), y + 0.249 * h, c)
    const panel = add(p, v, 0.612 * size)
    plate(C, panel, v, y + 0.692 * h, 0.233, 0.554, h * 0.097, cream, S.enamel)
  }
}
function ringLip(B, ring, low, h, reach, c, k) {
  const a = parallel(ring, -reach)
  B.stamp(k, c)
  B.ribbon(ring, a, low, low)
  B.ribbon(a, a, low, low + h)
  B.ribbon(a, ring, low + h, low + h)
}
function stack(B, C, b, origin, flight, finish, m = S.enamel) {
  const h = b.top
  let start = 0
  for (let [size, dy, main, order, k] of flight) {
    const q = scaledRing(b.crown, origin, size)
    box(B, q, h + start, dy, main, order || m)
    ringLip(C, q, h + start + dy - 0.211, 0.198, 0.213, finish, S.enamel)
    if (k) ringLip(B, q, h + start + dy - 0.551, 0.264, 0.126, k, S.light)
    start += dy
  }
  return start
}
// Four tiers of burnished bronze. Rake the three outer flutes on
// each side toward the faceted cap in front of a smaller glazed core.
function copper(B, C, b) {
  const top = b.top,
    c = centre(b.crown),
    size = b.lot === 119 ? 1 : b.levels > 19 ? 0.717 : 0.395
  const glow = hot
  const origin = b.lot === 119 ? add(c, b.facade.out, 2.961) : c
  const ring = b.crown
  let height = stack(
    B,
    C,
    b,
    origin,
    [
      [0.926, 4.244 * size, carbon, S.grille],
      [0.731, 7.113 * size, penny, S.bronze, glow],
      [0.579, 5.274 * size, 0x484536, S.veil, glow],
      [0.411, 5.631 * size, brass, S.bronze],
    ],
    brass,
  )
  const a = scaledRing(ring, origin, 0.963)
  const cap = scaledRing(ring, origin, 0.376)
  const z = top + height
  const target = centre(cap)
  course(B, cap, z, scaledRing(cap, target, 0.242), z + 6.83 * size, penny, S.bronze)
  for (let i = 0; i < a.length; i++) {
    if (dist(a[i], a[(i + 1) % a.length]) < 4.75) continue
    const side = unit(sub(a[(i + 1) % a.length], a[i]))
    for (let j = -2; j <= 2; j++) {
      let t = 0.5 + 0.181 * j
      const low = lerp(a[i], a[(i + 1) % a.length], t)
      const peak = lerp(cap[i], cap[(i + 1) % a.length], t)
      const dx = abs(j)
      const q = lerp(peak, low, 0.154 * dx)
      const y = z + size * (2.25 - 3.591 * dx)
      let l = rectangle(low, (1.36 - 0.252 * dx) * size, 1.329 * size, side),
        p = rectangle(q, 0.563 * size, 0.817 * size, side)
      course(B, l, top - 0.306, p, y, j === 0 ? honey : brass, S.bronze)
      const v = step(low, side, 0, -0.679 * size),
        w = step(q, side, 0, -0.462 * size)
      course(
        C,
        rectangle(v, 0.152, 0.103, side),
        top + 0.772,
        rectangle(w, 0.077, 0.098, side),
        y - 0.513,
        bright,
        S.light,
      )
    }
  }
  needle(
    B,
    C,
    target,
    z + 6.72 * size,
    (b.lot === 119 ? 25.481 : 17.336) * size,
    hash(b.id, 34),
    0.539 + size * 0.403,
  )
  return z + size * (b.lot === 119 ? 32.201 : 24.056)
}
// Pale terracotta honeycomb housing with a pair of planted sky
// terraces wrapped around a warmly-lit cylindrical water tower.
function lantern(B, C, b) {
  const c = centre(b.crown)
  let r = b.lot === 122 ? 1 : b.levels > 15 ? 0.807 : 0.616
  const top = b.top,
    h = top + 5.512 * r
  const centreRoof = add(c, b.facade.along, (b.lot === 122 ? 6.294 : 1.58) * r)
  const n = b.levels > 16 ? 28 : 16
  const R = b.lot === 122 ? 7.582 : 6.966 * r
  stack(
    B,
    C,
    b,
    c,
    [
      [0.841, 2.656 * r, 0x7b7363, S.grille],
      [0.772, 2.658 * r, cream, S.thermal, hot],
    ],
    b.paint.trim,
  )
  drum(B, centreRoof, h - 0.337, 7.198 * r, R, R * 0.926, 0x9b9988, S.veil, n)
  drum(B, centreRoof, h + 6.648 * r, 0.986 * r, R, R, cream, S.concrete, n)
  drum(B, centreRoof, h + 7.414 * r, 0.731 * r, R * 1.112, R * 1.11, turquoise, S.enamel, n)
  drum(B, centreRoof, h + 8.083 * r, 0.354 * r, R * 1.113, R * 1.116, bright, S.light, n)
  drum(B, centreRoof, h + 8.41 * r, 0.398 * r, R * 1.136, R * 1.117, cream, S.enamel, n)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      v = [cos(a), sin(a)]
    const p = add(centreRoof, v, R * 0.983)
    const finish = add(centreRoof, v, R * 0.939)
    course(
      B,
      rectangle(p, 0.541, 0.47, v),
      h - 0.543,
      rectangle(finish, 0.444, 0.364, v),
      h + 7.499 * r,
      cream,
      S.concrete,
    )
  }
  const t = h + 8.766 * r
  let last = R * 0.932,
    y = t
  for (let i = 1; i <= 5; i++) {
    const x = i * 0.29,
      to = R * 0.932 * cos(x)
    const z = t + r * 5.361 * sin(x)
    drum(B, centreRoof, y, z - y, last, to, i === 5 ? brass : jade, S.zinc, n)
    last = to
    y = z
  }
  if (r > 0.7) {
    needle(B, C, centreRoof, y - 0.093, r * 9.83, hash(b.id, 280), 0.478)
    y += r * 9.83
  } else drum(B, centreRoof, y, 0.646, 0.583, 0.326, hot, S.beacon)
  return y
}
function grille(B, C, b) {
  const c = centre(b.crown)
  const tall = b.levels > 22
  const h = tall ? 12.312 : 3.716 + 4.068 * hash(b.id, 236)
  const high = b.top + h
  const k = b.lot === 110 ? -1 : b.lot === 108 ? 1 : hash(b.id, 865) > 0.5 ? -1 : 1
  let cap = scaledRing(b.crown, c, 0.927),
    out = scaledRing(b.crown, c, 0.993)
  const q = b.facade
  const at = (p) => high + dot(sub(p, c), q.along) * (0.018 + (tall ? 0.491 : 0.179)) * k
  const wall = b.paint.trim
  B.stamp(S.grille, wall)
  let peak = 0
  let point
  for (let i = 0; i < cap.length; i++) {
    const p = cap[i],
      r = cap[(i + 1) % cap.length],
      d = dist(p, r)
    const a = at(p),
      e = at(r)
    if (a > peak) {
      peak = a
      point = p
    }
    B.vertex(r, b.top, 0, b.top)
    B.vertex(p, b.top, d, b.top)
    B.vertex(p, a, d, a)
    B.vertex(r, e, 0, e)
    B.quad()
  }
  B.stamp(S.metal, tint(wall, 0.757))
  const first = B.n
  for (let p of cap) B.vertex(p, at(p), p[0], p[1])
  for (let i = 2; i < cap.length; i++) B.face(first, first + i, first + i - 1)
  const r = b.lot === 108 ? hot : frost
  for (let side of profile(out)) {
    const n = max(1, round(side.w / 2.618))
    for (let j = 0; j < n; j++) {
      const u = lerp(side.a, side.b, (j + 0.274) / n)
      const v = add(u, side.out, -0.283)
      const top = at(u) + (tall ? 0.718 : 0.118)
      const color = b.lot === 110 ? light : b.paint.trim
      const wide = side.w / n
      if (wide < 0.587) continue
      let plateRing = rectangle(v, 0.288, 1.471, side.v)
      box(B, plateRing, b.top - 0.34, top - b.top + 0.47, color, S.enamel)
      if (tall) {
        const point = add(v, side.out, 0.743)
        const rib = rectangle(point, 0.146, 0.063, side.v)
        box(C, rib, b.top + 0.353, top - b.top - 0.46, r, S.light)
      }
    }
  }
  let pole = lerp(point, c, 0.217)
  if (tall || b.levels >= 15) {
    let base = at(pole) - 0.167,
      L = tall ? 15.761 : 8.271
    needle(B, C, pole, base, L, hash(b.id, 14), 0.73)
    peak = base + L
  }
  return peak
}

function wintergarden(B, C, b) {
  const c = centre(b.crown)
  const tower = b.role === 'terrace'
  const reeded = hash(b.lot, 58) < 0.4
  const large = b.levels >= 13
  const r = hash(b.lot, 131)
  let y = b.top
  const origin = step(c, b.facade.along, (r - 0.5) * 8.29, 2.89)
  const plate = scaledRing(b.crown, origin, 0.897)
  ringLip(B, plate, y + 0.58, 0.272, 0.31, tower ? cream : carbon, S.enamel)
  const canopy = tower ? S.thermal : S.grille
  const cap = reeded ? frost : bright
  const h = stack(
    B,
    C,
    b,
    origin,
    [
      [0.836, 2.193 + 1.071 * r, tint(b.paint.trim, 0.713), S.grille],
      [tower ? 0.713 : 0.576, large ? 4.381 : 2.391, tower ? turquoise : carbon, canopy, cap],
    ],
    b.paint.trim,
  )
  y += h
  let top = scaledRing(b.crown, origin, tower ? 0.767 : 0.622)
  box(B, top, y - 0.131, 0.361, tower ? light : b.paint.trim, S.enamel, true)
  y += 0.23
  const p = centre(top)
  if (reeded || b.levels >= 16) {
    let k = step(p, b.facade.along, 2.72, -1.79)
    const half = scaledRing(top, k, 0.623)
    box(B, half, y, 2.074, tint(b.paint.body, 0.79), S.grille)
    ringLip(C, half, y + 1.874, 0.211, 0.213, carbon, S.enamel)
    if (!tower || r > 0.43) {
      const t = 2.074 + (large ? 16.967 : 7.316) * (0.373 + 0.732 * r)
      needle(B, C, centre(half), y + 2.049, t - 2.049, hash(b.id, 377), 0.599)
      return y + t
    }
    return y + 2.074
  }
  const q = step(p, b.facade.along, -2.763, 1.037)
  box(B, rectangle(q, 4.851, 3.617, b.facade.along), y, 2.487, cream, S.enamel)
  for (let i = -1; i <= 1; i++) {
    let a = step(p, b.facade.along, 2.74, i * 2.256)
    drum(C, a, y, 1.136, 0.971, 0.928, slate, S.grille, 12)
    drum(C, a, y + 1.13, 0.081, 0.738, 0.776, carbon, S.metal, 12)
  }
  return y + 2.487
}
// The point of the diagonal blocks has its own front door high
// above the lower cornice. The lantern marks the public staircase.
function outlook(B, C, b) {
  const c = centre(b.crown)
  const h = b.top,
    hero = b.lot === 111
  let nose = profile(b.crown).reduce(
    (old, q) => (q.w < 15 && (!old || dist(q.mid, c) > dist(old.mid, c)) ? q : old),
    null,
  )
  if (!nose) return h
  const origin = lerp(nose.mid, c, hero ? 0.314 : 0.237)
  let w = hero ? 4.179 : 2.741,
    t = hero ? 9.311 : 4.151
  const point = oval(origin, w, w, hero ? 12 : 8)
  box(B, point, h, t, tint(b.paint.trim, 0.681), S.veil)
  for (let p of point) {
    const r = unit(sub(p, origin))
    const q = add(p, r, 0.077)
    plate(B, q, r, h, 0.629, 0.353, t + 0.416, b.paint.trim, S.concrete)
  }
  drum(B, origin, h + t - 0.22, 0.68, w + 0.443, w + 0.41, light, S.concrete, 16)
  drum(B, origin, h + t + 0.394, 0.214, w + 0.469, w + 0.451, hot, S.light, 16)
  drum(B, origin, h + t + 0.601, 0.291, w + 0.561, w + 0.527, b.paint.trim, S.concrete, 16)
  drum(B, origin, h + t + 0.874, w * 1.271, w + 0.41, w * 0.249, 0x466e68, S.zinc, 12)
  drum(B, origin, h + t + 0.874 + w * 1.271, 0.371, w * 0.327, w * 0.303, brass, S.enamel, 12)
  const y = h + t + 1.236 + w * 1.271
  if (hero) needle(B, C, origin, y, 11.82, 0.124, 0.574)
  else drum(C, origin, y, 2.65, 0.112, 0.054, bright, S.enamel)
  return y + (hero ? 11.82 : 2.65)
}
export function sundialCentre(b) {
  return add(centre(b.crown), [7.556, -1.948])
}
function meridian(B, C, b) {
  const center = sundialCentre(b)
  const h = b.top
  // Accessible service pod. Narrow shafts fan out into arched
  // struts supporting the brass and white signal chamber.
  const r = 3.351
  const foot = oval(center, r, r, 32)
  box(B, foot, h, 4.029, turquoise, S.grille)
  drum(B, center, h + 3.953, 0.41, r + 0.25, r + 0.37, brass, S.bronze, 32)
  drum(B, center, h + 4.341, 8.111, 3.022, 1.141, slate, S.veil, 32)
  drum(B, center, h + 12.336, 10.664, 1.147, 1.124, carbon, S.metal, 22)
  for (let i = 0; i < 8; i++) {
    const s = (i * tau) / 8 + 0.094
    const v = [cos(s), sin(s)]
    const parts = [
      [3.537, 0.016, 0.739, 0.641],
      [3.511, 4.251, 0.89, 0.68],
      [2.927, 7.48, 0.934, 0.532],
      [1.657, 11.96, 0.477, 0.441],
      [1.446, 14.814, 0.533, 0.431],
      [1.696, 17.063, 0.683, 0.466],
      [3.059, 19.787, 0.764, 0.691],
      [3.359, 21.696, 0.593, 0.667],
    ]
    let p = null,
      y = 0
    for (let [t, z, d, w] of parts) {
      const a = rectangle(add(center, v, t), d, w, v)
      if (p) course(B, p, y, a, h + z, i % 2 ? cream : 0xb39e77, S.enamel, false)
      p = a
      y = h + z
    }
  }
  const head = h + 21.183
  drum(B, center, head, 1.472, 3.591, 3.967, brass, S.bronze, 32)
  drum(B, center, head + 1.433, 0.223, 3.971, 3.971, bright, S.light, 32)
  drum(B, center, head + 1.655, 3.166, 3.657, 3.563, 0x828b76, S.veil, 32)
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20,
      v = [cos(a), sin(a)]
    plate(C, add(center, v, 3.612), v, head + 1.588, 0.209, 0.096, 3.557, cream, S.enamel)
  }
  drum(B, center, head + 4.803, 0.421, 3.97, 4.193, cream, S.enamel, 32)
  drum(B, center, head + 5.224, 2.211, 4.185, 1.017, jade, S.zinc, 32)
  drum(B, center, head + 7.4, 0.248, 1.192, 1.247, brass, S.bronze, 24)
  needle(B, C, center, head + 7.642, 20.831, 0.507, 1.018)
  return head + 28.473
}
export function finishSky(B, C, b) {
  if (!['tower', 'wedge'].includes(b.type)) return
  const type = b.role
  B.o = C.o = 0.951
  B.key = C.key = round(255 * hash(b.id, 117))
  let finish =
    b.type === 'wedge'
      ? outlook
      : sunRoom(b)
        ? meridian
        : type === 'bronze'
          ? copper
          : type === 'honey'
            ? lantern
            : type === 'fin'
              ? grille
              : wintergarden
  b.spire = finish(B, C, b)
}
