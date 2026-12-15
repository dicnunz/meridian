// Detailed walking surfaces are sparse and analytical. Query only
// a 16 m bin and leave the terrain, tiles, and kerbs in charge elsewhere.
const { min, max, abs, cos, sin, floor } = Math
const cell = (x) => floor(x * (1 / 16))
export function raisedGround(plan) {
  const bins = new Map()
  for (let s of plan.sites) {
    if (!s.ground) continue
    let c = abs(cos(s.a)),
      t = abs(sin(s.a))
    const u = 0.5 * (s.w * c + s.h * t),
      v = 0.5 * (s.h * c + s.w * t)
    for (let i = cell(s.x - u); i <= cell(s.x + u); i++)
      for (let j = cell(s.z - v); j <= cell(s.z + v); j++) {
        const k = i + 256 * j
        let list = bins.get(k)
        if (!list) bins.set(k, (list = []))
        list.push(s)
      }
  }
  return (x, z, h) => {
    const list = bins.get(cell(x) + 256 * cell(z))
    if (!list) return h
    for (let s of list) {
      const [u, v] = s.local([x, z])
      if (abs(u) <= s.w * 0.5 && abs(v) <= s.h * 0.5) {
        const lift = s.ground(u, v)
        if (lift != null) h = max(h, s.y + lift)
      }
    }
    return h
  }
}
