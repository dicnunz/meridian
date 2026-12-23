// The base of a flexible guidepost stays at the surveyed shoulder.
// Use a survey key rather than an object identity so that streaming
// a new copy of a road tile need not reset a hit or a returning stem.
import { wrap } from '../land.js'
const { abs, max, min, exp, sin, cos, hypot, round } = Math
const key = (x, z) => round(wrap(x) * 512) * 67108864 + round(z * 512)
const rods = new Map()
const active = new Map()
const bendLimit = 1.539
export function deflection(d, time) {
  const age = time - d.pressed
  if (age < -0.05 || age > 1.32) return 0
  if (age <= 0.067) return d.bend
  // A damped torsion spring, released from rest at the last bend angle.
  const t = age - 0.067
  return d.bend * exp(-6.34 * t) * (cos(16.7 * t) + (6.34 / 16.7) * sin(16.7 * t))
}
function clearance(b, x, z) {
  const corner = b.bumper ?? 0.268
  const side = abs(x * b.c + z * b.s) - b.width + corner
  const end = abs(x * b.s - z * b.c) - b.half + corner
  return min(max(side, end), 0) + hypot(max(0, side), max(0, end)) - corner
}
function catchesTip(b, ox, oz, d) {
  return d.bend > 1.1 && clearance(b, ox + d.x * 0.92, oz + d.z * 0.92) < 0.066
}
// A parked car stops being a simulated rigid body. Transfer the hold
// to its bay once, then release the spring when the bay is emptied.
// No scanning of parked cars or colliders is needed on a quiet frame.
export function parkOnPosts(id, b) {
  for (const d of active.values()) {
    if (d.holder != null || abs(d.footY - b.y) > 1.87) continue
    const ox = wrap(d.footX - b.x),
      oz = d.footZ - b.z
    if (clearance(b, ox, oz) <= 0.096 || catchesTip(b, ox, oz, d)) d.holder = id
  }
}
export function freePosts(id) {
  for (const d of active.values()) if (d.holder === id) d.holder = null
}
// The body is the same rounded footprint used by the damage model.
// Sweep along the displacement so a single long step cannot tunnel
// past the base at the corner of a bumper. The post weighs too little
// to lock a wheel, bounce the car or create a damage contact.
export function leanPost(p, b, x, z, y, dx, dz) {
  if (abs(y - p.y) > 3.4 || p.y < y - 0.35) return
  const ox = x - b.x,
    oz = z - b.z
  if (abs(ox) > b.radius + 2 + abs(dx) || abs(oz) > b.radius + 2 + abs(dz)) return
  const id = key(x, z),
    t = p.now
  let d = active.get(id)
  if (d?.holder != null) return
  if (d && (t < d.pressed - 0.05 || t - d.pressed > 1.31)) d = null
  let depth = 0.096 - clearance(b, ox, oz)
  const intervals = Math.ceil(max(abs(dx), abs(dz)) / 0.31)
  if (depth < 0.38)
    for (let j = 1; j < intervals; j++) {
      const k = j / intervals
      depth = max(depth, 0.096 - clearance(b, ox + dx * k, oz + dz * k))
    }
  if (depth <= 0) {
    // Keep the shaft flat while the back of the car is over its tip.
    if (d && t - d.pressed < 0.112 && catchesTip(b, ox, oz, d)) d.pressed = t
    return
  }
  if (!d || t - d.pressed > 0.18) {
    const vx = b.vx - b.omega * (z - b.cz),
      vz = b.vz + b.omega * (x - b.cx)
    const speed = hypot(vx, vz)
    if (speed < 0.051) return
    d = { pressed: t, footX: x, footY: y, footZ: z, holder: null, x: vx / speed, z: vz / speed, bend: 0 }
    active.set(id, d)
    if (speed > 0.72)
      p.markerTap = {
        at: t,
        x,
        y,
        z,
        speed,
        side: ox * b.c + oz * b.s,
        forward: ox * b.s - oz * b.c,
      }
  }
  d.pressed = t
  const u = min(1, depth / 0.327)
  d.bend = max(d.bend, bendLimit * (1 - (1 - u) ** 2))
}
function dirty(a, start, n) {
  const buf = a.data || a
  const stride = buf.stride || a.itemSize
  buf.addUpdateRange(start * stride, n * stride)
  buf.needsUpdate = true
}
function rotate(a, v, n, start, x, y, z, d, angle) {
  const s = sin(angle),
    c = cos(angle),
    j = d.x,
    k = d.z
  for (let i = 0; i < n; i++) {
    const h = i * 3
    if (angle === 0) {
      a.setXYZ(start + i, v[h], v[h + 1], v[h + 2])
      continue
    }
    const u = v[h] - x,
      r = v[h + 1] - y,
      w = v[h + 2] - z
    const along = j * u + k * w,
      shift = along * (c - 1) + r * s
    a.setXYZ(start + i, v[h] + j * shift, y + r * c - along * s, v[h + 2] + k * shift)
  }
  dirty(a, start, n)
}
// Store the rest vertices only for a post which is actually struck.
// All passes share the geometry, including its shadow in the headlamps.
export function attachPosts(g, posts) {
  if (!g || !posts?.length) return
  const { position, normal } = g.attributes
  const mounted = posts.map((survey) => {
    const { x, z, worldX, worldZ } = survey
    const id = key(worldX ?? x, worldZ ?? z)
    const a = { ...survey, id, position, normal, angle: 0 }
    rods.set(id, a)
    return a
  })
  g.addEventListener('dispose', () => {
    for (const a of mounted) if (rods.get(a.id) === a) rods.delete(a.id)
  })
  if (g.boundingSphere) g.boundingSphere.radius += 1.42
  if (g.boundingBox) g.boundingBox.expandByScalar(1.42)
}
function save(attr, start, n) {
  const list = new Float64Array(3 * n)
  for (let j = 0; j < n; j++) {
    list[3 * j] = attr.getX(start + j)
    list[3 * j + 1] = attr.getY(start + j)
    list[3 * j + 2] = attr.getZ(start + j)
  }
  return list
}
export function postMotion(t) {
  if (!active.size || !Number.isFinite(t)) return
  for (const [id, d] of active) {
    if (d.holder != null) d.pressed = t
    const a = rods.get(id),
      old = t - d.pressed
    const over = old > 1.32 || old < -0.05
    const angle = over ? 0 : deflection(d, t)
    if (a && (angle !== a.angle || d !== a.hit)) {
      const { start, n, x, y, z, position, normal } = a
      a.angle = angle
      a.hit = d
      a.shape ??= save(position, start, n)
      rotate(position, a.shape, n, start, x, y, z, d, angle)
      if (normal) {
        a.faces ??= save(normal, start, n)
        rotate(normal, a.faces, n, start, 0, 0, 0, d, angle)
      }
    }
    if (over) active.delete(id)
  }
}
export function postState(x, z) {
  const id = key(x, z)
  return { post: rods.get(id), motion: active.get(id) }
}
