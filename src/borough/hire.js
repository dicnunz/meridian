import { arc, disc, stud, plate, C, M, tau, jewel, spline } from '../bell/iron.js'
import { patch, bevel, pipe } from '../craft.js'
import { S } from './patina.js'
const { PI, cos, sin } = Math
const tire = 0x242326,
  ring = 0x3b4647,
  steel = 0xb6c0b3,
  teal = 0x1e5860,
  paint = 0xdddeda
export function rack(b, k) {
  const Z = -0.249
  const tone = C.rail
  if (k) {
    const curve = [
      [-0.414, 0.02, Z],
      [-0.414, 0.694, Z],
      [-0.4, 0.725, Z],
      [-0.361, 0.751, Z],
      [0.36, 0.751, Z],
      [0.393, 0.73, Z],
      [0.414, 0.69, Z],
      [0.414, 0.013, Z],
    ]
    pipe(b, curve, 0.026, tone, M.steel, k === 2 ? 10 : 6)
    for (let x of [-0.414, 0.414]) {
      b.tube(x, -0.031, Z, 0.084, 0.073, tone, M.iron, k ? 12 : 7, 0.064)
      if (k === 2) for (let a of [-0.044, 0.044]) b.tube(x + a, 0.04, Z, 0.012, 0.011, C.steel, M.steel, 7)
    }
    b.box(-0.052, 0.434, -0.214, 0.091, 0.184, 0.256, C.iron, M.iron)
    b.box(-0.052, 0.443, -0.071, 0.161, 0.137, 0.114, C.tide, M.paint)
    b.box(-0.052, 0.427, -0.011, 0.123, 0.033, 0.027, C.lamp, M.bulb)
  } else b.box(0, 0.374, Z, 0.052, 0.756, 0.071, tone, M.steel)
  b.tube(-1.049, -0.042, Z, 0.052, 1.167, C.iron, M.iron, k === 2 ? 12 : 6)
  b.box(-1.049, 1.142, Z, 0.318, 0.179, 0.059, C.mould, M.brass)
  if (k) {
    plate(b, -1.049, 1.142, Z + 0.032, 0.305, 0.159, C.cream, S.cycle)
    if (k === 2) {
      for (let a of [-1, 1]) stud(b, -1.049 + 0.144 * a, 1.145, Z + 0.031, 0.0056)
      b.tube(-1.049, 0.023, Z, 0.082, 0.109, C.iron, M.iron, 9, 0.064)
      b.box(-1.049, 1.251, Z, 0.233, 0.025, 0.051, C.tide, M.iron)
    }
  }
}
function rim(b, x, y, r, w, c, m, n) {
  patch(
    b,
    n,
    1,
    (u, v) => {
      const a = u * tau,
        k = r + w * (v - 0.5)
      return [[x + cos(a) * k, y + sin(a) * k, r < 0.32 ? 0.012 : 0.009], [0, 0, 1], u * tau * r, v * w]
    },
    c,
    m,
  )
}
function wheel(b, x, k, rear) {
  const h = 0.353
  let r = 0.324
  if (k < 2) {
    rim(b, x, h, r, 0.061, tire, M.tyre, k === 1 ? 26 : 13)
    if (!k) return
    rim(b, x, h, 0.302, 0.014, steel, M.steel, 26)
    pipe(
      b,
      [
        [x, h, -0.061],
        [x, h, 0.063],
      ],
      0.019,
      steel,
      M.steel,
      5,
    )
  } else {
    patch(
      b,
      48,
      9,
      (u, v) => {
        const a = u * tau,
          f = v * tau,
          rr = 0.325 + 0.028 * cos(f)
        return [
          [x + cos(a) * rr, h + sin(a) * rr, sin(f) * 0.03],
          [cos(a) * cos(f), sin(a) * cos(f), sin(f)],
          u * 2.031,
          v * 0.139,
        ]
      },
      tire,
      M.tyre,
    )
    arc(b, x, h, 0, 0.304, 0.304, 0.016, 0.034, 0, tau, ring, M.iron, 43)
    pipe(
      b,
      [
        [x, h, -0.061],
        [x, h, 0.061],
      ],
      0.017,
      steel,
      M.steel,
      10,
    )
    pipe(
      b,
      [
        [x, h, -0.041],
        [x, h, 0.041],
      ],
      0.027,
      ring,
      M.steel,
      9,
    )
    for (let s of [-1, 1]) {
      arc(b, x, h, s * 0.024, 0.312, 0.312, 0.004, 0.006, 0, tau, steel, M.steel, 39)
      arc(b, x, h, s * 0.028, 0.333, 0.333, 0.009, 0.005, 0, tau, 0x866d4b, M.rubber, 42)
    }
    arc(b, x, h, 0, 0.371, 0.371, 0.014, 0.065, -2.69, 1.025, paint, S.coat, 24)
    for (let a of [-2.196, -1.694])
      pipe(
        b,
        [
          [x, h, 0.059],
          [x + 0.374 * sin(a), h + 0.374 * cos(a), 0.021],
        ],
        0.0043,
        ring,
        M.steel,
        5,
      )
    for (let i = 0; i < 54; i++) {
      let a = (i * tau) / 54,
        bx = x + cos(a) * 0.352,
        by = h + sin(a) * 0.352
      const dir = [-sin(a) * 0.007, cos(a) * 0.007, 0.017]
      b.beam([bx - dir[0], by - dir[1], -0.017], [bx + dir[0], by + dir[1], 0.017], 0.007, tire, M.rubber)
    }
    if (rear) {
      arc(b, x, h, 0.051, 0.065, 0.065, 0.019, 0.019, 0, tau, C.mould, M.steel, 18)
      for (let i = 0; i < 6; i++) {
        let a = (i * tau) / 6
        b.beam([x, h, 0.053], [x + 0.067 * cos(a), h + 0.067 * sin(a), 0.053], 0.014, steel, M.steel)
      }
    }
  }
  const n = k === 2 ? 28 : 13
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n
    const other = a + (j % 2 ? 1.109 : -1.109)
    const s = j % 2 ? 1 : -1
    const A = [x + 0.023 * cos(other), h + 0.023 * sin(other), s * 0.038],
      B = [x + 0.302 * cos(a), h + 0.302 * sin(a), 0]
    if (k === 2) b.beam(A, B, 0.00183, steel, M.steel)
    else
      b.quad(A, [A[0] + 0.0026, A[1] + 0.0028, A[2]], [B[0] + 0.0026, B[1] + 0.0028, 0], B, steel, M.steel)
    if (j === 4 || j === 17) {
      const c = [x + 0.266 * cos(a), h + 0.266 * sin(a), 0.005]
      b.beam(
        [c[0] - 0.027 * sin(a), c[1] + 0.027 * cos(a), 0],
        [c[0] + 0.027 * sin(a), c[1] - 0.027 * cos(a), 0],
        0.018,
        0xf29c39,
        M.paint,
      )
    }
  }
}
export function bicycle(b, k) {
  const bb = [-0.079, 0.303, 0],
    saddle = [-0.224, 0.799, 0],
    neck = [0.378, 0.851, 0],
    fork = [0.448, 0.668, 0]
  const r = -0.544,
    f = 0.579
  const line = (a, d, r = 0.026, m = S.coat, c = paint) => {
    if (k) pipe(b, [a, d], r, c, m, k === 2 ? 11 : 5)
    else b.beam(a, d, r * 2, c, m)
  }
  wheel(b, r, k, true)
  wheel(b, f, k, false)
  line(bb, fork, 0.032)
  line(bb, saddle, 0.023)
  line(neck, fork, 0.03)
  line([-0.194, 0.702, 0], [0.408, 0.796, 0], 0.019)
  for (let s of k ? [-1, 1] : [1]) {
    const axle = [r, 0.353, 0.062 * s]
    const hub = [f, 0.353, 0.062 * s]
    line(axle, [-0.211, 0.754, 0.011 * s], 0.013)
    line(axle, bb, 0.014)
    line(hub, fork, 0.017, M.steel, steel)
    if (k === 2) {
      let top = [0.498, 0.581, 0.046 * s]
      line(hub, top, 0.023, M.iron, ring)
      pipe(b, [top, [0.479, 0.628, 0.038 * s]], 0.021, 0x447f78, M.paint, 7)
      disc(b, f, 0.353, 0.064, 0.014, steel, M.steel, 7)
      disc(b, r, 0.353, 0.065, 0.014, steel, M.steel, 7)
      stud(b, f, 0.353, 0.068, 0.009)
    }
  }
  line(saddle, [-0.268, 0.942, 0], 0.017, M.steel, C.steel)
  line(neck, [0.327, 0.978, 0], 0.019, M.steel, ring)
  line([0.327, 0.978, 0], [0.444, 1.04, 0], 0.019, M.steel, ring)
  line([0.444, 1.04, -0.321], [0.444, 1.04, 0.321], 0.013, M.steel, steel)
  if (k !== 2) {
    b.box(-0.257, 0.948, 0, 0.266, 0.058, 0.143, tire, M.rubber)
    if (k) disc(b, -0.079, 0.303, 0.046, 0.094, C.rail, M.iron, 12)
    return
  }
  bevel(b, -0.302, 0.95, 0, 0.168, 0.059, 0.176, 0.027, 0x342f2c, M.rubber)
  bevel(b, -0.198, 0.952, 0, 0.176, 0.041, 0.076, 0.016, 0x342f2c, M.rubber, { tilt: 0.02 })
  b.box(-0.382, 0.905, 0, 0.041, 0.056, 0.058, C.rail, M.iron)
  b.box(-0.407, 0.905, 0, 0.014, 0.031, 0.05, 0xe33825, M.paint)
  for (let s of [-1, 1]) {
    line([0.444, 1.04, 0.223 * s], [0.435, 1.04, 0.343 * s], 0.023, M.rubber, tire)
    line([0.45, 1.031, 0.206 * s], [0.495, 1.016, 0.269 * s], 0.009, M.steel, steel)
    spline(
      b,
      [0.45, 1.041, 0.214 * s],
      [0.85, 0.936, 0.183 * s],
      [0.416, 0.814, 0.19 * s],
      [0.429, 0.741, 0.021 * s],
      0.0043,
      ring,
      M.rubber,
      14,
      5,
    )
    const crank = [-0.079 + s * 0.163, 0.303 + 0.052 * s, 0.073 * s]
    line([-0.079, 0.303, 0.065 * s], crank, 0.018, M.steel, steel)
    b.box(crank[0], crank[1], s * 0.129, 0.094, 0.027, 0.116, ring, M.rubber)
    b.box(crank[0] - 0.047, crank[1], s * 0.129, 0.003, 0.016, 0.073, 0xf5b549, M.paint)
  }
  jewel(b, 0.444, 1.081, 0.17, 0.03, 0.022, C.brass, M.brass)
  b.box(0.468, 1.041, 0, 0.058, 0.057, 0.071, ring, M.iron)
  b.box(0.501, 1.041, 0, 0.016, 0.046, 0.059, C.ivory, M.bulb)
  line([-0.079, 0.303, -0.086], [-0.079, 0.303, 0.081], 0.029, M.steel, ring)
  arc(b, -0.079, 0.303, 0.061, 0.088, 0.088, 0.022, 0.014, 0, tau, steel, M.steel, 26)
  for (let i = 0; i < 5; i++) {
    let a = (i * tau) / 5
    b.beam(
      [-0.079, 0.303, 0.063],
      [-0.079 + 0.092 * cos(a), 0.303 + 0.092 * sin(a), 0.063],
      0.014,
      ring,
      M.steel,
    )
  }
  for (let i of [-1, 1])
    line([-0.079, 0.303 + i * 0.094, 0.058], [r, 0.353 + i * 0.069, 0.058], 0.0043, M.steel, ring)
  // Park identification plate. Lock fits the dock on the far side.
  b.box(0.048, 0.649, -0.006, 0.266, 0.154, 0.011, teal, M.paint)
  plate(b, 0.048, 0.649, 0.001, 0.243, 0.124, C.cream, S.cycle)
  line([-0.044, 0.714, -0.026], [-0.044, 0.748, -0.026], 0.009, M.steel, steel)
}
