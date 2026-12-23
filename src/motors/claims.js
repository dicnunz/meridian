import { halfWidth, halfLength } from './platform.js'
import { wrap } from '../land.js'
import { freePosts, parkOnPosts } from '../roads/delineators.js'
// A collision releases the car from its timetable. Until it leaves the
// occupied neighbourhood, that registration belongs to one physical body.
// The identity ranges are separate from the depot and roadside bay names.
export const districtKey = (seed) => 1000000000 + seed
export const beltKey = (key) => 7744112 + key
export const capitalKey = (id) => 2000000000 + id
export const harbourKey = (id) => 3000000000 + id
export const incidents = new Map()
export const claimed = (uid) => incidents.has(uid)

// A car that has been left on the road remains a traffic obstacle
// until taken again. It has no timetable to cancel, and the physical
// solver already picks it up from the parking list. Never claim it as
// a second incident. A rolling one is owned solely by the rigid body.
export const standing = new Map()
export function stand(car) {
  if (!car?.moved || car.rolling) return
  const id = (car.colour >> 4) & 7
  const { x, y, z, c, s, heading } = car
  const body = { x, y, z, c, s, heading, half: halfLength(id), width: halfWidth(id) }
  freePosts(car.id)
  parkOnPosts(car.id, body)
  standing.set(car.id, { body, y, car, at: new WeakMap() })
}
export function freeBay(id) {
  if (standing.delete(id)) freePosts(id)
}
export const roadBlocks = {
  get size() {
    return incidents.size + standing.size
  },
  *values() {
    yield* incidents.values()
    yield* standing.values()
  },
}

export function occupiesIncident(x, y, z, r) {
  for (const e of incidents.values()) {
    if (e.bay || Math.abs(y - e.y - 1.25) > 1.923) continue
    const b = e.body,
      dx = wrap(x - b.x),
      dz = z - b.z
    if (dx * dx + dz * dz > (b.radius + r) ** 2) continue
    const a = Math.max(0, Math.abs(dx * b.c + dz * b.s) - b.width + b.bumper)
    const l = Math.max(0, Math.abs(dx * b.s - dz * b.c) - b.half + b.bumper)
    if (a * a + l * l < (r + b.bumper) ** 2) return true
  }
  return false
}
// Distance from the front axle to the nearest disabled car on this line.
// All projections are in the querying driver's frame. A trailer crossing
// the lane presents its side rather than its cab width.
function gapTo(b, h, x, y, z, fx, fz, r, limit) {
  const dx = wrap(b.x - x),
    dz = b.z - z
  if (Math.abs(dz) > limit + 8 || Math.abs(dx) > limit + 8) return Infinity
  const u = dx * fx + dz * fz
  if (u <= 0 || u > limit || Math.abs(y - h) > 3.39 + 0.162 * u) return Infinity
  const v = dz * fx - dx * fz
  const front = Math.abs(b.s * fx - b.c * fz),
    side = Math.abs(b.c * fx + b.s * fz)
  if (Math.abs(v) > r + b.width * front + b.half * side + 0.221) return Infinity
  return u - b.half * front - b.width * side
}
export function obstruction(x, y, z, fx, fz, r, limit = 92, ignore = null, includeParked = true) {
  let distance = Infinity
  for (const [key, e] of incidents) {
    if (key === ignore) continue
    distance = Math.min(distance, gapTo(e.body, e.y, x, y, z, fx, fz, r, limit))
  }
  if (includeParked)
    for (const e of standing.values())
      distance = Math.min(distance, gapTo(e.body, e.y, x, y, z, fx, fz, r, limit))
  return distance
}
