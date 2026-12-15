import { loungePoint, suitePoint, lensDrop } from './census.js'
import { outside, atExit, boardHouse, leaveHouse } from './ride.js'
import { lounge, side, bed } from './plan.js'

const { PI, hypot, abs, sin, cos } = Math
const chairs = [
  ...[-1, 0, 1].map((i) => [lounge.x + i * 0.933, lounge.z + 0.093, 0, 1.253]),
  [side.x, side.z, side.a, 1.229],
]
const walkAround = (p, r) => {
  const [x, z] = loungePoint(r, p.x, p.z)
  return { x, y: p.y - r.top - lensDrop(p.y - r.top), z, yaw: p.yaw + r.yaw, pitch: p.pitch }
}
export function suiteSeat(p) {
  const r = p.deck
  if (!r?.suite || p.lift || p.cafeSeat || p.mode !== 'walk' || p.tasting || p.vy) return
  const { x, y, z } = walkAround(p, r)
  if (y > 2.5) return
  let nearest = 1.585,
    spot
  for (let i = 0; i < chairs.length; i++) {
    const [u, v, a, h] = chairs[i]
    const d = hypot(x - u, z - v)
    const forward = (x - u) * sin(a) + (z - v) * cos(a)
    if (d >= nearest || forward < -0.176) continue
    nearest = d
    const q = suitePoint(r, u, v, PI - a)
    spot = {
      x: q.x - r.x,
      z: q.z - r.z,
      h,
      yaw: q.yaw,
      pitch: -0.058,
      trail: true,
      court: true,
      suite: true,
      index: i,
    }
  }
  return spot ? { spot, c: { x: r.x, z: r.z, floor: r.top } } : null
}
let uses = () => null
export function interactWith(fn) {
  uses = fn
}
export function suiteAction(p, settings) {
  const r = p.deck
  if (!r) {
    const g = outside(p)
    if (g) return { label: 'Enter ' + g.name, use: () => boardHouse(p, g) }
    return
  }
  if (!r.suite) return
  if (p.lift) return { label: p.lift.waiting ? 'Return to court' : 'Skip ride', use: () => leaveHouse(p) }
  if (p.cafeSeat || p.mode !== 'walk' || p.tasting) return
  const a = walkAround(p, r)
  const exit = atExit(r, a.x, a.y, a.z)
  if (exit && cos(a.yaw) > 0.181) return { label: 'Down to court', use: () => boardHouse(p, r) }
  return uses(p, settings, r, a)
}
