// Lofted sheer and keel. Each template is used on both the inside
// and the outside of the hull so seats and ribs follow its taper.
import { M, tau, jewel } from '../../bell/iron.js'
import { patch, pipe, pathOf, pivot } from '../../craft.js'
import { bm, brass, black, chrome, iron, gold, rope, pine, walnut } from './works.js'
import { navy, bone, cedar, spar, scarlet, seagreen, brindle, azure, ox, teak } from './club.js'
const { PI, abs, sin, cos, max, min } = Math
function sawhorse(b, k, x, z, h, a) {
  b.box(x, h - 0.068, z, 1.414, 0.135, 0.124, brindle, M.wood)
  for (let t of bm) {
    b.beam([x + 0.56 * t, -0.019, z - 0.0], [x + 0.373 * t, h - 0.064, z], 0.102, cedar, M.wood)
    b.beam([x + 0.22 * t, h, z], [x + 0.516 * t, h + 0.214, z], 0.122, pine, M.wood)
    if (!k) continue
    b.beam([x + 0.22 * t, h + 0.032, z], [x + 0.502 * t, h + 0.25, z], 0.097, navy, M.seat)
    b.box(x + 0.521 * t, 0.034, z, 0.182, 0.081, 0.48, iron, M.iron)
    for (let e of bm) {
      b.beam([x + 0.519 * t, 0.077, z + 0.177 * e], [x + 0.476 * t, 0.281, z], 0.062, iron, M.iron)
      jewel(b, x + 0.371 * t, h - 0.068, z + 0.068 * e, 0.029, 0.027, gold, M.brass, k === 2 ? 8 : 5, 3)
    }
  }
  b.box(x, h * 0.432, z, 0.938, 0.069, 0.076, teak, M.wood)
}
function wherry(b, k) {
  const len = 7.38,
    base = 0.629
  const head = (v) => 2 * v - 1
  const water = (v) => max(0.021, 1 - Math.pow(abs(head(v)), 1.746))
  const h = (v) => base + 0.408 * head(v) ** 4 + 0.057 * head(v)
  const beam = (v) => (0.574 + 0.068 * head(v)) * water(v) + 0.012
  const f = (v, a, d = 0) => {
    const w = h(v) + 0.541 * (1 - cos(a))
    const x = sin(a) * beam(v)
    return [x + sin(a) * d, w - cos(a) * d, (v - 0.5) * len]
  }
  const n = k === 2 ? 36 : k ? 18 : 9,
    m = k === 2 ? 10 : k ? 6 : 3
  const colour = [navy, navy, navy, navy, navy, navy, bone, bone, cedar, teak]
  for (let e of bm) {
    const loft = (inside) => (u, v) => {
      const a = e * u * PI * 0.5,
        d = inside ? -0.042 : 0.012
      const p = f(v, a, d)
      const back = f(v - 0.00067, a, d),
        front = f(v + 0.00067, a, d)
      const dy = (front[1] - back[1]) / (len * 0.00134)
      const dx = (front[0] - back[0]) / (len * 0.00134)
      const normal = [0.541 * sin(a), -beam(v) * cos(a)]
      const sn = inside ? -1 : 1
      return [p, [normal[0] * sn, normal[1] * sn, -(normal[0] * dx + normal[1] * dy) * sn], u, v * len]
    }
    patch(b, m, n, loft(false), (i, j) => colour[Math.floor(((i + 0.5) * 10) / m)], M.paint)
    if (!k) continue
    patch(b, m, n, loft(true), (i, j) => (i % 2 ? teak : 0xbe763d), M.wood)
    pipe(
      b,
      pathOf(n, (v) => f(v, e * PI * 0.5, -0.014)),
      0.044,
      brindle,
      M.wood,
      k === 2 ? 7 : 4,
    )
    pipe(
      b,
      pathOf(n, (v) => f(v, e * 1.33, 0.018)),
      0.018,
      spar,
      M.wood,
      k === 2 ? 5 : 3,
    )
    if (k === 2) {
      for (let j = 1; j < 10; j++) {
        const a = (e * j * PI) / 20
        pipe(
          b,
          pathOf(25, (v) => f(v, a, 0.013)),
          0.006,
          j >= 8 ? walnut : j >= 6 ? 0xaa9466 : 0x0e2336,
          M.wood,
          3,
        )
      }
      for (let j = 2; j <= 22; j++) {
        const v = j / 24
        const pt = f(v, e * 1.46, 0.024)
        jewel(b, ...pt, 0.016, 0.021, brass, M.brass, 6, 3)
      }
    }
    const x = 0.457 * e
    for (let t of bm) {
      const z = t * 1.136
      b.beam([x, 1.178, z - 0.24], [e * 0.683, 1.234, z], 0.037, brass, M.brass)
      b.beam([x, 1.178, z + 0.24], [e * 0.683, 1.234, z], 0.037, brass, M.brass)
      b.tube(e * 0.683, 1.207, z, 0.032, 0.098, chrome, M.steel, 6)
      if (k === 2)
        pipe(
          b,
          pathOf(9, (v) => [e * 0.68 + 0.063 * cos(PI + PI * v), 1.363 + 0.087 * sin(PI + PI * v), z]),
          0.016,
          brass,
          M.brass,
          6,
        )
    }
  }
  for (let j = -1; j <= 1; j++) {
    const z = j * 1.65
    const w = beam(0.5 + z / len) * 1.813
    const y = 1.046 + 0.032 * j
    b.box(0, y, z, w, 0.064, 0.283, teak, M.wood)
    for (let e of bm) {
      if (k) {
        b.box(e * w * 0.467, y - 0.059, z, 0.097, 0.09, 0.401, brindle, M.wood)
        if (k === 2)
          for (let s of bm) b.tube(e * w * 0.446, y + 0.029, z + s * 0.083, 0.016, 0.017, brass, M.brass, 6)
      }
    }
  }
  if (k) {
    pipe(
      b,
      pathOf(n, (t) => f(t, 0, 0.0)),
      0.058,
      brindle,
      M.wood,
      5,
    )
    for (let v of [0.0, 1]) {
      const z = (v - 0.5) * len
      b.beam([0, h(v) - 0.038, z], [0, h(v) + 0.612, z], 0.074, walnut, M.wood)
      b.box(0, h(v) + 0.58, z, 0.096, 0.081, 0.114, brass, M.brass)
      const s = v ? 1 : -1
      patch(
        b,
        1,
        6,
        (u, t) => {
          const y = 0.5 + s * (0.5 - 0.121 * t)
          return [[(u - 0.5) * beam(y) * 2, h(y) + 0.531, (y - 0.5) * len], null, u, t]
        },
        cedar,
        M.wood,
      )
      if (k === 2) {
        b.tube(0, h(v) + 0.502, z - s * 0.151, 0.033, 0.054, brass, M.brass, 8)
        b.box(0, h(v) + 0.553, z - s * 0.148, 0.148, 0.036, 0.041, brass, M.brass)
      }
    }
    for (let x of [-0.18, -0.057, 0.057, 0.18]) b.box(x, 0.741, 0, 0.102, 0.044, 4.291, pine, M.wood)
  }
  if (k === 2) {
    for (let j = 0; j < 14; j++) {
      const v = (j + 1) / 15
      pipe(
        b,
        pathOf(18, (t) => f(v, PI * (t - 0.5), -0.061)),
        0.026,
        walnut,
        M.wood,
        5,
      )
    }
    for (let side of bm)
      for (let z of [-1.7, 0, 1.7]) {
        b.beam([0.42 * side, 0.834, z], [0.24 * side, 1.036, z], 0.053, brass, M.brass)
      }
    // A loose painter lying in the bottom, five turns and a tail.
    pipe(
      b,
      pathOf(81, (t) => {
        const a = t * tau * 5,
          r = 0.196 - 0.107 * t
        return [r * cos(a), 0.786 + 0.01 * cos(a * 3), 0.846 + r * sin(a)]
      }),
      0.012,
      rope,
      M.wood,
      5,
    )
    pipe(
      b,
      [
        [-0.111, 0.814, 0.834],
        [0.019, 0.845, 0.958],
        [0.33, 0.953, 0.98],
        [0.413, 1.096, 1.134],
        [0.531, 1.222, 1.059],
        [0.59, 1.11, 1.138],
        [0.579, 0.82, 1.08],
      ],
      0.013,
      rope,
      M.wood,
      5,
    )
  }
}
function slip(b, k) {
  wherry(b, k)
  for (let j of bm) sawhorse(b, k, 0, j * 1.775, 0.623)
}
function fineShell(b, k, y, j) {
  const n = k === 2 ? 32 : k ? 17 : 8
  const m = k === 2 ? 12 : k ? 9 : 5
  const aft = (z) => 0.5 + 0.5 * cos(PI * min(1, (abs(z) * 0.201) ** 1.583))
  const w = (t) => 0.019 + 0.289 * aft((t - 0.5) * 9.62)
  const h = (t) => y + 0.128 * (t * 2 - 1) ** 4
  const point = (a, t, r = 0) => {
    return [
      (0.009 + w(t) + r) * sin(a),
      h(t) + 0.186 * min(0.91, w(t) * 6) * cos(a) + r * cos(a),
      (t - 0.5) * 9.62,
    ]
  }
  const c = [scarlet, bone, seagreen, azure][j],
    d = [bone, navy, spar, bone][j]
  patch(
    b,
    m,
    n,
    (u, v) => {
      const a = u * tau
      return [point(a, v), [sin(a), cos(a), (v - 0.5) * 0.138], u, v]
    },
    (i, q) => (q === 1 || q === n - 2 || i === 0 ? d : c),
    M.paint,
  )
  if (!k) return
  for (let e of bm) {
    pipe(
      b,
      pathOf(n, (t) => point(1.273 * e, t, 0.0)),
      0.018,
      d,
      M.paint,
      k === 2 ? 5 : 3,
    )
    jewel(b, 0, y + 0.134, e * 4.814, 0.045, 0.061, bone, M.rubber, 6, 4)
    const z = 1.167 * e
    b.box(0, y + 0.108, z, 0.476, 0.063, 1.351, brindle, M.wood)
    b.box(0, y + 0.144, z, 0.437, 0.059, 1.292, black, M.rubber)
    b.box(0, y + 0.191, z - 0.116, 0.326, 0.054, 0.328, cedar, M.wood)
    if (k === 2) {
      for (let i of bm) {
        b.box(i * 0.212, y + 0.161, z, 0.035, 0.067, 1.327, d, M.paint)
        b.box(i * 0.115, y + 0.18, z, 0.019, 0.019, 1.236, chrome, M.steel)
        b.beam([i * 0.372, y + 0.131, z], [i * 0.21, y + 0.174, z - 0.409], 0.033, brass, M.brass)
        b.beam([i * 0.372, y + 0.131, z], [i * 0.21, y + 0.174, z + 0.409], 0.033, brass, M.brass)
        b.tube(i * 0.372, y + 0.129, z, 0.032, 0.127, iron, M.steel, 8)
      }
    }
  }
}
function rack(b, k) {
  for (let e of bm) {
    const z = e * 2.881
    for (let f of bm) {
      b.box(0.578 * f, 1.718, z, 0.129, 3.498, 0.127, navy, M.iron)
      b.box(0.584 * f, 0.091, z, 0.227, 0.183, 0.543, black, M.iron)
      if (k) b.box(0.584 * f, 3.414, z, 0.226, 0.114, 0.206, bone, M.wood)
    }
    b.box(0, 3.396, z, 1.474, 0.137, 0.14, navy, M.iron)
    b.box(0, 0.232, z, 1.672, 0.143, 0.169, navy, M.iron)
  }
  for (let i = 0; i < 4; i++) {
    let y = 0.437 + i * 0.818
    for (let t of bm) {
      const z = t * 2.891
      b.box(0, y - 0.183, z, 1.29, 0.116, 0.169, teak, M.wood)
      if (k)
        for (let e of bm) {
          b.box(e * 0.212, y - 0.101, z, 0.133, 0.081, 0.114, black, M.seat)
          if (k === 2) {
            b.box(e * 0.562, y - 0.149, z, 0.184, 0.129, 0.194, iron, M.iron)
            for (let s of bm)
              jewel(b, e * 0.562, y - 0.144, z + s * 0.105, 0.027, 0.025, gold, M.brass, 7, 4)
          }
        }
    }
    fineShell(b, k, y, i)
  }
  for (let i of bm) {
    b.beam([i * 0.582, 0.262, 2.876], [i * 0.582, 3.311, -2.876], 0.081, navy, M.iron)
    b.beam([i * 0.581, 0.262, -2.879], [i * 0.581, 3.314, 2.879], 0.059, navy, M.iron)
  }
}
function oar(b, k, c) {
  b.tube(0, 0.551, 0, 0.036, 2.436, teak, M.wood, k === 2 ? 10 : 6)
  const n = k === 2 ? 15 : k ? 8 : 4
  patch(
    b,
    k === 2 ? 6 : 2,
    n,
    (u, v) => {
      const d = 1 - v
      const w = 0.019 + 0.098 * (1 - d ** 2) * (1 - d * 0.14) * (0.63 + 0.37 * min(1, (1 - v) * 12))
      const x = (u * 2 - 1) * w
      const z = 0.021 * (1 - ((u - 0.5) * 2) ** 2) * v - 0.064 * d * v
      return [[x, 0.774 - 0.634 * v, z], null, u, v]
    },
    (i, j) => (j <= n * 0.263 ? teak : j === Math.floor(n * 0.537) ? bone : c),
    M.wood,
  )
  if (k) {
    b.tube(0, 1.994, 0, 0.052, 0.384, black, M.rubber, 8)
    b.tube(0, 2.347, 0, 0.074, 0.054, c, M.paint, 9)
    b.tube(0, 2.741, 0, 0.041, 0.277, cedar, M.wood, 9)
    if (k === 2) {
      b.tube(0, 2.385, 0, 0.055, 0.037, brass, M.brass, 11)
      b.tube(0, 2.013, 0, 0.054, 0.047, bone, M.paint, 11)
      jewel(b, 0, 3.018, 0, 0.047, 0.053, brass, M.brass, 9, 4)
      b.beam([0, 0.221, -0.021], [0, 0.672, -0.012], 0.027, teak, M.wood)
    }
  }
}
function stand(b, k) {
  b.box(0, 0.073, 0, 2.113, 0.142, 0.637, brindle, M.wood)
  b.box(0, 2.454, -0.084, 2.062, 0.143, 0.157, navy, M.wood)
  b.box(0, 1.084, -0.086, 2.074, 0.131, 0.119, navy, M.wood)
  for (let e of bm) {
    b.box(e * 0.95, 1.343, -0.044, 0.091, 2.599, 0.149, cedar, M.wood)
    if (k) {
      b.box(e * 0.949, 2.636, -0.053, 0.124, 0.15, 0.224, bone, M.wood)
      b.beam([e * 0.946, 0.15, 0.262], [e * 0.946, 0.847, -0.057], 0.083, teak, M.wood)
    }
  }
  for (let i = -3; i <= 3; i++) {
    pivot(b, i * 0.261, 0, 0.076, 0.184 * sin(i * 74), () =>
      oar(b, k, [scarlet, azure, navy, scarlet, seagreen, ox, azure][i + 3]),
    )
    if (k) for (let e of bm) b.box(i * 0.261 + e * 0.071, 2.44, 0.053, 0.018, 0.038, 0.207, brass, M.brass)
  }
}
export const sculls = { rowingBench: slip, rowingRack: rack, rowingOars: stand }
export function sculling(draw) {
  for (let [key, shape] of Object.entries(sculls)) {
    draw(key, shape, [
      [2, 12.418, 6.182, 0, 0],
      [1, 32.146, 17.682, 17.774, 7.17],
      [0, 123.17, 67.287, 52.79, 23.73],
    ])
  }
}
