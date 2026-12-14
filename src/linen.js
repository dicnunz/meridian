import { homeZ, clamp, ground } from './land.js'

// Metres from the western post. Different vertical scales allow wash
// cloths, towels and sheets to share a single constraint solver.
export const line = { x: 27.658, z: homeZ - 48.883, width: 8.723, height: 2.255 }
export const linen = [
  [0.511, 0.854, 1.22, 9, 14, 0],
  [1.667, 1.118, 0.771, 12, 9, 1],
  [3.281, 2.069, 1.62, 24, 18, 2],
  [5.77, 0.612, 0.824, 8, 10, 3],
  [6.619, 0.621, 0.911, 8, 10, 3],
  [7.697, 0.524, 0.807, 7, 9, 0],
]
export function sag(x) {
  const t = x / line.width
  return line.height - 0.673 * t * (1 - t)
}
export function hanging(x, width, height, cols, rows, kind) {
  const stride = cols + 1
  const points = stride * (rows + 1)
  const xyz = new Float32Array(points * 3),
    last = new Float32Array(points * 3)
  const anchors = new Uint8Array(points)
  const uv = [],
    colour = [],
    index = [],
    rods = []
  const edge = (a, b, rest, k) => rods.push(a * 3, b * 3, rest, k)
  const dx = (width / cols) * 1.036,
    dy = height / rows
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const k = j * stride + i
      const u = i / cols,
        v = j / rows,
        xx = x + u * width
      const y = sag(xx) - height * v
      const q = Math.sin(u * 25.1327412 + 0.641 * kind)
      const fold = (0.021 + 0.043 * v) * q + 0.099 * v * v * Math.sin(xx * 3)
      const clip = !j && (i === 0 || i === cols || (cols > 17 && i === cols / 2))
      const z = (0.31 + q * 0.03) * v + fold
      xyz.set([xx, y + 0.042 * v * (1 - 0.251 * q), clip ? 0 : z], k * 3)
      anchors[k] = clip ? 1 : 0
      uv.push(u, v)
      colour.push(kind)
      if (i) edge(k - 1, k, dx, 0.885)
      if (j) edge(k - stride, k, dy, 1)
      if (i && j) {
        index.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1)
        const diagonal = Math.hypot(dx, dy)
        edge(k - stride - 1, k, diagonal, 0.46)
        edge(k - stride, k - 1, diagonal, 0.46)
      }
      if (i >= 2) edge(k - 2, k, 2 * dx, 0.144)
      if (j >= 2) edge(k - 2 * stride, k, 2 * dy, 0.134)
    }
  }
  last.set(xyz)
  // A sheet cannot extend past its own length measured from a peg.
  // Long-range constraints keep heavy bedsheets from behaving like
  // rubber when only the top corners and midpoint are pinned.
  const links = []
  for (let i = 0; i <= cols; i++)
    if (anchors[i]) {
      for (let k = 0; k < points; k++) {
        if (anchors[k]) continue
        const a = ((k % stride) - i) * dx,
          b = Math.floor(k / stride) * dy
        links.push(i * 3, k * 3, Math.hypot(a, b) * 1.006)
      }
    }
  const tethers = new Float32Array(links)
  const springs = new Float32Array(rods)
  const flat = xyz.slice()
  return { anchors, uv, index, colour, xyz, last, flat, springs, tethers, x, width, height, kind }
}
function solve(a, reverse) {
  const { xyz, anchors, springs } = a
  const end = springs.length
  for (let j = 0; j < end; j += 4) {
    const k = reverse ? end - j - 4 : j
    const u = springs[k] | 0,
      v = springs[k + 1] | 0
    const x = xyz[u] - xyz[v],
      y = xyz[u + 1] - xyz[v + 1],
      z = xyz[u + 2] - xyz[v + 2]
    const d = Math.sqrt(x * x + y * y + z * z)
    const t = (springs[k + 3] * (d - springs[k + 2])) / Math.max(0.0001, d)
    const a0 = anchors[(u / 3) | 0],
      a1 = anchors[(v / 3) | 0]
    const p = a0 ? 0 : a1 ? t : t * 0.5,
      q = a1 ? 0 : a0 ? t : t * 0.5
    xyz[u] -= p * x
    xyz[u + 1] -= p * y
    xyz[u + 2] -= p * z
    xyz[v] += q * x
    xyz[v + 1] += q * y
    xyz[v + 2] += q * z
  }
}
function fasten(a) {
  const { xyz, tethers } = a
  for (let i = 0; i < tethers.length; i += 3) {
    const k = tethers[i] | 0,
      j = tethers[i + 1] | 0,
      limit = tethers[i + 2]
    const x = xyz[j] - xyz[k],
      y = xyz[j + 1] - xyz[k + 1],
      z = xyz[j + 2] - xyz[k + 2]
    const r = x * x + y * y + z * z
    if (r <= limit * limit) continue
    const scale = limit / Math.sqrt(r)
    xyz[j] = xyz[k] + scale * x
    xyz[j + 1] = xyz[k + 1] + scale * y
    xyz[j + 2] = xyz[k + 2] + scale * z
  }
}
export function resetWash(a) {
  a.xyz.set(a.flat)
  a.last.set(a.flat)
}
export function airDry(a, dt, time, storm, body) {
  const { xyz, last, anchors } = a
  const v =
    (0.843 + storm * 1.219) *
    (3.12 + 1.572 * Math.sin(time * 1.971 - 0.668 * a.x) + 1.438 * Math.cos(3.123 * time - 0.19 * a.x))
  const gust = 2.262 * Math.sin(time * 3.623 - 3.421 * a.x)
  const damping = Math.pow(0.958, dt * 62)
  const close = body && Math.abs(body.z) < 2.42 && body.x > a.x - 1.4 && body.x < a.x + a.width + 1.4
  for (let j = 0; j < anchors.length; j++) {
    if (anchors[j]) continue
    const k = j * 3
    const x = xyz[k],
      y = xyz[k + 1],
      z = xyz[k + 2]
    const h = 2.21 - y
    const flutter = Math.sin(8.84 * x + 4.76 * h - time * 13.22)
    const wind = v + gust * 0.31 + h * 1.616 * flutter
    xyz[k] = x + (x - last[k]) * damping + dt * dt * (0.61 + 0.743 * wind)
    xyz[k + 1] = y + (y - last[k + 1]) * damping + dt * dt * (-9.81 + 0.371 * wind * flutter)
    xyz[k + 2] = z + (z - last[k + 2]) * damping + dt * dt * wind
    last[k] = x
    last[k + 1] = y
    last[k + 2] = z
  }
  for (let i = 0; i < 5; i++) {
    solve(a, i % 2 === 1)
    if (i % 2 === 0) fasten(a)
    if (!close) continue
    for (let j = 0; j < anchors.length; j++) {
      if (anchors[j]) continue
      const k = j * 3
      const x = xyz[k] - body.x,
        y = xyz[k + 1] - body.y,
        z = xyz[k + 2] - body.z
      const h = Math.max(0, y + 0.219, -y - 1.212)
      const r = Math.sqrt(x * x + z * z + h * h)
      if (r < 0.382) {
        let scale = clamp(0.382 / Math.max(0.0001, r) - 1, 0.0, 0.247)
        xyz[k] += x * scale
        xyz[k + 2] += z * scale
      }
    }
  }
}

