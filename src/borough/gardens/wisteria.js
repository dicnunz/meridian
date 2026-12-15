// A common bay for the little resting places and Palm Walk. Leave the
// gaps between purlins open so rain falls through them onto the path.
import { M, tau, jewel, arc } from '../../bell/iron.js'
import { turned, pivot, patch, pathOf, pipe, bevel } from '../../craft.js'
import { S } from '../patina.js'
import { rng } from '../../land.js'
const { sin, cos, PI, abs, floor, round, sqrt, max } = Math
const side = [-1, 1],
  pale = 0xd4c497,
  pale2 = 0xeee1c3,
  dark = 0x193731,
  paint = 0x315549,
  patina = 0x558276,
  brass = 0xb9893a,
  gold = 0xeab65f,
  light = 0xffe7a3,
  bark = 0x604733,
  wood = 0x76523b
export function arbor(s) {
  const long = s.type === 'pergola'
  const sides = long ? 4 : 1
  const w = (s.w - 1.282) * 0.5,
    d = (s.h - 1.432) * 0.5
  const span = (2 * d) / sides
  const [u, v] = s.fit
  const wood = (key, x, z, a = 0, sx = 1, sz = 1) =>
    s.place(
      key,
      x,
      u * x + v * z,
      z,
      a,
      -1,
      u * cos(a) - v * sin(a),
      v * cos(a) + u * sin(a),
      0,
      0,
      sx,
      1,
      sz,
    )
  const g = rng(s.p.id + round(s.z * 10))
  const tones = [0.543, 0.534, 0.381, 0.085, 0.878]
  let hue = tones[floor(g() * tones.length)]
  if (s.p.id === 87) hue = s.z < -131 ? 0.482 : 0.559
  if (long) hue = 0.591
  function flowers(x, z, a, density = 1) {
    const sc = 0.817 + 0.332 * g()
    const drop = density * (0.78 + g() * 0.39)
    s.place(
      'wist',
      x,
      3.746 + u * x + v * z - 0.056 * g(),
      z,
      a + 0.772 * (g() - 0.5),
      0,
      g() > 0.913 ? 0.094 : hue,
      0.397 + g() * 0.562,
      g(),
      0,
      sc,
      drop,
      0.806 + g() * 0.545,
    )
  }
  for (let i = 0; i <= sides; i++) {
    const z = -d + i * span
    wood('bridgeBeam', 0, z, 0, w / 2.634)
    for (let x of side) {
      wood('trellis', x * w, z, x === 1 ? 0 : PI)
      s.post(x * w, z, 0.317, 3.588)
      s.shade(x * w, z, 0.711, 0.618)
      s.light((w - 0.416) * x, 2.523, z, 0.388)
    }
    let count = round((w * 2) / 0.907)
    for (let k = 0; k < count; k++) {
      const x = w * (((k + 0.5) * 2) / count - 1)
      if (g() > 0.185 || !i || i === sides) flowers(x, z + (g() - 0.5) * 0.452, i % 2 === 0 ? 0 : PI, 0.76)
    }
  }
  for (let i = 0; i < sides; i++) {
    const z = -d + (i + 0.5) * span
    wood('rafters', 0, z, 0, w / 2.634, span / 4.31)
    if (i % 2 === 0) s.light(0, 3.093, z, 0.492)
    for (let e of side) {
      const n = round(span / 1.084)
      for (let j = 0; j < n; j++) {
        const v = z - 0.5 * span + ((j + 0.462 + g() * 0.151) * span) / n
        flowers(e * (w - 0.197 + g() * 0.329), v, e * PI * 0.5, g() * 0.35 + 0.994)
      }
    }
    const corners = long ? 3 : 5
    for (let m = 0; m < corners; m++) {
      const x = (m % 2 === 0 ? 1 : -1) * (0.32 + 0.416 * g()) * w
      flowers(x, z + span * (g() - 0.5) * 0.72, g() * PI, 0.623)
    }
  }
}
export function post(b, k) {
  b.box(0, 0.183, 0, 0.526, 0.597, 0.526, pale, S.marble)
  b.box(0, 1.945, 0, 0.271, 2.981, 0.271, paint, M.wood)
  if (k) {
    const layer = (y, w, d, c, m = M.iron) =>
      k === 2 ? bevel(b, 0, y, 0, w, d, w, 0.016, c, m) : b.box(0, y, 0, w, d, w, c, m)
    layer(0.068, 0.543, 0.126, pale2, S.marble)
    layer(0.479, 0.549, 0.067, pale2, S.marble)
    layer(0.568, 0.423, 0.136, dark)
    layer(0.637, 0.379, 0.051, brass, M.brass)
    layer(2.931, 0.32, 0.096, gold, M.brass)
    layer(3.051, 0.416, 0.144, paint)
    layer(3.17, 0.469, 0.094, dark)
    layer(3.258, 0.516, 0.086, patina)
    for (let j = 0; j < 4; j++)
      pivot(b, 0, 0, 0, j * PI * 0.5, () => {
        b.box(0.0, 1.833, 0.139, 0.099, 2.214, 0.017, dark, M.wood)
        if (k === 2) {
          b.box(0.0, 1.827, 0.149, 0.046, 2.148, 0.014, patina, M.wood)
          for (let x of [-0.212, 0.212]) jewel(b, x, 0.262, 0.259, 0.018, 0.018, brass, M.brass, 6, 4)
        }
        if (j !== 2) return
        // Dowelled, radiused corbels. The openwork is cut all the way through.
        arc(b, 0.979, 2.343, 0, 0.82, 0.82, 0.113, 0.168, -PI * 0.5, 0, paint, M.wood, k === 2 ? 16 : 7)
        if (k === 2) {
          arc(b, 0.979, 2.343, 0, 0.752, 0.752, 0.019, 0.149, -PI * 0.5, 0, brass, M.brass, 19)
          arc(b, 0.298, 3.021, 0, 0.116, 0.116, 0.035, 0.121, 0, tau, patina, M.iron, 20)
          jewel(b, 0.298, 3.021, 0, 0.061, 0.061, brass, M.brass, 9, 5)
        }
        b.box(0.546, 3.297, 0, 1.184, 0.254, 0.138, dark, M.iron)
      })
  }
  // Split old vines climb the outside of each pier.
  for (let m = 0; m <= (k ? 1 : 0); m++) {
    const at = (t) => {
      const a = (m === 0 ? 2.313 : -1.933) * tau * t + 0.712 * m,
        r = 0.203 + 0.161 * max(0, 1 - 1.674 * t)
      return [r * cos(a), 3.862 * t - 0.067, r * sin(a)]
    }
    pipe(
      b,
      pathOf([9, 22, 36][k], at),
      (t) => (m ? 0.046 : 0.072) * (1.132 - 0.618 * t),
      m === 0 ? bark : wood,
      M.wood,
      k === 2 ? 7 : 4,
    )
    if (k === 2)
      for (let j = 0; j < 24; j++) {
        const [x, y, z] = at(0.171 + (0.729 * (j + 0.346)) / 24)
        const a = j * 2.399
        const q = (v, u, h) => [x + v * cos(a) - u * sin(a), y + h, z + v * sin(a) + u * cos(a)]
        const w = 0.186 + sin(3.742 * j) * 0.087
        b.quad(
          q(0, 0, 0),
          q(0.59 * w, 0.063, 0.058),
          q(w, 0, 0.099),
          q(w * 0.479, -0.061, 0.026),
          m ? 0x477331 : 0x728742,
          M.leaf,
        )
      }
  }
  b.tube(-0.508, 2.674, 0, 0.029, 0.455, dark, M.iron, 6)
  jewel(b, -0.508, 2.603, 0, 0.168, 0.204, light, M.bulb, k ? 13 : 6, k ? 7 : 4)
  if (k) {
    const x = -0.508
    turned(
      b,
      x,
      0,
      0,
      [
        [0.17, 2.713],
        [0.189, 2.739],
        [0.188, 2.76],
        [0.066, 2.838],
        [0.045, 2.88],
      ],
      dark,
      M.iron,
      k === 2 ? 16 : 9,
    )
    turned(
      b,
      x,
      0,
      0,
      [
        [0.047, 2.357],
        [0.071, 2.401],
        [0.107, 2.421],
      ],
      gold,
      M.brass,
      13,
    )
    if (k === 2)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6
        pipe(
          b,
          pathOf(6, (t) => {
            const r = 0.09 + 0.082 * sin(t * 2.243)
            return [x + r * sin(a), 2.419 + t * 0.338, r * cos(a)]
          }),
          0.007,
          brass,
          M.brass,
          4,
        )
      }
  }
}
function rafter(b, k, z, y, w, h, d, c) {
  b.box(0, y, z, w + 0.208, h, d, c, M.wood)
  for (let e of side) {
    if (!k) {
      b.box(e * (w * 0.5 + 0.208), y + 0.034, z, 0.297, h - 0.073, d, c, M.wood)
      continue
    }
    const point = (u, v, s) => [
      e * (w * 0.5 + 0.094 + 0.397 * u),
      y + (v - 0.5) * h + (1 - v) * h * 0.869 * (0.54 * u + 0.46 * u * u + sin(u * 4.061) * 0.14),
      z + d * 0.5 * s,
    ]
    for (let s of side) patch(b, k === 2 ? 8 : 3, 1, (u, v) => [point(u, v, s), null, u, v], c, M.wood)
    patch(b, k === 2 ? 8 : 3, 1, (u, v) => [point(u, 0, v * 2 - 1), null, u, v], c, M.wood)
    for (let s of [0, 1])
      b.quad(point(s, 0, -1), point(s, 1, -1), point(s, 1, 1), point(s, 0, 1), c, M.wood)
    b.quad(point(0, 1, -1), point(1, 1, -1), point(1, 1, 1), point(0, 1, 1), c, M.wood)
    if (k === 2)
      for (let s of side)
        jewel(b, e * (w * 0.5 + 0.041), y, z + s * d * 0.5, 0.034, 0.034, gold, M.brass, 7, 4)
  }
}
export function beam(b, k) {
  for (let z of side) rafter(b, k, z * 0.131, 3.532, 5.268, 0.289, 0.118, paint)
  if (k) {
    arc(b, 0, 2.58, 0, 1.728, 0.656, 0.094, 0.084, -PI * 0.5, PI * 0.5, dark, M.iron, k === 2 ? 23 : 12)
    for (let e of side) {
      b.box(e * 1.728, 2.944, 0, 0.096, 0.841, 0.126, dark, M.iron)
      b.box(e * 1.728, 2.513, 0, 0.163, 0.131, 0.153, gold, M.brass)
      if (k === 2) {
        arc(b, e * 1.361, 3.109, 0, 0.226, 0.19, 0.033, 0.05, 0, tau, gold, M.brass, 20)
        for (let i = +(e === 1); i < 7; i++) {
          const x = e * i * 0.269
          const p = 2.58 + sqrt(1 - (x / 1.728) ** 2) * 0.656
          b.box(x, (3.41 + p) * 0.5, 0, 0.021, 3.41 - p, 0.034, dark, M.iron)
        }
      }
    }
  }
}
export function rafters(b, k) {
  for (let e of side) b.box(2.635 * e, 3.319, 0, 0.183, 0.198, 4.373, dark, M.wood)
  for (let i = 1; i <= 5; i++) {
    if (!k && i % 2 === 0) continue
    rafter(b, k === 2 ? 1 : 0, 4.31 * (i / 6 - 0.5), 3.522, 5.269, 0.204, 0.113, paint)
  }
  if (k) {
    for (let i = -4; i <= 4; i++) b.box(i * 0.575, 3.712, 0, 0.084, 0.126, 4.329, pale2, M.wood)
    for (let i of [-1, 0, 1]) {
      const along = (t) => [2.636 * t, 3.266 - 0.39 * (1 - t * t), 1.437 * i]
      pipe(
        b,
        pathOf(k === 2 ? 14 : 7, (t) => along(t * 2 - 1)),
        0.011,
        blackWire,
        M.iron,
        4,
      )
      const n = 6
      for (let j = 0; j < n; j++) {
        const [x, y, z] = along(((j + 0.5) * 2) / n - 1)
        jewel(b, x, y - 0.056, z, 0.047, 0.059, 0xffcd72, M.bulb, k === 2 ? 7 : 4, k === 2 ? 4 : 3)
        if (k === 2) b.tube(x, y - 0.033, z, 0.026, 0.041, dark, M.iron, 6)
      }
    }
  }
}
const blackWire = 0x242c1e

