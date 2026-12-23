import {
  Shed,
  F,
  sides,
  add,
  mul,
  norm,
  plus,
  sub,
  blend,
  X,
  Y,
  Z,
  at,
  lerp,
  soft,
  min,
  max,
  round,
  abs,
  steel,
  teak,
  honey,
  nickel,
  deep,
  navy,
  brass,
  gold,
  white,
  black,
  lead,
  red,
  leaf,
  indigo,
  ivory,
  sin,
  cos,
  PI,
  TAU,
  list,
  zero,
  tone,
} from './draw.js'
import {
  cleats,
  sheer,
  binnacles,
  screenAt,
  bladeSpindle,
  bladeTilt,
} from '../../../src/valley/keel/pattern.js'
import { envelope as skiff } from '../../../src/valley/keel/pattern.js'
import { bridge } from './bridge.js'
import { horn, coil, marker } from './fittings.js'
const stain = 0x703419,
  seat = 0xf0e3cb
// Smooth the joins inside the rub rail. A convex hull with a flat
// transom lets the sailing code use the same envelope all the way to
// the end of the bow fitting.
export function half(s) {
  const rise = (i) => (skiff[i + 1][1] - skiff[i][1]) / (skiff[i + 1][0] - skiff[i][0])
  let v = skiff[0][1] + rise(0) * (s + 2.26)
  for (let i = 1; i + 1 < skiff.length; i++) {
    const x = s - skiff[i][0]
    const a = i === 1 ? 0.173 : 0.27
    v += (rise(i) - rise(i - 1)) * (x > a ? x : x < -a ? 0 : (a + x) ** 2 / (4 * a))
  }
  return v
}
const beam = (s, k, y = 0, inset = 0) => [k * (half(s) - inset), sheer(s) + y, -s]
function sideshell(B, k) {
  // Fine red boot top below the paint, three stages of tumblehome,
  // a laminated shear strake and two separate guard bands.
  const rows = [
    [-0.884, 0.024, black, F.tyre],
    [-0.633, 0.583, 0x463531, F.iron],
    [-0.263, 0.844, 0x68291f, F.shell],
    [0.021, 0.911, 0x711e1a, F.shell],
    [0.097, 0.922, 0x641e19, F.shell],
    [0.124, 0.924, white, F.ink],
    [0.197, 0.931, navy, F.shell],
    [0.248, 0.957, 0x213b48, F.ink],
    [0.273, 0.959, nickel, F.chrome],
    [(s) => sheer(s) - 0.334, 0.965, navy, F.shell],
    [(s) => sheer(s) - 0.212, 0.974, navy, F.shell],
    [(s) => sheer(s) - 0.196, 0.975, brass, F.bronze],
    [(s) => sheer(s) - 0.116, 0.979, 0x104b60, F.shell],
    [(s) => sheer(s) - 0.101, 0.997, deep, F.tyre],
    [(s) => sheer(s) - 0.052, 1, deep, F.tyre],
    [(s) => sheer(s) - 0.019, 0.98, stain, F.teak],
    [sheer, 0.956, honey, F.teak],
    [sheer, (s) => max(0.012, half(s) - 0.234), teak, F.teak],
    [(s) => sheer(s) - 0.053, (s) => max(0.011, half(s) - 0.227), stain, F.teak],
    [(s) => sheer(s) - 0.063, (s) => max(0.011, half(s) - 0.202), steel, F.chrome],
    [0.547, (s) => max(0.011, half(s) - 0.158), white, F.hide],
    [0.298, 0.819, white, F.hide],
  ]
  // Additional knots on each side of the transom shoulder keep the
  // guard line curved where it leaves the flat after end.
  const station = (i) => -2.26 + 6.34 * i
  function point(s, j) {
    const [y, r] = rows[j]
    return [k * (typeof r === 'number' ? r * half(s) : r(s)), typeof y === 'number' ? y : y(s), -s]
  }
  for (let j = 1; j < rows.length; j++) {
    const [, , c, m] = rows[j]
    B.patch(56, 1, (u, v) => point(station(u), v ? j : j - 1), c, m)
    for (const s of [-2.26, 4.08]) {
      if (j > 16) continue
      const a = point(s, j - 1),
        b = point(s, j)
      B.quad(a, b, [0, b[1], -s], [0, a[1], -s], c, m)
    }
  }
  B.patch(
    49,
    1,
    (u, v) => {
      const s = lerp(0.648, 4.08, u)
      return [v * k * half(s) * 0.938, sheer(s) + 0.017 * (1 - v) + 0.0018, -s]
    },
    0xa45c2b,
    F.teak,
  )
  B.detail(1, () => {
    const strip = list(44, (t) => {
      const s = station(t)
      return beam(s, k, -0.071, 0.0016)
    })
    B.rope(strip, 0.008, nickel, F.chrome, 8)
    B.rope(
      list(43, (t) => beam(station(t), k, 0.0023, 0.056 * half(station(t)))),
      0.0035,
      brass,
      F.bronze,
      6,
    )
    for (let j = 0; j < 10; j++) {
      const s = -1.911 + j * 0.56,
        h = sheer(s)
      B.screw(beam(s, k, -0.073, -0.006), 0.0087, mul(X, k), steel, F.chrome, j + 0.074)
      if (j < 5) {
        B.screw(beam(s, k, 0.001, 0.168), 0.0073, Y, brass, F.bronze, 0.843 * j + 0.313)
        const p = beam(s, k, -0.333, 0.19)
        B.round(p, [0.017, 0.076, 0.03], 0.44, lead, F.iron, 8, 6)
      }
    }
    // Keep the boarding well free. A grab bar covers the engine box
    // and a separate, raised stainless pulpit wraps around the stem.
    const pipe = [
      [0.752, 0.011],
      [0.717, 0.076],
      [0.683, 0.101],
      [0.631, 0.109],
      [0.064, 0.109],
      [0.029, 0.092],
      [0.013, 0.059],
      [0, 0.011],
    ].map(([v, h]) => beam(-1.741 + v, k, h, 0.092))
    B.rope(pipe, 0.019, nickel, F.chrome, 9)
    for (let s of [-1.741, -0.989]) {
      B.rod(beam(s, k, -0.004, 0.092), beam(s, k, 0.015, 0.092), 0.041, nickel, F.chrome, 11, 0.029)
    }
    const raised = (s) => {
      const t = max(0, min(1, (s - 0.91) / 0.623))
      return beam(
        s,
        k,
        0.082 + 0.173 * t * t * (3 - 2 * t) + 0.088 * Math.sin((PI * (s - 0.893)) / 3.203),
        0.074 * half(s) + 0.032,
      )
    }
    const bow = list(34, (u) => raised(lerp(0.928, 4.073, u)))
    bow.push([0, sheer(4.08) + 0.252, -4.08])
    B.rope(bow, 0.0176, nickel, F.chrome, 11)
    for (let s of [0.929, 1.48, 2.433, 3.449, 3.914]) {
      const a = raised(s),
        b = [a[0] * 0.963, sheer(s), -s]
      B.rod(b, a, 0.0157, steel, F.chrome, 10, 0.0138, false)
      B.rod(b, at(b, 0.034), 0.038, nickel, F.chrome, 14, 0.025)
      B.bead(...a, 0.0224, 0.0238, 0.0267, nickel, F.chrome, 9, 5)
    }
    marker(B, beam(1.668, k, 0.002, 0.151), k)
    for (const [s, r, y] of cleats) horn(B, [r * k, y, -s])
    // The name is signwritten in leaf just under the capping rail.
    B.patch(
      12,
      1,
      (u, v) => {
        const s = lerp(1.69, 2.592, k < 0 ? u : 1 - u)
        const w = (0.965 + 0.009 * v) * half(s) + 0.0036
        return [k * w, sheer(s) - 0.333 + 0.117 * v, -s]
      },
      gold,
      F.cheek,
    )
  })
}
function cockpit(B) {
  B.box(0, 0.184, 0.771, 1.814, 0.286, 3.047, deep, F.tyre)
  for (let i = -8; i <= 8; i++) {
    const w = 0.104,
      x = w * i
    B.box(x, 0.318, 0.459, w - 0.0036, 0.028, 2.418, tone(honey, 0.764 + 0.067 * cos(i * 2.73)), F.teak)
  }
  B.box(0, 0.607, 2.199, 1.799, 0.434, 0.122, white, F.hide)
  B.box(0, 0.828, 2.187, 1.848, 0.037, 0.163, teak, F.oak)
  // Double cushions with a rolled welt and a stitched channel over
  // each webbing strap. Separate seat and back panels meet under it.
  B.round([0, 0.502, 1.637], [0.854, 0.162, 0.383], 0.196, indigo, F.hide, 26, 12)
  B.round([0, 0.615, 1.572], [0.867, 0.079, 0.333], 0.298, seat, F.hide, 36, 14)
  B.round([0, 0.742, 1.936], [0.871, 0.197, 0.109], 0.342, seat, F.hide, 32, 16)
  B.detail(1, () => {
    for (const [y, z, w, d] of [
      [0.668, 1.578, 0.854, 0.322],
      [0.582, 1.578, 0.863, 0.332],
      [0.887, 1.942, 0.848, 0.093],
    ]) {
      B.rope(
        list(60, (t) => [soft(cos(t * TAU), 0.362) * w, y, z + soft(sin(t * TAU), 0.372) * d]),
        0.007,
        0xa28358,
        F.stitch,
        6,
        Y,
      )
    }
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.155
      B.round([x, 0.685, 1.572], [0.0763, 0.018, 0.319], 0.524, seat, F.hide, 12, 6)
      B.round([x, 0.748, 1.849], [0.076, 0.157, 0.024], 0.562, seat, F.hide, 12, 8)
      B.bead(x, 0.823, 1.823, 0.008, 0.008, 0.005, honey, F.stitch, 8, 4)
    }
    for (let k of sides) {
      const x = 0.752 * k
      B.round([x, 0.447, 1.215], [0.071, 0.071, 0.033], 0.264, lead, F.iron, 12, 6)
      for (let j = -2; j <= 2; j++) B.box(x, 0.447 + j * 0.018, 1.175, 0.103, 0.009, 0.022, black, F.tyre)
      B.rod([x, 0.327, 1.065], [x, 0.347, 1.065], 0.061, nickel, F.chrome, 15)
      for (let i = 0; i < 6; i++) {
        const t = (TAU * i) / 6
        B.rod(
          [x + 0.038 * cos(t), 0.346, 1.065 + 0.038 * sin(t)],
          [x + 0.038 * cos(t), 0.348, 1.065 + 0.038 * sin(t)],
          0.005,
          black,
          F.tyre,
          6,
        )
      }
    }
  })
}
function foredeck(B) {
  const z = -1.979
  B.round([0, 1.065, z], [0.584, 0.068, 0.593], 0.167, stain, F.teak, 32, 12)
  B.round([0, 1.109, z], [0.559, 0.037, 0.569], 0.192, nickel, F.chrome, 32, 10)
  B.box(0, 1.131, z, 1.051, 0.033, 1.078, black, F.tyre)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.115
    B.box(x, 1.142, z, 0.1113, 0.031, 1.047, tone(honey, 0.782 + 0.103 * cos(i * 2.199)), F.teak)
  }
  B.detail(1, () => {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.115
      for (let s of sides) B.screw([x, 1.158, z + 0.461 * s], 0.0086, Y, brass, F.bronze, i * 0.771 + 0.342)
    }
    B.round([0, 1.162, -1.529], [0.083, 0.011, 0.047], 0.373, steel, F.chrome, 16, 6)
    B.round([0, 1.173, -1.529], [0.061, 0.006, 0.037], 0.281, deep, F.tyre, 16, 6)
    B.rod([0, 1.18, -1.529], [0, 1.188, -1.529], 0.026, brass, F.bronze, 16)
    B.rope(
      list(17, (t) => [0.042 * cos(t * TAU), 1.188, -1.554 + 0.029 * sin(t * TAU)]),
      0.0063,
      steel,
      F.chrome,
      8,
    )
    for (let s of sides) {
      const x = 0.318 * s
      B.box(x, 1.159, -2.488, 0.119, 0.013, 0.077, brass, F.bronze)
      B.rod([x - 0.067, 1.167, -2.521], [x + 0.067, 1.167, -2.521], 0.0135, nickel, F.chrome, 12)
      for (let k of sides)
        B.screw([x + 0.047 * k, 1.165, -2.476], 0.007, Y, nickel, F.chrome, s * k * 0.731)
    }
    coil(B, [0.203, 1.159, -2.073], 0.217, 0.013)
    // Dual foredeck ventilators and a guilloche bow lamp on a teak pad.
    for (let s of sides) {
      const a = [s * 0.351, 1.081, -2.937]
      B.turn(
        a,
        Y,
        [
          [0, 0.069],
          [0.057, 0.067],
          [0.06, 0.061],
          [0.068, 0.058, deep, F.tyre],
          [0.071, 0.081],
          [0.091, 0.079],
          [0.126, 0.058],
          [0.137, 0],
        ],
        nickel,
        F.chrome,
        18,
      )
    }
    const p = [0, sheer(3.624) + 0.012, -3.624]
    B.turn(
      p,
      Y,
      [
        [-0.018, 0.079],
        [0.037, 0.094],
        [0.049, 0.089, nickel, F.chrome],
        [0.109, 0.067, white, F.glow],
        [0.125, 0.081, nickel, F.chrome],
        [0.157, 0.064],
        [0.16, 0],
      ],
      honey,
      F.teak,
      21,
    )
    for (let s of sides) {
      const line = list(31, (u) => {
        const t = lerp(1.321, 3.981, u)
        return beam(t, s, 0.0059, max(0.044, 0.14 * half(t)))
      })
      B.rope(line, 0.0058, stain, F.teak, 6)
    }
  })
}

