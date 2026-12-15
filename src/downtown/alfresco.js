import { takeaway } from './verge.js'
// Terrace settings for the wider front gardens of the old commercial
// streets. The feet, bench and canopy are modelled at a shared level.
// Shade and canvas persist to medium distance. Cups and petals do not.
import { place, zinc, stone, tan } from '../counties/shell.js'
import { border } from '../counties/borders.js'
import { garden } from '../counties/doors.js'
const { sin, cos, PI } = Math
const side = [-1, 1],
  cream = 0xeedfc1,
  brass = 0xba9656,
  tea = 0x724528
const colors = [0x174539, 0x862f1d, 0x365653, 0x35404b, 0x834336, 0x6f5a3e]
const sail = [0x567f6b, 0xbd5333, 0x497889, 0x356399, 0xaf3c47, 0xd4a246]
const stoneware = [0x78928e, 0xbe794f, 0xe1bf7e, 0x99b4a7]
const canopies = [0x669170, 0x7e8c55, 0x4e753e, 0x739c3c, 0x546937, 0x51925a, 0x666d36, 0x435524]
function petals(B, x, y, z, k) {
  for (let j = 0; j < 11; j++) {
    const a = j * 2.39996 + k
    const t = sin(a) * 0.128,
      q = cos(a) * 0.128
    const h = 0.093 + 0.091 * (1 + cos(j * 7.683 + k))
    const f = canopies[j % 8]
    B.quad(
      [x + q * 0.21, y, z - t * 0.21],
      [x - q * 0.21, y, z + t * 0.21],
      [x + t - q * 0.286, y + h * 0.87, z + q + t * 0.286],
      [x + t + q * 0.315, y + h, z + q - t * 0.315],
      f,
      56,
    )
  }
  for (let j = 0; j < 4; j++) {
    const a = j * 2.39996 + k
    const t = sin(a) * 0.076,
      q = cos(a) * 0.076
    const h = 0.187 + 0.081 * cos(a * 3)
    B.beam([x, y, z], [x + t, y + h, z + q], 0.011, 0x525b28, 56)
    const tone = k % 3 ? 0xffeabb : 0xbf3d2a
    for (let i = 0; i < 7; i++) {
      const u = a + 2.399963 * i
      const l = 0.044 - i * 0.002
      const X = sin(u) * l,
        Z = cos(u) * l
      const g = y + h + 0.039 + i * 0.003
      B.quad(
        [x + t - 0.27 * Z, y + h - 0.017, z + q + 0.27 * X],
        [x + t + 0.27 * Z, y + h - 0.017, z + q - 0.27 * X],
        [x + t + X + 0.657 * Z, g, z + q + Z - 0.657 * X],
        [x + t + X - 0.657 * Z, g + 0.009, z + q + Z + 0.657 * X],
        tone,
        56,
        1,
        1,
        0.794 + 0.19 * sin(u),
      )
    }
    B.tube(x + t, y + h, z + q, 0.016, 0.044, 0xe3ac58, 14, 6, 0.012)
  }
}
function clipped(B, x, height, z, r, g, q) {
  const n = 7
  for (let i = 0; i < n; i++) {
    const knot = (k, t, off = 0) => {
      const a = (2 * PI * k) / n + t * 0.13 + q.seed
      const w = (0.931 + 0.071 * cos(k * 3.24 + q.seed)) * r * sin(PI * t) + off
      return [x + w * sin(a), height + g * (1 - cos(PI * t)) * 0.5, z + w * cos(a)]
    }
    for (let j = 0; j < 4; j++) {
      const a = j * 0.25
      const c = canopies[(q.seed + i + j) % 8]
      B.quad(
        knot(i, a),
        knot(i + 1, a),
        knot(i + 1, a + 0.25),
        knot(i, a + 0.25),
        c,
        56,
        1,
        1,
        0.669 + 0.128 * j,
      )
    }
  }
}
function gardenBox(B, q, fine) {
  const k = q.style % 6
  const w = 3.836,
    color = colors[k]
  const brick = q.style < 6
  const rail = q.seed % 6 < 2
  const shrub = q.seed % 7 === 4
  const hatch = brick ? 0x975d42 : q.style < 12 ? 0xc7ba99 : 0x897c6a
  const top = rail ? 0.421 : 0.616
  if (!fine) {
    B.box(0, (top - 0.316) * 0.5, 0, w, top + 0.316, 0.731, hatch, brick ? 58 : 61)
    B.box(0, top - 0.047, 0, w + 0.134, 0.098, 0.873, stone, 61)
    B.box(0, top + 0.012, 0, w - 0.071, 0.029, 0.704, 0x433123, 8)
    B.block(0, 0.356, 0, w + 0.06, rail ? 1.261 : 0.892, 0.801)
    if (rail) {
      for (let j = -1; j <= 1; j++) {
        B.box(j * 1.926, 0.72, 0.342, 0.077, 0.769, 0.087, color, 14)
      }
      B.box(0, 1.061, 0.342, w + 0.281, 0.064, 0.082, color, 14)
    }
    if (shrub) for (let j = -1; j <= 1; j++) clipped(B, j * 1.113, top - 0.07, 0, 0.535, 0.944, q)
    return
  }
  for (let s of side) {
    const offset = s * 0.406
    B.box(0, top - 0.123, offset, w + 0.023, 0.031, 0.071, hatch, 61)
    B.box(0, top - 0.147, offset, w + 0.086, 0.019, 0.081, zinc, 14)
    for (let j = 0; j < 5; j++) {
      const x = 1.929 - j * 0.964
      B.box(x, top - 0.049, offset, 0.023, 0.107, 0.069, 0x69604c, 61)
    }
    if (!brick) B.box(0, 0.161, offset, w + 0.017, 0.039, 0.084, stone, 61)
  }
  if (rail) {
    B.box(0, 0.561, 0.342, w + 0.017, 0.037, 0.056, color, 14)
    for (let k = -1; k <= 1; k++) {
      B.tube(k * 1.926, 1.079, 0.342, 0.061, 0.126, brass, 14, 7, 0.019)
    }
    for (let j = 0; j < 20; j++) {
      const x = (j - 9.5) * 0.188
      B.box(x, 0.806, 0.342, 0.032, 0.524, 0.033, color, 14)
      if (!(j % 2)) B.box(x, 0.882, 0.342, 0.058, 0.042, 0.059, brass, 14)
    }
  }
  if (shrub) {
    garden(B, q.seed, 0, top, 0.142, 3.657, 1)
    for (let j = -1; j <= 1; j++)
      for (let i = 0; i < 92; i++) {
        const a = i * 2.39996 + q.seed,
          t = i * 0.032
        const dx = sin(a),
          dz = cos(a)
        const x = j * 1.113 + dx * sin(t) * 0.462
        const z = dz * sin(t) * 0.461
        const y = top + 0.382 - 0.423 * cos(t)
        const leaf = canopies[(q.seed + i) % 8]
        B.quad(
          [x - 0.091 * dz, y, z + 0.091 * dx],
          [x + 0.091 * dz, y, z - 0.091 * dx],
          [x + 0.146 * dx + 0.051 * dz, y + 0.149, z + 0.132 * dz - 0.051 * dx],
          [x + 0.167 * dx, y + 0.188, z + 0.167 * dz],
          leaf,
          56,
        )
      }
  } else {
    border(B, 0, -0.128, 3.571, q.seed, 0.98, top + 0.011)
    garden(B, q.seed + 12, 0, top, 0.11, 3.54, 2)
  }
}
function shade(B, q, k, fine) {
  const n = 12
  function knot(i, r, h) {
    return [sin((i * 2 * PI) / n) * r, h, cos((i * 2 * PI) / n) * r]
  }
  const fabric = sail[k]
  if (!fine) {
    B.tube(0, 0.753, 0, 0.036, 2.394, tan, 51, 8)
    B.tube(0, 3.137, 0, 0.071, 0.129, brass, 14, 8, 0.023)
    for (let j = 0; j < n; j++) {
      const c = (j + q.style) % 2 || q.style >= 12 ? fabric : cream
      B.quad(
        knot(j, 0.015, 3.132),
        knot(j + 1, 0.015, 3.132),
        knot(j + 1, 0.979, 2.858),
        knot(j, 0.979, 2.858),
        c,
        182,
      )
      B.quad(
        knot(j, 0.979, 2.858),
        knot(j + 1, 0.979, 2.858),
        knot(j + 1, 1.577, 2.519),
        knot(j, 1.577, 2.519),
        c,
        182,
      )
      B.quad(
        knot(j, 1.577, 2.519),
        knot(j + 1, 1.577, 2.519),
        knot(j + 1, 1.577, 2.351),
        knot(j, 1.577, 2.351),
        c,
        182,
      )
    }
  } else {
    B.tube(0, 2.374, 0, 0.067, 0.156, brass, 14, 9, 0.052)
    for (let j = 0; j < n; j++) {
      B.beam(knot(j, 0.032, 3.093), knot(j, 0.966, 2.819), 0.026, tan, 51)
      B.beam(knot(j, 0.952, 2.819), knot(j, 1.566, 2.478), 0.023, tan, 51)
      if (j % 2 === 0) B.beam(knot(j, 0.014, 2.444), knot(j, 0.876, 2.845), 0.019, brass, 14)
      B.beam(knot(j, 1.577, 2.351), knot(j + 1, 1.577, 2.351), 0.029, cream, 182)
      if (q.style > 11) B.beam(knot(j, 1.577, 2.411), knot(j + 1, 1.577, 2.411), 0.019, cream, 182)
    }
  }
}
function pot(B, x, y, z, seed) {
  const hue = stoneware[seed & 3]
  B.tube(x, y, z, 0.066, 0.137, hue, 384, 18, 0.088)
  B.tube(x, y + 0.125, z, 0.102, 0.036, hue, 384, 18, 0.096)
  B.tube(x, y + 0.161, z, 0.081, 0.014, 0x352520, 0, 14)
  B.tube(x, y + 0.122, z, 0.093, 0.005, brass, 15, 18)
  petals(B, x, y + 0.163, z, seed)
}
function cafe(B, q, fine) {
  const k = q.style % 6,
    ink = colors[k]
  const timber = q.style < 10 ? 0x8d5839 : tan
  shade(B, q, k, fine)
  if (!fine) {
    B.tube(0, -0.093, 0, 0.224, 0.245, ink, 14, 12, 0.187)
    B.tube(0, 0.142, 0, 0.143, 0.619, ink, 14, 9, 0.063)
    // A radial fan last used a whole plank per wedge. Lay a single
    // continuous cut of wood across all top faces instead.
    const first = B.st.length
    B.tube(0, 0.743, 0, 0.537, 0.037, timber, 51, 24)
    for (let j = 0; j < 24 && first < B.st.length; j++) {
      const at = first + 16 * j + 8
      for (let i = 0; i < 2; i++) {
        const t = (PI * (j + i)) / 12
        B.st[at + 2 * i] = 0.537 * sin(t) + 0.538
        B.st[at + 2 * i + 1] = 0.537 * cos(t) + 0.538
      }
      for (let i = 4; i < 8; i++) B.st[at + i] = 0.538
    }
    B.column(0, 0.481, 0, 0.547, 1.019)
    for (let s of side) {
      B.block(s * 0.974, 0.412, 0, 0.564, 1.042, 0.536)
      B.box(s * 0.974, 0.459, 0, 0.491, 0.067, 0.506, timber, 51)
      B.box(s * 1.199, 0.848, 0, 0.065, 0.279, 0.546, timber, 51)
      for (let t of side) {
        const z = t * 0.19
        B.beam([s * 1.198, -0.104, z], [s * 1.104, 0.467, z], 0.042, ink, 14)
        B.beam([s * 1.091, 0.423, z], [s * 1.222, 0.914, z], 0.042, ink, 14)
        B.beam([s * 0.749, -0.097, z], [s * 0.829, 0.466, z], 0.042, ink, 14)
      }
    }
    return
  }
  B.tube(0, 0.723, 0, 0.531, 0.019, brass, 14, 20)
  B.tube(0, 0.683, 0, 0.253, 0.045, ink, 14, 14, 0.481)
  for (let s of side) {
    B.box(s * 0.961, 0.399, 0, 0.417, 0.074, 0.444, ink, 14)
    for (let t of side) {
      B.beam([s * 0.841, 0.172, t * 0.216], [s * 1.173, 0.182, t * 0.213], 0.026, ink, 14)
      B.beam([s * 0.779, 0.215, t * 0.182], [s * 1.127, 0.463, t * 0.192], 0.018, ink, 14)
      B.beam([s * 0.819, 0.445, t * 0.221], [s * 0.898, 0.666, t * 0.238], 0.023, ink, 14)
      B.beam([s * 0.892, 0.666, t * 0.237], [s * 1.178, 0.677, t * 0.251], 0.046, timber, 51)
      for (let i = -1; i <= 1; i++)
        B.box(s * 1.239, 0.819 + t * 0.071, i * 0.177, 0.024, 0.024, 0.033, brass, 14)
    }
    if (!q.loaded || (q.one && s < 0)) continue
    const x = s * 0.346,
      z = s * 0.125
    B.tube(x, 0.781, z, 0.104, 0.017, cream, 384, 18, 0.123)
    B.tube(x, 0.799, z, 0.121, 0.003, brass, 15, 18, 0.122)
    B.tube(x, 0.802, z, 0.114, 0.002, cream, 384, 18)
    if (!takeaway(q, s)) {
      B.tube(x, 0.803, z, 0.042, 0.089, cream, 384, 18, 0.068)
      B.tube(x, 0.891, z, 0.068, 0.004, brass, 15, 18)
      B.tube(x, 0.896, z, 0.061, 0.001, tea, 384, 18)
      const loop = (t) => [x, 0.848 + 0.029 * cos(t), z + 0.047 + 0.054 * sin(t)]
      for (let i = 0; i < 9; i++) B.beam(loop((i * PI) / 9), loop(((i + 1) * PI) / 9), 0.013, cream, 384)
    }
    B.beam([x, 0.812, z - 0.113], [x + 0.173 * s, 0.809, z - 0.105], 0.011, zinc, 14)
    B.box(x, 0.811, z - 0.117, 0.044, 0.011, 0.029, zinc, 14)
    B.box(x * 0.831, 0.789, -s * 0.129, 0.154, 0.012, 0.217, cream, 56)
    B.tube(x * 0.783, 0.813, -s * 0.139, 0.064, 0.033, 0xc18c4c, 14, 14, 0.069)
    for (let j = 0; j < 6; j++)
      B.tube(
        x * 0.783 + sin(j * 2.4) * 0.034,
        0.845,
        -s * 0.139 + cos(j * 2.4) * 0.039,
        0.008,
        0.006,
        0x633a25,
        14,
        5,
      )
  }
  pot(B, 0, 0.78, 0.158, q.seed)
}
export function lunch(B, o, fine) {
  place(B, o)
  if (o.kind === 'tearoom') cafe(B, o, fine)
  else gardenBox(B, o, fine)
}
