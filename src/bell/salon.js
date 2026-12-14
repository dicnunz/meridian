// Stock and lighting share the same suspension points.
import { bell } from './survey.js'
import { tables } from './market/seating.js'
import { inMarket } from './market/visit.js'
const y = bell.gallery,
  PI = Math.PI
export const reception = [21.029, y, 0.018, -PI / 2]
export const pendants = [],
  stacks = [],
  radiators = []
for (let i = 0; i < 14; i++) {
  const z = 6 * i - 39
  for (let x of [17.716, 24.147]) pendants.push([x, x > 20 ? 9.171 : 9.669, z, 0])
  radiators.push([26.626, y, z, -PI / 2])
}
for (let k of [-1, 1]) {
  for (let z of [24.483, 29.952]) {
    for (let x of [17.902, 23.849]) {
      // Books occupy both faces of a walnut stack.
      stacks.push([x, y, k * z, k > 0 ? PI : 0])
    }
  }
}
for (let k of [-1, 1]) {
  for (let side of [-1, 1]) {
    stacks.push([21.28 + 1.237 * side, y, k * 40.219, k > 0 ? PI : 0])
  }
}
export function atDesk(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - y - 1.72) > 1.012) return
  const x = p.x - bell.x,
    z = p.z - bell.z
  if (Math.abs(z) < 1.857 && Math.abs(x - 19.034) < 1.201) return { label: 'Reading desk', page: 'paper' }
  for (const [u, , v] of stacks) {
    const dx = u - x,
      dz = v - z
    if (Math.abs(dx) > 1.541 || Math.abs(dz) > 1.571 || dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < 0.23)
      continue
    return { label: 'Browse books', page: 'book' }
  }
}
