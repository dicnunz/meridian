// Loft each run of a trunk through shared sections. At a fork only
// one branch inherits the parent ring. The others emerge through the
// bark, with a swelling at their bases. Carry a frame down each run
// so that furrows and highlights do not revolve at every new joint.
import { Vector3 } from 'three'
const { sin, cos, abs, min, max, PI } = Math
const amount = 1 / 30720
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const point = (a, k) => V(a[k] * amount, a[k + 1] * amount, a[k + 2] * amount)
// Exact key for three quantised coordinates.
const node = (a, k) => a[k] * 4294967296 + a[k + 1] * 65536 + a[k + 2]
const sides = (r) => (r > 0.012 ? 12 : r > 0.0081 ? 8 : r > 0.0057 ? 6 : r > 0.00365 ? 4 : 3)
function taper(indices, previous, lo, n) {
  const { offset: start, n: m } = previous
  let i = 0,
    j = 0
  while (i < m || j < n) {
    if ((i + 1) * n <= (j + 1) * m) {
      indices.push(start + i, start + i + 1, lo + j)
      i++
    } else {
      indices.push(start + i, lo + j + 1, lo + j)
      j++
    }
  }
}
export function loft(data, k, count, vertex, points, indices) {
  const segments = [],
    tips = new Map()
  for (let i = 0; i < count; i++, k += 8) {
    const a = point(data, k),
      b = point(data, k + 3)
    const dir = b.clone().sub(a),
      length = dir.length()
    dir.divideScalar(length)
    const r = data[k + 6] * amount,
      s = data[k + 7] * amount
    const parent = tips.get(node(data, k))
    const p = { a, b, dir, length, r, s, id: i }
    if (parent && r / parent.s > 0.587 && r / parent.s < 1.3) {
      const weight = dir.dot(parent.dir)
      if (weight > 0.218 && weight > (parent.quality || 0)) {
        if (parent.after) parent.after.before = null
        parent.quality = weight
        parent.after = p
        p.before = parent
      }
    }
    tips.set(node(data, k + 3), p)
    segments.push(p)
  }
  const tangent = V(),
    center = V(),
    d = V(),
    f = V()
  for (const limb of segments) {
    const { a, b, dir, length, r, s, before, after, id } = limb
    const source = before ? before.frame : undefined
    const h = source ? before.to : dir
    const t = (limb.to = after ? after.dir.clone().add(dir).normalize() : dir)
    let u = source ? source.u.clone() : V(abs(h.x) > 0.86 ? 0 : 1, 0, abs(h.x) > 0.86 ? 1 : 0)
    let prev = source
    const root = source ? source.root : r
    const seed = source ? source.seed : (id + 0.73) * 36.217
    const phase = source ? source.phase : sin(id * 57.3432) * 0.257
    const start = source ? source.at : 0
    const steps = r > 0.011 && length > 0.026 ? 3 : r > 0.0069 && length > 0.031 ? 2 : 1
    const bend = min(0.092 * r, 0.018 * length)
    for (let j = source ? 1 : 0; j <= steps; j++) {
      const q = j / steps
      const n = sides(r + (s - r) * q)
      const ra = r + (s - r) * q
      const at = start + length * q
      if (steps === 1) {
        center.copy(j ? b : a)
        tangent.copy(j ? t : h)
      } else {
        // Hermite centreline with matching tangents at every knot.
        const m = q * q * (3 - 2 * q)
        center
          .lerpVectors(a, b, m)
          .addScaledVector(h, length * q * (1 - q) * (1 - q))
          .addScaledVector(t, -length * q * q * (1 - q))
        center.addScaledVector(u, bend * sin(PI * q) * sin(at * 73.113 + seed))
        tangent
          .copy(dir)
          .multiplyScalar(6 * q * (1 - q))
          .addScaledVector(h, 3 * q * q - 4 * q + 1)
          .addScaledVector(t, 3 * q * q - 2 * q)
          .normalize()
      }
      if (!j && id) center.addScaledVector(tangent, -min(ra * 0.417, length * 0.11))
      u.addScaledVector(tangent, -u.dot(tangent)).normalize()
      f.crossVectors(tangent, u)
      const cap = id > 0 && !source ? 1 + 0.079 * (1 - q) * (1 - q) : 1
      const profile = cap * (1 + 0.041 * sin(at * 48 + seed))
      const low = max(0, 1 - max(0, center.y) * 24)
      const tapering = min(0.39, (r - s) / length)
      const offset = points.length / 3
      const rad = (2 * PI) / n
      for (let i = 0; i <= n; i++) {
        const angle = (i === n ? 0 : i) * rad
        const w = angle * 5 + seed + 0.57 * sin(at * 21)
        const wr = angle * 3 - seed + at * 9.3
        const ripple = 0.042 * cos(w) + 0.037 * sin(wr)
        const wave = profile * (1 + ripple * (1 + 0.71 * low))
        const size = ra * wave
        const x = cos(angle),
          z = sin(angle)
        const normalSkew = (0.089 * sin(w) - 0.064 * cos(wr)) * (0.42 + low)
        d.copy(u).multiplyScalar(x).addScaledVector(f, z)
        const px = center.x + size * d.x,
          level = center.y + size * d.y,
          pz = center.z + size * d.z
        // Turn buttresses into the soil before they meet a tree well.
        // Above the root flare the whole bole keeps its surveyed size.
        const shoulder =
          level < 0.051
            ? max(0, min(1, (0.051 - level) / 0.037)) *
              min(0.027, max(0, Math.hypot(px, pz) - 0.023) * 1.22)
            : 0
        const py = level - shoulder
        d.addScaledVector(u, -z * normalSkew)
          .addScaledVector(f, x * normalSkew)
          .addScaledVector(tangent, tapering)
          .normalize()
        vertex(
          px,
          py,
          pz,
          d.x,
          d.y,
          d.z,
          (i / n) * root * 2 * PI + phase,
          at + (phase + 0.312),
          -1,
          0.851 + 0.773 * min(0.315, at),
        )
      }
      if (prev) taper(indices, prev, offset, n)
      prev = { offset, n }
    }
    limb.frame = { ...prev, root, at: start + length, u, seed, phase }
  }
  return k
}
