import { clamp } from '../../land.js'
// Both lips touch when at rest. Fit to the silhouette of the lip
// mesh on this particular face. The seam is curled under the fold far
// enough that its own height alone would give a poor fit.
const cache = new WeakMap()
function getFolds(table) {
  if (cache.has(table)) return cache.get(table)
  const { coord, indices, count } = table
  const side = new Int8Array(count)
  const row = new Float32Array(count)
  const weights = []
  for (let i = 0; i < count; i++) {
    const x = (coord[2 * i] * 512) / 65535
    const y = Math.abs((coord[2 * i + 1] * 1024) / 65535 - 510.34)
    if (x < 367 || x > 408 || y > 27.9) continue
    row[i] = x
    const s = x < 388.82 ? -1 : 1
    side[i] = s
    const k = clamp(s < 0 ? (x - 367) / 13 : (408 - x) / 12)
    const d = clamp((27.9 - y) / 3.5)
    weights.push([i, s * k * k * (3 - 2 * k) * d * d * (3 - 2 * d)])
  }
  const edges = []
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = indices[i + k],
        b = indices[i + ((k + 1) % 3)]
      if (a >= b || !side[a] || side[a] !== side[b]) continue
      if (row[a] < 374 || row[a] > 401 || row[b] < 374 || row[b] > 401) continue
      edges.push([a, b, side[a]])
    }
  }
  // A few seam vertices have both a face-chart and an interior copy.
  const reference = table.mesh[0],
    key = (i) => reference[3 * i] + ',' + reference[3 * i + 1] + ',' + reference[3 * i + 2]
  const split = new Map(weights.map(([i, s]) => [key(i), s]))
  for (let i = 0; i < count; i++)
    if (!coord[2 * i] && split.has(key(i))) weights.push([i, split.get(key(i))])
  const data = { edges, weights }
  cache.set(table, data)
  return data
}
export function easeMouth(B, table) {
  const { edges, weights } = getFolds(table)
  const { begin } = B.motion,
    p = B.pos
  const high = new Float32Array(64).fill(1),
    low = new Float32Array(64)
  for (let [i, j, s] of edges) {
    const a = 3 * (begin + i),
      b = 3 * (begin + j)
    const x = Math.abs(p[a]) * 2000,
      y = Math.abs(p[b]) * 2000
    if (x === y) continue
    const lo = Math.min(x, y),
      hi = Math.max(x, y)
    for (let k = Math.ceil(lo); k <= hi; k++) {
      const h = p[a + 1] + (p[b + 1] - p[a + 1]) * ((k - x) / (y - x))
      if (s < 0) high[k] = Math.min(high[k], h)
      else low[k] = Math.max(low[k], h)
    }
  }
  const gap = high.map((h, j) => (h > 0.1 || !low[j] ? 0 : clamp(h - low[j] + 0.000266, 0, 0.001839)))
  const delta = (B.motion.relaxed = [])
  for (let [i, w] of weights) {
    let u = Math.abs(p[3 * (begin + i)]) * 2000
    let k = Math.floor(u),
      a = gap[k] || 0,
      b = gap[k + 1] || 0
    const size = a + (u - k) * (b - a)
    const g =
      0.3 * size +
      0.14 * ((gap[k - 1] || a) + (gap[k + 2] || b)) +
      0.42 * Math.max(gap[k - 1] || 0, a, b, gap[k + 2] || 0)
    const correction = w * g * 0.5
    // Let the projected lower lip unroll across the incisors. Without
    // this the single vertex below the philtrum is pulled into a V
    // during an open vowel. Apply it to both copies of the seam.
    let lift = 0
    if (w > 0 && u < 32) {
      const centre = Math.exp(-((u / 7.3) ** 2))
      const pad = Math.exp(-(((u - 13.5) / 8.9) ** 2))
      lift = (0.000479 * centre - 0.000205 * pad) * w
    }
    if (Math.abs(correction) > 0.00001 || Math.abs(lift) > 0.00001) {
      p[3 * (begin + i) + 1] += correction
      delta.push([3 * (begin + i) + 1, Math.round(((correction - lift) * 1e4) / 1.58)])
    }
  }
}
