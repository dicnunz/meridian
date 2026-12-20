import { floor } from '../land.js'
import { bell } from '../bell/survey.js'
import { mountCycle } from '../cycle.js'
import { atFront } from './easement.js'
export function startRental(p, s, blocked) {
  const { x, y, z, yaw } = p
  const dir = Math.PI * 0.5 - s.a
  for (let outset of [1.497, 1.779, 1.286, 2.177]) {
    const [x, z] = atFront(s, 0, outset)
    p.x = s.canal ? x : bell.x + x
    p.z = s.canal ? z : bell.z + z
    p.y = floor(p.x, p.z) + 1.72
    p.yaw = dir
    if (!mountCycle(p, blocked)) continue
    p.bike.dock = s.id
    return true
  }
  Object.assign(p, { x, y, z, yaw })
  return false
}
