import { gate, tau, dressing } from './bearings.js'
import { pier } from './sites.js'
import { ink as C, finish as M, inc, along } from './iron.js'
import { tickets } from './press.js'
import { curl } from './carving.js'
const { sin, cos, PI } = Math
const b = C.brass,
  g = M.brass,
  r = C.red,
  o = C.spruce,
  k = C.gold,
  i = C.ivory,
  w = C.claret
// Dished shell, embossed tines and a shallow convex enamel centre.
export function sunburst(F, p, radius, face, n = 16) {
  const at = (x, y, z = 0) => inc(p, x * radius, y * radius, z * face * radius)
  const dot = (a, d, z) => at(d * sin(a), d * cos(a), z)
  if (F.relief)
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n,
        d = (PI * 0.741) / n
      const top = dot(t, j % 2 ? 0.77 : 1, 0.034)
      const left = dot(t - d, 0.39, 0.024),
        right = dot(t + d, 0.39, 0.024),
        peak = dot(t, 0.59, 0.097)
      F.quad(left, top, peak, peak, k, g)
      F.quad(peak, top, right, peak, b, g)
      if (F.joinery && j % 2 === 0) F.bulb(inc(top, 0, 0, face * 0.015), 0.031, C.honey, 2, 0.5, j / n)
    }
  const inset = at(0, 0, 0.14)
  const a = radius * 0.464
  F.ellipsoid(inset, a, a, a * 0.38, k, M.brassLit, F.joinery ? 24 : 10, F.joinery ? 12 : 5)
  if (!F.relief) return
  F.rim(at(0, 0, 0.125), a, 0.029, b, g, F.joinery ? 36 : 18, 5)
  if (F.joinery) F.rim(at(0, 0, 0.266), a * 0.67, 0.01, C.cream, g, 24, 4)
}
function turrets(F) {
  const fine = F.joinery,
    mid = F.relief
  // The roof and lantern sit on a square gallery over each ticket desk.
  F.box(0, 0.364, 0, 2.414, 1.224, 2.254, o, M.wood)
  F.box(0, 0.071, 0, 2.647, 0.267, 2.511, C.gun, M.steel)
  F.box(0, 1.001, 0, 2.715, 0.129, 2.457, r, M.wood)
  F.box(0, 2.73, 0, 2.568, 0.673, 2.383, w)
  F.box(0, 3.134, 0, 2.997, 0.234, 2.816, r)
  const half = tau / 8
  for (let j = 0; j < 4; j++) {
    const s = j * PI * 0.5
    F.origin(0, 0, 0, s)
    const dx = j % 2 ? 1.056 : 1.158,
      dz = j % 2 ? 1.143 : 1.058
    const width = dx * 2
    F.box(dx, 1.754, dz, 0.153, 1.472, 0.162, o)
    F.quad(
      [-1.527, 3.24, 1.527],
      [1.527, 3.24, 1.527],
      [0.436, 4.386, 0.436],
      [-0.436, 4.386, 0.436],
      j % 2 ? r : o,
      M.canvasLit,
      2.92,
      1.58,
    )
    F.beam([1.527, 3.234, 1.527], [0.436, 4.386, 0.436], 0.094, b, g)
    if (!mid) continue
    F.box(0, 0.53, dz + 0.111, width - 0.114, 0.623, 0.03, w)
    F.box(0, 0.536, dz + 0.144, width - 0.314, 0.441, 0.047, r)
    F.box(0, 1.043, dz + 0.174, width + 0.367, 0.039, 0.107, k, g)
    F.box(0, 0.24, dz + 0.129, width + 0.114, 0.053, 0.054, k, g)
    F.box(0, 3.026, 1.469, 2.986, 0.046, 0.064, k, g)
    F.box(0, 3.243, 1.463, 2.984, 0.055, 0.055, k, g)
    F.box(0, 2.419, dz + 0.142, width + 0.347, 0.074, 0.082, b, g)
    F.board(0, 2.719, dz + 0.178, 1.724, 0.638, tickets.tickets, 1, M.backlit)
    // A bank of indoor bulbs lights the clerk's face.
    F.box(0, 2.347, dz - 0.077, width * 0.725, 0.046, 0.207, C.bulb, M.lit)
    F.bulbs([-1.364, 3.157, 1.516], [1.378, 3.157, 1.516], fine ? 16 : 8, 0.061, C.bulb, 2, 0.783, j * 0.5)
    F.bulbs([1.483, 3.257, 1.527], [0.442, 4.389, 0.49], fine ? 9 : 5, 0.053, C.honey, 1, 0.531, j * 0.25)
    if (!fine) continue
    // Routed muntins, sash rail and the little brass wicket.
    for (const v of [-1, 1]) {
      F.box(v * 0.828, 1.73, dz + 0.023, 0.061, 1.37, 0.062, b, g)
      F.box(v * 0.673, 2.719, dz + 0.17, 0.046, 0.586, 0.06, o)
      for (let u of [0.174, 0.471, 0.694, 0.786]) {
        const a = v * u * dx
        F.box(a, 0.531, dz + 0.185, 0.021, 0.434, 0.021, C.brass, g)
      }
      F.box(v * 0.513, 1.958, dz, 0.055, 0.845, 0.046, o)
      F.box(v * 0.513, 1.55, dz, 0.079, 0.034, 0.081, k, g)
      F.rim([v * 0.632, 0.537, dz + 0.181], 0.118, 0.024, k, g, 16, 6)
    }
    F.box(0, 2.066, dz, 0.981, 0.047, 0.072, o)
    F.box(0, 2.23, dz, width, 0.067, 0.082, b, g)
    F.rod([dx, 1.03, dz], [dx, 2.479, dz], 0.109, r, 0, 10)
    for (let y of [1.108, 1.213, 1.451, 2.285, 2.402]) F.tube(dx, y, dz, 0.122, 0.053, C.gold, g, 12)
    // Printed wristbands, rolls of blanks and clicker.
    F.box(-0.414, 1.12, dz - 0.052, 0.349, 0.123, 0.248, C.wood, M.wood)
    for (let a = 0; a < 4; a++) {
      let x = -0.516 + a * 0.069
      F.box(x, 1.189, dz - 0.037, 0.051, 0.026, 0.17, i)
      F.box(x, 1.202, dz + 0.036, 0.052, 0.003, 0.018, r)
    }
    for (let a = 0; a < 2; a++) {
      let x = 0.436 + 0.147 * a
      F.tube(x, 1.105, dz - 0.091, 0.066, 0.092, a ? i : k, 0, 16)
      F.tube(x, 1.148, dz - 0.091, 0.036, 0.016, C.deep, 0, 11)
    }
    F.box(0, 1.075, dz + 0.071, 0.411, 0.022, 0.244, b, g)
    F.box(0, 1.086, dz + 0.027, 0.279, 0.011, 0.021, C.black)
    for (let a = 0; a < 5; a++) {
      let x = 0.204 * a - 0.412
      F.beam([x * 2.93, 3.248, 1.529], [x * 0.89, 4.381, 0.437], 0.038, b, g)
    }
  }
  F.origin(0, 0, 0)
  const n = fine ? 24 : mid ? 14 : 8
  F.spin(
    [0, 4.28, 0],
    [
      [0, 0.643],
      [0.223, 0.604, b, g],
      [0.28, 0.451, o],
      [0.715, 0.291, C.ivory, M.lit],
      [0.732, 0.442, b, g],
      [1.176, 0.124, o],
      [1.22, 0.148, k, g],
      [1.34, 0.09, b, g],
    ],
    o,
    0,
    n,
  )
  if (mid)
    for (let a = 0; a < 8; a++) {
      const x = sin(half * a),
        z = cos(half * a)
      F.rod([0.42 * x, 4.518, 0.42 * z], [0.297 * x, 5.021, 0.297 * z], 0.043, b, g, 6, false)
    }
  F.rod([0, 5.581, 0], [0, 6.845, 0], 0.046, k, g, mid ? 8 : 4, false)
  F.ellipsoid([0, 6.847, 0], 0.123, 0.142, 0.123, k, M.brassLit, n, 6)
  F.bulb([0, 6.918, 0.109], 0.125, C.bulb, 0, 0.873)
  banner(F, 0, 6.684, 0, 1.366, 0.733, r)
}
// A billowing swallow-tail. Four creases are enough to carry light
// down its length, including when the sun is coming from behind.
export function banner(F, x, y, z, length, height, tint) {
  const count = F.joinery ? 16 : F.relief ? 9 : 4
  const cloth = (u, v) => [
    x + length * (u - 0.148 * (1 - 2 * Math.abs(0.5 - v)) * u ** 5),
    y - height * (v + 0.158 * u - 0.074 * sin(u * 6.79 + v * 0.371) * u),
    z + length * 0.113 * sin(7.238 * u - v * 0.415) * u,
  ]
  for (let j = 0; j < count; j++) {
    const a = j / count,
      c = (j + 1) / count
    for (let [l, h] of [
      [0, 0.5],
      [0.5, 1],
    ]) {
      F.quad(
        cloth(a, l),
        cloth(c, l),
        cloth(c, h),
        cloth(a, h),
        tint,
        M.canvasLit,
        length / count,
        height * 0.5,
      )
      if (F.joinery) {
        const v = l ? 0.947 : 0.048
        F.beam(cloth(a, v), cloth(c, v), 0.021, k, g)
      }
    }
  }
}
function arch(F) {
  const fine = F.joinery,
    mid = F.relief
  const centre = 5.269,
    width = 7.632,
    height = 1.624
  const shoulder = 4.474,
    base = pier - 0.614
  F.box(0, centre, 0, width + 0.23, height + 0.18, 0.417, w)
  for (let face of [-1, 1]) {
    const z = face * 0.273,
      sign = width * 0.5 + 0.021
    F.board(0, centre, z, width, height, tickets.banner, face, M.backlit)
    for (let s of [-1, 1]) {
      const x = s * sign
      const y = centre + s * (height * 0.5 + 0.035)
      F.box(0, y, z - face * 0.047, sign * 2 + 0.14, 0.143, 0.073, b, g)
      F.box(x, centre, z - face * 0.047, 0.151, height + 0.114, 0.074, b, g)
      if (mid) {
        F.bulbs(
          [-sign, y, z + 0.042 * face],
          [sign, y, z + 0.042 * face],
          fine ? 42 : 21,
          0.058,
          C.bulb,
          2,
          0.921,
          s * 0.213,
        )
        F.bulbs(
          [x, centre - height * 0.5, z + 0.024 * face],
          [x, centre + height * 0.5, z + 0.024 * face],
          fine ? 9 : 5,
          0.058,
          C.bulb,
          2,
          0.991,
          s * 0.11,
        )
      }
    }
    for (let j of [-1, 1]) {
      const x = j * base,
        c = face * 0.336
      const lower = [x, 3.119, c],
        crest = [j * 3.815, shoulder + 0.168, c],
        upper = [j * 3.79, 5.902, c]
      F.beam(lower, crest, 0.17, o)
      F.beam(lower, upper, 0.192, r)
      if (!mid) continue
      F.beam(inc(lower, 0.087 * j), inc(upper, 0.071 * j), 0.091, k, g)
      for (let a of [0.23, 0.42, 0.61, 0.8]) {
        const l = along(lower, crest, a)
        const u = along(lower, upper, a)
        F.beam(l, u, 0.054, o)
      }
      F.bulbs(
        inc(lower, 0, 0, 0.14 * face),
        inc(upper, 0, 0, 0.14 * face),
        fine ? 24 : 10,
        0.066,
        C.bulb,
        2,
        0.985,
      )
      const fillet = [
        [j * 4.738, 3.201, c],
        [j * 4.181, 3.897, c],
        [j * 3.677, 4.188, c],
        [j * 3.174, 4.232, c],
        [j * 2.836, 4.096, c],
        [j * 2.873, 3.874, c, 0.867],
        [j * 3.113, 3.843, c, 0.62],
        [j * 3.187, 4.001, c, 0.558],
        [j * 3.041, 4.051, c, 0.287],
      ]
      curl(F, fillet, 0.062, k, g, fine ? 9 : 6, fine ? 4 : 2)
      const p = [j * 3.68, 4.128, c]
      sunburst(F, p, 0.351, face, 11)
      if (fine)
        for (let d = 0; d < 8; d++) {
          const a = 0.97 + 0.19 * d
          const start = [j * (3.93 + 0.41 * cos(a)), 4.164 + 0.31 * sin(a), c]
          F.rod(start, inc(start, j * 0.169, 0.13, 0.103 * face), 0.023, k, g, 6, false, 0.056)
        }
    }
    const top = [0, 6.215, face * 0.186]
    if (mid) {
      sunburst(F, top, 0.741, face, 22)
      for (let j of [-1, 1])
        for (let u = 0; u < 3; u++) {
          const y = 6.288 + u * 0.116
          const feather = [
            [0.208 * j, y, face * 0.166],
            [0.71 * j, y + 0.167, face * 0.166],
            [1.316 * j, y + 0.073, face * 0.154],
            [j * (2.047 + u * 0.371), y - 0.094 - u * 0.116, face * 0.116],
          ]
          curl(F, feather, 0.072 - 0.011 * u, u === 2 ? k : r, g, fine ? 8 : 5, 3)
        }
    }
  }
  if (mid)
    for (let j of [-1, 1]) {
      for (let a = 0; a <= 6; a++) {
        const at = (f) => along([j * base, 3.112, f * 0.33], [j * 3.79, 5.902, f * 0.33], a / 6)
        F.beam(at(1), at(-1), 0.079, b, g)
      }
    }
}
export function gateway(add) {
  const y = 110.537
  const at = (x, f) => ({ ...dressing(gate.x + x, y, gate.z, f), flat: true })
  add('gate', arch, [at(0, 0)], [26, 85, 532], [15, 44, 316])
  add('kiosk', turrets, [at(-pier, 0), at(pier, 0)], [12, 44, 426], [8, 24, 201])
}
