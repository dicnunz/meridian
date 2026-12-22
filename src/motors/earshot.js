// A single roster for the expressway, quay, borough and countryside.
// Controllers can change draw tier without changing the audio emitter.
import { wrap } from '../land.js'
const pool = [],
  near = []
const distance = (a, b) => a.range2 - b.range2
let count = 0
export function clearEngines() {
  count = 0
  near.length = 0
}
function place(p, uid, x, y, z, fx, fz, speed, variant) {
  const dx = wrap(x - p.x),
    dy = y + 0.81 - p.y,
    dz = z - p.z
  const range2 = dx * dx + dy * dy + dz * dz
  if (range2 > 156 * 156) return
  const v = (pool[count] ??= { uid: 0, x: 0, y: 0, z: 0, fx: 0, fz: 0, speed: 0, variant: 0, range2: 0 })
  v.uid = uid
  v.x = x
  v.y = y
  v.z = z
  v.fx = fx
  v.fz = fz
  v.variant = variant
  v.speed = Math.abs(speed || 0)
  v.range2 = range2
  near.push(v)
  count++
}
export function nearbyEngine(p, uid, x, y, z, angle, speed, variant) {
  place(p, uid, x, y, z, Math.sin(angle), Math.cos(angle), speed, variant)
}
export function earshot(p, express) {
  // The renderer can make more than one audio update for the same
  // simulation frame. Roll back the expressway portion before appending.
  const local = count
  near.length = local
  for (let i = 0; i < local; i++) near[i] = pool[i]
  if (express) for (const q of express) place(p, q.uid, q.x, q.y, q.z, q.fx, q.fz, q.speed, q.variant)
  near.sort(distance)
  count = local
  return near
}
