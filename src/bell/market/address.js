// All booths open in their local +Z direction. Both the simulation
// and the rigid fixtures use the same offsets.
import { bell } from '../survey.js'
const half = Math.PI * 0.5
export const counters = {
  orchard: [-8.13, 0, 7.81, half + 0.061],
  daily: [-8.039, 0, 26.947, half],
  mariner: [-8.113, 0, -21.077, half - 0.028],
  luna: [22.148, 0, 22.076, -half],
  annex: [22.148, 0, -23.971, -half],
  sonata: [-9.112, 0, -2.831, half - 0.119],
}
export function hallPt(fit, x = 0, y = 0, z = 0, yaw = 0) {
  const [u, h, v, t] = fit,
    c = Math.cos(t),
    s = Math.sin(t)
  return [u + x * c + z * s, h + y, v + z * c - x * s, t + yaw]
}
export function atCounter(p, fit) {
  const a = fit[3],
    u = p.x - bell.x - fit[0],
    v = p.z - bell.z - fit[2]
  return {
    x: u * Math.cos(a) - v * Math.sin(a),
    y: p.y - bell.top - fit[1],
    z: v * Math.cos(a) + u * Math.sin(a),
  }
}
export function seedling(seed) {
  const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  r.alt = () => 2 * r() - 1
  r.pick = (a) => a[Math.floor(a.length * r())]
  return r
}
