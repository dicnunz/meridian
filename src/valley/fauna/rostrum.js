import { smooth, hash } from '../../land.js'
import { pinna } from '../../deerBones.js'
const { abs, pow, max, sqrt, sin, cos, PI, hypot } = Math
const tau = PI * 2

// A flexible jaw running back from the lower incisor pad. The line
// of the lip winds up the cheek in the same projection as the jaw.
function jaw(b) {
  b.joint = 6
  const rows = [
    [0.753, 0.022, 1.137, 0.022],
    [0.778, 0.034, 1.113, 0.031],
    [0.813, 0.041, 1.096, 0.027],
    [0.842, 0.043, 1.085, 0.024],
    [0.867, 0.043, 1.081, 0.027],
    [0.887, 0.041, 1.08, 0.029],
    [0.903, 0.037, 1.079, 0.026],
    [0.92, 0.032, 1.078, 0.021],
    [0.93, 0.026, 1.08, 0.017],
    [0.936, 0.017, 1.081, 0.013],
    [0.94, 0.006, 1.083, 0.006],
    [0.941, 0.001, 1.084, 0.002],
  ]
  const steps = [8, 15, 36][b.level]
  const start = b.nodes.length
  for (let j = 0; j < rows.length; j++) {
    let [z, w, h, d] = rows[j]
    const t = smooth(0.79, 0.862, z)
    for (let i = 0; i < steps; i++) {
      const a = (tau * i) / steps,
        c = cos(a),
        s = sin(a)
      const lip = 1 - smooth(0.073, 0.237, abs(c - 0.141))
      const x = w * s * (1 - t * (0.073 * lip + 0.157 * max(0, c)))
      const k = b.vertex(x, h + c * d, z - 0.004 * c, 0xe7cc9f, 7)
      b.mark(k, c, t, 0, 0)
      if (j) {
        const l = start + steps * j + ((i + 1) % steps)
        b.index.push(k - steps, k, l - steps, k, l, l - steps)
      }
    }
  }
}

export function nostrils(b) {
  jaw(b)
  b.joint = 2
  const cols = [12, 26, 70][b.level],
    m = [8, 14, 29][b.level]
  const rows = []
  for (let i = 0; i <= m; i++) {
    const t = (2 * i) / m - 1
    const r = pow(max(0.0001, 1 - t * t), 0.465)
    rows.push([1.12 + 0.035 * t, 0.046 * r * (1 + 0.284 * t), 0.044 * r, 0.916 + 0.002 * t])
  }
  const sgn = (a) => (a < 0 ? -1 : 1)
  b.shell(rows, 0x231d1a, 5, cols, (x, y, z, a, j, c, s) => {
    const top = j / m
    const x1 = rows[j][1] * sgn(s) * pow(abs(s), 0.833)
    const y1 = y - 0.0052 * s * s - 0.0018 * c - 0.0083 * s * s * s * s * s * s * top
    const z1 = rows[j][3] + rows[j][2] * sgn(c) * pow(abs(c), 0.638)
    const dx = (abs(x1) - 0.0324) / 0.0115
    const dy = (y1 - 1.1215 - 0.005 * dx + 0.0031 * dx * dx) / 0.0077
    const r = hypot(dx, dy)
    const lip = 1 - smooth(0.19, 0.89, abs(r - 1.162))
    const cut = 1 - smooth(0.54, 1.272, r)
    const inset =
      (0.014 * cut - 0.0019 * lip) * smooth(0.03, 0.39, c) + 0.0014 * (1 - smooth(0.001, 0.0036, abs(x1)))
    const n = b.nodes.length
    b.mark(n, r, c, 0, 0)
    return [x1 - sgn(s) * inset * 0.538, y1, z1 - inset]
  })
  if (b.level !== 2) return
  for (let s of [-1, 1])
    for (let i = 0; i < 32; i++) {
      const u = hash(i, s, 197),
        v = hash(i, s, 203)
      const x = (0.041 + 0.008 * v) * s
      const z = 0.847 + 0.054 * u
      const y = 1.118 - 0.021 * u + 0.018 * v
      const r = 0.021 + 0.027 * hash(i, s, 333)
      const a = hash(i, s, 449)
      const k = b.nodes.length
      for (let j = 0; j < 4; j++) {
        const t = j / 3
        for (let sign of [-1, 1]) {
          const w = 0.000243 * (1 - 0.927 * t)
          b.vertex(
            x + s * 0.809 * r * t,
            y + sign * w - r * t * (0.836 - a + 0.329 * t),
            z + r * t * (0.513 - 0.924 * u),
            0x684b39,
            20,
          )
        }
        if (j) {
          const p = k + j * 2
          b.index.push(p - 2, p - 1, p, p, p - 1, p + 1)
        }
      }
    }
}
export function auricle(b, s, young) {
  b.joint = s < 0 ? 3 : 4
  b.rest(...pinna(s), -0.349, s * 0.551, -s * 0.741)
  const n = [5, 10, 19][b.level]
  const m = [8, 14, 32][b.level]
  const height = young ? 1.17 : 1
  function blade(u, c, v) {
    const long = u * 0.239
    const t = pow(max(0.001, sin(PI * u)), 0.621)
    const w = 0.018 * (1 - u) + 0.037 * t
    const x = v * w + 0.005 * t * t * s
    const y = long * height
    const cup = max(0, c)
    const fold = 0.029 * cup * cup * cup + 0.008 * cup * sin(v * 8) * s
    const z = (0.017 * (1 - u) + 0.019 * t) * c - t * fold + 0.048 * long
    return [x, y, z]
  }
  const start = b.nodes.length
  for (let j = 0; j <= n; j++) {
    const u = j / n
    for (let k = 0; k < m; k++) {
      const a = (k * tau) / m,
        c = cos(a),
        v = sin(a)
      const p = b.vertex(...blade(u, c, v), 0x885031, 11)
      b.mark(p, u, c, v, 0)
      if (j) {
        const next = start + j * m + ((k + 1) % m)
        b.index.push(p - m, next - m, p, p, next - m, next)
      }
    }
  }
  if (b.level === 2)
    for (let k = 0; k < 218; k++) {
      const u = 0.106 + 0.805 * hash(k, s, 315),
        v = (0.27 + 0.672 * hash(k, s, 809)) * (k % 2 ? 1 : -1)
      const [x, y, z] = blade(u, sqrt(1 - v * v), v)
      const len = 0.006 + 0.031 * hash(k, s, 266)
      const p = b.nodes.length
      const r = 0.000293 + 0.0004 * hash(k, s, 72)
      for (let sign of [-1, 1]) b.vertex(x + r * sign, y, z - 0.00013, 0xad8360, 21)
      b.vertex(x - len * v * 0.746, y + len * 0.96, z + 0.006 + 0.007 * hash(k, s, 922), 0xf1d8bc, 21)
      b.index.push(p, p + 1, p + 2)
    }
  b.rest()
  b.joint = 2
}
