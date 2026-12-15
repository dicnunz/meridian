// A brass transit instrument. Its barrel is made along +Y in
// instrument coordinates. The entire tube, glass, plate holder, finder,
// hand wheels, vanes and ladder turn together about the declination axis.
import { M, tau, jewel, circle, disc, blade } from '../../bell/iron.js'
import { turned, pivot, patch, pipe, pathOf } from '../../craft.js'
import { bm, brass, gold, black, chrome, iron, flame, walnut } from './works.js'
import { pale, ivory, blackwood, jade, shade, marine, leaf, bronze, plaque } from './rotunda.js'
import { S } from '../patina.js'
const { PI, cos, sin } = Math
export const altitude = (54 * PI) / 180
export const axis = 8.183
const green = 0x266861,
  cop = 0xaa6835,
  glint = 0xffd471
export function sightline(s) {
  s.place('refractor', 0, axis, 0, 0, -3, 0, PI * 0.5 - altitude)
  for (let e of bm) {
    s.place('setting', 1.609 * e, axis, 0, e * PI * 0.5)
    s.place('vernier', 2.083 * e, axis, 0, e * PI * 0.5, -11, 0, 0, -0.0163 * e, 0.821)
  }
}
function lens(b, k) {
  const n = k === 2 ? 47 : k ? 24 : 10
  const rotate = (arr, c, m = M.brass) => turned(b, 0, 0, 0, arr, c, m, n)
  const band = (y, r, h, c, m = M.brass, d = 0.059) => {
    const a = r - d
    rotate(
      [
        [a, y],
        [r, y],
        [r, y + h],
        [a, y + h],
      ],
      c,
      m,
    )
  }
  rotate(
    [
      [0.0, -7.531],
      [0.248, -7.531],
      [0.27, -7.214],
      [0.396, -7.037],
      [0.567, -6.724],
      [0.632, -6.623],
      [0.722, -1.087],
      [0.734, 3.529],
      [0.843, 14.019],
      [0.931, 14.166],
      [0.915, 14.945],
      [0.772, 14.969],
      [0.751, 14.428],
      [0, 14.421],
    ],
    green,
    M.paint,
  )
  for (let [t, r, h] of [
    [-6.751, 0.664, 0.395],
    [-4.61, 0.739, 0.184],
    [-1.521, 0.834, 0.294],
    [0.924, 0.835, 0.321],
    [4.134, 0.855, 0.191],
    [8.817, 0.927, 0.199],
    [13.638, 0.96, 0.24],
    [14.847, 0.984, 0.182],
  ]) {
    band(t, r, h, leaf, M.brass, 0.123)
    if (k === 2) {
      band(t + 0.036, r + 0.016, 0.037, bronze)
      band(t + h - 0.053, r + 0.014, 0.024, brass)
      for (let i = 0; i < 14; i++) {
        const a = (i * tau) / 14
        jewel(
          b,
          (r + 0.016) * sin(a),
          t + h * 0.5,
          (r + 0.016) * cos(a),
          0.032,
          0.034,
          black,
          M.steel,
          6,
          3,
        )
      }
    }
  }
  if (!k) return
  // Objective cell, retaining ring, curved glass and anti-glare vanes.
  band(14.503, 0.814, 0.116, bronze, M.iron, 0.061)
  band(14.716, 0.821, 0.044, black, M.iron, 0.071)
  patch(
    b,
    n,
    8,
    (u, v) => {
      const r = 0.769 * v,
        a = tau * u,
        h = 14.552 - r * r * 0.127
      return [
        [r * sin(a), h, r * cos(a)],
        [0.247 * r * sin(a), 1, 0.247 * r * cos(a)],
        0.5 + 0.5 * v * sin(a),
        0.5 + 0.5 * v * cos(a),
      ]
    },
    0x192052,
    S.optic,
  )
  for (let i = 0; i < 4; i++) {
    const y = -6.941 - 0.168 * i,
      r = 0.561 - 0.082 * i
    band(y, r, 0.114, i % 2 ? brass : black, i % 2 ? M.brass : M.iron, 0.073)
  }
  band(-7.518, 0.327, 0.103, gold)
  band(-7.581, 0.287, 0.061, black, M.rubber)
  band(-7.633, 0.234, 0.051, brass, M.brass, 0.145)
  patch(
    b,
    n,
    4,
    (u, v) => {
      let r = 0.146 * v,
        a = tau * u,
        d = -7.717 + 0.482 * r * r
      return [
        [r * sin(a), d, r * cos(a)],
        [r * sin(a), -1, r * cos(a)],
        0.5 + 0.5 * v * sin(a),
        0.5 + 0.5 * v * cos(a),
      ]
    },
    0x263756,
    S.optic,
  )
  for (let s of bm) {
    const x = s * 0.738
    b.beam([x, -1.083, 0.0], [s * 0.718, -5.26, 0.0], 0.082, bronze, M.brass)
    for (let t of bm) {
      b.beam([x * t, -4.518, 0], [t * s * 0.348, -6.953, 0.064 * t], 0.054, brass, M.brass)
    }
    b.beam([0.684 * s, 1.124, 0.222], [1.284 * s, 5.682, 0.0], 0.071, brass, M.brass)
    b.beam([1.284 * s, 5.682, 0], [0.812 * s, 13.673, 0], 0.061, brass, M.brass)
    b.box(0.971 * s, 5.638, 0, 0.817, 0.146, 0.133, marine, M.iron)
    b.beam([0.727 * s, 8.903, 0], [1.102 * s, 8.903, 0], 0.119, bronze, M.brass)
    b.beam([s * 0.147, 5.821, 0.974], [s * 0.134, 13.674, 0.876], 0.038, leaf, M.brass)
    b.box(s * 0.147, 5.821, 0.849, 0.122, 0.267, 0.313, marine, M.iron)
    b.beam([0.706 * s, 0.0, 0.0], [0.974 * s, 0.0, 0.0], 0.412, bronze, M.brass)
  }
  // Offset guide scope with two locking clamps.
  for (let y of [-4.621, -1.387]) {
    b.box(0.0, y, 0.863, 0.271, 0.207, 0.541, marine, M.iron)
    b.tube(0, y - 0.157, 1.081, 0.264, 0.313, gold, M.brass, n >> 1)
  }
  b.tube(0, -5.761, 1.081, 0.162, 5.647, brass, M.brass, n)
  b.tube(0, -6.573, 1.081, 0.102, 0.893, black, M.iron, n >> 1)
  b.tube(0, -6.657, 1.081, 0.129, 0.143, brass, M.brass, n >> 1)
  b.tube(0, -0.321, 1.081, 0.22, 0.477, marine, M.iron, n >> 1)
  if (k === 2) {
    for (let i = 0; i <= 10; i++) {
      const a = (tau * i) / 11
      b.tube(0.884 * cos(a), 14.888, 0.884 * sin(a), 0.039, 0.164, bronze, M.brass, 6)
    }
    for (let e of bm) {
      pivot(b, e * 0.342, -7.164, 0, e * PI * 0.5, () => {
        b.box(0.0, 0.0, 0.0, 0.087, 0.177, 0.623, brass, M.brass)
        circle(b, 0.0, 0.0, 0.312, 0.191, 0.039, 0.048, blackwood, M.wood, 22)
        disc(b, 0, 0.0, 0.314, 0.081, brass, M.brass, 12)
        for (let j = 0; j < 6; j++) {
          const a = (tau * j) / 6
          b.beam([0, 0, 0.314], [0.184 * sin(a), 0.184 * cos(a), 0.314], 0.023, gold, M.brass)
          jewel(b, 0.196 * sin(a), 0.196 * cos(a), 0.314, 0.038, 0.041, bronze, M.brass, 7, 4)
        }
        b.box(0, 0.0, 0.316, 0.091, 0.089, 0.119, brass, M.brass)
      })
    }
    for (let [r, y, c] of [
      [0.661, -3.43, leaf],
      [0.747, 2.791, bronze],
      [0.798, 6.536, leaf],
      [0.838, 11.082, gold],
    ]) {
      band(y, r + 0.037, 0.089, c, M.brass)
      for (let i = 0; i < 5; i++) band(y + 0.117 + i * 0.037, r + 0.017, 0.016, c)
    }
    // Drawtube, focus chain and the two rods which pass behind it.
    for (let e of bm) {
      const path = pathOf(21, (u) => [
        0.379 * e + 0.427 * sin(u * PI) * e,
        -7.211 + 1.947 * u,
        0.216 + 0.323 * sin(u * PI),
      ])
      pipe(b, path, 0.021, blackwood, M.rubber, 6)
      pipe(
        b,
        pathOf(26, (u) => [
          0.349 * e + 0.119 * sin(tau * u),
          -7.169 + 2.953 * u,
          0.443 + 0.509 * sin(u * PI),
        ]),
        0.016,
        brass,
        M.brass,
        6,
      )
      for (let i = 0; i < 7; i++)
        b.tube(0.291 * e, -6.721 + i * 0.054, 0.458, 0.049, 0.033, chrome, M.steel, 7)
    }
  }
}
function mount(b, k) {
  const n = k === 2 ? 64 : k ? 31 : 13
  const lathe = (p, c, m = M.iron) => turned(b, 0, 0, 0, p, c, m, n)
  lathe(
    [
      [3.087, 0.477],
      [3.1, 0.696],
      [3.028, 0.806],
      [2.72, 0.828],
      [2.669, 1.079],
      [2.221, 1.105],
      [2.047, 1.201],
      [1.267, 1.272],
    ],
    jade,
  )
  lathe(
    [
      [1.913, 1.212],
      [1.779, 1.446],
      [1.534, 1.543],
      [1.171, 2.489],
      [1.171, 3.314],
      [1.466, 3.407],
      [1.439, 3.913],
      [1.052, 4.147],
      [0.891, 5.312],
      [1.197, 5.474],
      [1.19, 5.787],
      [0, 5.788],
    ],
    marine,
  )
  lathe(
    [
      [2.917, 0.786],
      [2.917, 0.841],
      [2.693, 0.841],
      [2.64, 0.895],
    ],
    leaf,
    M.brass,
  )
  lathe(
    [
      [1.242, 3.129],
      [1.311, 3.198],
      [1.31, 3.346],
      [1.203, 3.392],
    ],
    cop,
    M.brass,
  )
  if (k) {
    lathe(
      [
        [3.133, 0.61],
        [3.141, 0.686],
        [3.134, 0.701],
      ],
      flame,
      M.bulb,
    )
    for (let [y, r] of [
      [1.051, 2.726],
      [1.179, 2.071],
      [1.386, 1.838],
      [2.381, 1.278],
      [2.866, 1.22],
      [3.652, 1.468],
      [4.236, 1.107],
      [5.411, 1.19],
      [5.711, 1.212],
    ]) {
      lathe(
        [
          [r - 0.083, y],
          [r, y],
          [r, y + 0.088],
          [r - 0.092, y + 0.093],
        ],
        brass,
        M.brass,
      )
    }
    for (let j = 0; j < 24; j++)
      pivot(b, 0, 0, 0, (tau * j) / 24, () => {
        b.box(0, 0.933, 2.673, 0.081, 0.228, 0.058, bronze, M.brass)
        b.beam([0, 1.429, 1.741], [0, 2.434, 1.15], 0.099, j % 3 ? jade : leaf, M.paint)
        if (k === 2) {
          b.box(0, 2.662, 1.156, 0.071, 0.433, 0.117, shade, M.iron)
          b.box(0, 3.771, 1.454, 0.263, 0.129, 0.083, cop, M.copper)
          jewel(b, 0, 3.786, 1.511, 0.043, 0.043, gold, M.brass, 7, 4)
          b.tube(0, 0.823, 2.795, 0.049, 0.051, black, M.iron, 7)
          b.beam([0.0, 4.179, 1.036], [0, 5.411, 0.816], 0.084, bronze, M.brass)
        }
      })
  }
  for (let e of bm) {
    b.beam([e * 0.743, 5.468, 0], [e * 1.276, 6.863, 0], 0.736, marine, M.iron)
    b.box(e * 1.281, 7.368, 0, 0.773, 1.797, 0.872, shade, M.iron)
    b.box(e * 1.323, 8.148, 0, 0.836, 0.732, 1.327, bronze, M.brass)
    if (k)
      for (let f of bm) {
        b.beam([e * 0.816, 5.727, 0.334 * f], [e * 1.324, 7.318, 0.757 * f], 0.122, bronze, M.brass)
        b.beam([e * 0.778, 5.733, 0.386 * f], [e * 1.376, 6.936, 0.409 * f], 0.198, jade, M.iron)
        jewel(b, e * 1.276, 7.513, 0.437 * f, 0.132, 0.129, leaf, M.brass, 10, 4)
      }
  }
  if (!k) return
  // West winding gear and cast housing of the polar drive.
  b.box(-1.061, 3.731, 0.821, 0.777, 1.412, 0.798, jade, M.iron)
  circle(b, -1.136, 3.814, 1.239, 0.673, 0.132, 0.156, bronze, M.brass, n)
  disc(b, -1.136, 3.814, 1.271, 0.267, brass, M.brass, n)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    b.beam(
      [-1.136, 3.814, 1.233],
      [-1.136 + 0.637 * sin(a), 3.814 + 0.637 * cos(a), 1.233],
      0.1,
      shade,
      M.iron,
    )
  }
  b.box(-1.453, 3.316, 1.376, 0.091, 0.101, 0.337, black, M.iron)
  jewel(b, -1.458, 3.312, 1.544, 0.069, 0.067, walnut, M.wood, 11, 5)
  if (k === 2) {
    for (let d of [0.127, 0.011]) {
      const track = pathOf(39, (u) => [
        -1.454 - 0.097 * cos(3.15 * u),
        3.316 + 3.476 * u,
        1.057 - 0.639 * u + 0.156 * sin(4.827 * u) + d,
      ])
      pipe(b, track, 0.027, black, M.iron, 7)
    }
  }
}
function controls(b, k) {
  const z = 5.241
  b.box(0, 1.229, z, 1.292, 0.549, 0.366, blackwood, M.wood)
  b.box(0, 1.254, z + 0.148, 1.136, 0.367, 0.17, bronze, M.brass)
  plaque(b, 1, 0, 1.277, z + 0.241, 1.061, 0.283)
  b.box(0, 1.508, z, 1.372, 0.093, 0.478, brass, M.brass)
  b.box(0, 1.016, z - 0.421, 0.728, 0.148, 1.071, marine, M.iron)
  for (let e of bm) {
    b.tube(0.553 * e, 0.48, z, 0.064, 0.717, shade, M.iron, k ? 11 : 6)
    b.tube(0.553 * e, 0.432, z, 0.117, 0.213, bronze, M.brass, k ? 10 : 6)
    if (!k) continue
    b.tube(0.576 * e, 1.523, z, 0.072, 0.067, black, M.iron, 9)
    jewel(b, 0.573 * e, 1.587, z, 0.056, 0.052, flame, M.bulb, 10, 5)
    b.beam([0.557 * e, 0.651, z], [0.229 * e, 1.194, z - 0.271], 0.038, leaf, M.brass)
    b.box(0.421 * e, 1.559, z, 0.146, 0.043, 0.322, black, M.iron)
    for (let j = -1; j <= 1; j++) b.tube(0.42 * e, 1.542, z + 0.093 * j, 0.027, 0.061, ivory, M.wood, 7)
    if (k === 2) {
      for (let j = 0; j < 6; j++)
        b.box(e * (0.073 + 0.047 * j), 1.568, z - 0.014, 0.023, 0.027, 0.211, chrome, M.steel)
      b.box(0.112 * e, 1.587, z + 0.019, 0.199, 0.021, 0.017, gold, M.brass)
      for (let f of bm) {
        jewel(b, e * 0.574, 1.314 + f * 0.147, z + 0.254, 0.016, 0.016, gold, M.brass, 7, 3)
      }
    }
  }
  if (k === 2) {
    const cord = pathOf(36, (v) => [
      0.411 * (1 - v) + 0.114 * sin(v * tau),
      1.172 + 1.027 * v - 0.539 * sin(v * PI),
      5.196 - 0.893 * v,
    ])
    pipe(b, cord, 0.019, black, M.rubber, 6)
    b.box(0.041, 1.164, 4.793, 0.78, 0.073, 0.411, leaf, M.brass)
  }
}
function instrumentRing(b, k) {
  const n = k === 2 ? 61 : k ? 31 : 13
  circle(b, 0, 0, 0.0, 1.372, 0.226, 0.33, marine, M.iron, n)
  circle(b, 0, 0, 0.189, 1.347, 0.251, 0.134, leaf, M.brass, n)
  circle(b, 0, 0, 0.274, 1.168, 0.504, 0.11, pale, M.lime, n)
  circle(b, 0, 0, 0.322, 1.429, 0.049, 0.083, bronze, M.brass, n)
  disc(b, 0, 0, 0.227, 0.717, jade, M.iron, n)
  if (!k) return
  for (let j = 0; j < 12; j++) {
    const t = (j * tau) / 12
    const ray = (r, z) => [sin(t) * r, cos(t) * r, z]
    b.beam(ray(1.24, 0.091), ray(0.47, 0.091), 0.181, shade, M.iron)
    b.beam(ray(1.361, 0.346), ray(1.107, 0.346), 0.043, black, M.iron)
    jewel(b, ...ray(0.63, 0.237), 0.071, 0.071, brass, M.brass, k === 2 ? 9 : 5, 4)
    if (k === 2)
      for (let i = 1; i < 6; i++) {
        let a = t + (i * PI) / 36
        b.beam(
          [sin(a) * 1.347, cos(a) * 1.347, 0.347],
          [sin(a) * 1.23, cos(a) * 1.23, 0.347],
          0.018,
          bronze,
          M.brass,
        )
      }
  }
  circle(b, 0, 0, 0.271, 0.548, 0.091, 0.086, brass, M.brass, n)
}
function needle(b, k) {
  blade(b, [0, -0.526, 0], [0, 1.126, 0.0], 0.053, 0.079, blackwood, M.wood)
  b.quad([-0.106, 1.068, 0], [0.106, 1.068, 0], [0, 1.383, 0], [0, 1.383, 0.0], black, M.iron)
  jewel(b, 0, 0, 0.0, 0.191, 0.194, leaf, M.brass, k === 2 ? 16 : 8, 6)
  if (k) {
    circle(b, 0, -0.504, 0.021, 0.146, 0.052, 0.076, gold, M.brass, 17)
    jewel(b, 0, 0, 0.162, 0.086, 0.074, brass, M.brass, 9, 4)
  }
}
export const sightModels = {
  refractor: lens,
  transit: mount,
  equatorial: controls,
  setting: instrumentRing,
  vernier: needle,
}
export function sights(draw) {
  for (let [key, f] of Object.entries(sightModels)) {
    const big = f === lens || f === mount
    draw(
      key,
      f,
      [
        [2, big ? 18 : 9, big ? 7 : 4, 0, 0],
        [1, big ? 54 : 31, big ? 27 : 11, big ? 22 : 15, big ? 12 : 7],
        [0, big ? 366 : 119, big ? 177 : 63, 130, 57],
      ],
      undefined,
      { live: f === needle, pad: f === lens ? 1.799 : 0.131 },
    )
  }
}
