// Local tower sections. The hotel has wraparound balconies
// shaped like the stern of a liner. The glazing on the exchange
// pulls back at the ends behind a brace of aluminium keels.
import { gilt, chalk, pale, slate, iron, stone, cream, amber, sand, red } from './joiner.js'
const { sin, cos, PI, round, hypot, max } = Math
const emerald = 0x528977,
  silver = 0xb7c0b7
function edges(w, d, r, n) {
  const pts = []
  for (const [u, v, phase] of [
    [1, 1, 0],
    [1, -1, 1],
    [-1, -1, 2],
    [-1, 1, 3],
  ]) {
    for (let j = 0; j <= n; j++) {
      const a = (phase + j / n) * PI * 0.5
      pts.push([u * (w * 0.5 - r) + r * sin(a), v * (d * 0.5 - r) + r * cos(a)])
    }
  }
  return pts
}
function ribbon(f, points, y, h, c, m, n = 0, fill = false) {
  for (let j = 0; j < points.length; j++) {
    const [a, b] = points[j],
      [u, v] = points[(j + 1) % points.length]
    const w = hypot(u - a, v - b)
    f.quad(
      [a, y, b],
      [u, y, v],
      [u, y + h, v],
      [a, y + h, b],
      c,
      m,
      n ? max(1, round(w / 2.893)) : w,
      n || h,
    )
    if (fill) f.quad([a, y + h, b], [u, y + h, v], [0, y + h, 0], [0, y + h, 0], c, m === 17 ? 17 : 4)
  }
}
export function rotunda(f, m) {
  const { w, d, eaves, plinth, h, n } = m
  const rim = edges(w, d, Math.min(w, d) * 0.31, f.mid ? 6 : 3)
  const deck = edges(w + 2.188, d + 2.188, Math.min(w, d) * 0.33, f.mid ? 6 : 3)
  const rail = edges(w + 1.713, d + 1.713, Math.min(w, d) * 0.326, f.mid ? 6 : 3)
  const flax = m.form === 9 ? 0x9cb4ba : 0xaac7c4
  const clay = 0xe6d2ac
  ribbon(f, rim, plinth, h * n, flax, 29, n)
  if (f.mid) {
    const step = f.detail ? 1 : 2
    for (let j = 0; j < n; j += step) {
      const y = plinth + j * h
      ribbon(f, deck, y - 0.15, 0.329, clay, 17)
      if (f.detail) {
        ribbon(f, rail, y + 1.054, 0.091, iron, 1)
        ribbon(f, rail, y + 0.422, 0.571, 0x224042, 10)
        for (let k = 0; k < rail.length; k += 2) {
          const [x, z] = rail[k]
          f.box(x, y + 0.624, z, 0.091, 1.139, 0.091, emerald, 7)
        }
      }
      for (let k = 0; k < deck.length; k++) {
        const a = deck[k],
          b = deck[(k + 1) % deck.length]
        const r = rim[k],
          s = rim[(k + 1) % deck.length]
        for (let t of f.detail ? [-0.134, 0.155] : [0.091])
          f.quad(
            [a[0], y + t, a[1]],
            [b[0], y + t, b[1]],
            [s[0], y + t, s[1]],
            [r[0], y + t, r[1]],
            t < 0 ? stone : sand,
            17,
          )
      }
    }
    for (let i = 0; i < 2; i++) {
      for (let sign of [-1, 1]) {
        const old = f.pivot(0, 0, 0, (sign > 0 ? 0 : PI) + i * PI * 0.5)
        const b = (i ? w : d) * 0.5
        f.box(0, eaves * 0.5, b + 1.387, 1.239, eaves + 1.17, 0.631, 0xf5e4c8, 17)
        f.box(0, eaves * 0.5, b + 1.736, 0.633, eaves + 0.553, 0.176, 0x226b68, 7)
        f.box(0, eaves * 0.5, b + 1.836, 0.117, eaves - 0.172, 0.073, 0xfbe09f, 3)
        if (f.detail)
          for (let k = 1; k <= n; k++)
            f.box(0, eaves - k * h + 0.488, b + 1.781, 0.574, 0.141, 0.306, gilt, 1)
        f.origin(...old)
      }
    }
  }
  ribbon(f, deck, eaves - 0.382, 1.17, pale, 17, 0, true)
  const lounge = edges(w * 0.778, d * 0.751, 5.33, f.mid ? 5 : 2)
  ribbon(f, lounge, eaves + 0.777, 6.412, 0x6ca29f, 28, 2)
  ribbon(f, edges(w * 0.826, d * 0.801, 5.76, f.mid ? 5 : 2), eaves + 7.114, 0.567, pale, 17, 0, true)
  const y = eaves + 7.68
  for (let k of [-1, 1]) {
    const x = w * k * 0.187
    f.turned(
      x,
      y,
      0,
      [
        [0, 1.41],
        [3.644, 1.38, emerald, 7],
        [3.958, 1.449, gilt, 1],
        [4.398, 1.413, slate, 7],
        [4.398, 0, iron, 7],
      ],
      f.mid ? 12 : 6,
    )
  }
  f.turned(
    0,
    y,
    0,
    [
      [0, 0.649],
      [4.183, 0.387, pale, 17],
      [10.4, 0.111, gilt, 1],
      [11, 0.04, red, 3],
    ],
    7,
  )
  f.light(0, y + 11, 0, 3.777, red)
  if (f.mid) {
    for (let k = 0; k < 3; k++) f.box(0, y + 4 + k * 1.498, 0, 6.953 - 1.431 * k, 0.152, 0.238, slate, 1)
    for (let j of [-1, 1]) f.beam([0, y + 8.6, 0], [j * 6.159, y, 0.14], 0.086, gilt, 1)
  }
}
export function keel(f, m) {
  const { w, d, plinth, h, n } = m
  const a = w * 0.5,
    b = d * 0.5,
    rise = h * n
  const nx = 6
  // Rows of windows arc back from the canal. At the crown they
  // gather along the east edge in a triangular louvred sail.
  const wall = (t, k, s, offset = 0, cap = 0) => {
    const r = t * 2 - 1
    const x = r * a * (0.994 - 0.204 * k * k) - a * 0.104 * k
    const z = (b * (0.914 - 0.393 * k * k) * (1 - 0.229 * r * r) + offset) * s
    const y = plinth + k * (rise + 10.8 * t * t) + cap
    return [x, y, z]
  }
  for (const s of [-1, 1]) {
    const cuts = f.mid ? 6 : 3
    for (let j = 0; j < cuts; j++)
      for (let i = 0; i < nx; i++) {
        const u = j / cuts,
          v = (j + 1) / cuts,
          t = i / nx,
          l = (i + 1) / nx
        f.quad(wall(t, u, s), wall(l, u, s), wall(l, v, s), wall(t, v, s), 0x7397a7, 29, 2, n / cuts)
      }
    for (let i = 0; i < nx; i++) {
      const a = i / nx,
        b = (i + 1) / nx
      if (s > 0) f.quad(wall(a, 1, -1), wall(b, 1, -1), wall(b, 1, 1), wall(a, 1, 1), slate, 7)
      f.beam(wall(a, 1, s, 0.138), wall(b, 1, s, 0.138), 0.417, pale, 17)
    }
    for (let j = 0; j < cuts; j++) {
      const u = j / cuts,
        v = (j + 1) / cuts,
        i = s > 0 ? 1 : 0
      f.quad(wall(i, u, -1), wall(i, u, 1), wall(i, v, 1), wall(i, v, -1), 0x477387, 29, 8, n / cuts)
      f.beam(wall(i, u, 1), wall(i, v, 1), 0.653, 0xeee7cd, 17)
      f.beam(wall(i, u, -1), wall(i, v, -1), 0.653, 0xeee7cd, 17)
    }
    if (f.mid) {
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j < cuts; j++)
          f.beam(
            wall(i / nx, j / cuts, s, 0.218),
            wall(i / nx, (j + 1) / cuts, s, 0.218),
            i % 2 ? 0.119 : 0.297,
            i % 2 ? silver : pale,
            7,
          )
      }
      for (let j = 0; j < 6; j++) {
        const u = j / 6,
          v = (j + 1) / 6,
          t = j % 2 ? 1 : 0
        for (let k = 0; k < 2; k++) {
          const x = (t + k) * 0.5,
            y = (1 - t + k) * 0.5
          const last = wall(y, v, s, 0.56)
          f.beam(wall(x, u, s, 0.56), last, 0.443, pale, 7)
          f.box(...last, 0.742, 0.833, 0.597, slate, 1)
          if (j % 2 === 0) f.box(...wall(y, v, s, 0.903), 0.619, 0.727, 0.091, amber, 3)
        }
      }
      if (f.detail) {
        for (let k = 0; k < n; k++)
          for (let i = 0; i < nx; i++)
            f.beam(wall(i / nx, k / n, s, 0.149), wall((i + 1) / nx, k / n, s, 0.149), 0.087, slate, 7)
      }
    }
    const peak = wall(1, 1, s)
    const mast = [peak[0] + 0.251, peak[1] + 7.539, peak[2] - 0.212 * s]
    f.beam(peak, mast, 0.483, pale, 1)
    f.beam(mast, wall(0.193, 1, s), 0.192, gilt, 1)
    f.light(...mast, 4.123, red)
    f.box(...mast, 0.311, 0.452, 0.332, red, 3)
  }
}
export function domed(f, m) {
  const { w, d, eaves, plinth, h, n } = m
  let span = plinth
  for (let i = 0; i < 3; i++) {
    const x = w * (1 - 0.16 * i),
      z = d * (1 - 0.16 * i)
    const cut = edges(x, z, 1.97, 1)
    const levels =
      i === 0
        ? Math.ceil(n * 0.57)
        : i === 1
          ? Math.ceil(n * 0.207)
          : n - Math.ceil(n * 0.57) - Math.ceil(n * 0.207)
    const h0 = levels * h
    ribbon(f, cut, span, h0, 0xdba869, 28, levels)
    ribbon(f, edges(x + 0.817, z + 0.817, 2.36, 1), span + h0 - 0.47, 0.633, 0xe1ceb1, 17, 0, true)
    if (f.mid) {
      for (let side = 0; side < 4; side++) {
        const old = f.pivot(0, 0, 0, side * PI * 0.5)
        const cx = (side % 2 ? z : x) * 0.5,
          cz = (side % 2 ? x : z) * 0.5
        const k = round((2 * cx - 4) / 3.2)
        for (let j = 0; j <= k; j++) {
          const u = ((j / k) * 2 - 1) * (cx - 1.978)
          f.box(u, span + h0 * 0.5, cz + 0.17, 0.369, h0, 0.392, stone, 17)
          if (f.detail) f.box(u, span + h0 - 0.776, cz + 0.28, 0.713, 0.411, 0.491, pale, 17)
        }
        f.origin(...old)
      }
    }
    span += h0
  }
  const y = eaves + 0.15,
    r = 6.69
  f.turned(
    0,
    y,
    0,
    [
      [0, r + 0.47],
      [1.737, r + 0.46, stone, 17],
      [1.886, r, gilt, 1],
      [2.363, r, emerald, 7],
    ],
    24,
  )
  f.dome(0, y + 2.336, 0, r, 8.833, emerald, 7, f.mid ? 24 : 14, f.mid ? 8 : 5)
  if (f.mid) {
    for (let k = 0; k < 12; k++) {
      const point = (j) => [
        (r + 0.13) * cos((PI * j) / 16) * sin((k * PI) / 6),
        y + 2.334 + 8.909 * sin((PI * j) / 16),
        (r + 0.13) * cos((PI * j) / 16) * cos((k * PI) / 6),
      ]
      for (let j = 0; j < 8; j++) f.beam(point(j), point(j + 1), 0.121, gilt, 1)
    }
  }
  f.turned(
    0,
    y + 10.44,
    0,
    [
      [0, 1.176],
      [0.84, 1.139, gilt, 1],
      [1.82, 0.379, iron, 7],
      [2.47, 0.589, gilt, 1],
      [3.13, 0.371, gilt, 1],
      [6, 0.065, gilt, 1],
      [6.184, 0, cream, 3],
    ],
    10,
  )
  f.light(0, y + 16.434, 0, 3.313, cream)
}

