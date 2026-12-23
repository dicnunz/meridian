import { wingbeat } from './borough/gardens/pigeons.js'
import { ground, urban, hash, piers, X, Z, C, mod, smooth, shift, wrap, clamp } from './land.js'
const tau = 2 * Math.PI
const spacing = C / 144
function migration(i, j) {
  const a = mod(i, 144)
  const key = hash(a, j, 8814)
  const x = (i + hash(a, j, 64) * 0.6 - 0.3) * spacing
  const z = (j + hash(a, j, 138) * 0.51 - 0.255) * 625
  const r = 111 + hash(a, j, 437) * 82
  let roof = 0
  const nearTown = urban(Math.round((x - shift(z)) / X), Math.round(z / Z))
  for (let k = 0; k < 20; k++) {
    const t = (tau * k) / 20
    roof = Math.max(roof, ground(x + Math.sin(t) * r, z + Math.cos(t) * r))
  }
  return { x, z, y: roof + (nearTown ? 213 : 24 + key * 42), r, key, kind: roof < 15 ? 0 : 2 }
}
// A deterministic ellipse gives each flock a continuous tangent as it
// crosses a map or streaming boundary. A turn is banked toward the centre.
export function circuit(t, phase, x, z, r, w, y, vertical) {
  const a = phase + t * w
  const dx = Math.cos(a) * r * w,
    dz = -Math.sin(a) * r * w * 0.74
  const speed = Math.hypot(dx, dz)
  const pitch = Math.atan2(vertical * 0.49 * Math.cos(0.49 * t + phase), speed)
  const bank = Math.atan((w * speed) / 9.81)
  return [
    x + r * Math.sin(a),
    y + vertical * Math.sin(t * 0.49 + phase),
    z + r * 0.74 * Math.cos(a),
    Math.atan2(dx, dz),
    pitch,
    -bank,
  ]
}
// The lake sound field uses these same nine moving sources.
export function pierFlight(i,k,t){
  const {x,z,u,v}=piers[i]
  return circuit(t,1.482*k+i,x+u*88,z+v*88,29+3*k,.193-k*.0047,4.8+.37*k,2.287)
}
export function flock() {
  const routes = new Map()
  const startled = new Map()
  let previous = 0
  return (p, t, fast, put) => {
    p.flutter = 0
    p.dove=null
    if (t < previous) startled.clear()
    previous = t
    if (p.y - ground(p.x, p.z) > 618 || p.deck) return
    const max = fast ? 389 : 584
    const a = Math.round(p.x / spacing),
      b = Math.round(p.z / 625)
    if (routes.size > 64) routes.clear()
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        if (Math.abs(j) > 79) continue
        const k = i * 256 + j + 128
        if (!routes.has(k)) routes.set(k, migration(i, j))
        const f = routes.get(k)
        const count = 3 + Math.floor(f.key * 6.9)
        const w = (f.key > 0.56 ? 1 : -1) * (0.072 + 0.023 * f.key)
        const phi = f.key * tau + t * w
        if (Math.hypot(f.x - p.x + f.r * Math.sin(phi), f.z - p.z + f.r * 0.74 * Math.cos(phi)) > max + 39)
          continue
        for (let h = 0; h < count; h++) {
          const dx = (h % 2 ? 1 : -1) * h * 1.521
          const seed = f.key * 117 + 7 * h
          const phase = f.key * tau - h * 0.0168 * Math.sign(w)
          const r = f.r + dx + 2 * Math.sin(0.316 * t + seed)
          const path = circuit(t, phase, f.x, f.z, r, w, f.y + 0.81 * Math.sin(seed), 2.401)
          const power = smooth(0.026, 0.791, Math.cos(0.936 * t + seed))
          put(f.kind, ...path, 1.198 + 0.162 * Math.sin(seed), 1, t * 14.2 + seed, power, 0.0)
        }
      }
    for (let [key, item] of startled) if (item.end < t) startled.delete(key)
    function local(id, type, x, y, z, angle, size) {
      const d = Math.hypot(wrap(x - p.x), z - p.z, p.y - y)
      if (d > 189) return
      const startle = type === 0 ? 2.57 : 2.962
      let q = startled.get(id)
      const period = type === 0 ? 12.728 : 7.418
      if (!q && d < startle && p.mode !== 'rail') {
        q = { start: t, end: t + period }
        startled.set(id, q)
        p.flightNoise = {key:id,type,x,y,z,at:t}
      }
      const seed = id * 0.746
      if (!q) {
        const watch = clamp(Math.sin(0.889 * t + seed) * 2.416, -0.74, 0.74)
        const peck = type === 1 ? 0.886 * smooth(0.822, 0.999, Math.sin(3.621 * t + seed)) : 0.0
        put(type, x, y + 0.211 * size, z, angle + 0.446 * watch, 0, 0, size, 0, seed, 0.0, watch, peck)
        return
      }
      if (t > q.end - period * 0.244 && d < startle + 0.84) q.end += period
      const elapsed = t - q.start,
        left = q.end - t
      const u = (elapsed * tau) / period
      const rad = type === 0 ? 15.89 : 4.95
      const way = id % 2 ? 1 : -1
      const travel = rad * Math.sin(u),
        cross = way * rad * (1 - Math.cos(u)) * 0.783
      const sx = Math.sin(angle),
        sz = Math.cos(angle)
      const flap = smooth(0, 0.268, elapsed) * smooth(0, 0.316, left)
      const climb = smooth(0, 2.483, elapsed) * smooth(0, 2.961, left)
      const before = clamp(1 - elapsed * 0.48),
        land = clamp(1 - left * 0.45)
      const h = (type === 0 ? 8.41 : 3.911) * climb + 0.13 * flap
      const yaw = angle + Math.atan2(way * 0.783 * Math.sin(u), Math.cos(u))
      const pitch = 0.535 * (before - land) * flap
      const roll = -way * 0.358 * climb
      const power = clamp(0.471 + 0.592 * (before + land) + 0.482 * Math.sin(elapsed * 3 + seed), 0.213, 1)
      const px = x + sx * travel + sz * cross,
        pz = z + sz * travel - sx * cross
      if (elapsed < 1.33) p.flutter = Math.max(p.flutter, power * (1 - smooth(0.41, 1.332, elapsed)))
      put(
        type,
        px,
        y + 0.211 * size + h,
        pz,
        yaw,
        pitch,
        roll,
        size,
        flap,
        t * (type === 0 ? 20.7 : 38.12) + seed,
        power,
        0,
      )
    }
    for (let i = 0; i < piers.length; i++) {
      const pier = piers[i]
      if (Math.hypot(pier.x - p.x, pier.z - p.z) > 389) continue
      const { x, z, u, v } = pier
      for (let k of [2, 3, 5, 8, 9, 11]) {
        const side = k % 2 ? -1 : 1
        const w = k * 5 + 2
        const px = x + w * u - 2.46 * side * v
        const pz = z + w * v + 2.46 * side * u
        local(i * 32 + k, 0, px, 1.636, pz, Math.atan2(-side * v, side * u), 1.07 + 0.124 * hash(k, 3))
      }
      for (let k = 0; k < 9; k++) {
        const path = pierFlight(i, k, t)
        put(
          0,
          ...path,
          0.979 + 0.18 * hash(i, k),
          1,
          t * 19.423 + 3.41 * k,
          0.083 + 0.839 * smooth(0.16, 0.964, Math.sin(t * 1.788 + k)),
          0,
        )
      }
    }
    wingbeat(p, t, fast, put)
    if (!p.street) return
    const z0 = Math.round(p.z / Z) * Z,
      x0 = Math.round((p.x - shift(z0)) / X) * X
    for (let a of [-1, 1])
      for (let s of [-1, 1]) {
        const z = z0 + s * 13.24
        for (let k = 0; k < 4; k++) {
          const px = x0 + shift(z) + a * (26.393 + 0.871 * k)
          const pz = z + 0.884 * Math.sin(k * 2.17 + a)
          const h = ground(px, pz)
          if (h < 4.5) continue
          local(
            214 + a * 11 + s * 23 + k,
            1,
            px,
            h + 0.009,
            pz,
            Math.PI * 0.5 * (k % 2 ? 1 : -1),
            0.615 + 0.104 * hash(k, a, s * 11),
          )
        }
      }
  }
}
