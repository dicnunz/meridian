// Survey craft 03 in its cradle. Coordinates below are in the launch hall
// frame, with the pilot looking along +Z through the south pressure lock.
import { lock } from './south.js'
const { sin, cos, PI, hypot } = Math
const sides = [-1, 1],
  tau = 2 * PI
export const shell = 0xe1e0d4,
  milk = 0xf1efe1,
  blue = 0x27687d,
  slate = 0x48545d,
  enamel = 0x9dabae,
  carbon = 0x242b32,
  soot = 0x111921,
  felt = 0x603f2d,
  amber = 0xffb45c,
  ice = 0xa5eeff,
  copper = 0xb85828,
  orange = 0xef651e,
  nickel = 0xb8b7aa,
  brass = 0xdba060

// Collar / vent / frame between two circles about a +Z axis.
export function throat(b, x, y, z, r, w, d, c, m = 0, n = 32, start = 0, end = tau) {
  for (let i = 0; i < n; i++) {
    const a = start + ((end - start) * i) / n,
      t = start + ((end - start) * (i + 1)) / n
    const point = (u, h, p) => [x + h * cos(u), y + h * sin(u), p]
    b.quad(
      point(a, r, z),
      point(t, r, z),
      point(t, w, z + d),
      point(a, w, z + d),
      c,
      m,
      ((end - start) / n) * (r + w) * 0.5,
      hypot(d, w - r),
    )
  }
}
export function rim(b, x, y, z, r, w, d, col, m = 0, n = 32) {
  throat(b, x, y, z, r, w, 0, col, m, n)
  throat(b, x, y, z, r, r, d, col, m, n)
  throat(b, x, y, z, w, w, d, col, m, n)
  throat(b, x, y, z + d, w, r, 0, col, m, n)
}
function lobe(b, x, y, sections, n, c, m) {
  const point = (a, [z, w, h, dy = 0]) => [x + w * cos(a), y + h * sin(a) + dy, z]
  for (let j = 1; j < sections.length; j++) {
    const v = sections[j - 1],
      w = sections[j]
    for (let i = 0; i < n; i++) {
      const f = (i * tau) / n,
        g = ((i + 1) * tau) / n
      b.quad(
        point(f, v),
        point(g, v),
        point(g, w),
        point(f, w),
        v[4] ?? c,
        v[5] ?? m,
        ((w[1] + w[2]) * PI) / n,
        w[0] - v[0],
      )
    }
  }
}
function jet(b, x, y, z, r, n = 32) {
  const band = (dz, lo, hi, d, c, m = 5) => rim(b, x, y, z + r * dz, r * lo, r * hi, d * r, c, m, n)
  throat(b, x, y, z, r, 0.91 * r, 0.65 * r, nickel, 5, n)
  throat(b, x, y, z, 0.941 * r, 0.677 * r, 0.72 * r, carbon, 19, n)
  band(-0.044, 0.907, 1.052, 0.076, slate)
  band(-0.021, 0.858, 0.9, 0.059, soot)
  band(0.411, 0.716, 0.855, 0.07, blue)
  band(0.549, 0.482, 0.715, 0.032, ice, 7)
  band(0.562, 0.311, 0.431, 0.063, nickel)
  band(0.622, 0.162, 0.398, 0.053, blue, 19)
  band(0.629, 0.073, 0.159, 0.049, ice, 7)
  throat(b, x, y, z + 0.744 * r, 0.697 * r, 0.001, 0, soot, 19, n)
  for (let i = 0; i < n / 2; i++) {
    const a = (i * tau * 2) / n,
      ca = cos(a),
      sa = sin(a)
    b.beam(
      [x + r * ca, y + r * sa, z - 0.033 * r],
      [x + 0.917 * r * ca, y + 0.917 * r * sa, z + r * 0.537],
      0.051 * r,
      i % 3 ? enamel : orange,
      5,
    )
    b.beam(
      [x + 0.869 * r * ca, y + 0.869 * r * sa, z + 0.166 * r],
      [x + 0.741 * r * ca, y + 0.741 * r * sa, z + 0.511 * r],
      0.056 * r,
      slate,
      5,
    )
  }
}
function foil(b, s) {
  // Swept wing with stepped leading edge, tip strip, service fins and a
  // small reaction-control pod. The two skins meet at a rolled metal edge.
  const panel = (a, c, d, e, col, m = 20) => {
    const p = ([x, z, y]) => [x * s, y, z]
    b.quad(p(a), p(c), p(d), p(e), col, m)
  }
  const ribs = [
    [1.27, -3.74, 3.32, 3.098, 0.611],
    [2.06, -3.979, 2.86, 3.012, 0.426],
    [3.31, -4.269, 0.883, 2.91, 0.389],
    [4.84, -4.497, -0.953, 2.778, 0.213],
    [5.11, -4.538, -1.319, 2.711, 0.18],
    [5.76, -4.62, -2.13, 2.638, 0.09],
  ]
  for (let i = 1; i < ribs.length; i++) {
    const a = ribs[i - 1],
      d = ribs[i]
    function row([x, z, tip, h, thick], t) {
      const j = t % 8
      return [
        x,
        z + (tip - z) * [0, 0.09, 0.334, 0.846, 0.982, 1, 0.856, 0.141][j],
        h + thick * [-0.068, 0.643, 1, 0.519, 0.208, -0.087, -0.427, -0.576][j],
      ]
    }
    for (let j = 0; j < 8; j++) {
      const col =
        j === 0 || j === 4 ? carbon : j === 3 ? enamel : i === 4 ? orange : i === 5 ? slate : shell
      panel(row(a, j), row(d, j), row(d, j + 1), row(a, j + 1), col)
    }
    b.beam([a[0] * s, a[3], a[1]], [d[0] * s, d[3], d[1]], 0.083, nickel, 5)
  }
  // Twin rudders and their composite reinforcement at the roots.
  for (let x of [2.68, 2.995]) {
    const z = -4.073
    const rise = (x0, t) => [x0, t[0], t[1]]
    const plate = [
      [z, 3.36],
      [z - 1.013, 5.961],
      [z - 0.375, 6.064],
      [z + 3.671, 3.278],
    ]
    const v = plate.map((p, i) => rise(x + (i === 1 || i === 2 ? 0.998 : 0), p))
    panel(...v, x < 2.9 ? slate : milk)
    b.beam([v[0][0] * s, v[0][2], v[0][1]], [v[1][0] * s, v[1][2], v[1][1]], 0.069, blue, 5)
    b.beam([v[2][0] * s, v[2][2], v[2][1]], [v[3][0] * s, v[3][2], v[3][1]], 0.097, enamel, 5)
  }
  panel([2.68, -4.073, 3.36], [2.995, -4.073, 3.36], [3.993, -5.086, 5.961], [3.678, -5.086, 5.961], orange)
  panel(
    [3.679, -5.086, 5.961],
    [3.993, -5.086, 5.961],
    [3.993, -4.448, 6.064],
    [3.679, -4.448, 6.064],
    carbon,
  )
  panel(
    [3.679, -4.448, 6.064],
    [3.993, -4.448, 6.064],
    [2.995, -0.402, 3.278],
    [2.68, -0.402, 3.278],
    shell,
  )
  b.box(s * 3.831, 6, -4.906, 0.24, 0.16, 0.471, orange)
  b.box(s * 3.831, 6.116, -4.991, 0.167, 0.083, 0.201, s > 0 ? 0xff4f21 : 0x4fe3b6, 7)
  b.box(s * 5.811, 2.61, -3.399, 0.211, 0.311, 2.621, carbon, 5)
  b.box(s * 5.819, 2.63, -4.691, 0.148, 0.231, 0.107, s > 0 ? 0xff4f21 : 0x4fe3b6, 7)
  b.box(s * 5.8, 2.641, -3.919, 0.238, 0.362, 0.229, orange)
  b.box(s * 5.8, 2.641, -2.788, 0.231, 0.344, 0.133, shell)
  jet(b, s * 5.782, 2.581, -4.813, 0.113, 12)
}
export function craft(b) {
  b.origin(0, 0, lock.z - 1.306)
  const body = [
    [-4.81, 0.697, 0.507, -0.117, soot],
    [-4.5, 1.438, 0.833, -0.079, slate],
    [-3.48, 1.78, 0.991, -0.041],
    [-2.96, 1.824, 1.053, 0.026, orange],
    [-2.724, 1.846, 1.069, 0.047],
    [-1.31, 1.845, 1.154, 0.023],
    [-0.286, 1.78, 1.214, 0.035],
    [1.526, 1.736, 1.247, 0],
    [2.36, 1.611, 1.081, -0.068],
    [3.665, 1.29, 0.816, -0.144],
    [4.278, 0.995, 0.639, -0.221, slate],
    [4.486, 0.918, 0.556, -0.25],
    [5.174, 0.477, 0.386, -0.26, carbon],
    [5.327, 0.333, 0.22, -0.262],
    [5.44, 0.008, 0.019, -0.261],
  ]
  lobe(b, 0, 2.645, body, 24, shell, 20)
  lobe(
    b,
    0,
    3.451,
    [
      [-1.637, 0.78, 0.089, -0.011],
      [-1.13, 1.26, 0.657, 0.126],
      [-0.335, 1.5, 0.859, 0.144],
      [0.047, 1.46, 0.893, 0.161, soot],
      [0.164, 1.44, 0.912, 0.172, 0x314758, 8],
      [1.52, 1.373, 0.893, 0.11, 0x20354b, 8],
      [2.57, 1.133, 0.475, 0.092, 0x263a44, 8],
      [2.84, 0.896, 0.227, -0.038],
      [3.02, 0.741, 0.078, -0.224],
    ],
    20,
    enamel,
    20,
  )
  b.box(0, 4.534, 0.49, 0.057, 0.109, 0.743, nickel, 5)
  b.beam([0, 4.54, 0.77], [0, 4.441, 1.6], 0.066, slate, 5)
  b.beam([0, 4.442, 1.6], [0, 3.632, 2.848], 0.071, carbon, 5)
  jet(b, 0, 2.589, -5.296, 0.771)
  b.box(0, 3.743, -3.109, 1.776, 0.652, 2.896, slate, 5)
  b.box(0, 4.119, -2.919, 1.629, 0.118, 2.21, enamel, 20)
  b.box(0, 3.729, -4.559, 1.459, 0.441, 0.032, soot)
  b.quad(
    [0.692, 3.535, -4.588],
    [-0.692, 3.535, -4.588],
    [-0.692, 3.933, -4.588],
    [0.692, 3.933, -4.588],
    milk,
    36,
  )
  for (let i = -4; i < 5; i++) b.box(0, 4.207, -2.917 + 0.226 * i, 1.338, 0.055, 0.099, carbon, 5)
  for (const s of sides) {
    foil(b, s)
    // Composite shoulder shells, nozzles and raised maintenance panels.
    const x = s * 2.268
    lobe(
      b,
      x,
      2.73,
      [
        [-4.38, 0.74, 0.77, 0, soot],
        [-4.045, 0.892, 0.847, 0, carbon],
        [-3.763, 0.946, 0.923, 0, slate],
        [-3.638, 0.962, 0.962],
        [-3.379, 0.978, 0.98, 0, copper],
        [-3.074, 0.981, 0.981],
        [-2, 0.968, 0.952],
        [-0.12, 0.906, 0.879, 0, enamel],
        [0.78, 0.807, 0.781],
        [1.817, 0.612, 0.609, 0, slate],
        [2.513, 0.109, 0.11],
      ],
      22,
      shell,
      20,
    )
    jet(b, x, 2.731, -4.743, 0.88)
    b.box(x, 3.618, -1.598, 0.68, 0.186, 3.981, carbon)
    b.box(x, 3.762, -1.991, 0.417, 0.131, 2.916, enamel, 5)
    b.box(x, 3.83, -1.871, 0.392, 0.041, 1.142, soot)
    b.box(x, 3.877, -1.831, 0.411, 0.046, 0.374, brass, 5)
    b.box(s * 1.511, 3.374, 0.018, 0.457, 0.082, 3.431, carbon, 5)
    b.box(s * 1.512, 3.423, -0.286, 0.461, 0.053, 0.712, orange)
    b.beam([s * 1.326, 3.932, 0.541], [s * 1.009, 3.752, 2.574], 0.086, enamel, 5)
    b.beam([s * 1.129, 4.063, 0.427], [s * 1.074, 3.68, 2.5], 0.049, carbon)
    for (let i = -1; i <= 1; i++) jet(b, s * (3.637 + i * 0.249), 2.789, -4.524, 0.082, 12)
    for (let i = 0; i < 6; i++)
      b.box(x + 0.706 * s, 2.246, -3.12 + i * 0.352, 0.097, 0.313, 0.133, slate, 5)
    b.box(s * 1.381, 1.381, -1.023, 0.71, 0.64, 4.968, slate)
    b.box(s * 1.381, 1.109, -0.836, 0.583, 0.416, 4.252, carbon)
    b.box(s * 1.381, 0.848, -0.811, 0.447, 0.341, 4.623, orange)
    for (let j of [-2.23, 1.49]) {
      b.box(s * 1.383, 0.411, j, 0.417, 0.838, 0.673, nickel, 5)
      b.box(s * 1.383, 0.003, j, 0.54, 0.14, 1.257, carbon)
      b.box(s * 1.383, -0.221, j, 0.391, 0.349, 0.903, enamel, 5)
    }
  }
  b.origin(0, 0, 0)
}
