import { smooth, hash } from '../../land.js'
const { sin, cos, pow, PI, hypot, min, max, exp, abs, sign } = Math
const tau = PI * 2
const bell = (x) => exp(-x * x)

// Separate the ridges of the skull, forehead, bridge and jowls.
// The jaw hinge and the lip remain in the same anatomical frame.
export function profile(b, x, y, z, shape, col) {
  if (z > 0.269 && y > 0.55) {
    const side = abs(x)
    const limit = smooth(0.269, 0.344, z) * smooth(0.55, 0.62, y)
    const brow = bell((y - 0.726 + 0.156 * (side - 0.046)) / 0.013) * bell((z - 0.451) / 0.033)
    const orbit = bell((y - 0.707 - 0.063 * (side - 0.046)) / 0.012) * bell((z - 0.459) / 0.024)
    const cheek = bell((y - 0.668 + 0.235 * (z - 0.445)) / 0.031) * bell((z - 0.446) / 0.042)
    const socket = bell((side - 0.044) / 0.024)
    const nose = bell((z - 0.509) / 0.069) * bell((y - 0.688) / 0.022)
    const crown = bell((z - 0.384) / 0.106) * bell((y - 0.759) / 0.038)
    const pad = bell((z - 0.545) / 0.067) * bell((y - 0.646) / 0.031)
    const groove = bell(x / 0.012) * smooth(0.69, 0.737, y) * smooth(0.35, 0.452, z)
    const fleece = [0.072, -0.016, 0.034][shape]
    x *=
      1 +
      limit *
        (0.116 * cheek -
          0.052 * socket * orbit +
          0.183 * nose +
          0.137 * pad +
          fleece * bell((z - 0.406) / 0.128))
    y += limit * (0.0068 * nose + 0.0044 * cheek + (shape === 2 ? 0.008 : 0.003) * crown - 0.0056 * groove)
    z +=
      limit *
      ((0.0068 * brow - 0.0026 * orbit) * socket +
        0.0027 * cheek -
        0.004 * groove -
        0.0021 * smooth(0.543, 0.591, z))
  }
  b.vertex(x, y, z, col, 1)
}
// Tint bytes carry coordinates and lid travel local to each socket.
export function canineEye(b, s, shape) {
  b.joint = 3
  b.rest(s * 0.0443, 0.7084, 0.46675, -0.164, s * 0.574, s * 0.026)
  const n = [9, 15, 31][b.level]
  const aShape = shape === 2 ? 0.914 : 1
  function put(x, y, z, w, m) {
    const id = b.vertex(x, y, z, 0, m)
    b.tint[id * 4] = min(1, max(0, x / 0.061 + 0.5))
    b.tint[id * 4 + 1] = min(1, max(0, y / 0.047 + 0.5))
    b.tint[id * 4 + 2] = w
  }
  function ring(rows, mat) {
    const start = b.nodes.length
    for (let j = 0; j < rows.length; j++) {
      const [w, r, h, d, f] = rows[j]
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          u = cos(a),
          v = sin(a)
        const x = u * w * 1.02
        const y = 0.076 * x * s + 1.097 * r * v * (1 - 0.169 * u * u) * (v < 0 ? 0.904 : 1) * aShape
        const z = h - d * u * u - 0.00117 * s * u
        const k = b.nodes.length
        put(x, y, z, f, mat)
        if (j) {
          let l = start + j * n + ((i + 1) % n)
          b.index.push(k - n, k, l - n, k, l, l - n)
        }
      }
    }
  }
  const lid = [
    [0.0136, 0.0078, 0.00664, 0.00376, 1],
    [0.0145, 0.0087, 0.00753, 0.00393, 0.997],
    [0.0157, 0.0099, 0.00614, 0.00362, 0.784],
    [0.0174, 0.0114, 0.0048, 0.00343, 0.533],
    [0.0187, 0.0129, 0.00425, 0.00317, 0.23],
    [0.0215, 0.0143, 0.0021, 0.00473, 0.048],
    [0.0242, 0.0187, -0.00021, 0.0061, 0],
    [0.0291, 0.023, -0.00936, 0.0034, 0],
  ]
  const iris = [],
    m = [2, 3, 6][b.level]
  for (let k = 0; k <= m; k++) {
    const t = max(0.003, k / m)
    iris.push([0.0136 * t, 0.0078 * t, 0.00951 - 0.00287 * t * t, 0.00376 * t * t, 1])
  }
  ring(iris, 6)
  ring(b.level ? lid : [lid[0], lid[3], lid[7]], 5)
  if (b.level === 2)
    for (let i = 0; i < 23; i++) {
      const a = PI * (0.117 + (0.821 * (i + hash(i, s, 52))) / 23)
      const u = cos(a),
        v = sin(a)
      const x = 0.01441 * u,
        y = 0.076 * x * s + 0.00924 * v * (1 - 0.169 * u * u) * aShape,
        z = 0.00723 - 0.0038 * u * u - 0.00117 * s * u
      const k = b.nodes.length,
        r = 0.000114 + 0.000096 * hash(i, s, 611)
      const len = (0.0022 + 0.0049 * hash(i, s, 644)) * v
      put(x - r, y, z, 1, 7)
      put(x + r, y, z, 1, 7)
      put(x + len * (0.654 * s + 0.311 * u), y + len * 0.524, z + len * 0.723, 1, 7)
      b.index.push(k, k + 1, k + 2)
    }
  b.rest()
}
export function pad(b) {
  b.joint = 3
  b.rest()
  const m = [6, 12, 23][b.level],
    n = [10, 24, 58][b.level]
  const rows = []
  for (let j = 0; j <= m; j++) {
    const f = j / m,
      t = 2 * f - 1,
      r = pow(max(0.00016, 1 - t * t), 0.39)
    rows.push([0.66655 + 0.0225 * t, 0.0275 * r * (1 + 0.295 * t), 0.0175 * r, 0.584 - 0.0033 * t * t])
  }
  b.shell(rows, 0x2e2122, 12, n, (x, y, z, a, j, c, s) => {
    const X = rows[j][1] * sign(s) * pow(abs(s), 0.84)
    const Y = y - 0.0015 * s * s + 0.00098 * pow(abs(s), 5)
    const Z = rows[j][3] + rows[j][2] * sign(c) * pow(abs(c), 0.688)
    const dx = (abs(X) - 0.0149) / 0.0076
    const dy = (Y - 0.6689 - 0.002 * dx + 0.0028 * dx * dx) / 0.00489
    const r = hypot(dx, dy)
    const gate = smooth(0.07, 0.437, c)
    const hole = 1 - smooth(0.611, 1.19, r)
    const arch = 1 - smooth(0.017, 0.486, abs(r - 1.236))
    const groove = 1 - smooth(0.000016, 0.00193, abs(X))
    const cut = (0.0087 * hole - 0.00157 * arch + 0.00154 * groove) * gate
    // Preserve the two channels of the nasal wing as the pad shifts.
    const p = [X - sign(s) * cut * 0.36, Y, Z - cut]
    return p
  })
  const first = b.nodes.length - (m + 1) * n
  for (let j = 0; j <= m; j++)
    for (let i = 0; i < n; i++) {
      const k = first + j * n + i
      const u = (tau * i) / n
      const X = rows[j][1] * pow(abs(sin(u)), 0.84)
      const dx = (X - 0.0149) / 0.0076
      const dy = (b.pos[k * 3 + 1] - 0.6689 - 0.002 * dx + 0.0028 * dx * dx) / 0.00489
      b.tint[k * 4] = cos(u) > 0.016 ? min(1, hypot(dx, dy) * 0.5) : 1
    }
}
