import { hash, rng } from '../../land.js'
import { tau } from '../axis.js'
const { sqrt, sin, cos, min, max, PI } = Math
const leaf = 5,
  grass = 6,
  petal = 7,
  pollen = 8,
  stem = 9,
  shade = 10
const gold = 0xdb9937,
  thread = 0x637431
const turn = 2.3999632

// Rounded volume of unopened leaves, shaded down towards the root.
// Small breaks in the outline give each plant several growing tips.
function growth(b, k, seed, height, width, col, spread = 1.083) {
  const n = [5, 7, 9, 11][k],
    m = [2, 3, 3, 4][k]
  function at(i, j) {
    const a = (i * tau) / n
    const t = min(1, j / m)
    let d = cos(PI * (t - 0.331) * 0.711)
    const f = d * width * (0.808 + 0.252 * hash(i % n, j, seed))
    const x = sin(a) * f,
      z = cos(a) * f
    const u = sin(t * PI * 0.626)
    const y = -0.054 + height * (0.969 * u + (0.141 * u + 0.036) * (hash(i % n, j, seed * 11) - 0.57))
    return [
      [x, y, z],
      [x * 1.176, u * width * 0.862, z * 1.176],
    ]
  }
  for (let i = 0; i < n; i++) {
    let [a, A] = at(i, 0),
      [d, D] = at(i + 1, 0)
    for (let j = 1; j <= m; j++) {
      let [c, C] = at(i + 1, j),
        [e, E] = at(i, j)
      const tint = (0.739 + (0.283 * j) / m) * (0.918 + hash(i, j, 36) * 0.172)
      b.quad(a, d, c, e, col, shade, 0.42, 0.313, tint)
      b.soften(A, D, C, E)
      a = e
      A = E
      d = c
      D = C
    }
    b.quad(a, d, [0, height * 1.023 - 0.052, 0], a, col, shade, 0.12, 0.073, 1.159)
    b.soften(A, D, [0, 1, 0], A)
  }
}
// One or two folded surfaces for each curved blade. The edge is a
// little below the centre line. The old leaves hang down more.
function point(p, a, x = 0, y = 0, z = 0) {
  return [p[0] + cos(a) * x + sin(a) * z, p[1] + y, p[2] - sin(a) * x + cos(a) * z]
}
function leaflet(b, p, a, w, h, d, lean, col, brightness, k = 1, code = leaf) {
  const p1 = point(p, a, -w, h * 0.683 + lean, d * 0.61)
  const p2 = point(p, a, w, h * 0.643 + lean, d * 0.489)
  const tip = point(p, a, 0.128 * w, h, d)
  if (k === 1) {
    b.quad(p, p1, tip, p2, col, code, 1, 1, brightness)
  } else {
    const rib = point(p, a, 0, h * 0.688 + lean + w * 0.321, d * 0.537)
    b.quad(p, p1, tip, rib, col, code, 1, 1, brightness * 0.935)
    b.quad(rib, tip, p2, p, col, code, 1, 1, brightness * 1.019)
  }
}
function wand(b, p, q, a, w, colour = thread) {
  b.quad(point(p, a, -w), point(p, a, w), point(q, a, 0.629 * w), point(q, a, -0.524 * w), colour, stem)
}
export function boxwood(b, k) {
  growth(b, k, 17, 0.731, 0.437, 0x527332)
  if (!k) return
  const ct = k === 1 ? 27 : k === 2 ? 106 : 183
  const r = rng(8571)
  for (let j = 0; j < ct; j++) {
    const a = j * turn
    const top = r() * 1.451 - 0.451
    const radius = 0.456 * sqrt(1 - top * top)
    const h = 0.301 + 0.374 * top
    const q = [radius * sin(a), h, radius * cos(a)]
    const col = r() < 0.197 ? 0x758334 : r() < 0.52 ? 0x4c7537 : 0x416632
    const bright = 0.871 + 0.172 * top + 0.193 * r()
    const f = k === 1 ? 1.764 : k === 2 ? 1.236 : 0.891
    const w = f * (0.044 + r() * 0.033)
    const d = 0.093 + f * 0.036
    const n = k === 1 ? 1 : k === 2 ? 3 : 5
    for (let i = 0; i < n; i++) {
      const level = i / (n - 1 || 1)
      const v = point(q, a, 0, level * top * d * 0.913, (1 - top) * level * d)
      const spin = a + (i % 2 ? -0.978 : 0.956) * (0.66 + r() * 0.53)
      const z = d * (1.191 - 0.57 * top) * (0.71 + 0.53 * r())
      const y = d * (0.497 + 0.531 * top) * (0.633 + 0.652 * r())
      leaflet(
        b,
        v,
        spin,
        w * (1.211 - 0.341 * level),
        y,
        z,
        0.021,
        col,
        bright + 0.193 * level,
        k === 3 ? 2 : 1,
      )
    }
  }
}
function bloom(b, k, p, a, r, tilt, f) {
  const sn = sin(a),
    cs = cos(a)
  const edge = (q, z, t) => {
    const g = cos(q) * r * z,
      h = sin(q) * r * z
    return [p[0] + g, p[1] + t * r + (g * cs + h * sn) * tilt, p[2] + h]
  }
  let count = k === 3 ? 9 : k === 2 ? 5 : 3
  const da = tau / count
  const white = 0xfff3e9
  for (let i = 0; i < count; i++) {
    let q = a + i * da
    let d = 1.036 + 0.104 * sin(i * 8.784 + a)
    let t = 0.197 + 0.213 * cos(i * 6.993 + a)
    if (k < 2) {
      b.quad(
        edge(q, 0.333, -0.421),
        edge(q - da * 0.673, d, t),
        edge(q, d * 1.3, t + 0.061),
        edge(q + da * 0.673, d, t),
        white,
        petal,
        1,
        1,
        f,
      )
    } else if (k === 2) {
      b.quad(
        p,
        edge(q - da * 0.476, d, t - 0.11),
        edge(q, d * 1.17, t + 0.198),
        edge(q + da * 0.567, d, t),
        white,
        petal,
        1,
        1,
        f,
      )
    } else {
      const u = edge(q - da * 0.566, 0.711, t - 0.186),
        v = edge(q + da * 0.568, 0.776, t - 0.24)
      b.quad(
        edge(q - da * 0.57, 0.145, -0.05),
        edge(q + da * 0.57, 0.145, -0.05),
        v,
        u,
        white,
        petal,
        1,
        1,
        f * 0.829,
      )
      b.quad(
        u,
        v,
        edge(q + da * 0.363, d, t + 0.042),
        edge(q - da * 0.333, d, t + 0.086),
        white,
        petal,
        1,
        1,
        f,
      )
      if (i % 2 === 0) {
        const e = edge(q, 0.156, 0.207)
        b.quad(
          edge(q - da, 0.211, 0.071),
          edge(q + da, 0.211, 0.134),
          e,
          edge(q, 0.173, 0.315),
          0xffcf3c,
          pollen,
        )
      }
    }
  }
  if (k < 2) return
  const n = k === 3 ? 8 : 4
  for (let j = 0; j < n; j++) {
    const s = (tau * j) / n,
      z = s + tau / n
    b.quad(
      edge(s, 0.313, 0.031),
      edge(z, 0.313, 0.031),
      edge(z, 0.203, 0.224),
      edge(s, 0.203, 0.224),
      j % 2 ? gold : 0xcf8137,
      pollen,
    )
    b.quad(
      edge(s, 0.203, 0.224),
      edge(z, 0.203, 0.224),
      edge(z, 0.003, 0.29),
      edge(s, 0.003, 0.29),
      0xf0ab38,
      pollen,
    )
  }
}
// Flared blooms graduated from the older lower bells to almost
// closed buds. The lip is everted and the throat shaded a little.
function spike(b, k, p, a, w, y, d, f) {
  const n = k === 3 ? 14 : k === 2 ? 9 : 5
  const tip = (t) => point(p, a, 0.017 * sin(3.841 * t + a), y * t, d * t * t)
  const tint = 0xfff6ff
  let prev = p
  for (let j = 0; j < n; j++) {
    const t = (j + 1) / n,
      g = tip(t),
      phi = a + j * turn
    const r = w * sqrt(1.098 - t)
    if (k === 3) wand(b, prev, g, a, 0.0046)
    if (k === 3) {
      const k0 = cos(phi),
        k1 = sin(phi)
      const at = (z, q, dx, h) =>
        point(prev, phi, dx * r * cos(q), h * r * sin(q) + 0.041 * t * z - r * 0.453 * z * z, z * r)
      const nrm = (q, slant) => [k0 * cos(q) - k1 * slant, sin(q), -k1 * cos(q) - k0 * slant]
      let S = 9
      for (let i = 0; i < S; i++) {
        let u = (i * tau) / S,
          v = ((i + 1) * tau) / S
        let l = at(0.104, u, 0.298, 0.289),
          m = at(0.104, v, 0.298, 0.289)
        let q = at(1.036, u, 0.671, 0.651),
          r0 = at(1.036, v, 0.671, 0.651)
        b.quad(l, m, r0, q, 0xf6e9f7, 11, 1, 1, f)
        b.soften(nrm(u, -0.858), nrm(v, -0.858), nrm(v, -0.27), nrm(u, -0.27))
        const h = (ang) =>
          at(1.497 + 0.084 * sin(ang * 4), ang, 0.831 + 0.083 * sin(ang * 3), 0.711 + 0.079 * sin(ang * 4))
        b.quad(q, r0, h(v), h(u), tint, 7, 1, 1, f * 1.123)
        b.soften(nrm(u, -0.27), nrm(v, -0.27), nrm(v, -0.721), nrm(u, -0.721))
      }
    } else {
      for (let sign of [-1, 1]) {
        const width = r * (k === 2 ? 0.96 : 1.123)
        let u = point(prev, phi, -width, 0.006, r * sign)
        let v = point(prev, phi, width, 0.008, r * sign)
        b.quad(prev, u, point(g, phi, 0.033 * width, 0.016, r * 1.249 * sign), v, tint, petal, 1, 1, f)
        if (k === 2)
          b.quad(
            v,
            u,
            point(g, phi, -width * 0.52, 0.023, sign * 0.73 * r),
            point(g, phi, width * 0.717, 0.015, sign * 0.731 * r),
            0xeccdeb,
            petal,
            1,
            1,
            f,
          )
      }
    }
    prev = g
  }
}
function single(b, k, tall) {
  growth(b, k, 266, tall ? 0.362 : 0.311, 0.376, 0x567338)
  if (k === 0) {
    // Several distant flowers catch the light as one head. Unlike a
    // billboard a patch has distinct ends from the street or above.
    for (let i = 0; i < 5; i++) {
      const a = i * turn
      const p = [0.291 * sin(a), 0.428 + 0.123 * hash(i, 771), 0.291 * cos(a)]
      const w = tall ? 0.133 : 0.141
      b.quad(
        point(p, a, -w, 0.051, -0.14),
        point(p, a, w, -0.079, -0.14),
        point(p, a, w, 0.066, 0.132),
        point(p, a, -w, 0.123, 0.152),
        0xf5eaf8,
        petal,
        1,
        1,
        0.954,
      )
    }
    return
  }
  const n = k === 1 ? 11 : k === 2 ? 19 : tall ? 24 : 34
  for (let j = 0; j < n; j++) {
    let r = rng(8317 + j * 181)
    const a = j * turn + 0.542 * r()
    const d = 0.049 + 0.341 * sqrt(r())
    const f = [sin(a) * d, -0.021, cos(a) * d]
    const h = tall ? 0.387 + 0.249 * r() : 0.437 + 0.172 * r()
    const e = point(f, a, (r() - 0.5) * 0.122, h, 0.031 + r() * 0.063)
    if (k >= 2 || j % 2 === 0) wand(b, f, e, a, 0.0064)
    if (k === 3) wand(b, f, e, a + PI * 0.5, 0.0051)
    const v = tall ? 0x47603e : j % 2 ? 0x809542 : 0x52743a
    const ct = k === 1 ? 2 : k === 2 ? 4 : 6
    for (let u = 0; u < ct; u++) {
      const t = u / (ct + 1)
      const g = point(f, a, 0, 0.58 * h * t)
      const q = a + u * turn + 1.41 * r()
      const size = 1.19 - 0.331 * t
      const w = (tall ? 0.029 : 0.054) * (1 + r() * 0.57) * size
      leaflet(
        b,
        g,
        q,
        w,
        (0.09 + 0.241 * r()) * size,
        (0.087 + r() * 0.14) * size,
        0.031,
        v,
        0.847 + 0.256 * r(),
        k === 3 ? 2 : 1,
        grass,
      )
    }
    const m = k === 1 ? 1.416 : k === 2 ? 1.21 : 1
    if (tall)
      spike(
        b,
        k,
        e,
        a,
        (0.018 + 0.026 * r()) * m,
        0.139 + r() * 0.293,
        0.046 + r() * 0.104,
        0.873 + 0.221 * r(),
      )
    else bloom(b, k, e, a, (0.041 + r() * 0.037) * m, 0.136 + r() * 0.783, 0.896 + r() * 0.158)
  }
}
export const petals = (b, k) => single(b, k, false)
export const spires = (b, k) => single(b, k, true)
