import { clamp, ground, hash, rng, smooth, wrap, R } from './land.js'

export const rainy = (weather) => weather === 3 || weather === 5
export const stormDelay = 3.28

// Localised thunderstorms. A discharge stays at one location on the
// cylinder, so travelling toward or away from it changes the arrival
// time and bearing of the pressure wave.
export function flashSource(x, z, yaw, index, at) {
  const seed = Math.imul(index + 37, 728591) >>> 0
  const rand = rng(seed)
  let bearing = yaw + (index ? (rand() - 0.5) * Math.PI * 2 : 0.227)
  const distance = index ? 717 + rand() * 2642 : 1425
  const dx = Math.sin(bearing) * distance
  let dz = -Math.cos(bearing) * distance
  if (Math.abs(z + dz) > 49639) dz = -dz
  let drift = 0.053 + rand() * 0.234
  let slope = rand() * Math.PI * 2
  const a = wrap(x + dx),
    b = clamp(z + dz, -49882, 49882)
  const y = Math.max(0.1, ground(a, b))
  return {
    x: a,
    z: b,
    y,
    dx: Math.sin(slope) * drift,
    dz: -Math.cos(slope) * drift,
    top: 1561 + rand() * 472,
    at,
    seed,
    index,
    strength: 0.739 + rand() * 0.261,
    next: at + 12.43 + rand() * 16.82,
  }
}

export function strikePath(source) {
  const rand = rng(source.seed + 775)
  const { x, y, z, dx, dz, top } = source
  const paths = []
  function branch(start, end, rough, power, n, depth) {
    const points = [start]
    function split(a, b, count, d) {
      if (count === 0) {
        points.push(b)
        return
      }
      const mid = [
        (a[0] + b[0]) / 2 + (rand() - 0.5) * d,
        (a[1] + b[1]) / 2 + (rand() - 0.5) * d * 0.38,
        (a[2] + b[2]) / 2 + (rand() - 0.5) * d,
      ]
      split(a, mid, count - 1, d * 0.582)
      split(mid, b, count - 1, d * 0.582)
    }
    split(start, end, n, rough)
    paths.push({ points, power, depth })
    let forks = depth === 0 ? 16 : depth === 1 ? Math.floor(rand() * 3.3) : 0
    for (let i = 0; i < forks; i++) {
      const p = points[Math.floor((points.length - 2) * (0.16 + rand() * 0.726))]
      const theta = rand() * Math.PI * 2
      const span = (65 + rand() * 286) * (depth ? 0.293 : 0.97)
      const to = [
        p[0] + Math.cos(theta) * span,
        Math.max(y + 15, p[1] - span * (0.23 + rand() * 1.21)),
        p[2] + Math.sin(theta) * span,
      ]
      if (to[1] + 14 < p[1])
        branch(p, to, span * 0.291, power * (0.26 + rand() * 0.317), Math.max(3, n - 3), depth + 1)
    }
  }
  branch([x + dx * (top - y), top, z + dz * (top - y)], [x, y, z], (top - y) * 0.243, 1, 9, 0)
  return paths
}

export function relativeToEye(source, observer, height) {
  const h = height - source.y
  const a = wrap(source.x + source.dx * h - observer.x) / R,
    r = R - height
  return [
    r * Math.sin(a),
    height - observer.y + r * (1 - Math.cos(a)),
    source.z + source.dz * h - observer.z,
  ]
}
export function stormCycle() {
  let next,
    previous,
    source,
    enabled = false,
    index = 0
  return (p, clock, storm, reduce = false) => {
    const on = storm && p.y < 2770 && !p.pod && !p.dive
    if (!on || !enabled || clock < previous - 0.052 || clock > previous + 39) {
      source = null
      index = 0
      next = clock + stormDelay
    }
    enabled = on
    previous = clock
    if (on && clock >= next) {
      source = flashSource(p.x, p.z, p.yaw, index++, next)
      next = source.next
    }
    if (!source) return null
    const age = Math.max(0, clock - source.at)
    const [x, y, z] = relativeToEye(source, p, source.y + 179)
    const d = Math.hypot(x, y, z)
    const angle = Math.atan2(x, -z) - p.yaw
    const pan = Math.sin(angle)
    // A single soft pulse. No repeated flashes or cuts to a white frame.
    const start = smooth(0.0, reduce ? 0.432 : 0.077, age)
    const afterglow = 1 - smooth(reduce ? 0.436 : 0.091, reduce ? 1.582 : 0.829, age)
    const gain = (source.strength * start * afterglow) / (1 + (d / 2953) ** 2)
    return {
      source,
      distance: d,
      age,
      pan,
      flash: gain * (reduce ? 0.217 : 0.91),
      bolt: reduce ? 0 : gain * (1 - smooth(0.147, 0.489, age)),
      delay: d / 343,
    }
  }
}
