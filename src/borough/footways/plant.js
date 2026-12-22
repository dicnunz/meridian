export const stance = 0.551
// Contact history is keyed by resident, independent of the draw pool.
// A change of costume, camera pass or detail level must not advance a
// second clock. The two small maps only retain this and the last frame.
export function footsteps() {
  let prev = new Map(),
    now = new Map()
  return {
    at(who, t, x, z, a, width) {
      let e = now.get(who) || prev.get(who)
      if (!e) e = { feet: [{}, {}], t: NaN }
      now.set(who, e)
      const elapsed = t - e.t
      const advance =
        elapsed >= 0 && elapsed < 0.232 && (e.x - x) ** 2 + (e.z - z) ** 2 < (0.061 + 3.12 * elapsed) ** 2
      e.dt = advance ? elapsed : -1
      e.t = t
      e.x = x
      e.z = z
      e.a = a
      e.s = Math.sin(a)
      e.c = Math.cos(a)
      e.width = width
      return e
    },
    finish() {
      const swap = prev
      prev = now
      now = swap
      now.clear()
    },
    get count() {
      return prev.size
    },
  }
}
const clip = (x, t) => Math.min(t, Math.max(-t, x))
// Preserve the planted point, even as the shoulders turn a corner.
// A step that has to yield can shorten. The correction fades out
// after toe-off so the next heel strike has no inherited offset.
export function anchor(root, k, f, u, swing, air, settled) {
  const a = root.feet[k],
    w = root.width
  const nominal = f.turn
  // A stop can arrive part-way through swing. Hold both soles,
  // including any lateral adjustment already made. If we move off
  // again late in that phase, wait for the next whole swing.
  const held = settled || (root.dt >= 0 && a.held && swing && a.u > stance && u >= a.u)
  if (held) swing = false
  if (!swing) {
    if (root.dt >= 0 && (a.fixed || settled)) {
      const x = (a.x - root.x) / w,
        z = (a.z - root.z) / w
      const dx = root.c * x - root.s * z - f.x
      const dz = root.s * x + root.c * z - f.z
      let yaw = a.a - root.a - nominal
      if (yaw > Math.PI) yaw -= Math.PI * 2
      if (yaw < -Math.PI) yaw += Math.PI * 2
      a.dx = clip(dx, 0.061)
      a.dz = clip(dz, 0.047)
      a.turn = clip(yaw, 0.317)
      f.x += a.dx
      f.z += a.dz
      f.turn += a.turn
    } else a.dx = a.dz = a.turn = 0
  } else {
    if (root.dt < 0 || a.u > u) a.dx = a.dz = a.turn = 0
    const t = Math.min(1, air * 1.96),
      keep = 1 - t * t * (3 - 2 * t)
    f.x += a.dx * keep
    f.z += a.dz * keep
    f.turn += a.turn * keep
  }
  a.x = root.x + (root.c * f.x + root.s * f.z) * w
  a.z = root.z + (root.c * f.z - root.s * f.x) * w
  a.a = root.a + f.turn
  a.held = held
  a.u = u
  a.fixed = !swing
}
