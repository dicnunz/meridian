// Perennial front borders. The leaf and its shadow use one continuous
// curve. The second texture axis on a flower also identifies the node
// on its stem, so all the vertices of a head follow the same breeze.
import { ground, rng } from '../land.js'
const { min, max, round, sin, cos } = Math
const gold = 2.39996323,
  tau = 2 * Math.PI
const leaves = [0x416027, 0x57732f, 0x476d39, 0x677728, 0x3e601f, 0x687928, 0x41703c, 0x627530]
const palettes = [
  [0xca7cb1, 0xe7a2c7, 0xc7889c, 0xffd3df],
  [0xf4ba31, 0xf8cf49, 0xf2b747, 0xde851c],
  [0xeee4c8, 0xfaeee6, 0xffefdf, 0xe7ddb1],
  [0xeb8577, 0xf6907c, 0xe1a795, 0xdf685d],
  [0x9187c1, 0xad9adf, 0x7164ae, 0xb497c2],
  [0xd84227, 0xc63a1f, 0xf46235, 0xf77545],
  [0xf0a137, 0xffc751, 0xe48531, 0xec9a3c],
  [0x922344, 0xae3941, 0xe04040, 0xcb4d7d],
]
function ribbon(B, a, b, t0, t1, tone, m, weight = 1, level = 0) {
  B.quad(a[0], b[0], b[1], a[1], tone, m, t1, 1, weight)
  const q = B.st,
    k = q.length
  q[k - 8] = q[k - 2] = t0
  if (level !== 0) {
    q[k - 7] = q[k - 5] = level * 2
    q[k - 3] = q[k - 1] = level * 2 + 1
  }
}
function spear(B, r, x, h, z, angle, tone, scale, strength) {
  const reach = (0.11 + 0.225 * r()) * scale,
    H = (0.13 + 0.235 * r()) * scale
  const width = (0.018 + 0.027 * r()) * scale
  const twist = (r() - 0.45) * 1.857,
    fold = 0.364 + 0.716 * r()
  const u = sin(angle),
    v = cos(angle)
  let low, prev
  const shade = 0.85 + 0.24 * r()
  for (const t of [0, 0.28, 0.531, 0.779, 1]) {
    const along = 0.021 + reach * (0.363 * t + 0.637 * t * t)
    const up = H * t * (1.942 - fold * t)
    const w = width * (0.236 + 0.93 * sin(t * 3.139))
    const spin = angle + 0.64 * t * twist
    const point = (k) => [
      x + u * along + k * w * cos(spin),
      h + up + k * w * (0.14 + twist * t * 0.48),
      z + v * along - k * w * sin(spin),
    ]
    const p = [point(-1), point(1)]
    if (low) ribbon(B, low, p, prev, t, tone, 571, shade * strength)
    low = p
    prev = t
  }
}
// A very slight dogleg gives the flower weight. Crossed narrow ribbons
// share their centre and all of the insertion heights.
function stalk(B, at, height, tone, nodes) {
  const root = 0.0051 + 0.0031 * height
  let q = 0
  for (const t of nodes) {
    for (let k = 0; k < 2; k++) {
      function section(s) {
        const [x, y, z] = at(s)
        const r = root * (1 - 0.26 * s),
          a = k ? r : 0.137 * r,
          b = k ? -0.109 * r : r
        return [
          [x - a, y, z - b],
          [x + a, y, z + b],
        ]
      }
      ribbon(B, section(q), section(t), q, t, tone, 572, k ? 1 : 0.89)
    }
    q = t
  }
}
function bracts(B, at, angle, level, tone, size) {
  const [x, h, z] = at(level / 8)
  for (let i = 0; i < 2; i++) {
    const t = angle + i * 3.184
    const u = sin(t),
      v = cos(t)
    const H = size * (0.146 + 0.039 * sin(angle))
    const length = size * (0.12 + 0.032 * cos(angle))
    let prev, p
    for (const f of [0, 0.33, 0.688, 1]) {
      const w = max(0.00324, size * (0.004 + 0.023 * sin(Math.PI * f)))
      const d = length * f * (0.624 + 0.376 * f)
      const rise = H * f * (1.411 - 0.591 * f)
      const point = (s) => [x + u * d + s * w * v, h + rise + s * w * f * 0.37, z + v * d - s * w * u]
      const next = [point(-1), point(1)]
      if (prev) ribbon(B, prev, next, p, f, tone, 571, 0.994, level)
      p = f
      prev = next
    }
  }
}
// Foxgloves grow up the stalk in alternating cupped trumpets. Use
// sixteenths rather than eighths for the denser nodes of the raceme.
function trumpets(B, r, at, angle, tone, scale) {
  const fall = (r() - 0.5) * 0.21
  for (let j = 0; j < 8; j++) {
    const level = j + 9,
      t = level / 16
    const [x, y, z] = at(t)
    const spin = angle + j * gold + fall * j
    const u = sin(spin),
      v = cos(spin)
    const slope = -0.589 + 0.126 * j + 0.258 * max(j - 5, 0) + 0.118 * sin(3.23 * angle + j)
    const size = scale * (1.019 + 0.116 * r()) * (1 - 0.036 * j)
    const long = (0.065 + r() * 0.022) * size
    const width = 0.026 * size
    const shade = 0.747 + 0.219 * r() + 0.036 * j
    const bud = j > 5
    const sides = bud ? 5 : 8
    function node(k, f) {
      const a = (tau * k) / sides + angle
      const sx = cos(a),
        sy = sin(a)
      const back = f === 0,
        lip = f === 1
      const depth = back ? -0.001 : long * f * (1 - (lip && !bud ? 0.21 : 0.037) * sy)
      const radius = back
        ? 0.00746
        : lip
          ? max(0.00517, width * (bud ? 0.21 : 1.02 - 0.027 * j))
          : width * (bud ? 0.651 : 0.924)
      const across = radius * sx,
        up = radius * sy
      const hook = (0.446 * f - (bud ? 0.107 : 0.68) * f * f) * long
      return [
        x + u * (depth - up * (slope - 0.357 * f)) - across * v,
        y + depth * slope + up + hook,
        z + v * (depth - up * (slope - 0.357 * f)) + across * u,
      ]
    }
    for (let i = 0; i < sides; i++) {
      const section = (t) => [node(i, t), node(i + 1, t)]
      const mid = section(0.554)
      ribbon(B, section(0), mid, 0, 0.554, tone, 575, shade, level)
      ribbon(B, mid, section(1), 0.554, 1, tone, 575, shade, level)
    }
  }
}
function bloom(B, r, at, turn, radius, tone, kind, level) {
  const [x, y, z] = at(level / 8)
  const lean = (r() - 0.5) * 0.653,
    tilt = (r() - 0.5) * 0.723
  const cup = kind === 573
  const n = cup ? 6 : 8 + Math.floor(3 * r())
  const spread = (cup ? 0.524 : 0.112) + (r() - 0.5) * 0.28
  const rim = cup ? 0.801 : 0.581
  const width = cup ? 0.671 : 0.415
  for (let i = 0; i < n; i++) {
    const theta = turn + (tau * (i + 0.12 * r())) / n
    const a = sin(theta),
      b = cos(theta)
    const twist = (r() - 0.5) * 0.61,
      tilt0 = spread + (r() - 0.5) * 0.41 + lean * a + tilt * b
    const reach = radius * (0.837 + 0.236 * r())
    const shade = 0.827 + 0.34 * r()
    function section(t, w) {
      const span = reach * (0.045 + t)
      const W = width * reach * w
      const bend = tilt0 * t + (cup ? 0.312 * (t * t - t) : 0.578 * t * (0.484 - t))
      const lift = reach * bend
      return [
        [x + a * span - b * W, y + lift - twist * W, z + b * span + a * W],
        [x + a * span + b * W, y + lift + twist * W, z + b * span - a * W],
      ]
    }
    const start = section(-0.014, 0.214),
      end = section(1, rim)
    {
      const mid = section(0.58, 1)
      if (cup) {
        const inner = section(0.314, 0.739)
        ribbon(B, start, inner, 0, 0.314, tone, kind, shade, level)
        ribbon(B, inner, mid, 0.314, 0.58, tone, kind, shade, level)
      } else ribbon(B, start, mid, 0, 0.58, tone, kind, shade, level)
      ribbon(B, mid, end, 0.58, 1, tone, kind, shade, level)
    }
  }
  // A bead-like centre, shaded as individual pollen clusters.
  const rad = radius * (cup ? 0.189 : 0.264),
    H = radius * (cup ? 0.237 : 0.271)
  const c = cup ? 0xeca633 : r() > 0.42 ? 0x84421e : 0x693218
  const base = [x, y - 0.082 * radius, z]
  const pole = [x + H * lean, y + H, z + H * tilt]
  const ring = (i) => [
    x + rad * sin(turn + (i * tau) / 6),
    y + 0.443 * H,
    z + rad * cos(turn + (i * tau) / 6),
  ]
  for (let k = 0; k < 6; k++) {
    const w = ring(k),
      v = ring(k + 1)
    ribbon(B, [w, pole], [base, v], 0, 1, c, 576, 0.945 + 0.093 * r(), level)
  }
}
export function border(B, u, v, span, seed, size = 1, bed) {
  const r = rng(seed * 31 + 541073)
  const count = max(2, min(18, round(span * 3.195)))
  const shift = seed & 4 ? 3 : 0
  const palette = (seed >> 5) & 7
  const species =
    palette === 4 || seed % 7 === 0 ? 575 : palette === 1 || palette === 2 || palette === 6 ? 574 : 573
  const planting = seed % 2 === 0 ? 6 : 7
  for (let k = 0; k < count; k++) {
    const x = u + span * ((k + 0.279 + 0.442 * r()) / count - 0.5)
    const z = v + (r() - 0.5) * 0.31
    const h = bed ?? ground(B.x + B.a * x + B.b * z, B.z - B.b * x + B.a * z) - B.y - 0.04
    const scale = (0.751 + 0.393 * r()) * size
    const turn = (seed * 0.1413 + k * gold) % tau
    for (let i = 0; i < planting; i++)
      spear(B, r, x, h, z, turn + i * gold, leaves[(i + shift + k) % 8], scale, 0.88 + 0.174 * r())
    if (r() < 0.13) continue
    const dx = (r() - 0.5) * 0.29 * scale,
      dz = (r() - 0.5) * 0.22 * scale
    const spike = species === 575
    const height = scale * (spike ? 0.784 : species === 573 ? 0.472 : 0.574) * (0.89 + 0.283 * r())
    const at = (t) => [x + dx * t * (1.713 - 0.713 * t), h + t * height, z + dz * t * (0.49 + 0.51 * t)]
    const tone = palettes[palette][Math.floor(4 * r())]
    stalk(
      B,
      at,
      height,
      leaves[k & 7],
      spike ? [0.5, 0.5625, 0.625, 0.6875, 0.75, 0.8125, 0.875, 0.9375, 1] : [0.5, 1],
    )
    bracts(B, at, turn * 0.659, 4, leaves[(k + 2) & 7], scale)
    if (spike) {
      bracts(B, at, turn + gold * 2, 6, leaves[(k + 1) & 7], 0.527 * scale)
      bracts(B, at, turn + gold * 5, 7, leaves[(k + 3) & 7], 0.324 * scale)
      trumpets(B, r, at, turn, tone, scale)
    } else {
      const R = scale * (species === 573 ? 0.087 : 0.081) * (0.87 + 0.244 * r())
      bloom(B, r, at, turn + 8 * gold, R, tone, species, 8)
    }
  }
}

