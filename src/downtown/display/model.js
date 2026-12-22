// Sail loft and toy maker. The bows taper beyond the waterline, with
// a rolled gunwale continuing round the stem. The stays land on the
// same deck as the cabin, independent of spar length.
import {
  ink,
  ivory,
  steel,
  ash,
  oak,
  gilt,
  black,
  silver,
  plum,
  spruce,
  shadow,
  pair,
  pick,
  paper,
} from './kit.js'
const { sin, cos, PI, max } = Math
function hull(S, y, n, c) {
  const sizes = [
    [0, 0.434],
    [0.071, 0.829],
    [0.33, 0.977],
    [0.49, 1],
    [0.7, 0.921],
    [0.81, 0.738],
    [0.93, 0.392],
    [0.987, 0.166],
    [1, 0.019],
  ]
  const x = (j) => (sizes[j][0] - 0.5) * 1.685
  const at = (j, k, v) => {
    const a = sizes[j][0],
      b = sizes[j][1]
    const w = 1.57 * (a - 0.49) ** 2
    const h = 0.259 + 0.207 * w
    return [
      x(j) - (0.007 + max(0, a - 0.543) ** 2) * (0.987 - v),
      y + 0.037 + w * w * 0.43 + v * h,
      k * 0.211 * b * (0.62 + v * 0.375),
    ]
  }
  for (let j = 0; j < sizes.length - 1; j++) {
    for (let k of pair) {
      const layer = (a, b, colour, m = 14) =>
        S.quad(
          at(j, k, a),
          at(j + 1, k, a),
          at(j + 1, k, b),
          at(j, k, b),
          colour,
          m,
          0.167,
          0.239 * (b - a),
          0.741 + 0.248 * sizes[j][1],
        )
      layer(0, 0.194, 0x913227)
      layer(0.194, 0.257, ivory)
      layer(0.257, 0.873, c)
      layer(0.873, 0.949, ivory)
      layer(0.949, 1, S.wood, 51)
      S.quad(at(j, k, 1), at(j + 1, k, 1), at(j + 1, 0, 1), at(j, 0, 1), ash, 51, 0.178, 0.217)
    }
  }
  S.quad(at(0, -1, 0), at(0, 1, 0), at(0, 1, 1), at(0, -1, 1), c, 51)
  for (let i = -n; i <= n; i++) {
    const a = i * 0.139 - 0.076
    S.disc(a, y + 0.187, 0.214, 0.026, gilt, 14, 8)
    S.disc(a, y + 0.187, 0.224, 0.017, black, 14, 7)
  }
  for (let sign of pair) {
    const u = sign * 0.431
    S.lip(u, y + 0.053, 0.148, 0.056, 0.106, 0.311, S.trim)
    S.lip(u, y + 0.016, 0.196, 0.164, 0.036, 0.393, oak, 51)
  }
}
function cutter(S, y, high, c) {
  hull(S, y, 3, c)
  const keel = y + 0.281,
    mast = keel + high
  S.beam([0.039, keel, 0], [0.039, mast, 0], 0.036, ash, 51)
  S.beam([-0.656, keel + 0.284, 0.009], [0.056, keel + 0.284, 0.009], 0.028, oak, 51)
  S.lip(-0.236, keel + 0.064, 0.122, 0.391, 0.139, 0.237, ivory)
  S.lip(-0.236, keel + 0.123, 0.138, 0.424, 0.027, 0.265, oak)
  for (let j = 0; j < 3; j++) S.face(-0.237 + 0.106 * (j - 1), keel + 0.069, 0.134, 0.076, 0.044, ink)
  for (let q of pair) {
    const a = q === 1 ? 0.681 : 0.619
    const b = q > 0 ? 0.166 : 0.278
    const at = (j, h) => {
      const v = j / 9
      return [
        0.036 + q * (0.033 + a * v * (1 - h)),
        keel + b + (high - b - 0.066) * h + 0.044 * v * (1 - h),
        0.012 + 0.118 * sin(PI * v) * (1 - 0.967 * h),
      ]
    }
    for (let j = 0; j < 9; j++) {
      for (let k = 0; k < 4; k++) {
        S.quad(
          at(j, k / 4),
          at(j + 1, k / 4),
          at(j + 1, (k + 1) / 4),
          at(j, (k + 1) / 4),
          k === 1 && q > 0 && S.variant === 5 ? S.paint : ivory,
          54,
          0.074,
          0.231,
          0.836 + 0.256 * sin(0.39 * j - 0.126),
        )
      }
    }
    S.beam([q * 0.742, keel + 0.067, -0.054], [0.041, mast - 0.06, -0.016], 0.009, steel)
  }
  S.quad(
    [0.038, mast - 0.068, 0.02],
    [-0.186, mast - 0.019, 0.021],
    [-0.186, mast + 0.012, 0.021],
    [0.038, mast + 0.052, 0.02],
    plum,
  )
}
function steamer(S, y, c, k) {
  hull(S, y, 2, c)
  const a = y + 0.302
  for (let i = 0; i < 2; i++) {
    const w = 1.071 - 0.438 * i,
      x = i * 0.126 - 0.116
    const l = a + 0.229 * i
    S.lip(x, l + 0.116, 0.152, w, 0.226, 0.304, ivory)
    S.lip(x, l + 0.231, 0.174, w + 0.071, 0.038, 0.341, oak, 51)
    const n = i ? 4 : 7
    for (let j = 0; j < n; j++) S.face(x + w * ((j + 0.5) / n - 0.5), l + 0.14, 0.167, 0.096, 0.099, ink)
  }
  S.tube(-0.366, a + 0.238, -0.017, 0.091, 0.39, plum, 14, 11)
  S.tube(-0.366, a + 0.612, -0.017, 0.094, 0.069, black, 14, 11)
  S.tube(-0.366, a + 0.417, -0.017, 0.095, 0.051, ivory, 14, 11)
  S.tube(0.144, a + 0.487, 0, 0.053, 0.088, gilt, 14, 9)
  S.tube(0.144, a + 0.564, 0, 0.057, 0.029, ivory, 68, 9)
  for (let i of pair) {
    const x = 0.549 * i
    S.beam([x, a, 0], [x, a + 0.87, 0], 0.017, steel)
    S.bar(x, a + 0.844, 0.026, a + 0.656, 0.011, 0.011, black)
    S.beam([i * 0.493, a + 0.726, 0], [i * 0.605, a + 0.726, 0], 0.022, steel)
    S.face(x - 0.093, a + 0.816, 0.007, 0.188, 0.089, i === 1 ? S.paint : plum)
    S.disc(x - 0.092, a + 0.821, 0.016, 0.027, ivory, 14, 8)
  }
  for (let i = 0; i < 6; i++) S.disc(i * 0.191 - 0.519, a + 0.014, 0.211, 0.042, black, 14, 9)
}
function train(S, y) {
  const c = S.paint
  S.lip(0, y + 0.229, 0.237, 1.549, 0.071, 0.474, ink)
  S.lip(-0.071, y + 0.298, 0.211, 1.491, 0.077, 0.422, plum)
  const ax = -0.449
  S.lip(ax, y + 0.514, 0.189, 0.424, 0.532, 0.348, c)
  S.lip(ax, y + 0.768, 0.237, 0.529, 0.051, 0.484, shadow)
  S.face(ax, y + 0.593, 0.201, 0.284, 0.212, black)
  S.face(ax, y + 0.593, 0.211, 0.262, 0.184, 0x69878c)
  S.face(ax, y + 0.593, 0.221, 0.026, 0.189, S.wood)
  S.table(ax, y + 0.491, 0.324, 0.023, 0.078, 0.199)
  S.lip(0.167, y + 0.464, 0.174, 0.838, 0.294, 0.349, spruce, 9)
  S.lip(0.168, y + 0.606, 0.138, 0.838, 0.057, 0.275, spruce)
  for (let i = 0; i < 4; i++) S.lip(-0.188 + i * 0.211, y + 0.457, 0.181, 0.026, 0.315, 0.367, gilt)
  S.lathe(
    0.431,
    y + 0.597,
    0.011,
    0.117,
    0.336,
    [
      [0, 0.66],
      [0.322, 0.56],
      [0.779, 1],
      [0.944, 1, gilt],
      [1, 0.821, ink],
      [1, 0],
    ],
    ink,
    14,
    10,
  )
  S.tube(0.095, y + 0.592, 0, 0.096, 0.137, gilt, 14, 9)
  S.stencil(0.151, y + 0.459, 0.187, 0.302, 0.098, 'No. ' + (((S.key >>> 3) % 99) + 1), ink, 916)
  S.lip(0.618, y + 0.471, 0.134, 0.079, 0.338, 0.264, black, 9)
  S.lip(0.653, y + 0.673, 0.062, 0.084, 0.121, 0.135, ivory, 68)
  for (let i = -2; i < 3; i++) {
    const x = i * 0.301
    S.disc(x, y + 0.149, 0.24, 0.145, black, 14, 15)
    S.arc(x, y + 0.149, 0.249, 0.113, 0.113, 0.022, plum, 12)
    for (let j = 0; j < 5; j++)
      S.bar(
        x,
        y + 0.149,
        x + 0.11 * cos((2 * PI * j) / 5),
        y + 0.149 + 0.11 * sin((2 * PI * j) / 5),
        0.255,
        0.018,
        plum,
      )
    S.disc(x, y + 0.149, 0.262, 0.036, gilt, 14, 9)
  }
  S.lip(0, y + 0.178, 0.28, 1.246, 0.032, 0.019, steel)
}
function plane(S, y) {
  const u = y + 0.713
  S.lip(0, y + 0.347, -0.032, 0.037, 0.695, 0.047, S.trim)
  S.lip(0, y + 0.024, 0.152, 0.377, 0.048, 0.291, ink)
  const join = [
    [-0.818, 0.031, 0.009],
    [-0.643, 0.046, 0.01],
    [-0.296, 0.092, 0.044],
    [0.119, 0.132, 0.097],
    [0.376, 0.164, 0.123],
    [0.511, 0.113, 0.103],
    [0.588, 0.03, 0.029],
  ]
  const pos = (i, j) => {
    const [x, h, r] = join[i]
    return [x, u + h * cos((PI * j) / 5) + 0.049 - 0.071 * x, r * sin((PI * j) / 5)]
  }
  for (let i = 0; i < join.length - 1; i++)
    for (let j = 0; j < 10; j++) {
      S.quad(
        pos(i, j),
        pos(i + 1, j),
        pos(i + 1, j + 1),
        pos(i, j + 1),
        i === 5 ? black : S.paint,
        14,
        0.166,
        0.121,
        0.813 + 0.236 * cos((PI * j) / 5),
      )
    }
  S.quad(
    [-0.769, u + 0.084, 0],
    [-0.814, u + 0.322, 0],
    [-0.724, u + 0.349, 0],
    [-0.514, u + 0.148, 0],
    plum,
  )
  S.disc(-0.04, u + 0.133, 0.099, 0.113, ink, 14, 10, 0.086)
  S.lip(0.138, u + 0.311, 0.317, 0.456, 0.026, 0.625, S.paint)
  S.lip(0.077, u - 0.064, 0.317, 0.424, 0.029, 0.625, S.paint)
  for (let d of pair) {
    S.beam([0.123 * d + 0.073, u - 0.064, 0.249], [0.147 * d + 0.113, u + 0.304, 0.249], 0.022, oak, 51)
    S.beam([0.107 * d + 0.083, u - 0.064, 0.24], [0.073 * d + 0.129, u + 0.309, 0.244], 0.009, black)
    S.beam([0.169, u - 0.237, 0.078], [0.16 * d + 0.16, u - 0.047, 0.081], 0.026, ink)
    S.beam([0.592, u + 0.017, 0.018], [0.603, u + 0.364 * d, d * 0.095], 0.033, oak, 51)
  }
  S.disc(0.171, u - 0.234, 0.086, 0.099, black, 14, 15)
  S.disc(0.171, u - 0.234, 0.094, 0.044, silver, 14, 11)
  S.disc(0.595, u + 0.01, 0.039, 0.042, gilt, 14, 10)
}
export function models(S) {
  const k = S.variant,
    marine = S.card.genre === 'boats'
  const y = 0.181 + 0.214 * S.r()
  S.stand(0, y, 1.915, 0.565)
  if (!marine && k % 3 === 0) train(S, y)
  else if (!marine && k !== 5) plane(S, y)
  else if (k === 1 || k === 4 || k === 6) steamer(S, y, S.paint, k)
  else cutter(S, y, 1.103 + 0.267 * S.r(), k === 2 || k === 5 ? S.paint : S.back)
  if (!marine || k === 4) {
    if (!marine && k === 5) return
    S.poles(y + 1.552, 0.781, -0.23)
    let high = y + (k === 4 || k % 3 === 0 ? 1.271 : 1.491)
    S.table(0, high, 1.786, 0.038, 0.451)
    for (let i = -2; i <= 2; i++) {
      const id = marine ? 'Marine' : k % 3 === 0 ? 'Rail Co.' : 'Aero'
      S.pack(
        0.324 * i,
        high,
        0.144,
        0.291,
        0.241,
        0.283,
        pick(paper, S.key + i),
        id,
        'Kit ' + (11 + i + k),
        i + 2,
      )
    }
  }
}