const leaves = [0x4b8423, 0x60822b, 0x447831, 0x779e37, 0x2e5831, 0x3c7421, 0x4e8428, 0x64992f]
export function hangingVine(b, k) {
  const rand = rng(1615)
  // The paired leaflets follow the stem, folding along the centre vein.
  for (let l = 0; l < (k >= 2 ? 29 : k ? 23 : 18); l++) {
    const a = l * 2.399,
      w = 0.364 + rand() * 0.292
    const x = 0.18 * cos(a * 3.617),
      z = 0.167 * sin(a * 0.761)
    const y = -0.096 + rand() * 0.354
    const drop = rand() * 0.377,
      arch = rand() * 0.132 + 0.086
    const top = (t) => [x + w * cos(a) * t, y + arch * sin(PI * t) - drop * t * t, z + w * sin(a) * t]
    if (k >= 2 && l % 2 === 0) pipe(b, pathOf(4, top), 0.005, bark, M.wood, 3)
    const count = k ? 4 : 2
    for (let i = 0; i < count; i++)
      for (let e of side) {
        const t = (i + 0.379 + 0.218 * rand()) / count
        const [u, v, h] = top(t)
        const r = (0.317 - 0.097 * t + rand() * 0.097) * (k ? 0.691 : 1)
        const span = a + e * (1.32 - 0.789 * t)
        const p = (m, z, mass) => [
          u + r * (cos(span) * m - sin(span) * z),
          v + mass * r,
          h + r * (sin(span) * m + cos(span) * z),
        ]
        const c = leaves[floor(rand() * leaves.length)]
        const droop = 0.227 - 0.879 * t * t
        const tip = p(1, 0, droop)
        const halfway = p(0.42, 0, droop * 0.27 + 0.214)
        if (k >= 2)
          for (let j of side) {
            b.quad(
              p(0, 0, 0),
              p(0.319, j * 0.297, droop * 0.31 + 0.079),
              p(0.593, j * 0.282, droop * 0.61 + 0.106),
              halfway,
              c,
              S.vine,
            )
            b.quad(
              halfway,
              p(0.593, j * 0.282, droop * 0.61 + 0.106),
              p(0.825, j * 0.134, droop * 0.798 + 0.098),
              tip,
              c,
              S.vine,
            )
          }
        else {
          b.quad(
            p(0, 0, 0),
            p(0.514, 0.428, droop * 0.291 + 0.157),
            tip,
            p(0.386, -0.41, droop * 0.46 + 0.009),
            c,
            S.vine,
          )
        }
      }
  }
  const f = rng(265)
  for (let i = 0; i < (k ? 9 : 6); i++) {
    const a = i * 2.399,
      r = sqrt(f()) * 0.587
    const x = r * cos(a),
      z = r * sin(a),
      y = -0.029 - 0.053 * f()
    const l = 0.417 + 0.538 * f(),
      m = f() * tau,
      reach = 0.061 + 0.081 * f()
    const at = (t, s, w, bend = 0) => [
      x + reach * sin(t * 2.67 + m) + sin(s) * w,
      y - t * l + bend,
      z + reach * 0.527 * cos(2 * t + m) + cos(s) * w,
    ]
    if (k >= 2)
      pipe(
        b,
        pathOf(6, (t) => at(t, 0, 0)),
        0.009,
        0x7c8c43,
        S.vine,
        3,
      )
    if (k === 0) {
      for (let j of [0, PI * 0.5])
        b.quad(
          at(0, j, 0.061),
          at(0.04, j + PI, 0.061),
          at(0.919, j + PI, 0.019),
          at(1, j, 0.014),
          0xd8d3ff,
          S.bloom,
        )
      continue
    }
    const n = k >= 2 ? round(16 + l * 14) : 14
    for (let j = 0; j < n; j++) {
      const s = j * 2.399 + a
      const t = (j + 0.36) / n
      const root = 0.097 * (1.138 - t * 0.926),
        w = 0.141 * (1.201 - t * 0.704)
      const q = (p, bend, h) => at(t, s + p, root * h, w * bend)
      const c =
        t < 0.418 ? (j % 2 ? 0xbaa4bf : 0xcbb5e8) : t < 0.78 ? (j % 2 ? 0xeae1fc : 0xeaddff) : 0xfff9ff
      if (k === 3) {
        // Smooth, dished paired wings. The curled lip catches sunlight.
        for (let e of side)
          patch(
            b,
            4,
            2,
            (u, v) => {
              const edge = sin(PI * u) ** 0.52
              const a = e * (0.129 + 0.617 * v) * edge
              const ip = 0.056 + 1.142 * sin(u * 1.759)
              const ht =
                0.112 * sin(PI * u) -
                0.507 * u * u +
                0.163 * v * v * edge -
                0.136 * sin(4.822 * u) * v +
                0.116 * ((j % 2) - 0.5) * u
              const n = s + a * 1.49
              return [
                q(a, ht, ip + 0.217 * v * edge),
                [sin(n) * (0.39 + u), 0.873 - u, cos(n) * (0.39 + u)],
                u,
                v,
              ]
            },
            (i) => (i < 2 ? c : 0xf7e6ff),
            S.bloom,
          )
        const m0 = q(0, 0, 0.092),
          m1 = q(0, -0.197, 1.214),
          m2 = q(0, -0.55, 1.229)
        for (let e of side) {
          const keel = q(e * 0.269, -0.134, 0.898)
          b.quad(m0, keel, q(e * 0.214, -0.38, 1.146), m2, 0xefd4ff, S.bloom)
          b.quad(m0, m1, m2, keel, 0x985185, S.bloom)
        }
      } else if (k >= 2) {
        for (let e of side) {
          const j = q(0, -0.331, 1.096)
          b.quad(q(0, 0, 0.051), q(e * 0.842, 0.103, 0.783), q(e * 0.489, 0.016, 1.183), j, c, S.bloom)
          b.quad(
            j,
            q(e * 0.489, 0.016, 1.183),
            q(e * 0.282, -0.392, 1.279),
            q(0, -0.492, 1.131),
            0xfceeff,
            S.bloom,
          )
        }
      } else
        b.quad(q(0, 0, 0), q(0.79, 0.137, 1.231), q(0.08, -0.665, 1.38), q(-0.866, 0.06, 1.193), c, S.bloom)
    }
  }
}
export function garlands(draw) {
  const parts = [
    [2, 9.38, 4, 0, 0],
    [1, 29.67, 14, 14.58, 6.17],
    [0, 237, 119, 94, 38],
  ]
  draw('trellis', post, parts)
  draw('bridgeBeam', beam, parts)
  draw('rafters', rafters, parts)
  draw('wist', hangingVine, [
    [3, 2.336, 0.87, 0, 0],
    [2, 6.946, 3.402, 0, 0],
    [1, 16.63, 8.43, 0, 0],
    [0, 85, 46, 72, 37],
  ])
}
