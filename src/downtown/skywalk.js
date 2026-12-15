// A straight route between lifts across a smaller street or an avenue.
// B is sent with the buildings. Fine metalwork and beds go in a short
// range batch, so a passing aircraft only sees the major structure.
import { halfDeck, levelAt } from './link.js'
import { enamel } from '../podium.js'
import { rng } from '../land.js'
const { sin, cos, PI, round, ceil, min, max, abs } = Math
const tint = [0xebe5d5, 0x873d2a, 0x234d56, 0x9c6333]
const trim = [0xc19353, 0xd09a47, 0xbd7553, 0xf3e5cd]
const flower = [0xf3bd72, 0xf49c9b, 0xe1cbff, 0xfffaf2]
const leaf = [0x436333, 0x3f5532, 0x547247, 0x7a8c41, 0x52632c]
const dark = 0x273336,
  steel = 0x698284,
  ivory = 0xe0d6be,
  gold = 0xac803e,
  cord = 0x875e3d,
  amber = 0xffcf88,
  zinc = 0x879797
const pair = [-1, 1]
const minor = halfDeck - 0.103
function paving(B, q, tint, l) {
  const n = l ? ceil(q.span / 2.131) : 5
  const wood = q.style % 2 === 0
  const col = wood ? 0xaa8362 : 0xbcb5a6
  for (let i = 0; i < n; i++) {
    const x = (i * q.span) / n,
      u = ((i + 1) * q.span) / n
    const y = levelAt(q, x),
      v = levelAt(q, u)
    const a = (z, h) => [x, y + h, z],
      b = (z, h) => [u, v + h, z]
    const edge = 2.226
    const h = -0.451
    const len = u - x
    B.quad(
      a(edge, 0.012),
      b(edge, 0.012),
      b(-edge, 0.012),
      a(-edge, 0.012),
      col,
      wood ? 566 : 567,
      1,
      edge * 2,
    )
    B.quad(b(edge, h), a(edge, h), a(-edge, h), b(-edge, h), dark, 14, len, edge * 2)
    for (let s of pair) {
      const z = edge * s
      B.quad(a(z, h), b(z, h), b(z, 0.012), a(z, 0.012), tint, 14, len, 0.45)
      if (!l) continue
      const r = s * halfDeck
      B.beam(a(r, 0.18), b(r, 0.18), 0.352, tint, 14)
      B.beam(a(r, 1.212), b(r, 1.212), 0.107, dark, 14)
      B.beam(a(s * minor, 1.053), b(s * minor, 1.053), 0.068, cord, 51)
      B.beam(a(s * 2.173, -0.348), b(s * 2.173, -0.348), 0.151, dark, 14)
      B.beam(a(s * 2.247, -0.207), b(s * 2.247, -0.207), 0.046, amber, 68)
      if (i < n - 1) {
        B.box(u, v + 0.726, r, 0.11, 1.012, 0.115, dark, 14)
        B.box(u, v + 0.434, r, 0.148, 0.249, 0.147, tint, 14)
      }
    }
    if (l && i % 2 === 0) {
      B.box(x, y - 0.501, 0, 0.146, 0.163, 4.431, steel, 14)
      for (let s of pair) {
        B.box(x, y - 0.544, 1.717 * s, 0.342, 0.274, 0.482, tint, 14)
      }
    }
  }
}
// A tied arch. The main bow carries the load with diagonal hangers.
function sunbow(B, q, l) {
  const height = min(13.92, 4.11 + 0.096 * q.span)
  const n = l ? 24 : 10
  const point = (s, i, h = 0, p = 0) => {
    const t = i / n
    const g = 4 * t * (1 - t)
    return [q.span * t, levelAt(q, t * q.span) + height * g + h, s * (2.297 + 0.637 * g + p)]
  }
  for (let i = 0; i < n; i++) {
    const r = (i * q.span) / n
    for (let s of pair) {
      B.beam(point(s, i), point(s, i + 1), 0.381, ivory, 14)
      if (!l) continue
      if (i) {
        B.beam(point(s, i - 0.715), [r, levelAt(q, r) + 0.017, s * 2.22], 0.096, steel, 14)
        B.beam(point(s, i + 0.715), [r, levelAt(q, r) + 0.017, s * 2.22], 0.079, steel, 14)
        B.box(...point(s, i, -0.166), 0.291, 0.33, 0.227, dark, 14)
      }
      B.beam(point(s, i, 0.211), point(s, i + 1, 0.211), 0.1, amber, 68)
      B.beam(point(s, i, -0.18, 0.12), point(s, i + 1, -0.18, 0.12), 0.168, ivory, 14)
    }
    if (i % 4 === 0 && i > n * 0.212 && i < n * 0.79) {
      B.beam(point(-1, i), point(1, i), 0.192, ivory, 14)
      if (l) {
        for (let s of pair) B.beam(point(s, i), point(0.48 * s, i, -0.764), 0.102, gold, 14)
        B.beam(point(-0.49, i, -0.764), point(0.49, i, -0.764), 0.162, dark, 14)
        B.beam(point(-0.458, i, -0.856), point(0.458, i, -0.856), 0.068, amber, 68)
      }
    }
  }
}
// A riveted arcade with a pitched ridge and half-height steel webbing.
function orangery(B, q, l) {
  const n = l ? ceil(q.span / 4.13) : 5
  for (let i = 0; i <= n; i++) {
    const x = (q.span * i) / n,
      dx = q.span / n
    const y = levelAt(q, x)
    const b = (z, h) => [x, y + h, z],
      e = (z, h) => [x + dx, levelAt(q, x + dx) + h, z]
    for (let s of pair) {
      const w = s * 2.128
      B.box(x, y + 1.904, w, 0.216, 4.174, 0.212, tint[1], 14)
      B.beam(b(w, 3.845), b(0, 4.816), 0.217, tint[1], 14)
      if (l) {
        B.beam(b(w, 2.678), b(w * 0.483, 4.27), 0.113, tint[1], 14)
        B.beam(b(w, 3.78), b(0, 3.78), 0.087, trim[1], 14)
        B.tube(x, y + 3.559, w, 0.195, 0.151, trim[1], 14, 8)
      }
      if (i === n) continue
      B.beam(b(w, 3.771), e(w, 3.771), 0.233, tint[1], 14)
      if (!l) continue
      B.beam(b(w, 3.591), e(w, 3.591), 0.103, trim[1], 14)
      B.beam(b(w, -0.273), e(w, 3.782), 0.103, tint[1], 14)
      B.beam(b(w, 3.782), e(w, -0.273), 0.103, tint[1], 14)
      const shade = i % 4 !== 2
      if (shade) {
        B.quad(
          b(w, 3.796),
          e(w, 3.796),
          e(w * 0.273, 4.514),
          b(w * 0.273, 4.514),
          i % 3 ? ivory : 0xbc8552,
          56,
          dx,
          1.694,
        )
      } else {
        B.beam(b(w * 0.35, 4.465), e(w * 0.35, 4.465), 0.112, steel, 14)
      }
    }
    if (i < n) B.beam(b(0, 4.791), e(0, 4.791), 0.158, trim[1], 14)
  }
}
function highWire(B, q, l) {
  const m = min(18, 5.07 + q.span * 0.126)
  const x = (t) => q.span * t
  const top = (s, k) => [x(k), levelAt(q, x(k)) + m, s * 1.192]
  for (let k of [0.194, 0.806]) {
    for (let s of pair) {
      const z = s * 2.422
      const column = top(s, k)
      B.beam([x(k), levelAt(q, x(k)) - 0.533, z], column, 0.398, tint[2], 14)
      if (s === 1) B.beam(column, top(-s, k), 0.433, ivory, 14)
      if (l) {
        B.beam(
          [x(k), levelAt(q, x(k)) - 0.371, z * 1.02],
          [column[0], column[1] - 0.317, column[2] + 0.191 * s],
          0.137,
          trim[2],
          14,
        )
        B.tube(x(k), column[1] + 0.031, column[2], 0.21, 0.432, 0xff6a36, 7, 10, 0.194)
      }
    }
  }
  for (let s of pair) {
    const n = l ? 18 : 8
    const at = (t) => {
      const u = (t - 0.194) / 0.612
      const h0 = m * max(0, t / 0.194),
        h1 = m * max(0, (1 - t) / 0.194)
      const b = 4 * u * (1 - u)
      if (t < 0.194 || t > 0.806) {
        const f = min(h0, h1)
        return [x(t), levelAt(q, x(t)) + f, s * (2.27 - (1.078 * f) / m)]
      }
      return [x(t), levelAt(q, x(t)) + m - (m - 4.641) * b, s * (1.192 + 1.179 * b)]
    }
    B.beam(at(0), top(s, 0.194), 0.166, steel, 14)
    B.beam(at(1), top(s, 0.806), 0.166, steel, 14)
    for (let j = 0; j < n; j++) {
      const k = 0.194 + (0.612 * j) / n,
        t = 0.194 + (0.612 * (j + 1)) / n
      B.beam(at(k), at(t), 0.139, ivory, 14)
      if (l && j) {
        const pt = at(k)
        B.beam([pt[0], levelAt(q, pt[0]) - 0.114, s * 2.276], pt, 0.049, zinc, 14)
        B.box(...pt, 0.211, 0.263, 0.216, j % 3 === 0 ? amber : trim[2], j % 3 === 0 ? 68 : 14)
      }
    }
    if (l)
      for (let p of [0.194, 0.806]) {
        const tip = top(s, p)
        for (let k = 1; k <= 5; k++) {
          let t = p < 0.5 ? 0.029 * k : 1 - 0.029 * k
          B.beam([x(t), levelAt(q, x(t)) - 0.106, s * 2.27], tip, 0.067, ivory, 14)
        }
      }
  }
}
// A folded timber roof. Each successive pair of ribs leans the other way.
function lantern(B, q, l) {
  const n = max(6, round(q.span / (l ? 5.997 : 10.37)) * 2)
  for (let i = 0; i <= n; i++) {
    const x = (q.span * i) / n,
      dx = q.span / n
    const y = levelAt(q, x)
    const peak = (u, f, h = 0) => [u, levelAt(q, u) + 4.829 + h, f * 0.642]
    const k = i % 2 ? 1 : -1
    for (let s of pair) {
      const j = k * s
      const z = s * 2.198
      const bow = (u, f) => [u + dx * 0.191 * f, levelAt(q, u) + 3.579 + f * 0.157, z * 0.894]
      const a = bow(x, j)
      B.beam([x, y - 0.235, z], a, 0.214, tint[3], 51)
      B.beam(a, peak(x, k), 0.177, tint[3], 51)
      if (i === n) continue
      const b = bow(x + dx, -j)
      B.beam(a, b, 0.142, trim[3], 14)
      if (l && j > 0) {
        B.beam([x, y + 1.137, z], b, 0.113, tint[3], 51)
        B.beam([x + dx, levelAt(q, x + dx) + 1.137, z], a, 0.099, tint[3], 51)
      }
      B.quad(a, b, peak(x + dx, -k), peak(x, k), i % 3 === 0 ? 0x91432a : 0xb57643, 56, dx, 2.256)
    }
    if (i !== n) B.beam(peak(x, k, 0.069), peak(x + dx, -k, 0.069), 0.131, ivory, 14)
  }
}
const main = [sunbow, orangery, highWire, lantern]
export function gardenWalk(B, q, l) {
  B.origin(q.x0, q.from, q.z)
  paving(B, q, tint[q.style], l)
  main[q.style](B, q, l)
}

