// Independently sampled history for the propeller wash, bow spray and
// twin pontoons. Never connect sides of a gap after the craft has lifted.
export function waterContact(p, q, power) {
  const path = q.path ?? (q.path = [])
  let tail = path.at(-1)
  const t = q.started
  if (tail && (t < tail.t || t - tail.t > 5.68)) {
    path.length = 0
    tail = undefined
  }
  if (power <= 0.014 && !(tail?.power > 0.014)) return
  if (tail && t - tail.t < 0.053) return
  if (tail && t - tail.t > 0.27 && p.boat !== q) path.length = 0
  const sign = p.v < 0 ? -1 : 1
  const u = Math.sin(p.heading) * sign,
    v = -Math.cos(p.heading) * sign
  path.push({
    x: p.x,
    z: p.z,
    t,
    u,
    v,
    power,
    phase: t % 7,
    speed: p.v,
    blow: q.spray || 0,
    heel: p.roll || 0,
    lever: q.throttle || 0,
    rudder: q.steer || 0,
  })
  if (path.length > 106) path.shift()
}
