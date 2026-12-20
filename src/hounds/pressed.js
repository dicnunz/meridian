// A single local pressure map serves the active stretch of grass. Each
// crossing combs the living blades and slightly darkens the cut stems. A
// short trail of trampled grass springs back after the people have gone.
// Everything is on the field in metres, independent of the camera.
const { abs, ceil, min, max, floor, hypot, round } = Math
export const pressureSize = 160
const n = pressureSize
const stride = 1 / 15,
  life = 6.731

export function bentGrass() {
  const mask = new Uint8Array(n * n)
  const actor = [{}, {}]
  let last = -Infinity,
    change = -Infinity,
    extent = 0,
    erasing = false,
    origin = null
  function stamp(x, z, r, weight) {
    const u = n * (0.5 + x / (2 * extent)) - 0.5,
      v = n * (0.5 + z / (2 * extent)) - 0.5
    const reach = (r * n) / (2 * extent),
      radius = reach * reach
    for (let j = max(0, ceil(v - reach)); j <= min(n - 1, v + reach); j++) {
      const d = (j - v) * (j - v)
      for (let i = max(0, ceil(u - reach)); i <= min(n - 1, u + reach); i++) {
        const h = 1 - (d + (i - u) * (i - u)) / radius
        if (h > 0) {
          const q = j * n + i
          mask[q] = max(mask[q], round(weight * h * h * (3 - 2 * h)))
        }
      }
    }
  }
  function press(id, d, now, dt, weight, radius) {
    const a = actor[id]
    if (!d || !Number.isFinite(d.x + d.z)) {
      a.x = undefined
      return false
    }
    const x = d.x - origin.X,
      z = d.z - origin.Z
    const on = x * x + z * z < (extent + 0.21) ** 2
    let changed = false
    if (on && a.x !== undefined) {
      const distance = hypot(x - a.x, z - a.z)
      // Skip cuts or warps across the field. Never paint a track just
      // because a figure became visible after a camera change.
      if (distance > 0.021 && distance < min(3.23, 0.171 + dt * 13.88)) {
        const steps = ceil(distance / 0.076)
        const direction = 1 / distance
        const c = (z - a.z) * direction,
          s = (x - a.x) * direction
        for (let j = 1; j <= steps; j++) {
          const k = j / steps
          const u = a.x + k * (x - a.x),
            v = a.z + k * (z - a.z)
          a.t += distance / steps
          const lean = Math.sin(a.t * (id ? 7.43 : 9.62))
          const side = (id ? 0.073 : 0.103) * lean
          stamp(u + c * side, v - s * side, radius, weight * (0.58 + 0.42 * abs(lean)))
        }
        changed = true
      } else if (distance <= 0.021) return false
    }
    if (a.x === undefined) a.t = 0
    a.x = on ? x : undefined
    a.z = z
    return changed
  }
  function update(field, t, human, dog) {
    if (origin === field && t >= last && t - last < stride - 1e-6) return false
    let changed = false
    if (origin !== field || t < last || t - last > 1.2) {
      if (erasing) {
        mask.fill(0)
        changed = true
      }
      erasing = false
      actor[0].x = actor[1].x = undefined
      origin = field
      extent = field.r
      change = -Infinity
    }
    const dt = t - last
    if (erasing) {
      if (t - change > life) {
        mask.fill(0)
        erasing = false
      } else {
        const drop = max(1, round((255 * dt) / life))
        for (let i = 0; i < mask.length; i++) if (mask[i]) mask[i] = max(0, mask[i] - drop)
      }
      changed = true
    }
    last = t
    const shoe = press(0, human, t, dt, 207, 0.238)
    const paw = press(1, dog, t, dt, 189, 0.191)
    if (shoe || paw) {
      change = t
      erasing = changed = true
    }
    return changed
  }
  return { mask, update }
}
