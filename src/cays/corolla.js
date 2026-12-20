// A compound flower is built from whorls. Petals are cupped along
// the principal vein and crimped independently at the margins. Their
// coordinates run from -1 to 1 along the cross-section, 0 to 1 from
// throat to tip, also used for the filaments and spots in the shader.
import { oval } from './barrows.js'
import { leaf } from './joiner.js'
const { sin, cos, PI, sqrt, abs, min, max } = Math
const turn = PI * 2,
  white = 0xffffff,
  butter = 0xffb82a,
  mulberry = 0x442032
const forms = [
  // number, length, width, rise, arch, roll, ripple, radial offset
  [
    [3, 0.768, 0.62, 1.12, 0.005, 0.322, 0.041, 0.042],
    [3, 0.581, 0.547, 1.209, 0.044, 0.367, 0.024, 0.017],
  ],
  [
    [17, 0.844, 0.178, 0.12, 0.161, 0.067, 0.036, 0.192],
    [15, 0.73, 0.142, 0.247, 0.099, 0.084, 0.026, 0.233],
  ],
  [
    [18, 0.804, 0.157, 0.047, 0.143, 0.079, 0.023, 0.169],
    [11, 0.693, 0.182, 0.21, 0.099, 0.111, 0.013, 0.148],
  ],
  [
    [7, 0.856, 0.476, 0.351, 0.154, 0.211, 0.138, 0.123],
    [7, 0.721, 0.383, 0.569, 0.097, 0.217, 0.138, 0.072],
    [6, 0.572, 0.346, 0.61, 0.07, 0.186, 0.089, 0.036],
    [5, 0.321, 0.273, 0.677, 0.124, 0.171, 0.04, 0.018],
    [3, 0.186, 0.209, 0.631, 0.117, 0.079, 0.031, 0.034],
  ],
  [
    [13, 0.903, 0.212, 0.295, -0.121, 0.168, 0.042, 0.069],
    [13, 0.773, 0.221, 0.477, -0.143, 0.166, 0.052, 0.062],
    [11, 0.674, 0.196, 0.547, -0.051, 0.197, 0.047, 0.05],
    [9, 0.549, 0.184, 0.674, -0.061, 0.173, 0.023, 0.046],
    [8, 0.358, 0.159, 0.698, 0.022, 0.126, 0.016, 0.037],
    [6, 0.167, 0.148, 0.722, 0.022, 0.093, 0.022, 0.026],
  ],
  [
    [5, 0.879, 0.576, 0.214, -0.084, 0.257, 0.168, 0.081],
    [5, 0.733, 0.536, 0.295, -0.041, 0.216, 0.147, 0.056],
  ],
  [[8, 0.848, 0.334, 0.327, 0.061, 0.124, 0.089, 0.148]],
  [
    [13, 0.836, 0.171, 0.33, -0.036, 0.136, 0.103, 0.166],
    [11, 0.627, 0.131, 0.496, 0.125, 0.139, 0.093, 0.142],
    [8, 0.496, 0.131, 0.513, 0.064, 0.105, 0.047, 0.068],
  ],
]
function tile(f, a, b, c, d, t0, t1, u, v, colour, material, intensity) {
  f.quad(a, b, c, d, colour, material, 1, 1, intensity)
  let i = f.st.length - 8
  for (let n of [u, t0, v, t0, v, t1, u, t1]) f.st[i++] = n
}
function face(a, b, c) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  const s = c[0] - a[0],
    t = c[1] - a[1],
    u = c[2] - a[2]
  return [y * u - z * t, z * s - x * u, x * t - y * s]
}
function panel(f, rows, cols, point, colour, mat, light = 1) {
  // One-sided differences on an actual edge keep the tissue nearly
  // tangential at the tip without rounding away the outer silhouette.
  const n = cols + 1
  const vertices = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) vertices.push(point(i / rows, (j * 2) / cols - 1))
  let normals
  if (f.detail) {
    normals = []
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const id = i * n + j,
          p = vertices[id]
        const a = vertices[id + (j < cols ? 1 : -1)],
          b = vertices[id + (i < rows ? n : -n)]
        const normal = face(p, a, b)
        if ((j === cols) !== (i === rows)) {
          normal[0] *= -1
          normal[1] *= -1
          normal[2] *= -1
        }
        // Average finite differences in the interior of each petal.
        if (i > 0 && j > 0 && i < rows && j < cols) {
          const alt = face(p, vertices[id - 1], vertices[id - n])
          normal[0] += alt[0]
          normal[1] += alt[1]
          normal[2] += alt[2]
        }
        normals.push(normal)
      }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const l = i * n + j
      tile(
        f,
        vertices[l],
        vertices[l + 1],
        vertices[l + 1 + n],
        vertices[l + n],
        i / rows,
        (i + 1) / rows,
        (j * 2) / cols - 1,
        ((j + 1) * 2) / cols - 1,
        colour,
        mat,
        light,
      )
      if (normals) f.soften(normals[l], normals[l + 1], normals[l + 1 + n], normals[l + n])
    }
}
function sepal(f, a, l, w, dy, c) {
  const u = sin(a),
    v = cos(a)
  panel(
    f,
    f.near ? 6 : 3,
    2,
    (t, x) => {
      const r = (0.014 + 0.992 * t) * l
      const s = (0.029 + 0.97 * sin(PI * t) ** 0.788) * w * x
      return [r * u + s * v, -0.108 + t * dy + 0.056 * sin(6 * t) + x * x * 0.072, r * v - s * u]
    },
    c,
    98,
  )
}
export function rayFloret(f, kind) {
  const sunflower = kind === 1,
    heart = kind === 3 || kind === 4,
    tulip = kind === 0
  const center = sunflower
    ? 0.365
    : kind === 2
      ? 0.246
      : heart
        ? 0.13
        : tulip
          ? 0.126
          : kind === 7
            ? 0.219
            : 0.203
  const h = sunflower ? 0.187 : tulip ? 0.719 : heart ? 0.426 : kind === 5 ? 0.164 : 0.237
  const deep = kind === 5 || kind === 7
  const base = deep ? mulberry : sunflower ? 0x592b11 : 0xe49514
  const tips = deep ? 0x655076 : sunflower ? 0xa96621 : 0xffcf45
  if (!f.mid) {
    oval(
      f,
      0,
      tulip ? 0.51 : 0.143,
      0,
      0.894,
      tulip ? 0.721 : heart ? 0.474 : 0.272,
      0.894,
      white,
      -97,
      6,
      3,
      0.09,
    )
    return
  }
  const rows = forms[kind]
  const count = f.near ? rows.length : f.detail ? min(3, rows.length) : 1
  const n0 = f.near ? 11 : f.detail ? 5 : 3
  const n1 = f.near ? (rows[0][0] > 9 ? 5 : 9) : f.detail ? 3 : 2
  for (let layer = 0; layer < count; layer++) {
    const [petals, length, width, rise, arch, wave, ruffle, offset] = rows[layer]
    const m = f.detail ? petals : min(9, petals)
    for (let j = 0; j < m; j++) {
      const seed = (kind + 1) * 31.467 + (j + 2) * 1.7358 + layer * 13.627
      const a = ((j + 0.467 * layer + 0.072 * sin(seed)) * turn) / m
      const u = sin(a),
        v = cos(a)
      const l = length * (1 + 0.071 * sin(seed * 4.1)),
        w = width * (1 + 0.076 * cos(seed))
      const tall = rise + 0.078 * cos(seed * 0.79)
      const curl = 0.087 * sin(3.528 * seed)
      const sample = (t, b) => {
        const wobble = sin(seed * 0.282 + b * 8.236 + 2.21 * t)
        const split = kind === 7 ? max(0.0, cos(3 * PI * b)) * t ** 5 * 0.175 : 0.0
        const flare = kind === 2 || kind === 6 || kind === 7
        const taper = flare ? 0.44 : tulip ? 0.415 : kind === 4 ? 0.681 : kind === 1 ? 0.842 : 0.453
        const strip = (0.038 + 0.962 * sin(PI * t) ** taper) * (flare ? 0.488 + t : 1)
        const span = w * strip * b + 0.038 * sin(PI * t) * cos(seed)
        const archT = tulip ? sin(1.995 * t) : kind === 4 ? sin(1.73 * t) : t
        const flute = tulip ? 0.251 : kind === 3 ? 0.296 : 0.097
        const radius = offset + l * archT * (1 - flute * b * b) - split + 0.121 * ruffle * wobble
        const up =
          0.022 * layer +
          t * tall +
          arch * sin(PI * t) +
          wave * strip * b * b +
          ruffle * t * (0.37 * wobble + 0.52 * sin(seed + 4.121 * t + b * 2.398)) +
          curl * b * t
        return [u * radius + v * span, up, v * radius - u * span]
      }
      panel(f, n0, n1, sample, white, -97, (0.994 + 0.091 * cos(seed)) * (1 - 0.034 * layer))
    }
  }
  oval(
    f,
    0,
    -0.044,
    0,
    center * 0.923,
    0.118,
    center * 0.923,
    leaf,
    98,
    f.detail ? 11 : 5,
    f.detail ? 5 : 3,
  )
  if (!heart || !f.near) {
    oval(f, 0, h * 0.845, 0, center, h * 0.588, center, base, 67, f.near ? 16 : 8, f.near ? 8 : 4)
  }
  if (!f.detail) return
  for (let j = 0; j < 6; j++)
    sepal(
      f,
      ((j + 0.19) * turn) / 6,
      tulip ? 0.589 : 0.679,
      0.123,
      tulip ? 0.574 : -0.116,
      j % 2 ? 0x42772d : 0x677633,
    )
  if (heart) return
  const grains = f.near ? (sunflower ? 114 : kind === 2 ? 56 : tulip ? 7 : 34) : 9
  const radius = sunflower ? 0.037 : kind === 2 ? 0.03 : 0.027
  for (let i = 0; i < grains; i++) {
    const a = i * 2.39997,
      r = sqrt((i + 0.416) / grains)
    const u = sin(a),
      v = cos(a)
    const height = h * (1.476 - 0.428 * r * r) + (deep ? 0.093 : 0.019) * sin(i * 3.72)
    const x = center * r * u,
      z = center * r * v
    if (f.near && (deep || tulip))
      f.beam([u * 0.124, 0.143, v * 0.124], [x, height, z], 0.019, tulip ? butter : mulberry, 67)
    if (f.near)
      oval(f, x, height, z, radius, tulip ? 0.081 : 0.043, radius, i % 4 ? tips : butter, 67, 5, 2)
    else f.box(x, height, z, radius, 0.079, radius, tips, 67)
  }
  if (f.near && deep)
    for (let i = 0; i < 30; i++) {
      const a = (i * turn) / 30,
        r = center * 1.347
      const loc = [r * sin(a), 0.329 + 0.061 * cos(i * 7.61), r * cos(a)]
      f.beam([0.13 * sin(a), 0.064, 0.13 * cos(a)], loc, 0.012, mulberry, 67)
      oval(f, ...loc, 0.029, 0.041, 0.024, tips, 67, 4, 2)
    }
}
// A curved blade with a strong midrib. Each frond is part of the vase,
// so rotating the design never separates the leaves from the stems.
export function blade(f, x, y, z, theta, l, w, rise, ink, twist = 0.082) {
  const s = sin(theta),
    c = cos(theta)
  panel(
    f,
    f.near ? 9 : f.detail ? 6 : 3,
    f.near ? 4 : 2,
    (t, v) => {
      const span = (0.024 + 0.974 * sin(t * PI) ** 0.617) * w * v
      const reach = l * t
      const arch = l * (0.308 * sin(t * 2.96) + twist * t * t)
      return [
        x + reach * s + span * c,
        y + arch + rise * t + 0.33 * abs(v) * abs(span) + twist * t * v * w,
        z + reach * c - span * s,
      ]
    },
    ink,
    98,
  )
}
