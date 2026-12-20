import { tau } from './bearings.js'
import { radial, inc, ink as C, finish as M } from './iron.js'
import { curl, cords } from './carving.js'
import { tickets } from './press.js'
const { sin, cos, tan, PI, abs, hypot } = Math
const gold = C.gold,
  polish = M.brass,
  red = C.red,
  wine = C.claret,
  ocean = C.spruce,
  cream = C.cream
const copper = C.brass
export const ways = 14
export const plane = 7.462
export const archWidth = 2 * plane * tan(PI / ways)
// Small painting on a turned oval shield, with an inlaid rim.
export function portrait(F, x, y, z, w, h, n = 28, depth = 0.064) {
  const [l, t, a, b] = tickets.view
  for (let i = 0; i < n; i++) {
    const p = (i * tau) / n,
      q = ((i + 1) * tau) / n
    const low = (u, k = 1) => [x + w * k * sin(u), y - h * k * cos(u), z]
    const d = F.st.length
    F.quad(low(p), low(q), [x, y, z + depth * 0.379], [x, y, z + depth * 0.379], 0xffedc4, -6)
    const U = a * (0.5 - 0.037),
      V = b * (0.5 - 0.071)
    const X = l + a * 0.5,
      Y = 2048 - t - b * 0.5
    const uv = [X + U * sin(p), Y - V * cos(p), X + U * sin(q), Y - V * cos(q), X, Y, X, Y]
    for (let j = 0; j < 8; j++) F.st[d + j] = uv[j] / 2048
    const radius = [sin(p), -cos(p), 22]
    F.soften(radius, [sin(q), -cos(q), 22], [0, 0, 1], [0, 0, 1])
    F.quad(low(p, 1.111), low(q, 1.111), low(q), low(p), gold, polish)
    if (F.joinery) {
      F.beam(low(p), low(q), 0.024, copper, polish)
      F.beam(low(p, 1.129), low(q, 1.129), 0.03, copper, polish)
      if (i % 2 === 0) F.bulb(inc(low(p, 1.166), 0, 0, 0.046), 0.027, C.bulb, 0, 0.663)
    }
  }
}
function garland(F, side, z) {
  let outer = [
    [0.296, 3.262],
    [0.648, 3.268],
    [0.966, 3.169],
    [1.196, 3.165],
    [1.35, 3.306],
    [1.338, 3.463],
    [1.227, 3.518],
    [1.13, 3.451],
    [1.177, 3.357],
    [1.246, 3.378],
  ]
  let inner = [
    [0.53, 3.879],
    [0.852, 3.746],
    [1.091, 3.737],
    [1.284, 3.815],
    [1.377, 3.791],
    [1.49, 3.678],
  ]
  const trace = (which, r, c, dy = 0) =>
    curl(
      F,
      which.map(([x, y]) => [x * side, y + dy, z]),
      r,
      c,
      polish,
      6,
      2,
      0.441,
    )
  if (!F.joinery) {
    cords(
      F,
      outer.slice(0, 7).map(([x, y]) => [x * side, y, z]),
      0.039,
      gold,
      polish,
      4,
    )
    return
  }
  trace(outer, 0.041, gold)
  trace(inner, 0.026, copper)
  trace(inner, 0.018, gold, 0.056)
  F.ellipsoid(
    [0.926 * side, 3.423, z],
    0.12,
    0.164,
    0.043,
    red,
    M.cloud,
    11,
    7,
    -PI * 0.5,
    PI * 0.5,
    0.456 * side,
  )
  for (let j = 0; j < 7; j++) {
    const a = (j * tau) / 7,
      x = 0.926 * side + 0.233 * sin(a),
      y = 3.423 - 0.212 * cos(a)
    F.ellipsoid([x, y, z], 0.046, 0.118, 0.024, j % 2 ? gold : cream, polish, 7, 4, -PI * 0.5, PI * 0.5, a)
  }
  F.bulb([0.926 * side, 3.423, z + 0.071], 0.071, C.bulb, 1, 0.914, 0)
}
// One bay of the fascia, sockets, gilding, flutes and curved trim.
export function cornice(F) {
  const fine = F.joinery,
    mid = F.relief
  const width = archWidth,
    h = width * 0.5,
    n = fine ? 28 : mid ? 16 : 8
  F.box(0, 3.621, -0.037, width, 0.848, 0.197, wine)
  function flute(t, y, delta, z = 0) {
    return [(t - 0.5) * width, y + delta * (0.5 - 0.5 * cos(t * tau)), z]
  }
  for (let j = 0; j < n; j++) {
    const a = j / n,
      b = (j + 1) / n
    const panel = (y1, u, y2, v, col, z, m = 0) => {
      F.quad(
        flute(a, y1, u, z),
        flute(b, y1, u, z),
        flute(b, y2, v, z),
        flute(a, y2, v, z),
        col,
        m,
        width / n,
        abs(y2 - y1),
      )
    }
    panel(3.101, -0.218, 4.002, 0.392, red, 0.074, 5)
    panel(3.197, -0.174, 3.962, 0.328, wine, 0.087)
    panel(3.34, -0.197, 3.845, 0.309, 0x126661, 0.094)
    panel(3.351, -0.196, 3.829, 0.308, ocean, 0.102)
    panel(3.063, -0.201, 3.109, -0.215, gold, 0.093, polish)
    panel(4.01, 0.374, 4.048, 0.378, gold, 0.092, polish)
    if (mid) {
      const end = (y, r, depth, w, c, m = 0) => {
        const l = flute(a, y, r, depth),
          k = flute(b, y, r, depth)
        F.beam(l, k, w, c, m)
      }
      end(3.063, -0.212, 0.116, 0.071, copper, polish)
      end(4.017, 0.378, 0.126, 0.074, copper, polish)
      end(3.301, -0.189, 0.143, 0.038, gold, polish)
      end(3.828, 0.311, 0.141, 0.036, gold, polish)
    }
    if (j % 2 === 0 || mid) {
      F.bulb(flute(a, 3.148, -0.196, 0.149), mid ? 0.048 : 0.082, C.bulb, 1, 0.888, a)
      F.bulb(flute(a, 3.917, 0.362, 0.143), mid ? 0.051 : 0.082, C.bulb, 2, 0.678, a)
    }
  }
  if (mid) {
    for (let s of [-1, 1]) garland(F, s, 0.138)
    F.box(-h, 3.567, 0.031, 0.184, 1.042, 0.254, ocean)
    F.box(-h, 3.574, 0.156, 0.126, 0.741, 0.117, copper, polish)
    for (let k = -2; k <= 2; k++) {
      const y = 3.58 + k * 0.131
      F.box(-h, y, 0.212, 0.084, 0.084, 0.031, cream, M.lit)
      F.bulb([-h, y, 0.258], 0.047, C.bulb, 0, 0.822)
    }
    for (let k of [-1, 1]) F.box(-h, 3.579 + k * 0.419, 0.056, 0.251, 0.114, 0.236, cream)
  }
  portrait(F, 0, 3.616, 0.186, 0.627, 0.383, fine ? 38 : mid ? 21 : 12)
}
const sideR = 7.556
// Outer canvas is cut radial to the spindle. The scalloped skirt
// sits below the board, with contrasting biases on both faces.
export function canopy(F) {
  const fine = F.joinery,
    medium = F.relief
  const strips = 56
  const bottom = (a, r, y) => radial(r, a, y)
  const root = [0, 0, 0]
  for (let j = 0; j < strips; j++) {
    const a = (j * tau) / strips,
      b = ((j + 1) * tau) / strips
    const c = j % 2 ? cream : 0xc4212b
    const dome = medium
      ? [
          [0.314, 7.178],
          [1.018, 6.409],
          [2.232, 5.702],
          [4.72, 4.956],
          [6.216, 4.601],
          [sideR, 4.128],
        ]
      : [
          [0.314, 7.178],
          [2.232, 5.702],
          [sideR, 4.128],
        ]
    for (let i = 0; i < dome.length - 1; i++) {
      const [d, h] = dome[i],
        [e, f] = dome[i + 1]
      const panels = fine ? 3 : 1
      const wave = (k, id) => {
        const angle = a + k * (b - a)
        const swell = sin(k * PI) * id * 0.0128
        const r = id === d ? d : e,
          top = id === d ? h : f
        return radial(r + swell * 0.237, angle, top + swell)
      }
      for (let k = 0; k < panels; k++) {
        let l = k / panels,
          u = (k + 1) / panels
        const measure = hypot(e - d, h - f)
        F.quad(
          wave(l, d),
          wave(u, d),
          wave(u, e),
          wave(l, e),
          c,
          M.canvasLit,
          ((e + d) * 0.5 * (b - a)) / panels,
          measure,
        )
        const normal = (v) => radial(h - f, a + (b - a) * v, e - d)
        const left = normal(l),
          right = normal(u)
        F.soften(left, right, right, left)
      }
      if (fine || (medium && j % 2 === 0)) F.beam(wave(0, d), wave(0, e), 0.028, copper, polish)
      if (fine && j % 4 === 0 && i > 1)
        F.bulbs(
          inc(wave(0, d), 0, 0.056),
          inc(wave(0, e), 0, 0.056),
          6,
          0.047,
          C.bulb,
          2,
          0.468,
          i * 0.131,
          false,
        )
    }
    if (medium && j % 2 === 0) {
      F.beam(bottom(a, 0.912, 5.971), bottom(a, 7.531, 3.581), 0.093, gold, polish)
      F.beam(bottom(a, 1.787, 3.53), bottom(a, 7.537, 3.47), 0.102, ocean)
      if (fine) {
        F.bulbs(bottom(a, 1.922, 3.423), bottom(a, 7.259, 3.369), 13, 0.041, C.bulb, 1, 0.637, j / 14)
        F.beam(bottom(a, 3.16, 3.524), bottom(a, 5.078, 4.389), 0.082, copper, polish)
      }
    }
    const q = medium ? 6 : 1
    for (let i = 0; i < q; i++) {
      const left = a + ((b - a) * i) / q,
        right = a + ((b - a) * (i + 1)) / q
      const bottomPoint = (t, m) => radial(7.391, t, 2.986 - 0.227 * sin((PI * m) / q))
      const p = bottomPoint(left, i),
        r = bottomPoint(right, i + 1)
      F.quad(
        p,
        r,
        radial(7.391, right, 3.237),
        radial(7.391, left, 3.237),
        c,
        M.canvasLit,
        0.837 / q,
        0.362,
      )
      if (medium) F.beam(p, r, 0.026, gold, polish)
    }
  }
  F.spin(
    root,
    [
      [3.328, 7.339],
      [3.439, 7.447, cream],
      [3.477, 7.366, copper, polish],
      [3.817, 7.416, ocean],
      [3.89, 7.429, gold, polish],
      [4.126, 7.654, red],
      [4.212, 7.671, gold, polish],
    ],
    red,
    0,
    56,
  )
  F.spin(
    root,
    [
      [6.563, 0.851],
      [6.669, 1.063, copper, polish],
      [6.758, 0.911, red],
      [6.871, 0.796, cream],
      [7.111, 0.584, ocean],
      [7.293, 0.479, gold, polish],
      [7.32, 0.518, copper, polish],
      [7.399, 0.418, cream],
      [7.43, 0.167, red],
    ],
    red,
    0,
    medium ? 32 : 15,
  )
  F.tube(0, 7.332, 0, 0.117, 0.961, copper, polish, medium ? 12 : 7, 0.062)
  F.ellipsoid([0, 7.835, 0], 0.264, 0.354, 0.264, gold, polish, medium ? 18 : 9, medium ? 10 : 5)
  F.tube(0, 8.142, 0, 0.073, 1.339, copper, polish, 10, 0.033)
  F.ellipsoid([0, 9.475, 0], 0.074, 0.084, 0.074, gold, polish, 10, 6)
  F.bulb([0, 9.52, 0], 0.142, C.bulb, 0, 0.939)
  if (medium) {
    for (let i = 0; i < 28; i++) {
      const b = (tau * i) / 28
      F.bulb(radial(0.956, b, 6.779), 0.064, C.bulb, 2, 0.941, i / 28)
      if (fine) F.rod(radial(1.028, b, 6.718), radial(0.457, b, 7.308), 0.026, gold, polish, 6, false)
    }
  }
  // The silk pennant is a single curved, tapering membrane. Both
  // surfaces are lit, with a metallic bias binding at the trailing edge.
  const knot = (t, h) => [
    0.019 + 2.137 * t,
    9.164 - 0.339 * t + 0.162 * sin(t * 5.391) + h * (1 - t),
    0.219 * sin(t * 6.431),
  ]
  for (let j = 0; j < 14; j++) {
    const a = j / 14,
      b = (j + 1) / 14
    F.quad(
      knot(a, -0.627),
      knot(b, -0.627),
      knot(b, 0.158),
      knot(a, 0.158),
      red,
      M.canvasLit,
      0.149,
      0.711 * (1 - a),
    )
    if (medium) {
      F.beam(knot(a, -0.621), knot(b, -0.621), 0.018, gold, polish)
      F.beam(knot(a, 0.154), knot(b, 0.154), 0.018, gold, polish)
    }
  }
}