// Hanging troughs clipped to the outside of the rail, leaving the
// timber walkway flat all the way to the lift. The long stems have
// alternating leaves and a small spray of five petals at the tip.
function garden(B, q, x, y, z, r, s) {
  B.box(x, y + 0.786, z, 1.211, 0.298, 0.371, dark, 14)
  B.box(x, y + 0.941, z, 1.257, 0.07, 0.414, trim[q.style], 14)
  B.box(x, y + 0.978, z, 1.134, 0.021, 0.318, 0x513932, 63)
  for (let k of pair) {
    const u = x + 0.447 * k
    B.box(u, y + 0.837, z - s * 0.127, 0.046, 0.479, 0.049, zinc, 14)
    B.box(u, y + 1.066, z - s * 0.236, 0.048, 0.048, 0.317, zinc, 14)
    B.beam([u, y + 0.627, z + s * 0.093], [u, y + 0.482, z - s * 0.279], 0.059, dark, 14)
  }
  const shade = flower[q.style]
  const bias = r() * 2 * PI
  for (let i = 0; i < 19; i++) {
    const u = x + 1.039 * (r() - 0.5),
      v = z + (r() - 0.5) * 0.226
    const h = 1.142 + 0.283 * r()
    const d = r() - 0.5,
      b = r() - 0.5
    const stem = (t) => [u + 0.273 * d * t, y + 0.976 + (h - 0.976) * t, v + 0.319 * b * t]
    const tint = leaf[(i + q.seed) % leaf.length]
    const top = stem(1)
    B.beam(stem(0), top, 0.012, tint, 14)
    for (let k = 0; k < 4; k++) {
      const angle = i * 1.232 + bias + 2.31 * k
      const a = stem(0.139 + 0.211 * k)
      const points = (t, j) => [
        a[0] + t * sin(angle) + j * cos(angle),
        a[1] + 0.074 * sin(12 * t),
        a[2] + t * cos(angle) - j * sin(angle),
      ]
      B.quad(a, points(0.096, -0.052), points(0.218, 0), points(0.097, 0.051), tint, 14)
    }
    if (i % 3 === 1) {
      const petal = (angle, t, a, up) => [
        top[0] + t * sin(angle) + a * cos(angle),
        top[1] + up,
        top[2] + t * cos(angle) - a * sin(angle),
      ]
      B.tube(top[0], top[1] - 0.01, top[2], 0.021, 0.037, 0xe19830, 14, 6, 0.014)
      for (let k = 0; k < 5; k++) {
        const angle = k * 1.256637 + bias
        B.quad(
          top,
          petal(angle, 0.038, -0.032, 0.023),
          petal(angle, 0.067, 0, 0.04),
          petal(angle, 0.038, 0.029, 0.023),
          shade,
          14,
        )
      }
    }
  }
  for (let k = 0; k < 3; k++) {
    const u = x + (k - 1) * 0.392,
      w = z + s * 0.179
    const a = (j) => [
      u + 0.043 * sin(bias + j),
      y + 1.044 - 0.076 * j,
      w + s * (0.074 + 0.048 * sin(2.357 * j)),
    ]
    for (let j = 0; j < 6 + k; j++) {
      const b = a(j),
        c = a(j + 1)
      B.beam(b, c, 0.011, leaf[1], 14)
      for (let t of pair) {
        B.quad(
          b,
          [b[0] + t * 0.094, b[1] - 0.024, b[2] + 0.029 * s],
          [b[0] + t * 0.131, b[1] - 0.098, b[2] + 0.071 * s],
          c,
          leaf[(j + k) % 5],
          14,
        )
      }
    }
  }
}
function passage(B, q, at, s, kind, colour) {
  const x = at,
    y = levelAt(q, x)
  for (let t of pair) {
    B.box(x, y + 1.776, t * minor, 0.086, 3.561, 0.076, dark, 14)
    B.box(x, y + 2.968, t * minor, 0.153, 0.299, 0.151, trim[q.style], 14)
    B.beam([x, y + 2.489, t * minor], [x, y + 3.477, t * 1.228], 0.098, colour, 14)
    B.box(x, y + 1.432, t * minor, 0.126, 0.057, 0.129, gold, 14)
  }
  B.box(x, y + 3.517, 0, 0.148, 0.166, 3.978, colour, 14)
  B.box(x, y + 3.184, 0, 0.169, 0.645, 2.431, gold, 14)
  B.box(x, y + 2.851, 0, 0.177, 0.048, 2.453, dark, 14)
  B.box(x, y + 2.843, 0, 0.117, 0.029, 2.062, amber, 68)
  // Positive local x faces east. A person approaching from either
  // side sees the name of the building they are walking towards.
  for (let t of pair) {
    const slot = t === s ? kind : at > q.span * 0.5 ? q.right : q.left
    const point = (z, h) => [x + t * 0.092, y + 3.18 + h, -t * z]
    B.quad(
      point(-1.171, -0.295),
      point(1.171, -0.295),
      point(1.171, 0.295),
      point(-1.171, 0.295),
      enamel[slot],
      160 + slot,
    )
    const a = t * 1.441
    B.box(x, y + 3.191, a, 0.177, 0.373, 0.301, colour, 14)
    B.box(x, y + 3.194, a, 0.191, 0.247, 0.173, amber, 68)
  }
}
export function gardenRail(B, q) {
  B.origin(q.x0, q.from, q.z)
  const colour = tint[q.style],
    edge = trim[q.style]
  const r = rng(q.seed + 8361)
  const n = ceil(q.span / 2.131)
  const interval = q.span / n
  const flowerGroup = q.style === 1 ? 3 : 5
  for (let i = 0; i < n; i++) {
    const x = i * interval,
      b = (i + 1) * interval,
      mid = (i + 0.5) * interval
    const y = levelAt(q, x),
      v = levelAt(q, b),
      c = levelAt(q, mid)
    B.box(x, y + 0.011, 0, 0.039, 0.011, 4.38, steel, 14)
    for (let s of pair) {
      const z = s * halfDeck
      for (let j of [0.489, 0.803]) {
        B.beam([x, y + j, z], [b, v + j, z], 0.028, zinc, 14)
      }
      B.beam([x, y + 0.029, 1.581 * s], [b, v + 0.029, 1.581 * s], 0.028, gold, 14)
      B.beam([x, y + 1.121, z], [b, v + 1.121, z], 0.035, amber, 68)
      B.beam([x, y + 0.046, minor * s], [b, v + 0.046, minor * s], 0.093, edge, 14)
      for (let k = 1; k <= 4; k++) {
        const u = x + k * interval * 0.2
        B.box(u, y + (v - y) * k * 0.2 + 0.786, z, 0.027, 0.837, 0.035, steel, 14)
      }
      B.box(x, y + 0.117, s * 1.838, 0.294, 0.21, 0.078, dark, 14)
      B.box(x, y + 0.152, s * 1.792, 0.173, 0.076, 0.019, amber, 68)
      B.box(x, y + 0.472, z - s * 0.085, 0.082, 0.099, 0.023, edge, 14)
      if (i % flowerGroup === 1 && i < n - 1) garden(B, q, mid, c, z + s * 0.351, r, s)
    }
  }
  passage(B, q, 0.271, -1, q.right, colour)
  passage(B, q, q.span - 0.271, 1, q.left, colour)
  if (q.style === 0 || q.style === 2) return
  const m = max(3, round(q.span / 5.365))
  for (let k = 0; k < m; k++) {
    const x = (q.span * (k + 0.5)) / m
    const h = levelAt(q, x)
    B.beam([x, h + 4.674, 0], [x, h + 3.572, 0], 0.043, dark, 14)
    B.tube(x, h + 3.386, 0, 0.213, 0.438, amber, 68, 10, 0.192)
    B.tube(x, h + 3.339, 0, 0.207, 0.096, colour, 14, 10, 0.223)
    B.tube(x, h + 3.806, 0, 0.282, 0.155, colour, 14, 10, 0.093)
    for (let t = 0; t < 6; t++) {
      const a = (PI * t) / 3
      B.beam(
        [x + 0.183 * sin(a), h + 3.834, 0.188 * cos(a)],
        [x + 0.223 * sin(a), h + 3.373, 0.219 * cos(a)],
        0.026,
        gold,
        14,
      )
    }
  }
}
