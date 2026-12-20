// Measure the complete three-dimensional paths. Test near pairs using
// a fresh spatial index every sample, including between different rigs.
import { strict as assert } from 'node:assert'
const { hypot, min, max, floor, abs } = Math
const mixed = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 131071
export function measure(fleet, seconds = 120, hz = 6, range = 1.34, report = false) {
  const { size, step } = fleet
  const bins = new Int32Array(131072),
    tail = new Int32Array(size)
  const risks = new Map()
  const prev = step(0).slice(),
    v = new Float32Array(prev.length),
    a = new Float32Array(prev.length)
  const zone = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  let nearest = range,
    pair,
    severe = 0,
    maxD = 0,
    top = 0,
    steep = 0,
    worst = 0,
    poses = 0,
    when
  let where = []
  const rise = 1 / hz
  const timings = []
  for (let frame = 1; frame <= seconds * hz; frame++) {
    const now = performance.now()
    const q = step(frame * rise)
    timings.push(performance.now() - now)
    bins.fill(-1)
    for (let i = 0, k = 0; i < size; i++, k += 3) {
      const X = q[k],
        Y = q[k + 1],
        Z = q[k + 2]
      const dx = (X - prev[k]) * hz,
        dy = (Y - prev[k + 1]) * hz,
        dz = (Z - prev[k + 2]) * hz
      const ax = (dx - v[k]) * hz,
        ay = (dy - v[k + 1]) * hz,
        az = (dz - v[k + 2]) * hz
      const speed2 = dx * dx + dy * dy + dz * dz
      if (speed2 > top) {
        top = speed2
        when = [i, frame * rise]
      }
      if (frame > 1) steep = max(steep, ax * ax + ay * ay + az * az)
      if (frame > 2)
        worst = max(worst, ((ax - a[k]) ** 2 + (ay - a[k + 1]) ** 2 + (az - a[k + 2]) ** 2) * hz * hz)
      v[k] = dx
      v[k + 1] = dy
      v[k + 2] = dz
      a[k] = ax
      a[k + 1] = ay
      a[k + 2] = az
      for (let d = 0; d < 3; d++) {
        zone[d] = min(zone[d], q[k + d])
        zone[d + 3] = max(zone[d + 3], q[k + d])
      }
      maxD = max(maxD, X * X + Y * Y + Z * Z)
      const u = floor(X / range),
        v0 = floor(Y / range),
        w = floor(Z / range)
      for (let x = u - 1; x <= u + 1; x++)
        for (let y = v0 - 1; y <= v0 + 1; y++)
          for (let z = w - 1; z <= w + 1; z++) {
            let j = bins[mixed(x, y, z)]
            while (j >= 0) {
              const d = (X - q[j * 3]) ** 2 + (Y - q[j * 3 + 1]) ** 2 + (Z - q[j * 3 + 2]) ** 2
              if (d < range * range) {
                const gap = Math.sqrt(d)
                if (gap < nearest) {
                  nearest = gap
                  pair = [i, j]
                  where = [frame * rise, ...q.slice(k, k + 3), ...q.slice(j * 3, j * 3 + 3)]
                }
                if (gap < 1.05) {
                  const id = 65536 * i + j
                  risks.set(id, min(risks.get(id) ?? Infinity, gap))
                  if (gap < 0.7) severe++
                }
              }
              j = tail[j]
            }
          }
      const b = mixed(u, v0, w)
      tail[i] = bins[b]
      bins[b] = i
    }
    prev.set(q)
    poses += size
  }
  const n = (x) => +x.toFixed(4)
  timings.sort((a, b) => a - b)
  const stats = {
    poses,
    size,
    maxSpeed: n(Math.sqrt(top)),
    maxAccel: n(Math.sqrt(steep)),
    maxJerk: n(Math.sqrt(worst)),
    when,
    extent: zone.map(n),
    radius: n(Math.sqrt(maxD)),
    nearest: n(nearest),
    pair,
    where: where.map(n),
    pairsUnder105cm: risks.size,
    severe,
    medianMS: n(timings[floor(timings.length * 0.5)]),
    p95MS: n(timings[floor(timings.length * 0.95)]),
  }
  assert(stats.maxSpeed > 0 && Number.isFinite(stats.maxSpeed))
  if (report) {
    stats.risks = [...risks]
      .sort((a, b) => a[1] - b[1])
      .map(([code, d]) => [floor(code / 65536), code % 65536, n(d)])
  }
  return stats
}