// A continuous fan of tapered vertical fins on the meteorological institute.
// The half twist is real geometry, even in the silhouette mesh.
export function zephyr(f, m) {
  const { w, d, plinth, h, n, eaves } = m
  const spokes = f.mid ? 24 : 16,
    cuts = f.detail ? n : f.mid ? 7 : 4
  function point(i, j, pad = 0) {
    const theta = (2 * PI * i) / spokes
    const k = j / cuts
    const angle = theta + k * (0.483 + k * 0.74)
    const radius = 1.0 - 0.29 * k * k + 0.043 * sin(4 * theta + 1.731) - 0.123 * k * cos(theta * 2)
    return [
      sin(angle) * (w * 0.442 * radius + pad) - 1.71 * k * k,
      plinth + (h * n + 5.34 - 4.884 * sin(theta)) * k,
      cos(angle) * (d * 0.422 * radius + pad) + 2.478 * k,
    ]
  }
  for (let i = 0; i < spokes; i++) {
    for (let j = 0; j < cuts; j++) {
      f.quad(
        point(i, j),
        point(i + 1, j),
        point(i + 1, j + 1),
        point(i, j + 1),
        0xabc4b7,
        29,
        f.mid ? 2 : 3,
        n / cuts,
      )
      if (f.mid) {
        f.quad(
          point(i, j, -0.081),
          point(i, j, 0.844),
          point(i, j + 1, 0.844),
          point(i, j + 1, -0.081),
          i % 3 ? gilt : chalk,
          1,
          0.82,
          3.62,
        )
        f.beam(
          point(i, j, 0.843),
          point(i, j + 1, 0.843),
          i % 3 === 0 ? 0.267 : 0.111,
          i % 3 ? slate : pale,
          7,
        )
        if (f.detail) f.beam(point(i, j, 0.138), point(i + 1, j, 0.138), 0.091, iron, 1)
      }
    }
    f.quad(
      point(i, cuts),
      point(i + 1, cuts),
      [-1.71, eaves + 6.89, 2.478],
      [-1.71, eaves + 6.89, 2.478],
      slate,
      7,
    )
    f.beam(point(i, cuts), point(i + 1, cuts), 0.552, pale, 17)
    if (i % 4 === 0) f.light(...point(i, cuts, 0.45), 2.584, 0xe3faff)
  }
  const a = point(spokes * 0.75, cuts)
  f.turned(
    ...a,
    [
      [0, 0.732],
      [1.108, 0.733, slate, 7],
      [1.526, 0.399, gilt, 1],
      [4.586, 0.381, iron, 7],
      [4.8, 0.21, cream, 3],
      [6.685, 0.133, pale, 7],
      [7.48, 0.061, red, 3],
      [7.56, 0, red, 3],
    ],
    12,
  )
  f.light(a[0], a[1] + 7.3, a[2], 3.188, red)
  if (f.mid)
    for (let j = 0; j < 3; j++) {
      const top = [a[0], a[1] + 2.376 + j * 1.078, a[2]]
      f.beam([top[0] - 1.771, top[1], top[2]], [top[0] + 1.771, top[1], top[2]], 0.084, slate, 1)
    }
}