// A shallow window box needs a much tighter crown than the perennial
// beds. Grow the leaves out of the pot and turn them over at the lip.
// Build the same petal profile for a patio plant as for a street flower.
function tuft(B, r, x, y, z, angle, tone, span, h) {
  const a = sin(angle),
    b = cos(angle)
  const width = span * (0.137 + 0.189 * r())
  const arch = (0.22 + r() * 0.681) * h
  const twist = (r() - 0.5) * 0.78
  function arc(t, w) {
    const reach = span * t
    const height = h * t + 4 * arch * t * (1 - t)
    const turn = angle + twist * t
    const point = (k) => [
      x + a * reach + k * w * width * cos(turn),
      y + height + twist * k * w * width,
      z + b * reach - k * w * width * sin(turn),
    ]
    return [point(1), point(-1)]
  }
  const joint = arc(0.487, 1)
  const weight = 0.847 + r() * 0.232
  ribbon(B, arc(0, 0.136), joint, 0, 0.487, tone, 571, weight)
  ribbon(B, joint, arc(1, 0.184), 0.487, 1, tone, 571, weight)
}
export function garden(B, seed, u, y, v, w = 1, k = 1) {
  const r = rng(seed * 311 + 514931)
  const small = w < 0.298
  const deep = k !== 0
  const n = small ? 3 : max(2, round(w * (deep ? 2.841 : 2.296)) + k)
  const shade = (seed >> 6) & 7
  const palette = palettes[(seed >> 4) & 7]
  const turn = r() * tau
  const tall = 0.271 + 0.092 * k
  const narrow = seed & 256
  for (let j = 0; j < n; j++) {
    const theta = turn + j * gold
    const x = u + (small ? 0.054 * cos(theta) : w * ((j + 0.279 + r() * 0.436) / n - 0.5))
    const z = v + sin(theta) * (small ? 0.054 : deep ? 0.071 : 0.047)
    const height = tall * (0.763 + 0.311 * r()) * (small ? 0.831 : 1)
    const count = small ? 5 : 4
    for (let m = 0; m < count; m++) {
      const head = theta + gold * m
      const tone = leaves[(shade + j + m) & 7]
      if (small) {
        spear(B, r, x, y, z, head, tone, 0.407 + r() * 0.199, 0.963)
      } else {
        const span = (0.133 + 0.164 * r()) * (deep ? 1 : 0.818)
        tuft(B, r, x, y, z, head, tone, span, (0.171 + 0.337 * r()) * height)
      }
    }
    if (!small && (j + (seed & 1)) % 2) continue
    const dx = cos(theta) * (0.038 + 0.103 * r()) * (small ? 0.567 : 1)
    const dz = sin(theta) * (0.071 + 0.04 * r()) * (small ? 0.566 : 1)
    const at = (t) => [x + dx * t, y + height * t, z + dz * t]
    const tint = palette[(seed + j) & 3]
    stalk(B, at, height, leaves[(shade + 3) & 7], small ? [0.5, 1] : [1])
    if (small) bracts(B, at, theta + 0.71, 4, leaves[(shade + j) & 7], 0.581)
    const size = (0.059 + 0.019 * r()) * (small ? 0.79 : 1)
    bloom(B, r, at, theta, size, tint, narrow ? 574 : 573, 8)
  }
}

