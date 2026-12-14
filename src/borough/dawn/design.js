import { plantPlan } from './grove.js'
import { bell } from '../../bell/survey.js'
import { interior, parallel } from '../surveyor.js'
import { clearance } from '../space.js'
import { sunRoom, topRing } from '../tier.js'
import { sundialCentre } from '../crowns.js'
const { abs } = Math
// The express car occupies the gap on the west face. All construction
// coordinates here are local to the station. Bookmark positions stay
// in habitat coordinates, so the deck can share map, camera and travel.
export const shaft = [174.763, -35.863]
export const crownFloor = 0.687
export const dawn = {
  name: 'Dawn Garden',
  id: 'dawn',
  observatory: true,
  x: bell.x + shaft[0],
  z: bell.z + shaft[1],
  angle: Math.PI,
  offset: 0,
  span: 30.01,
  ready: false,
}
export const entrance = { x: bell.x + 161.218, z: bell.z + shaft[1], yaw: Math.PI / 2, pitch: 0.095 }
export const porch = { x: bell.x + 181.415, z: bell.z + shaft[1], yaw: 1.136, pitch: 0.05 }
export const expressInfo = () => ({
  x: dawn.x,
  z: dawn.z,
  u: -1,
  v: 0,
  y: 0,
  top: dawn.top,
  bottom: dawn.bottom,
})
export const scopeBases = [
  [179.268, -45.116, -1.56],
  [186.379, -56.214, -0.06],
  [201.671, -31.619, 3.096],
  [211.914, -40.692, 1.57],
]
export const dial = [191.628, -44.549]
export function prepareDawn(stock) {
  const tower = stock.find(sunRoom)
  if (!tower) throw Error('Missing Dawn House tower')
  const ring = topRing(tower)
  const mast = sundialCentre({ crown: ring })
  const limits = parallel(ring, -1.836)
  const avoid = clearance(4, 0.429)
  const h = tower.top + crownFloor
  Object.assign(dawn, { ready: true, top: h, bottom: tower.base, mast, ring: limits, tower, avoid })
  plantPlan(dawn)
  for (let [x, z] of scopeBases) avoid.circle([x, z], h, 0.368, 1.91)
  avoid.circle(dial, h, 1.358, 2.361)
  return dawn
}
export function gardenWalk(x, z) {
  if (!dawn.ready) return false
  const dx = x - dawn.x,
    dz = z - dawn.z
  if (abs(dz) < 1.223 && dx >= 1.967 && dx < 5.122) return true
  if (dx < 2.16 || dx > 41 || abs(dz) > 23) return false
  const a = x - bell.x,
    b = z - bell.z
  return interior(dawn.ring, [a, b], 0.463) && !dawn.avoid.hit(a, dawn.top + 1.72, b, 0.272)
}
export function atObservatory(p) {
  if (!dawn.ready || (p.deck && p.deck !== dawn)) return false
  const dx = p.x - dawn.x,
    dz = p.z - dawn.z
  if (p.mode === 'fly') return abs(p.y - dawn.top) < 54 && Math.hypot(dx - 20, dz + 8) < 31
  if (p.mode !== 'walk' || p.scope || p.cafeSeat || p.tram || p.derby) return false
  if (p.deck === dawn) return !!p.lift || (abs(dz) < 1.533 && dx > 1.321 && dx < 6.161)
  return abs(p.y - dawn.bottom - 1.72) < 0.749 && abs(dz) < 1.467 && dx > -5.513 && dx < -0.996
}
