import { quaySeat } from './cays/voices.js'
import { freeChair } from './borough/gardens/terrace.js'
import { suiteSeat } from './borough/suites/visit.js'
import { gardenSeat } from './borough/dawn/grove.js'
import { publicSeat } from './borough/cornershop.js'
import { guestSeat } from './bell/market/seating.js'
import { porchSeat, occupy, moveSeat } from './veranda.js'
import { terminalSeat } from './south.js'
import { trailSeat } from './wayfinding.js'
import { marketSeat } from './marketLife.js'
import { houseSeat } from './residence.js'
import { openBench } from './boardwalk.js'
import { X, Z, shift, ground, mix, smooth, mod } from './land.js'

// The café and bakery share their floor plan, facing south onto the high street.
export const cafes = [
  [-15, 19, 'Orbit café'],
  [26, 3, 'Ridgeline Bakery'],
].map(([i, j, name], index) => {
  const z = j * Z - 16.6
  return {
    x: i * X + shift(z) + 64,
    z,
    name,
    index,
    get floor() {
      return ground(this.x, z) + 0.46
    },
  }
})
export function nearCafe(p, pad = 0) {
  const house = cafes[p.x > 0 ? 1 : 0]
  return Math.abs(p.z - house.z) < 5.43 + pad &&
    Math.abs(p.x - house.x) < 9.39 + pad &&
    p.y > house.floor - 0.67 - pad &&
    p.y < house.floor + 5.86 + pad
    ? house
    : null
}
export const stools = [-2.607, -1.038, 1.852, 3.061]
const seats = [
  { x: 1.852, z: -0.834, h: 1.537, yaw: 0, pitch: -0.163, bar: true },
  { x: -1.038, z: -0.834, h: 1.537, yaw: 0.267, pitch: -0.158, bar: true },
  ...[-1, 1].map((s) => ({ x: s * 6.356, z: 3.283, h: 1.278, yaw: s * 2.435, pitch: -0.144, bar: false })),
]
export function seating(p) {
  if (p.cafeSeat) return p.cafeSeat
  if (p.deck?.id === 'south') return terminalSeat(p)
  if (p.deck?.observatory) return gardenSeat(p)
  if (p.deck?.suite) return suiteSeat(p)
  if (p.deck?.railside && p.mode === 'walk') return openBench(p)
  if (p.mode !== 'walk' || p.deck || p.derby || p.climb || p.wet) return null
  const c = nearCafe(p)
  if (!c)
    return (
      quaySeat(p) ||
      guestSeat(p) ||
      freeChair(p) ||
      publicSeat(p) ||
      trailSeat(p) ||
      marketSeat(p) ||
      houseSeat(p) ||
      porchSeat(p)
    )
  let best = 2.246,
    match = null
  for (const spot of seats) {
    const dx = p.x - c.x - spot.x,
      dz = p.z - c.z - spot.z
    if (spot.bar && dz < -0.258) continue
    const d = Math.hypot(dx, dz)
    if (d >= best) continue
    best = d
    match = spot
  }
  return match ? { spot: match, c } : null
}
export function standUp(p) {
  const seat = p.cafeSeat
  if (!seat) return
  const { x, y, z, yaw, pitch } = seat.from
  Object.assign(p, { x, y, z, yaw, pitch, heading: yaw, cafeSeat: null, landing: true, bob: 0, roll: 0 })
}
export function takeSeat(p) {
  if (p.cafeSeat) {
    standUp(p)
    return true
  }
  const q = seating(p)
  if (!q) return false
  const { x, y, z, yaw, pitch } = p
  p.cafeSeat = { ...q, t: 0, from: { x, y, z, yaw, pitch } }
  if (q.spot.swing) occupy(p)
  p.vx = p.vy = p.vz = p.v = p.bob = p.roll = 0
  p.landing = false
  p.zoom = 1
  return true
}
export function sitting(p, dt) {
  const seat = p.cafeSeat
  const { spot, c, from } = seat
  if (seat.t >= 1) {
    if (spot.swing) {
      p.x = c.x + spot.x
      p.y = c.floor + spot.h
      moveSeat(p)
    }
    return
  }
  const t = (seat.t = Math.min(1, seat.t + dt * 1.327))
  const approach = smooth(0, 0.914, t),
    look = smooth(0.028, 0.886, t)
  p.x = mix(from.x, c.x + spot.x, approach)
  p.z = mix(from.z, c.z + spot.z, approach)
  p.y = mix(from.y, c.floor + spot.h, smooth(0.227, 0.969, t))
  p.yaw = from.yaw + look * (mod(spot.yaw - from.yaw + Math.PI, Math.PI * 2) - Math.PI)
  p.pitch = mix(from.pitch, spot.pitch, look)
  p.heading = p.yaw
  p.roll = 0.021 * Math.sin(t * Math.PI * 2) * (1 - t)
  if (spot.swing) moveSeat(p, approach)
}
// Locations are in café space. A standing worker can make a drink at
// the machine while the second one takes orders and meets the visitor's eye.
export function customers(p, t, people) {
  const c = nearCafe(p, 81)
  if (!c || Math.abs(p.y - c.floor) > 46) return
  const base = c.floor + 0.05,
    id = c.index * 7
  const local = (x, z, n, angle, role, offset = 0) =>
    people.place(p, c.x + x, c.z + z, t + offset, n + id, angle, 0, { base, role })
  local(1.643, -3.512, 16, 0.046, 'service')
  local(-1.618, -3.459, 10, 0.016, 'maker', 2.4)
  local(8.454, 0.791, 2, -Math.PI / 2, 'chat', 0.5)
  local(6.389, 0.825, 7, Math.PI / 2, 'listen', 2.6)
  local(-8.463, -1.657, 13, Math.PI / 2, 'listen', 1.331)
  local(-6.378, -1.616, 5, -Math.PI / 2, 'chat', 3.38)
  local(-8.455, 0.834, 14, Math.PI / 2 + 0.09, 'rest', 1.73)
}
