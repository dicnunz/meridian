import { Sphere, DynamicDrawUsage } from 'three'
import { C, R, L, N, homeZ, clamp, wrap } from './land.js'
import { park } from './ballpark.js'
import { falls } from './ravine.js'
import { aerodrome } from './fairground.js'

// A conservative height interval hierarchy. The red byte is the lower
// multiple of four metres. Include the omitted fractional byte at the top.
// The finest level covers four by four source texels.
export function heightLimits(pixels) {
  const base = N >> 2
  const limits = []
  let min = new Uint8Array(base * base).fill(255),
    max = new Uint8Array(base * base)
  for (let j = 0; j < N; j++) {
    let k = (j >> 2) * base
    for (let i = 0; i < N; i++) {
      const at = k + (i >> 2),
        h = pixels[(j * N + i) * 4]
      min[at] = Math.min(min[at], h)
      max[at] = Math.max(max[at], h)
    }
  }
  for (let n = base; n >= 1; n = n >> 1) {
    limits.push({ n, min, max })
    if (n === 1) break
    const size = (n * n) >> 2,
      low = new Uint8Array(size),
      high = new Uint8Array(size)
    for (let j = 0, k = 0; j < n; j += 2)
      for (let i = 0; i < n; i += 2, k++) {
        const t = j * n + i
        low[k] = Math.min(min[t], min[t + 1], min[t + n], min[t + n + 1])
        high[k] = Math.max(max[t], max[t + 1], max[t + n], max[t + n + 1])
      }
    min = low
    max = high
  }
  return limits
}

// Draw a single indexed surface. Keep triangle order within each tile,
// including squares where the outer grid morphs into the next one.
export function lattice(n, first) {
  const pts = [],
    indices = [],
    tiles = []
  const stride = n * 2 + 1
  const width = n >= 24 ? 10 : 8
  for (let step = first; step < 138000 / n; step *= 2) {
    const start = pts.length / 3
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) pts.push(i * step, step, j * step)
    for (let v = -n; v < n; v += width)
      for (let u = -n; u < n; u += width) {
        const x = Math.min(n, u + width),
          z = Math.min(n, v + width)
        const from = indices.length
        for (let j = v; j < z; j++)
          for (let i = u; i < x; i++) {
            if (step > first && i >= -n / 2 && j >= -n / 2 && i < n / 2 && j < n / 2) continue
            const a = start + (j + n) * stride + i + n,
              b = a + stride
            indices.push(a, b, a + 1, a + 1, b, b + 1)
          }
        if (indices.length === from) continue
        // The origin can be almost one step behind the eye. Snapping the
        // outer boundary can take away another two steps in either axis.
        const left = (u - 3) * step,
          right = x * step,
          south = (v - 3) * step,
          north = z * step
        const span = Math.max(right - left, north - south)
        const level = clamp(Math.ceil(Math.log2((span + 160) / ((4 * C) / N))), 0, 9)
        tiles.push({ from, to: indices.length, left, right, south, north, level, on: true })
      }
  }
  return { pts, indices, tiles }
}
const sphere = new Sphere()
export function fieldVisible(t, eye, planes, levels) {
  const left = Math.max(-C * 0.5, t.left),
    right = Math.min(C * 0.5, t.right)
  const a = Math.max(-L * 0.5, t.south + eye.z),
    b = Math.min(L * 0.5, t.north + eye.z)
  if (right < left || b < a) return false
  const x = (left + right) * 0.5,
    z = (a + b) * 0.5
  const wx = (right - left) * 0.5,
    wz = (b - a) * 0.5
  const { n, min, max } = levels[t.level]
  // The extra metre margins cover surface interpolation, filled gardens
  // and small wave displacements. Include both bilinear neighbour taps.
  const mask = n - 1
  const i = Math.floor(((left + eye.x - 78) / C + 0.5) * n) & mask
  const j = Math.floor(((right + eye.x + 78) / C + 0.5) * n) & mask
  const k = clamp(Math.floor(((a - 78) / L + 0.5) * n), 0, mask) * n
  const l = clamp(Math.floor(((b + 78) / L + 0.5) * n), 0, mask) * n
  let low = Math.max(-3, Math.min(min[k + i], min[k + j], min[l + i], min[l + j]) * 4 - 260)
  let high = Math.max(4, Math.max(max[k + i], max[k + j], max[l + i], max[l + j]) * 4 - 248)
  const spot = wrap(eye.x + x)
  if (Math.abs(spot) < wx + 146 && Math.abs(z - homeZ + 90) < wz + 128) {
    low = Math.min(low, -3)
    high = Math.max(200, high)
  }
  if (Math.abs(spot - park.x) < wx + 138 && Math.abs(z - park.centre) < wz + 138) {
    low = Math.min(low, park.y - 5)
    high = Math.max(high, park.y + 4)
  }
  if (Math.abs(spot - aerodrome.x) < wx + 30 && Math.abs(z - aerodrome.z) < wz + 30) {
    low = Math.min(low, aerodrome.grade - 1)
    high = Math.max(high, aerodrome.grade + 1)
  }
  if (Math.abs(spot - falls.x) < wx + 209 && Math.abs(z - falls.z) < wz + 209) {
    low = -88
    high = Math.max(high, 187)
  }
  // The maximum chord from the midpoint bounds horizontal curvature.
  // Add independent vertical and axial terms in quadrature.
  const radius = R - (low + high) * 0.5
  const angle = x / R
  sphere.center.set(radius * Math.sin(angle), R - eye.y - radius * Math.cos(angle), z - eye.z)
  const arc = 2 * (R - low) * Math.sin((wx * 0.5) / R)
  const wh = (high - low) * 0.5
  sphere.radius = 3 + Math.sqrt(arc * arc + wh * wh + wz * wz)
  return planes.intersectsSphere(sphere)
}
export function fieldSelection(geometry, tiles, levels) {
  const index = geometry.index.setUsage(DynamicDrawUsage)
  const target = index.array,
    source = target.slice()
  return (eye, planes, enabled = true) => {
    let changed = false
    for (const tile of tiles) {
      const on = !enabled || fieldVisible(tile, eye, planes, levels)
      if (on !== tile.on) {
        tile.on = on
        changed = true
      }
    }
    if (!changed) return
    let count = 0,
      from = -1,
      to = 0
    for (const tile of tiles) {
      if (tile.on) {
        if (from < 0) from = tile.from
        to = tile.to
      } else if (from >= 0) {
        target.set(source.subarray(from, to), count)
        count += to - from
        from = -1
      }
    }
    if (from >= 0) {
      target.set(source.subarray(from, to), count)
      count += to - from
    }
    geometry.setDrawRange(0, count)
    index.clearUpdateRanges()
    if (count) {
      index.addUpdateRange(0, count)
      index.needsUpdate = true
    }
  }
}
