import { lunch } from './alfresco.js'
import { ground } from '../land.js'
import { place, tar, zinc, stone, tan } from '../counties/shell.js'
import { fixture, bench } from '../counties/fixtures.js'
import { panel } from '../counties/doors.js'
const side = [-1, 1]
const colors = [0x996542, 0x397276, 0x2c3a44, 0xcc5943, 0x466840, 0xd2bd94, 0x256459, 0x78353c]
const { sin, cos, PI } = Math
const rubber = 0x1e1d1c,
  aluminium = 0xbcbeb3,
  brass = 0xab854b,
  leather = 0x683d23,
  steel = 0x768585,
  light = 0xffedc5
function promenade(B, glass, o, fine) {
  const ink = colors[o.seed % 8],
    cream = 0xeedfc7
  const poster = 600 + (o.seed % 112)
  bench(B, fine, 2.577)
  if (!fine) {
    B.box(0, 2.715, 0.238, 5.231, 0.188, 1.89, ink, 14)
    B.box(0, 2.606, 0.244, 5.137, 0.064, 1.773, cream, 51)
    B.box(0, 2.741, 0.248, 5.373, 0.054, 1.976, zinc, 14)
    B.box(0, 2.477, -0.437, 5.016, 0.265, 0.106, ink, 14)
    B.box(0, 0.209, -0.436, 5.014, 0.162, 0.119, ink, 14)
    B.block(0, 1.191, -0.438, 4.921, 2.578, 0.102)
    for (let s of side) {
      const x = s * 2.413
      B.box(x, 1.146, -0.442, 0.154, 2.922, 0.149, ink, 14)
      B.box(x, 1.179, 0.468, 0.126, 2.829, 0.131, ink, 14)
      B.box(x, 2.445, 0.039, 0.119, 0.201, 0.967, ink, 14)
      B.box(x, 0.261, 0.039, 0.115, 0.112, 0.942, ink, 14)
      B.block(x, 1.219, 0.021, 0.132, 2.755, 1.067)
      B.box(s * 1.408, 1.287, -0.443, 0.071, 2.428, 0.079, ink, 14)
      B.box(s * 1.912, 1.376, -0.403, 0.903, 1.548, 0.116, tar, 14)
      panel(
        B,
        s * 1.912,
        1.379,
        -0.342,
        0.847,
        1.485,
        cream,
        s === 1 ? poster : 600 + ((poster - 600 + 71) % 112),
      )
    }
    B.box(0, 2.431, 0.392, 1.547, 0.153, 0.159, ink, 14)
    B.box(0, 2.351, 0.392, 1.436, 0.046, 0.121, light, 68)
    B.box(0, 2.511, 0.392, 0.189, 0.139, 0.189, steel, 14)
    return
  }
  place(glass, o)
  panel(glass, 0, 1.303, -0.44, 4.783, 2.116, 0xb8d6cf)
  for (let s of side) {
    const x = s * 2.413
    glass.quad([x, 0.257, -0.398], [x, 0.257, 0.452], [x, 2.478, 0.452], [x, 2.478, -0.398], 0xb8d6cf)
    B.beam([x, 2.063, 0.461], [x, 2.584, 0.987], 0.066, ink, 14)
    B.beam([s * 1.639, 2.59, -0.434], [s * 2.423, 1.965, -0.442], 0.066, ink, 14)
    for (let z of [-0.442, 0.468]) {
      B.box(x, 0.08, z, 0.227, 0.421, 0.212, stone, 61)
      B.box(x, 0.318, z, 0.186, 0.072, 0.178, zinc, 14)
      for (let y of [0.743, 2.157]) B.box(x, y, z, 0.163, 0.049, 0.153, brass, 14)
    }
    for (let y of [0.567, 2.193]) {
      B.box(s * 1.912, y, -0.366, 0.92, 0.038, 0.099, brass, 14)
      B.box(x, y - 0.1, 0.044, 0.07, 0.034, 0.896, brass, 14)
    }
    B.box(s * 1.904, 2.217, -0.299, 0.727, 0.043, 0.192, ink, 14)
    B.box(s * 1.904, 2.187, -0.262, 0.672, 0.028, 0.091, light, 68)
    for (let k = 0; k < 12; k++) {
      const u = (k + 0.5) * 0.218 * s
      B.box(u, 2.815, 0.217, 0.024, 0.038, 1.781, zinc, 14)
      B.box(u, 2.561, 0.217, 0.011, 0.031, 1.771, tan, 51)
    }
    B.box(s * 0.684, 1.348, -0.432, 0.032, 2.146, 0.052, steel, 14)
    B.box(s * 2.613, 1.237, -0.561, 0.069, 2.917, 0.071, ink, 14)
    for (let y of [0.486, 2.084]) B.box(s * 2.525, y, -0.521, 0.233, 0.028, 0.045, steel, 14)
  }
  B.box(0, 2.44, -0.376, 2.714, 0.134, 0.038, cream, 14)
  for (let j = -1; j < 2; j++) B.box(j * 0.681, 1.224, -0.435, 1.389, 0.052, 0.034, cream, 14)
}
// A local roadster and hitching loop. Carry the frame up the gradient
// between the two axles, so both tyres meet the pavement on a hill.
function cycle(B, o, fine) {
  const altitude = (x) => ground(o.x + o.a * x + o.b * 0.058, o.z - o.b * x + o.a * 0.058) - o.y
  const h = altitude(-0.552),
    grade = (altitude(0.552) - h) / 1.104
  const paint = colors[(o.seed >> 2) % 8],
    step = (o.seed & 1) > 0
  const v = (x, y, z = 0.058) => [x, h + (x + 0.552) * grade + y, z]
  const box = (x, y, z, w, l, d, c, m = 14) => B.box(...v(x, y, z), w, l, d, c, m)
  const bb = v(-0.069, 0.299),
    saddle = v(-0.222, 0.828),
    head = v(0.355, 0.882),
    fork = v(0.429, 0.668)
  const rear = v(-0.552, 0.352),
    front = v(0.552, 0.352)
  if (!fine) {
    // Closed inverted U at the kerb. The two feet are independent.
    for (let s of side) {
      let x = s * 0.408
      B.beam(v(x, -0.111, -0.214), v(x, 0.738, -0.214), 0.051, tar, 14)
      B.beam(v(x, 0.738, -0.214), v(s * 0.349, 0.806, -0.214), 0.051, tar, 14)
    }
    B.beam(v(-0.35, 0.806, -0.214), v(0.35, 0.806, -0.214), 0.052, tar, 14)
    B.beam(bb, saddle, 0.049, paint, 14)
    B.beam(bb, fork, 0.052, paint, 14)
    B.beam(head, fork, 0.054, paint, 14)
    B.beam(v(-0.127, step ? 0.452 : 0.727), v(0.39, 0.771), 0.039, paint, 14)
    B.beam(rear, bb, 0.033, paint, 14)
    B.beam(rear, v(-0.2, 0.764), 0.031, paint, 14)
    B.beam(front, fork, 0.042, steel, 14)
    B.beam(saddle, v(-0.263, 0.942), 0.039, steel, 14)
    B.beam(head, v(0.299, 1.044), 0.036, aluminium, 14)
    box(-0.294, 0.953, 0.058, 0.224, 0.077, 0.181, leather, 51)
    box(0.309, 1.052, 0.058, 0.032, 0.031, 0.517, aluminium)
    box(0.399, 0.851, 0.057, 0.11, 0.113, 0.097, rubber)
    B.block(0.006, 0.451, 0.043, 1.762, 1.028, 0.401)
  } else {
    for (let s of side) {
      let z = 0.058 + s * 0.273
      B.beam(v(0.308, 1.052, z - 0.028 * s), v(0.213, 1.063, z + 0.027 * s), 0.042, leather, 51)
      box(0.304, 1.044, z, 0.028, 0.112, 0.018, steel)
      B.beam(v(0.308, 1.049, z * 0.76), v(0.381, 0.826, z * 0.515), 0.012, rubber, 14)
      B.beam(v(0.381, 0.826, z * 0.515), v(0.494, 0.502, 0.06), 0.011, rubber, 14)
      const end = v(-0.069 + s * 0.088, 0.299 + s * 0.117, 0.058 + s * 0.122)
      B.beam(v(-0.069, 0.299, 0.058 + s * 0.083), end, 0.024, steel, 14)
      B.box(...end, 0.094, 0.029, 0.142, rubber)
      box(s * 0.409, 0.023, -0.214, 0.139, 0.062, 0.128, zinc)
    }
    box(-0.213, 0.955, 0.057, 0.197, 0.049, 0.079, leather, 51)
    B.beam(v(-0.068, 0.382, 0.137), v(-0.552, 0.382, 0.123), 0.016, rubber, 14)
    box(-0.213, 0.955, 0.057, 0.197, 0.049, 0.079, leather, 51)
    B.beam(v(-0.068, 0.225, 0.137), v(-0.552, 0.324, 0.123), 0.014, rubber, 14)
    B.beam(v(-0.084, 0.393, 0.029), v(-0.043, 0.581, -0.213), 0.038, rubber, 14)
    box(-0.062, 0.441, -0.045, 0.072, 0.094, 0.081, brass)
    box(0.464, 0.863, 0.058, 0.027, 0.078, 0.079, light, 68)
    box(-0.872, 0.571, 0.058, 0.052, 0.072, 0.06, 0xaf321a, 14)
    box(-0.552, 0.768, 0.058, 0.521, 0.021, 0.195, steel)
    if (o.seed % 5 === 1) {
      box(-0.552, 0.796, 0.058, 0.464, 0.039, 0.316, leather, 51)
      for (let i of side)
        for (let s of side) box(-0.552 + i * 0.197, 0.916, 0.058 + s * 0.126, 0.028, 0.271, 0.032, tan, 51)
      for (let i = 0; i < 4; i++)
        for (let s of side) {
          const y = 0.829 + i * 0.062
          box(-0.552, y, 0.058 + s * 0.138, 0.443, 0.046, 0.022, tan, 51)
          box(-0.552 + s * 0.212, y, 0.058, 0.022, 0.046, 0.308, tan, 51)
        }
    }
    for (let i = 0; i < 12; i++) {
      const ring = (t) => v(-0.069 + 0.08 * cos((t * PI) / 6), 0.299 + 0.08 * sin((t * PI) / 6), 0.137)
      B.beam(ring(i), ring(i + 1), 0.015, aluminium, 14)
    }
  }
  for (let s of side) {
    const x = s * 0.552
    const rim = (t, r, z = 0.058) => v(x + r * cos(t), 0.352 + r * sin(t), z)
    const n = 24
    for (let i = 0; i < n; i++) {
      const a = (PI * 2 * i) / n,
        b = (PI * 2 * (i + 1)) / n
      if (!fine) {
        B.quad(rim(a, 0.301), rim(a, 0.352), rim(b, 0.352), rim(b, 0.301), rubber, 14)
      } else {
        B.quad(
          rim(a, 0.351, 0.031),
          rim(b, 0.351, 0.031),
          rim(b, 0.351, 0.085),
          rim(a, 0.351, 0.085),
          rubber,
          14,
        )
        for (let k of side) {
          const z = 0.058 + 0.021 * k
          B.quad(rim(a, 0.31, z), rim(a, 0.348, z), rim(b, 0.348, z), rim(b, 0.31, z), rubber, 14)
          B.quad(rim(a, 0.293, z), rim(a, 0.307, z), rim(b, 0.307, z), rim(b, 0.293, z), aluminium, 14)
        }
        if (i % 3 !== 2)
          B.beam(v(x, 0.352, 0.058 + (i % 2 ? 0.032 : -0.032)), rim(a, 0.303), 0.0075, aluminium, 14)
        if (i >= 3 && i <= 10) {
          B.quad(
            rim(a, 0.377, 0.009),
            rim(b, 0.377, 0.009),
            rim(b, 0.377, 0.107),
            rim(a, 0.377, 0.107),
            paint,
            14,
          )
          B.quad(
            rim(a, 0.362, 0.107),
            rim(a, 0.377, 0.107),
            rim(b, 0.377, 0.107),
            rim(b, 0.362, 0.107),
            paint,
            14,
          )
        }
      }
    }
    if (fine) {
      box(x, 0.352, 0.058, 0.066, 0.066, 0.138, steel)
      B.beam(v(-0.552, 0.352, 0.058 + 0.056 * s), v(-0.432, 0.768, 0.058 + 0.091 * s), 0.013, steel, 14)
      B.beam(v(0.552, 0.352, 0.058 + 0.055 * s), v(0.464, 0.637, 0.058 + 0.044 * s), 0.021, paint, 14)
      B.beam(v(-0.552, 0.352, 0.058 + 0.056 * s), v(-0.737, 0.68, 0.058 + 0.079 * s), 0.016, steel, 14)
    }
  }
}
export function streetItem(B, glass, o, fine) {
  if (o.kind === 'tearoom' || o.kind === 'border') return lunch(B, o, fine)
  if (o.kind === 'cycles' || o.kind === 'shelter') {
    place(B, o)
    if (o.kind === 'cycles') cycle(B, o, fine)
    else promenade(B, glass, o, fine)
  } else fixture(B, o, fine)
}