function instrument(B, i) {
  const [x, y, z, r] = binnacles[i],
    p = [x, y, z],
    o = F.gauge + i
  B.turn(
    p,
    Z,
    [
      [-0.081, r * 1.141],
      [-0.034, r * 1.141],
      [-0.029, r * 1.061, nickel, F.chrome],
      [-0.011, r * 1.061],
      [-0.006, r * 1.103, gold, F.bronze],
      [0, r * 1.114, gold, F.bronze],
      [0.014, r * 1.094, nickel, F.chrome],
      [0.016, r, nickel, F.chrome],
      [0.009, r * 0.96, black, F.tyre],
      [0.002, r * 0.96, black, F.tyre],
      [0, 0, deep, F.tyre],
    ],
    lead,
    F.iron,
    32,
  )
  // Avoid sampling a square of ink past the inner shoulder of the ring.
  const start = B.p.length / 3
  B.patch(48, 1, (u, v) => [x + cos(TAU * u) * r * v, y + sin(TAU * u) * r * v, z + 0.0017], white, o)
  for (let j = start; j < B.p.length / 3; j++) {
    B.st[2 * j] = 0.5 + (0.5 * (B.p[3 * j] - x)) / r
    B.st[2 * j + 1] = 0.5 + (0.5 * (B.p[3 * j + 1] - y)) / r
  }
  B.turn(
    p,
    Z,
    [
      [0.003, 0.131 * r],
      [0.009, 0.132 * r],
      [0.012, 0.11 * r, brass, F.bronze],
      [0.014, 0.07 * r, nickel, F.chrome],
      [0.014, 0, brass, F.bronze],
    ],
    deep,
    F.tyre,
    20,
  )
  B.quad(
    [x - r * 0.043, y - r * 0.218, z + 0.006],
    [x + r * 0.043, y - r * 0.218, z + 0.006],
    [x + r * 0.011, y + r * 0.889, z + 0.006],
    [x - r * 0.011, y + r * 0.889, z + 0.006],
    red,
    F.hand + i,
  )
  for (let k of sides) {
    const pin = [x + r * k * 1.019, y, z + 0.016]
    B.screw(pin, 0.0027, Z, nickel, F.chrome, 0.827 * k)
  }
}
function crashPad(B) {
  // Form the raised dash binnacle with a tooled leather brow. The
  // wheel obscures the original panel, especially at short eye heights.
  B.round([-0.258, 1.208, -0.758], [0.346, 0.062, 0.084], 0.392, deep, F.tyre, 36, 14)
  for (const [x, y, z, r] of binnacles) {
    B.turn(
      [x, y, z],
      Z,
      [
        [-0.233, 0.72 * r],
        [-0.201, r * 1.026],
        [-0.083, r * 1.179],
        [-0.074, r * 1.21, brass, F.bronze],
        [-0.063, r * 1.177],
        [-0.024, r * 1.167],
        [-0.016, r * 1.127],
        [-0.016, r],
      ],
      deep,
      F.tyre,
      32,
    )
    const brow = list(24, (t) => {
      const a = PI * t
      return [x + r * 1.166 * cos(a), y + r * 1.166 * sin(a), z - 0.018 + 0.042 * sin(a)]
    })
    B.rope(brow, 0.006, teak, F.oak, 9, Z)
  }
  const rim = list(46, (t) => screenAt((2 * t - 1) * 2.373, 1))
  B.rope(rim, 0.013, nickel, F.chrome, 9, Y)
  B.rope(
    list(46, (t) => screenAt((2 * t - 1) * 2.373, 0)),
    0.021,
    deep,
    F.tyre,
    10,
    Y,
  )
  B.rope(
    list(46, (t) => screenAt((2 * t - 1) * 2.373, 0.04)),
    0.009,
    honey,
    F.bronze,
    8,
    Y,
  )
  for (let k of sides) {
    for (let t of [1.247, 2.373]) {
      const a = screenAt(k * t, 0),
        b = screenAt(k * t, 1)
      B.rod(a, b, t > 2 ? 0.017 : 0.012, steel, F.chrome, 10)
      B.bead(...b, 0.021, 0.022, 0.019, nickel, F.chrome, 10, 7)
      B.turn(
        a,
        Y,
        [
          [-0.049, 0.034],
          [0.019, 0.034],
          [0.033, 0.024],
          [0.034, 0],
        ],
        lead,
        F.lead,
        10,
      )
    }
    for (let j = 0; j < 4; j++) {
      const q = screenAt(k * (1.653 - 0.432 * j), 0)
      B.screw(at(q, 0.021), 0.009, Y, nickel, F.chrome, 0.79 * j + 0.453)
    }
  }
  const n = [0, -sin(bladeTilt), cos(bladeTilt)]
  B.turn(
    bladeSpindle,
    n,
    [
      [-0.052, 0.014],
      [0.022, 0.014],
      [0.023, 0.011],
      [0.031, 0.01],
      [0.031, 0],
    ],
    lead,
    F.lead,
    14,
  )
  B.plate([-0.713, 1.185, -0.733], mul(X, 0.174), mul(Z, -0.131), F.warning)
}
function dash(B) {
  B.round([0, 0.646, -0.731], [0.85, 0.311, 0.214], 0.222, white, F.hide, 28, 12)
  B.round([0, 0.992, -0.696], [0.862, 0.164, 0.17], 0.26, teak, F.oak, 42, 18)
  B.box(0, 0.991, -0.584, 1.647, 0.278, 0.131, stain, F.oak)
  B.round([0, 1.146, -0.756], [0.89, 0.037, 0.246], 0.237, tone(teak, 0.714), F.oak, 34, 14)
  B.rod([-0.859, 1.141, -0.509], [0.859, 1.141, -0.509], 0.0087, honey, F.bronze, 12)
  B.rod([-0.86, 0.877, -0.517], [0.86, 0.877, -0.517], 0.012, brass, F.bronze, 12)
  B.turn(
    [0.46, 1.172, -0.78],
    Y,
    [
      [0, 0.096],
      [0.019, 0.102],
      [0.033, 0.094, brass, F.bronze],
      [0.036, 0.088, nickel, F.chrome],
      [0.047, 0.086],
      [0.093, 0.078],
      [0.098, 0.072, gold, F.bronze],
      [0.101, 0.064, deep, F.tyre],
      [0.1, 0],
    ],
    navy,
    F.ink,
    26,
  )
  B.detail(1, () => {
    for (let i = 0; i < binnacles.length; i++) instrument(B, i)
    crashPad(B)
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.185
      B.screw([x, 0.883, -0.506], 0.006, Z, nickel, F.chrome, 0.598 * j + 0.27)
      B.screw([x, 1.184, -0.609], 0.009, Y, brass, F.bronze, j * 0.79 + 0.7)
    }
    for (const k of sides) {
      const x = k * 0.89
      B.rope(
        [
          [x, 0.812, -0.58],
          [x, 0.863, -0.552],
          [x, 1.057, -0.557],
          [x, 1.119, -0.571],
          [x, 1.177, -0.617],
          [x, 1.198, -0.679],
          [x, 1.211, -0.826],
          [x, 1.173, -1.048],
          [x, 1.095, -1.189],
          [x, 0.965, -1.319],
        ],
        0.023,
        nickel,
        F.chrome,
        12,
        X,
      )
      B.round([k * 0.637, 0.646, -0.503], [0.129, 0.136, 0.012], 0.391, lead, F.tyre, 18, 8)
      for (let j = -4; j <= 4; j++)
        B.box(k * 0.637, 0.653 + j * 0.026, -0.481, 0.203, 0.008, 0.027, deep, F.tyre)
    }
    B.round([0.682, 1.021, -0.509], [0.096, 0.098, 0.018], 0.228, lead, F.iron, 16, 8)
    B.plate(
      [0.682, 1.07, -0.489],
      X.map((v) => v * 0.164),
      Y.map((v) => v * 0.061),
      F.tag,
    )
    for (let j = -1; j <= 1; j++) {
      const x = 0.684 + j * 0.048
      B.rod([x, 1.011, -0.505], [x, 1.01, -0.484], 0.019, nickel, F.chrome, 14, 0.017)
      B.rod([x, 1.01, -0.481], [x, 1.026, -0.449], 0.005, lead, F.chrome, 9, 0.0075)
      B.bead(x, 1.028, -0.446, 0.009, 0.016, 0.011, j ? black : red, F.ink, 8, 5)
      B.rod([x, 0.968, -0.494], [x, 0.968, -0.487], 0.0078, j ? leaf : red, F.glow, 10)
    }
    B.turn(
      [-0.446, 1.042, -0.523],
      Z,
      [
        [0, 0.022],
        [0.011, 0.026],
        [0.021, 0.021],
        [0.032, 0.015],
        [0.041, 0.015, red, F.ink],
        [0.043, 0, red, F.ink],
      ],
      steel,
      F.chrome,
      15,
    )
    for (let j = 0; j < 3; j++) {
      const x = -0.691 + j * 0.068,
        y = 0.934,
        z = -0.504
      B.rod([x, y, z - 0.036], [x, y, z], 0.0167, lead, F.iron, 14, 0.014)
      B.rod([x, y, z], [x, y + 0.021, z + 0.018], 0.007, nickel, F.chrome, 12)
      B.bead(x, y + 0.023, z + 0.021, 0.009, 0.011, 0.007, red, F.ink, 11, 7)
    }
  })
}
function engine(B) {
  // Pair of sealed tilt rams, transom clamps and the flexible rigging
  // conduit. The motor then steers around the pin at z=2.336.
  for (let k of sides) {
    const x = 0.214 * k
    B.box(x, 0.623, 2.291, 0.083, 0.383, 0.124, lead, F.iron)
    for (let y of [0.541, 0.741]) B.rod([x, y, 2.321], [x, y, 2.366], 0.024, steel, F.chrome, 6)
    B.rod([x, 0.383, 2.26], [x, 0.221, 2.44], 0.037, deep, F.iron, 11)
    B.rod([x, 0.221, 2.44], [k * 0.082, 0.106, 2.546], 0.02, steel, F.chrome, 10)
  }
  const loom = list(29, (u) => [
    0.134 + 0.497 * u,
    0.725 + 0.21 * sin(PI * u) + 0.097 * u,
    2.379 - 0.297 * u,
  ])
  B.rope(loom, 0.028, deep, F.tyre, 12)
  const m = F.motor
  B.round([0, 0.444, 2.569], [0.331, 0.283, 0.293], 0.429, navy, m + F.ink, 28, 16)
  B.round([0, 0.749, 2.561], [0.343, 0.266, 0.31], 0.517, 0x253b4b, m + F.shell, 34, 18)
  B.round([0, 0.659, 2.554], [0.348, 0.128, 0.321], 0.339, deep, m + F.tyre, 28, 12)
  B.round([0, 0.678, 2.548], [0.353, 0.076, 0.329], 0.309, 0xc8cbbe, m + F.ink, 34, 12)
  B.box(0, 0.481, 2.847, 0.461, 0.167, 0.032, deep, m + F.tyre)
  B.box(0, 0.389, 2.862, 0.422, 0.033, 0.033, red, m + F.ink)
  B.round([0, 0.133, 2.522], [0.178, 0.23, 0.233], 0.394, 0x192934, m + F.shell, 17, 10)
  B.round([0, -0.258, 2.609], [0.07, 0.34, 0.201], 0.377, deep, m + F.iron, 16, 10)
  B.round([0, -0.346, 2.71], [0.179, 0.021, 0.291], 0.296, navy, m + F.ink, 18, 6)
  B.detail(1, () => {
    B.plate([0, 0.681, 2.879], mul(X, 0.431), mul(Y, 0.142), m + F.model)
    B.plate([0, 0.854, 2.855], mul(X, 0.196), [0, 0.09, -0.028], m + F.rating)
    for (let i = -7; i <= 7; i++) B.box(i * 0.029, 0.499, 2.868, 0.011, 0.114, 0.021, lead, m + F.iron)
    for (let s of sides) {
      for (let j = -3; j <= 3; j++) {
        const z = 2.496 + j * 0.037
        B.bar([s * 0.26, 0.912, z], [s * 0.289, 0.874, z + 0.019], 0.017, 0.032, Z, black, m + F.tyre)
      }
      B.plate([0.354 * s, 0.678, 2.536], mul(Z, -s * 0.341), mul(Y, 0.138), m + F.model)
    }
    const p = [0, -0.588, 2.74]
    B.turn(
      p,
      Z,
      [
        [-0.311, 0.01],
        [-0.211, 0.067],
        [0.027, 0.073],
        [0.097, 0.039, brass, m + F.bronze],
        [0.157, 0],
      ],
      deep,
      m + F.iron,
      16,
    )
    for (let k = 0; k < 3; k++)
      B.patch(
        12,
        8,
        (u, v) => {
          const r = 0.035 + 0.183 * soft(sin(PI * v), 0.556) * u
          const angle = (TAU * k) / 3 + 0.661 * v - 0.348 * u
          return [cos(angle) * r, p[1] + sin(angle) * r, p[2] + 0.098 + 0.086 * v - 0.051 * u]
        },
        honey,
        F.prop + F.bronze,
      )
  })
}
export function launch() {
  const B = new Shed()
  for (let k of sides) sideshell(B, k)
  cockpit(B)
  foredeck(B)
  dash(B)
  bridge(B)
  engine(B)
  return B.made()
}
