// Each bay of the arcade supports a separate trader's booth. Both
// arcade fronts and the two counter backs remain visible on a walk
// round the outside of the market.
import { streets } from './lots.js'
import { iron, cedar, amber, gilt, chalk, slate, red, cream, oiled } from './joiner.js'
import { roundel } from './towers.js'
import { roof } from './crosshall.js'
const { PI, cos, sin } = Math
const white = 0xffffff,
  bronze = 0xb98449,
  key = 0xf2bf61,
  rim = 0x2f413a
export const tableY = 1.007
export const plankY = 0.906
export const shelves = [1.008, 1.637, 2.256]
export const openAir = new Set([0, 1, 2, 5, 7, 11, 12, 15])
function disc(f, x, y, z, r) {
  roundel(f, x, y, z, r, bronze, 1, f.detail ? 20 : 10)
  roundel(f, x, y, z + 0.007, r * 0.79, rim, 7, 12)
  roundel(f, x, y, z + 0.011, r * 0.671, key, 1, 10)
}
function counter(f) {
  const t = tableY
  const w = 6.682
  f.box(0, 0.47, 1.512, 6.527, 0.841, 0.861, white, -50)
  f.box(0, t - 0.083, 1.507, w, 0.166, 1.008, cedar, 54)
  f.box(0, 1.29, -1.54, 6.474, 2.558, 0.471, 0x81432b, 2)
  f.box(0, 0.078, -0.003, 6.546, 0.096, 3.973, slate, 7)
  if (!f.mid) return
  f.box(0, 0.433, 1.957, 6.494, 0.671, 0.064, 0x6a5035, 2)
  f.box(0, 0.148, 1.989, 6.552, 0.132, 0.141, bronze, 1)
  f.box(0, 0.822, 1.984, 6.59, 0.091, 0.094, gilt, 1)
  for (let j = -2; j <= 2; j++) {
    const x = 1.281 * j
    f.box(x, 0.488, 2.008, 1.218, 0.522, 0.06, white, -50)
    if (f.detail) {
      for (let s of [-1, 1]) {
        f.box(x + s * 0.541, 0.482, 2.047, 0.026, 0.414, 0.023, key, 1)
        f.box(x, 0.484 + s * 0.209, 2.049, 1.101, 0.024, 0.021, key, 1)
        f.box(x, 0.484 + s * 0.176, 2.051, 0.959, 0.012, 0.019, bronze, 1)
      }
      const p = f.pivot(x, 0.477, 2.054)
      disc(f, 0, 0, 0.011, 0.132)
      f.origin(...p)
    }
  }
  for (let k = 0; k < 3; k++) {
    const y = shelves[k]
    f.box(0, y - 0.064, -1.109, 6.457, 0.128, 0.557, cedar, 2)
    f.box(0, y - 0.033, -0.818, 6.511, 0.061, 0.052, bronze, 1)
  }
  for (let s of [-1, 1]) {
    const x = s * 3.251
    f.box(x, 1.496, -1.427, 0.155, 2.987, 1.001, white, -50)
    f.box(x, 0.47, 0.031, 0.126, 0.724, 2.201, cedar, 2)
    f.box(x, 0.872, 0.05, 0.264, 0.093, 2.194, bronze, 1)
    if (!f.detail) continue
    for (let j = 0; j < 2; j++) {
      f.box(x, 1.861 - j * 0.656, -0.983, 0.183, 0.273, 0.251, oiled, 2)
      f.box(x + 0.047 * s, 2.341 - j * 0.691, -1.592, 0.173, 0.162, 0.582, bronze, 1)
      f.box(x, 1.711, j ? 1.798 : -1.643, 0.061, 2.94, 0.067, gilt, 1)
    }
    for (let u = 0; u <= 5; u++)
      f.box(s * (0.176 + 0.527 * u), 1.766, -1.297, 0.056, 1.527, 0.086, oiled, 2)
  }
  const b = f.pivot(0, 0, 0, PI)
  f.box(0, 1.447, 1.789, 6.494, 2.634, 0.082, white, -50)
  f.box(0, 1.77, 1.852, 4.287, 0.953, 0.151, iron, 1)
  f.wall(0, 1.33, 1.935, 4.169, 0.863, white, -56, 1, 1)
  f.box(0, 0.781, 1.896, 6.591, 0.168, 0.299, cedar, 2)
  for (let s of [-1, 1]) {
    f.box(s * 2.857, 1.366, 1.866, 0.124, 2.572, 0.118, key, 1)
    f.box(0, 1.771 + 0.493 * s, 1.93, 4.384, 0.059, 0.096, key, 1)
    if (f.detail && s > 0)
      for (let j = 0; j < 5; j++) {
        const x = 1.277 * j - 2.554
        const t = f.pivot(x, 0.443, 1.849)
        f.box(0, 0, 0, 1.179, 0.526, 0.051, cedar, 2)
        disc(f, 0, 0, 0.031, 0.101)
        f.origin(...t)
      }
  }
  if (f.detail) {
    for (let j = 0; j < 3; j++) f.box(0, 2.356 + j * 0.095, 1.851, 5.931, 0.064, 0.049, cedar, 2)
    f.box(0, 2.447, 1.974, 3.69, 0.081, 0.233, bronze, 1)
    f.box(0, 2.394, 2.012, 2.318, 0.027, 0.141, cream, 3)
  }
  f.origin(...b)
}
function scroll(f, x, y, z, w, h, j) {
  const at = (i) => [x + (w * i) / 5, y - 0.236 * h * sin((PI * i) / 5), z + 0.033 * sin(i * 0.56)]
  for (let k = 0; k < 5; k++) {
    const p = at(k),
      q = at(k + 1)
    f.quad(
      p,
      q,
      [q[0], y + 0.132, q[2]],
      [p[0], y + 0.132, p[2]],
      j % 2 ? white : chalk,
      j % 2 ? -11 : 11,
      w / 5,
      0.31,
    )
    if (f.detail) f.beam(p, q, 0.022, amber, 1)
  }
}
function stripe(f) {
  // Hand-sewn canvas, supported by crossed ribs at the gables.
  const count = f.mid ? 18 : 8
  const width = 7.304
  for (let j = 0; j < count; j++) {
    const x = (j / count - 0.5) * width,
      w = width / count
    const k = j % 2 === 0 ? 11 : -11
    for (let i of [-1, 1]) {
      const c = k === 11 ? chalk : white
      const p = (u, v) => [x + w * u, 3.677 - 0.682 * v - 0.072 * sin(v * PI), i * (2.349 * v - 0.03)]
      for (let g = 0; g < (f.detail ? 3 : 1); g++) {
        const v = g / (f.detail ? 3 : 1),
          t = (g + 1) / (f.detail ? 3 : 1)
        f.quad(p(0, v), p(1, v), p(1, t), p(0, t), c, k, w, 2.329 * (t - v))
      }
      if (f.mid) scroll(f, x, 2.874, i * 2.324, w, 1, j)
      if (f.detail) f.beam(p(0, 0.008), p(0, 0.993), 0.019, bronze, 1)
    }
  }
  f.box(0, 3.653, 0, 7.468, 0.123, 0.097, bronze, 1)
  if (!f.mid) return
  for (let s of [-1, 1]) {
    const x = 3.161 * s
    f.box(x, 1.542, 1.817, 0.139, 3.052, 0.124, rim, 7)
    f.box(x, 1.563, -1.631, 0.142, 3.066, 0.137, rim, 7)
    f.box(x, 2.933, 0, 0.102, 0.127, 4.676, bronze, 1)
    f.box(x, 2.718, 1.82, 0.227, 0.316, 0.236, gilt, 1)
    f.beam([x, 2.236, 1.834], [x, 3.016, 0.964], 0.083, bronze, 1)
    f.beam([x, 2.423, -1.641], [x, 2.923, -1.176], 0.084, bronze, 1)
    f.arc(x, 2.681, -1.247, 0.093, 0.089, 0.017, 0.08, gilt, 1, 12, 0, PI * 2)
    f.box(0, 2.949, s * 2.312, width, 0.086, 0.088, bronze, 1)
  }
}
function parasol(f, x, r) {
  // Wide oranges alternate with pale cotton. The fluted valances tip at
  // each cane and hang into the open spaces between.
  const n = f.mid ? 12 : 8,
    lobes = f.detail ? 4 : 1
  const v = (a, r0, h) => [x + sin(a) * r * r0, h, cos(a) * r * r0]
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * PI) / n,
      b = ((j + 1) * 2 * PI) / n
    const k = j % 2 === 0 ? 11 : -11,
      c = k === 11 ? chalk : white
    for (let l = 0; l < lobes; l++) {
      const d = a + ((b - a) * l) / lobes,
        e = a + ((b - a) * (l + 1)) / lobes
      const q = (angle, h) =>
        v(
          angle,
          [0.001, 0.421, 0.991, 1.004][h],
          [3.946, 3.299, 2.981, 2.738 + 0.133 * cos(angle * n)][h] + 0.038 * cos(angle * n),
        )
      for (let g = 0; g < 3; g++) f.quad(q(d, g), q(e, g), q(e, g + 1), q(d, g + 1), c, k, 1, 1)
      if (f.detail) f.beam(q(d, 3), q(e, 3), 0.021, gilt, 1)
    }
    if (f.mid) f.beam(v(a, 0.021, 3.799), v(a, 0.978, 2.961), 0.041, bronze, 1)
  }
  f.turned(
    x,
    3.863,
    0,
    [
      [0, 0.139],
      [0.119, 0.131, bronze, 1],
      [0.231, 0.084, gilt, 1],
      [0.34, 0, bronze, 1],
    ],
    9,
  )
  f.box(x, 2.009, 0, 0.119, 3.911, 0.119, cedar, 2)
}
function awnings(f, round) {
  counter(f)
  if (round) {
    for (let s of [-1, 1]) parasol(f, s * 1.779, 1.774)
    if (f.mid) {
      f.box(0, 2.678, 0, 4.949, 0.094, 0.087, bronze, 1)
      for (let s of [-1, 1]) {
        f.beam([s * 2.946, 2.828, 1.237], [s * 1.78, 2.693, 0.0], 0.069, bronze, 1)
        f.beam([s * 1.78, 2.681, 0.0], [s * 1.78, 3.321, 1.572], 0.092, rim, 7)
        f.box(s * 1.779, 3.135, 1.669, 0.081, 1.043, 0.078, bronze, 1)
      }
    }
  } else stripe(f)
  const h = round ? 3.386 : 3.562
  f.box(0, h, 1.716, 4.293, 1.006, 0.122, rim, 7)
  f.wall(0, h - 0.464, 1.788, 4.143, 0.928, white, -56, 1, 1)
  if (!f.mid) return
  for (let s of [-1, 1]) {
    f.box(0, h + 0.483 * s, 1.776, 4.366, 0.058, 0.076, key, 1)
    f.box(s * 2.134, h, 1.778, 0.073, 0.925, 0.075, bronze, 1)
    if (!round) f.box(1.816 * s, 3.218, 1.686, 0.073, 1.086, 0.082, bronze, 1)
    if (f.detail) {
      disc(f, 2.134 * s, h + 0.477, 1.833, 0.098)
      disc(f, 2.134 * s, h - 0.477, 1.833, 0.098)
    }
    f.box(2.363 * s, 2.736, 1.71, 0.087, 0.673, 0.073, bronze, 1)
    f.box(2.363 * s, 2.391, 1.71, 0.243, 0.143, 0.237, iron, 7)
    f.box(2.363 * s, 2.241, 1.71, 0.179, 0.184, 0.177, cream, 3)
    f.light(2.363 * s, 2.221, 1.72, 1.258)
  }
}
// Lanterns descend across the gallery in four changing scales.
function pendants(f) {
  const { bay, inner } = roof
  for (let s of [-1, 1]) {
    f.cable([s * inner, 7.741, 0], [0, 5.162, 0], 0.358, 0.046, iron, 7, 8)
    f.beam([s * inner, 7.741, 0], [s * inner, 8.536, bay * 0.5], 0.054, iron, 7)
    f.beam([s * inner, 7.741, 0], [s * inner, 8.536, -bay * 0.5], 0.054, iron, 7)
  }
  for (let j = -6; j <= 6; j++) {
    const a = Math.abs(j) / 6.233
    const x = (j * inner) / 6.233,
      y = 5.162 + 2.579 * a - 4 * a * (1 - a) * 0.358
    const size = j === 0 ? 0.493 : Math.abs(j) % 2 === 0 ? 0.227 : 0.342
    const height = y - (j === 0 ? 0.916 : 0.674)
    const c = j % 3 === 0 ? 0xff9f4f : j % 3 === 1 ? 0xffdc75 : j < 0 ? 0xefa641 : 0xf27838
    if (!f.mid) {
      f.box(x, height, 0, size * 1.724, size * 1.795, size * 1.624, c, 14)
      continue
    }
    f.box(x, y - 0.21, 0, 0.022, 0.511, 0.021, iron, 7)
    f.turned(
      x,
      height,
      0,
      [
        [-size * 1.112, size * 0.283],
        [-size * 0.967, size * 0.342, bronze, 1],
        [-size * 0.723, size * 0.73, c, 14],
        [-size * 0.382, size * 0.945, c, 14],
        [0.0, size, c, 14],
        [size * 0.387, size * 0.947, c, 14],
        [size * 0.733, size * 0.692, c, 14],
        [size * 0.96, size * 0.344, c, 14],
        [size * 1.103, size * 0.237, key, 1],
        [size * 1.196, 0, rim, 7],
      ],
      f.detail ? 16 : 8,
    )
    f.light(x, height, 0.222, 4.757 * size, c)
    if (f.detail) {
      for (let k = 0; k < 7; k++) {
        const t = (k * PI) / 3.5
        f.beam(
          [x + size * 0.691 * cos(t), height - 0.764 * size, size * 0.693 * sin(t)],
          [x + size * cos(t), height, size * sin(t)],
          0.016,
          bronze,
          1,
        )
        f.beam(
          [x + size * 0.691 * cos(t), height + 0.733 * size, size * 0.69 * sin(t)],
          [x + size * cos(t), height, size * sin(t)],
          0.017,
          bronze,
          1,
        )
      }
      f.box(x, height - size * 1.32, 0.0, 0.048, 0.491, 0.049, red, 11)
      f.dome(x, height - size * 1.627, 0, size * 0.163, 0.248, gilt, 1, 6, 2)
    }
  }
}
export function awning(add) {
  const { strings, stands } = streets().mercato
  for (let round of [true, false]) {
    const crew = stands.filter((q) => openAir.has(q.number) === round)
    add(round ? 'parasols' : 'roller', (f) => awnings(f, round), crew, [6, 52, 228], [0, 28, 138])
  }
  add('lemon-tree', pendants, strings, [6, 43, 219], [0, 32, 136])
}
