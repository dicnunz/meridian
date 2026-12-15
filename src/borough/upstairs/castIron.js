import { M, C } from '../../bell/iron.js'
import { tint } from '../bond.js'

// The plan unit is a gallery with two landings and 3.48 m between
// floors. Width and rise change per house. The stair sits in a slot in
// the outer half of the platform, clear of a full length passage.
const black = 0x192426,
  rust = 0x623e31,
  enamel = 0x697470,
  finish = 154
const warm = 0xb48a56
const rail = (B, a, b, w = 0.036) => B.beam(a, b, w, enamel, finish)
function strip(B, a, b, w, c = black, m = M.iron) {
  const v = (q) => [q[0], q[1] + w, q[2]]
  B.quad(a, b, v(b), v(a), c, m)
}
function spindle(B, x, y, z, h = 0.947) {
  B.box(x, y + h / 2, z, 0.019, h, 0.019, enamel, finish)
  for (let r of [0.159, 0.734]) B.box(x, y + h * r, z, 0.043, 0.053, 0.043, black, M.iron)
}
function bolts(B, x, y, z, n = 3) {
  for (let i = 0; i < n; i++)
    B.box(x + (i - (n - 1) / 2) * 0.057, y, z, 0.022, 0.021, 0.021, 0xa08860, M.steel)
}
export function gallery(B, k) {
  if (!k) {
    B.quad([-3.1, 0, 0], [3.1, 0, 0], [3.1, 0, 1.44], [-3.1, 0, 1.44], black, M.iron)
    strip(B, [-3.1, -0.113, 1.43], [3.1, -0.113, 1.43], 0.137)
    strip(B, [-3.1, 0.91, 1.43], [3.1, 0.91, 1.43], 0.062)
    for (let i of [-3.064, -1.86, 0, 1.86, 3.064])
      strip(B, [i - 0.029, 0, 1.421], [i + 0.029, 0, 1.421], 0.928)
    return
  }
  B.box(0, -0.058, 0.334, 6.183, 0.107, 0.709, black, M.steel)
  B.box(0, -0.08, 1.427, 6.232, 0.136, 0.063, enamel, finish)
  B.box(0, -0.122, 0.69, 6.187, 0.131, 0.069, enamel, finish)
  const pick = (x, z) => {
    B.box(x, 0.472, z, 0.042, 0.976, 0.042, enamel, finish)
    if (k > 1) {
      B.box(x, 0.928, z, 0.078, 0.061, 0.077, black, M.iron)
      B.box(x, 0.083, z, 0.074, 0.127, 0.076, rust, M.steel)
    }
  }
  for (let s of [-1, 1]) {
    const edge = 3.081 * s
    B.box(2.449 * s, -0.059, 1.051, 1.283, 0.116, 0.737, black, M.steel)
    B.box(edge, -0.066, 0.717, 0.062, 0.159, 1.482, enamel, finish)
    for (let x of [1.82, 3.049]) {
      B.beam([s * x, -0.746, 0.012], [s * x, -0.153, 1.164], 0.072, black, M.steel)
      if (k > 1) {
        B.box(s * x, -0.669, 0.035, 0.162, 0.27, 0.068, rust, M.iron)
        B.beam([s * x, -0.414, 0.111], [s * x, -0.143, 0.511], 0.042, black, M.steel)
        bolts(B, s * x, -0.747, 0.074)
      }
    }
    rail(B, [edge, 0.941, 0.0], [edge, 0.941, 1.444], 0.052)
    rail(B, [edge, 0.476, 0.0], [edge, 0.476, 1.444])
    pick(edge, 0.018)
    if (k > 1) for (let j = 1; j < 9; j++) spindle(B, edge, 0, j * 0.158)
    else pick(edge, 0.701)
  }
  for (let y of [0.102, 0.478, 0.941]) {
    rail(B, [-3.109, y, 1.423], [3.109, y, 1.423], y > 0.8 ? 0.062 : 0.032)
  }
  for (let i = 0; i <= 6; i++) pick((i - 3) * 1.027, 1.421)
  if (k === 2) {
    for (let i = -19; i < 20; i++) if (i % 6 !== 0) spindle(B, (3.08 * i) / 19, 0, 1.42)
    for (let i = -23; i <= 23; i++) {
      const x = i * 0.13
      B.box(x, 0.002, 0.34, 0.05, 0.019, 0.682, 0x535a50, M.steel)
      if (Math.abs(i) > 14) B.box(x, 0.002, 1.056, 0.05, 0.019, 0.692, 0x535a50, M.steel)
    }
    for (let x of [-3, -2, -1, 0, 1, 2, 3]) bolts(B, x, -0.071, 1.459)
  }
}
export function stair(B, k) {
  const at = (t, z, h = 0) => [-1.849 + 3.698 * t, 3.48 * t + h, z]
  if (!k) {
    B.quad(at(0, 0.72), at(0, 1.396), at(1, 1.396), at(1, 0.72), black, M.steel)
    strip(B, at(0, 1.381, -0.108), at(1, 1.381, -0.108), 0.141)
    strip(B, at(0, 0.745, 0.816), at(1, 0.745, 0.816), 0.076)
    return
  }
  for (let z of [0.73, 1.375]) {
    B.beam(at(-0.003, z, -0.059), at(1.007, z, -0.059), 0.092, enamel, finish)
    const left = z < 1
    if (left || k === 2) {
      B.beam(at(0.0, z, 0.847), at(1, z, 0.847), 0.046, enamel, finish)
      B.beam(at(0.0, z, 0.397), at(1, z, 0.397), 0.029, enamel, finish)
      for (let i = 0; i <= 6; i++) rail(B, at(i / 6, z), at(i / 6, z, 0.849), 0.03)
    }
  }
  for (let i = 1; i <= 18; i++) {
    let p = at((i - 0.5) / 18, 1.052, 0.074)
    if (k > 1) {
      B.box(...p, 0.239, 0.039, 0.638, 0x444945, M.steel)
      B.box(p[0] - 0.111, p[1] + 0.018, p[2], 0.027, 0.016, 0.629, 0x887f68, M.steel)
    } else
      B.quad(
        [p[0] - 0.12, p[1], 0.731],
        [p[0] + 0.12, p[1], 0.731],
        [p[0] + 0.12, p[1], 1.369],
        [p[0] - 0.12, p[1], 1.369],
        0x514b43,
        M.steel,
      )
  }
}
export function hoist(B, k) {
  // A counterweighted drop ladder is folded up at the bottom platform.
  for (let x of [-2.786, -2.267]) {
    B.box(x, -0.462, 1.514, 0.063, 2.699, 0.057, black, M.iron)
    B.box(x, 0.827, 1.502, 0.117, 0.087, 0.179, enamel, finish)
    B.box(x, -0.132, 1.511, 0.122, 0.201, 0.166, rust, M.steel)
    if (k > 1) {
      B.box(x, -0.615, 1.58, 0.032, 2.211, 0.031, 0x74634f, M.steel)
      B.box(x, -1.48, 1.582, 0.152, 0.492, 0.12, enamel, finish)
    }
  }
  for (let i = 0; i < 10; i++)
    rail(B, [-2.8, 0.759 - i * 0.273, 1.51], [-2.243, 0.759 - i * 0.273, 1.51], 0.037)
  if (k > 1) for (let x of [-2.786, -2.267]) bolts(B, x, -0.166, 1.59, 2)
}
export function balcony(B, k) {
  if (!k) {
    B.quad([-1.35, 0, 0.003], [1.35, 0, 0.003], [1.35, 0, 0.968], [-1.35, 0, 0.968], 0x755e50, M.lime)
    strip(B, [-1.35, -0.145, 0.965], [1.35, -0.145, 0.965], 0.16, 0xa9967d, M.lime)
    strip(B, [-1.337, 0.903, 0.928], [1.337, 0.903, 0.928], 0.078)
    for (let x of [-1.308, -0.429, 0.429, 1.308])
      strip(B, [x - 0.027, 0.0, 0.924], [x + 0.027, 0.0, 0.924], 0.933)
    return
  }
  B.box(0, -0.062, 0.466, 2.7, 0.154, 0.97, 0xb5a089, M.lime)
  B.box(0, 0.012, 0.47, 2.726, 0.058, 0.992, 0xe0c69e, M.block)
  B.box(0, -0.123, 0.952, 2.611, 0.049, 0.067, C.stone, M.lime)
  for (let s of [-1, 1]) {
    let x = 1.283 * s
    B.box(x, 0.944, 0.445, 0.069, 0.076, 0.994, 0x4c4540, M.iron)
    B.box(x, 0.186, 0.451, 0.041, 0.043, 0.973, enamel, finish)
    for (let j = 0; j <= (k > 1 ? 6 : 2); j++)
      B.box(x, 0.54, 0.89 * (j / (k > 1 ? 6 : 2)), 0.026, 0.786, 0.027, enamel, finish)
    B.box(s * 0.983, -0.237, 0.383, 0.193, 0.15, 0.764, 0xb29c82, M.lime)
    B.beam([s * 0.983, -0.747, 0], [s * 0.983, -0.27, 0.644], 0.139, 0x907863, M.lime)
  }
  for (let y of [0.193, 0.789, 0.936])
    B.box(0, y, 0.891, 2.613, y > 0.8 ? 0.081 : 0.036, 0.047, enamel, finish)
  for (let x of [-1.285, -0.429, 0.429, 1.285]) {
    B.box(x, 0.513, 0.892, 0.067, 1.018, 0.067, enamel, finish)
    if (k > 1) {
      B.tube(x, 0.951, 0.892, 0.049, 0.079, 0x987643, M.brass, 6, 0.018)
      B.box(x, 0.113, 0.892, 0.102, 0.17, 0.1, black, M.iron)
    }
  }
  if (k === 1) {
    for (let i = -4; i <= 4; i++) B.box(i * 0.284, 0.494, 0.894, 0.025, 0.583, 0.028, enamel, finish)
  } else {
    for (let i = -3; i <= 3; i++)
      for (let v of [-1, 1]) {
        let x = (i + (v < 0 ? -0.19 : 0.19)) * 0.352
        spindle(B, x, 0.182, 0.891, 0.599)
      }
    // A pierced diamond above the stone corbels.
    for (let x of [-0.856, 0, 0.856])
      for (let s of [-1, 1]) {
        rail(B, [x, 0.242, 0.927], [x + s * 0.218, 0.483, 0.927], 0.024)
        rail(B, [x, 0.729, 0.927], [x + s * 0.218, 0.483, 0.927], 0.024)
      }
    for (let i = -6; i <= 6; i++) B.box(i * 0.198, 0.052, 0.466, 0.006, 0.003, 0.897, 0x8d7c73, M.tile)
  }
}
export function drain(B, k) {
  if (!k) {
    B.quad([-0.061, 0, 0.138], [0.061, 0, 0.138], [0.061, 1, 0.138], [-0.061, 1, 0.138], black, M.iron)
    return
  }
  B.tube(0, 0, 0.144, 0.057, 1, 0x62554b, M.copper, k === 2 ? 12 : 6)
  for (let i = 0; i < 6; i++) {
    B.tube(0, i / 6, 0.144, 0.073, 0.007, 0x463932, M.iron, k === 2 ? 10 : 5)
    if (k > 1) {
      B.box(0, i / 6 + 0.005, 0.06, 0.169, 0.004, 0.176, black, M.iron)
      B.tube(0, i / 6 + 0.006, 0.144, 0.068, 0.002, warm, M.brass, 7)
    }
  }
}
export function elbows(B, k) {
  B.beam([0, 0, 0.145], [0, -0.154, -0.065], 0.106, 0x645039, M.iron)
  if (k > 1) B.box(0, -0.097, 0.022, 0.18, 0.192, 0.039, black, M.iron)
}
export function header(B, k) {
  B.tube(0, -0.207, 0.139, 0.082, 0.188, 0x584134, M.iron, k === 1 ? 6 : 12, 0.122)
  B.box(0, -0.023, 0.105, 0.208, 0.097, 0.253, 0x6e4f3d, M.copper)
  if (k > 1) B.box(0, -0.094, 0.222, 0.118, 0.077, 0.017, tint(C.steel, 0.814), M.steel)
}