// Thin thrown walls, a curved return under the lip and soil below
// the rim. Preserve the finished soil height as the planting datum.
export function pot(B, x, y, z, r, h, tone, earth, seed, table = false) {
  const dark = seed & 1 ? 0x633828 : 0x4d4945
  const band = seed & 32 ? 0x506566 : 0xcaa16e
  const n = table ? 28 : 16
  const path = table
    ? [
        [0.629, -1, dark],
        [0.651, -0.926, dark],
        [0.674, -0.899, tone],
        [0.782, -0.567, tone],
        [0.847, -0.493, band],
        [0.856, -0.448, band],
        [0.893, -0.226, tone],
        [0.981, -0.183, dark],
        [1, -0.142, tone],
        [1, -0.008, tone],
        [0.967, 0.044, tone],
        [0.879, 0.044, tone],
        [0.848, -0.015, dark],
      ]
    : [
        [0.612, -1, dark],
        [0.644, -0.937, dark],
        [0.936, -0.146, tone],
        [1, -0.137, dark],
        [1, -0.029, tone],
        [0.954, 0.016, tone],
        [0.862, 0.016, tone],
        [0.844, -0.012, dark],
      ]
  const detail = table && !!(seed & 4096)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      b = ((i + 1) * tau) / n
    const ray = (p, angle) => [x + r * p[0] * sin(angle), y + h * p[1], z + r * p[0] * cos(angle)]
    let last = path[0],
      left = ray(last, a),
      right = ray(last, b)
    for (let j = 1; j < path.length; j++) {
      const f = path[j],
        l = ray(f, a),
        q = ray(f, b)
      const colour = detail && j === 8 && i % 4 < 2 ? band : f[2]
      const slope = (f[1] - last[1]) * h
      const width = (f[0] - last[0]) * r
      const length = Math.hypot(slope, width)
      B.quad(
        left,
        right,
        q,
        l,
        colour,
        14,
        (tau * r * f[0]) / n,
        length,
        0.933 - (0.188 * width) / length,
        10,
      )
      if (table) {
        const normal = (t) => [slope * sin(t), -width, slope * cos(t)]
        B.soften(normal(a), normal(b), normal(b), normal(a))
      }
      left = l
      right = q
      last = f
    }
    B.quad(left, right, [x, y, z], [x, y, z], earth, 8, 0.116, 0.16, 0.892)
  }
}