// At a distance each cloth spans only a few dozen pixels. Retain the
// creases of its resting shape, pinned edge, and the phases of both gusts.
// Interpolate toward the constraint solution before it can be touched.
export function flutter(a, out, offset, t, storm, blend) {
  const { height, x, xyz, flat, anchors, uv } = a
  const phase = t * 1.971 - 0.668 * x
  const gust =
    (0.875 + storm * 0.82) * (0.34 + 0.136 * Math.sin(phase) + 0.112 * Math.cos(t * 3.123 - 0.19 * x))
  const lean = 0.066 + 0.13 * Math.sin(phase - 0.58)
  const wave = t * 7.58 - x * 3.42
  for (let k = 0; k < anchors.length; k++) {
    const at = k * 3
    const u = uv[k * 2],
      v = uv[k * 2 + 1]
    const flutter = Math.sin(wave + 7.3 * u - v * 3.92)
    const depth = height * v
    const shift = gust + flutter * 0.052 * v
    const side = lean * (0.64 + 0.53 * gust)
    const x1 = flat[at] + depth * side
    const y1 = flat[at + 1] + depth * (0.49 * shift * shift - 0.032)
    const z1 = flat[at + 2] + depth * (shift - 0.31)
    out[offset++] = x1 + (xyz[at] - x1) * blend
    out[offset++] = y1 + (xyz[at + 1] - y1) * blend
    out[offset++] = z1 + (xyz[at + 2] - z1) * blend
  }
}

export function pegs(B) {
  const { x, z, width } = line
  B.origin(x, ground(x, z), z)
  const zinc = 0x636964,
    oak = 0x8b6143
  for (let end of [0, width]) {
    B.tube(end, -0.28, 0, 0.099, 2.751, oak, 50, 9, 0.081)
    B.tube(end, 0.0, 0, 0.132, 0.183, 0x726e65, 64, 10)
    B.tube(end, 2.421, 0, 0.094, 0.066, zinc, 14, 11, 0.086)
    B.tube(end, 2.482, 0, 0.089, 0.074, 0x454549, 14, 11, 0.016)
    B.block(end, 0.994, 0, 0.204, 2.653, 0.204)
    for (let i of [-1, 1]) B.tube(end, 2.248 + 0.037 * i, 0, 0.095, 0.021, zinc, 14, 9)
  }
  const step = width / 20
  for (let i = 0; i < 20; i++)
    B.beam([step * i, sag(step * i), 0], [step * (i + 1), sag(step * (i + 1)), 0], 0.014, 0xc3b59c)
  for (let [start, w, , , , kind] of linen) {
    for (let f of w > 2 ? [0, 0.5, 1] : [0, 1]) {
      const a = start + f * w,
        y = sag(a)
      B.box(a, y + 0.021, 0, 0.032, 0.101, 0.026, kind === 1 ? 0x9a4241 : 0xcea776, 1)
      B.box(a, y + 0.026, 0, 0.034, 0.019, 0.033, zinc)
    }
  }
  B.origin(0, 0, 0)
}
