// The pressed aluminium face is a set of contiguous rings. At oblique
// angles a stack of decals would fight with the base of the sign.
const zinc = 0x999e9b,
  steel = 0x6a706e,
  white = 0xf6f4e8,
  red = 0xcd232a,
  yellow = 0xffbd29,
  black = 0x211e1b
const signs = [
  [
    [-0.571, 0.33],
    [0, -0.659],
    [0.571, 0.33],
  ],
  [
    [-0.619, 0],
    [0, -0.619],
    [0.619, 0],
    [0, 0.619],
  ],
]
function roll(shape) {
  const p = [],
    n = shape.length
  for (let i = 0; i < n; i++) {
    const a = shape[(i + n - 1) % n],
      b = shape[i],
      c = shape[(i + 1) % n]
    const k = n === 3 ? 0.066 : 0.041
    for (let j = 0; j <= 4; j++) {
      const t = 0.25 * j
      const f = (s) => b[s] + k * ((a[s] - b[s]) * (1 - t) ** 2 + (c[s] - b[s]) * t * t)
      p.push([f(0), f(1)])
    }
  }
  return p
}
const rings = signs.map(roll)
const word = [
  [
    'Y',
    0,
    [
      [0, 1, 0.33, 0.49],
      [0.66, 1, 0.33, 0.49],
      [0.33, 0.5, 0.33, 0],
    ],
  ],
  ['I', 0.91, [[0, 1, 0, 0]]],
  [
    'E',
    1.23,
    [
      [0, 0, 0, 1],
      [0, 1, 0.56, 1],
      [0, 0.523, 0.434, 0.523],
      [0, 0, 0.56, 0],
    ],
  ],
  [
    'L',
    2.01,
    [
      [0, 1, 0, 0],
      [0, 0, 0.527, 0],
    ],
  ],
  [
    'D',
    2.77,
    [
      [0, 1, 0, 0],
      [0, 1, 0.323, 1],
      [0, 0, 0.323, 0],
      [0.32, 0, 0.56, 0.19],
      [0.56, 0.19, 0.56, 0.82],
      [0.56, 0.82, 0.32, 1],
    ],
  ],
]
export function warning(B, item) {
  const { a } = item,
    arms = item.branches
  B.origin(a.x, a.y, a.z, Math.atan2(-a.dz, a.dx))
  const y = arms ? 2.103 : 1.986
  B.box(-0.011, y * 0.5 - 0.072, 0, 0.029, y + 0.475, 0.082, steel, 902)
  for (let s of [-1, 1]) B.box(-0.024, y * 0.5 - 0.072, 0.036 * s, 0.041, y + 0.475, 0.014, zinc, 902)
  B.box(-0.011, 0.087, 0, 0.062, 0.354, 0.099, 0x69655f)
  B.box(-0.011, 0.202, 0, 0.073, 0.025, 0.112, 0x8b8175)
  const pin = (x, u, v, w, h) => [x, y + v + h, -u - w]
  function dash(x, u, v, t, k, w, col, material = 0) {
    const len = Math.hypot(t - u, k - v),
      h = (0.5 * w) / len
    const du = (k - v) * h,
      dv = (u - t) * h
    B.quad(
      pin(x, u, v, du + dv, dv - du),
      pin(x, t, k, du - dv, dv + du),
      pin(x, t, k, -du - dv, -dv + du),
      pin(x, u, v, -du + dv, -dv - du),
      col,
      material,
    )
  }
  // Perforations and clamp castings are visible from the back as well.
  for (let k = 0; k < 11; k++) {
    const h = 0.36 + 0.092 * k
    B.box(0.005, h, 0, 0.002, 0.019, 0.016, black)
  }
  const face = rings[arms ? 1 : 0]
  const at = (i, x, r) => pin(x, face[i][0] * r, face[i][1] * r, 0, 0)
  const strips = arms
    ? [
        [1, 0.947, yellow],
        [0.947, 0.895, black],
        [0.895, 0, yellow],
      ]
    : [
        [1, 0.966, white],
        [0.966, 0.692, red],
        [0.692, 0, white],
      ]
  for (let i = 0; i < face.length; i++) {
    const j = (i + 1) % face.length
    B.quad(at(i, 0.068, 1), at(i, 0.056, 1), at(j, 0.056, 1), at(j, 0.068, 1), zinc, 902)
    B.quad(at(i, 0.056, 1), at(i, 0.056, 0), at(j, 0.056, 0), at(j, 0.056, 1), steel, 902)
    for (const [r, t, col] of strips)
      B.quad(
        at(i, 0.068, r),
        at(j, 0.068, r),
        at(j, 0.068, t),
        at(i, 0.068, t),
        col,
        col === black ? 0 : 903,
      )
  }
  if (arms) {
    for (const [x, z] of arms) dash(0.074, 0, 0, 0.293 * x, 0.295 * z, 0.076, black)
  } else {
    for (const [, start, lines] of word)
      for (let [a, b, c, d] of lines)
        dash(
          0.074,
          (a + start - 1.665) * 0.137,
          b * 0.13 - 0.023,
          (c + start - 1.665) * 0.137,
          d * 0.13 - 0.023,
          0.023,
          red,
          903,
        )
  }
  for (const k of arms ? [-0.389, 0.387] : [-0.231, 0.186]) {
    B.box(0.028, y + k, 0, 0.055, 0.042, 0.093, 0x535658, 902)
    B.box(0.071, y + k, 0, 0.009, 0.022, 0.022, 0x696864, 902)
    B.box(0.077, y + k, 0, 0.007, 0.013, 0.013, zinc, 902)
    B.box(-0.042, y + k, 0, 0.033, 0.015, 0.016, steel, 902)
  }
}
