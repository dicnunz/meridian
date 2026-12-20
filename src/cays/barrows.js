import { chalk, slate, cedar, iron, pale, oiled, leaf } from './joiner.js'
import { contents } from './supply.js'
import { toss } from './book.js'
const { PI, sin, cos } = Math
const white = 0xffffff,
  clay = 0xb97e42,
  teak = 0x985734
export function ticket(f) {
  f.box(0, 0.021, 0, 0.329, 0.182, 0.032, iron, 7)
  f.wall(0, -0.053, 0.018, 0.311, 0.149, white, -65, 1, 1)
  if (!f.mid) return
  for (let s of [-1, 1]) {
    f.box(0.159 * s, 0.021, 0.023, 0.012, 0.181, 0.013, cedar, 2)
    f.box(0, 0.021 + 0.084 * s, 0.023, 0.331, 0.013, 0.016, clay, 2)
  }
  f.box(0, -0.037, -0.031, 0.222, 0.164, 0.06, teak, 2)
}
export function leaflet(f, x, y, z, angle, l, w, dy, color = leaf, mat = 0) {
  const u = cos(angle),
    v = sin(angle)
  const p = (t, a, h) => [x + l * t * u + w * a * v, y + dy * t + l * h, z + l * t * v - w * a * u]
  const a = p(0, 0, 0),
    b = p(0.449, -1, 0.146),
    c = p(1, 0, 0),
    d = p(0.451, 1, 0.116)
  if (f.detail) {
    const m = p(0.448, 0, 0.081)
    f.quad(a, b, c, m, color, mat, l, w, 0.94)
    f.quad(a, m, c, d, color, mat, l, w, 1.073)
  } else f.quad(a, b, c, d, color, mat, l, w)
}
// Smooth, oval and optionally fluted. One form is used for lemons,
// tomatoes, big rolls, scoops and berries, including the rear shelves.
export function oval(f, x, y, z, w, h, d, c = white, m = -63, n = 10, k = 6, flute = 0, peak = 0) {
  const pts = []
  for (let i = 0; i <= k; i++) {
    const t = PI * (i / k - 0.5),
      a = cos(t),
      b = sin(t)
    const row = []
    for (let j = 0; j < n; j++) {
      const q = (j * 2 * PI) / n,
        s = sin(q),
        u = cos(q)
      const r = a * (1 + flute * sin(5 * q))
      row.push([
        [x + w * r * s, y + h * (b - peak * (b > 0 ? b ** 16 : 0)), z + d * r * u],
        [(a * s) / w, b / h, (a * u) / d],
      ])
    }
    pts.push(row)
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < k; i++) {
      const l = (j + 1) % n,
        a = pts[i][j],
        b = pts[i][l],
        r = pts[i + 1][l],
        s = pts[i + 1][j]
      f.quad(a[0], b[0], r[0], s[0], c, m, (w * 2 * PI) / n, (h * PI) / k, 0.677 + (0.428 * (i + 1)) / k)
      f.soften(a[1], b[1], r[1], s[1])
    }
}
export function crate(f, w = 0.966, d = 0.799) {
  f.box(0, 0.039, 0, w, 0.081, d, oiled, 2)
  if (!f.mid) return
  for (let k of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      f.box(0, 0.091 + i * 0.084, d * 0.47 * k, w, 0.065, 0.042, i ? clay : cedar, 2)
      f.box(w * 0.47 * k, 0.091 + i * 0.084, 0, 0.032, 0.067, d, i ? teak : cedar, 2)
    }
    for (let s of [-1, 1]) {
      f.box((w * 0.5 - 0.049) * s, 0.121, (d * 0.5 - 0.053) * k, 0.062, 0.214, 0.071, pale, 2)
      if (f.detail)
        for (let j of [0.088, 0.174])
          f.box((w * 0.5 - 0.049) * s, j, (d * 0.5 - 0.002) * k, 0.013, 0.014, 0.007, slate, 1)
    }
  }
}
function basket(f) {
  crate(f)
  if (!f.mid) {
    f.box(0, 0.157, 0, 0.869, 0.203, 0.721, white, -63)
    return
  }
  const gen = toss(38157)
  const n = f.near ? 17 : f.detail ? 9 : 5,
    k = f.near ? 8 : f.detail ? 5 : 3
  for (let level = 0; level < (f.mid ? 2 : 1); level++) {
    const a = 5 - level,
      b = 4 - level
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        if (level === 0 && !f.detail && j !== b - 1 && i !== 0 && i !== a - 1) continue
        const x = 0.171 * (i - 0.5 * a + 0.5) + 0.011 * (gen() - 0.5),
          z = 0.172 * (j - 0.5 * b + 0.5) + 0.012 * (gen() - 0.5)
        const y = 0.147 + level * 0.124 + (gen() - 0.5) * 0.016
        const r = 0.08 + gen() * 0.011
        const c = [0xffeecf, white, 0xf2d58c, 0xfff9de, white, 0xeebb88][Math.floor(gen() * 6)]
        oval(f, x, y, z, r, r * (0.897 + gen() * 0.171), r * 0.994, c, -63, n, k, 0, 0.114)
        if (f.near) {
          const t = gen() * PI * 2
          if (level || gen() > 0.67)
            f.beam(
              [x, y + r * 0.833, z],
              [x + 0.02 * cos(t), y + r * 1.153, z + 0.019 * sin(t)],
              0.008,
              oiled,
              2,
            )
          if (gen() > 0.672 && level) leaflet(f, x, y + r, z, t, 0.101, 0.032, 0.042)
        } else if (level && f.detail && gen() > 0.766)
          leaflet(f, x, y + r, z, gen() * 6, 0.109, 0.04, 0.046)
      }
  }
}
function organic(f) {
  if (!f.mid) {
    f.box(0, 0.147, 0, 0.898, 0.245, 0.415, cedar, 2)
    return
  }
  f.box(0, 0.103, 0.0, 0.92, 0.209, 0.407, cedar, 2)
  f.box(0, 0.221, 0.177, 0.972, 0.086, 0.061, clay, 2)
  f.box(0, 0.123, 0.193, 0.288, 0.114, 0.066, chalk, 11)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.174
    oval(f, x, 0.271, 0.067, 0.083, 0.131, 0.114, white, -63, f.detail ? 8 : 4, f.detail ? 4 : 3)
    if (f.detail) {
      leafBody(f, x, 0.366, 0.067, 0.084, 0.139)
      oval(f, x + 0.057, 0.381, -0.079, 0.08, 0.109, 0.101, 0xffefc7, -63, 7, 4)
    }
  }
}
export function leafBody(f, x, y, z, h, l) {
  for (let i = 0; i < 4; i++) leaflet(f, x, y, z, i * 1.572, l, 0.031, h * (0.796 + 0.208 * i))
}
export function barrows(add) {
  const { cards, sections } = contents()
  add('price', ticket, cards, [6, 14, 29], [0, 7, 23])
  add('fruit', basket, sections.harvest, [2.677, 7.173, 15.746, 49], [0, 2.884, 10, 38])
  add('green', organic, sections['organic-stock'], [6, 19, 43], [0, 10, 28])
}
