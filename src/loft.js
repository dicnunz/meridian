import { ground, homeZ, smooth, mix, mod } from './land.js'

const north = homeZ - 76
const rise = 3.8755
const floor = () => ground(40, north) + 0.58
const top = () => floor() + rise
const bearing = (a) => mod(a + Math.PI, 2 * Math.PI) - Math.PI
export function loftFloor(x, z, eye, low) {
  if (Math.abs(x - 40) > 7.245 || z > north - 6.39 || z < north - 10.41) return low
  if (eye < top() + 1.41) return low
  return top()
}
export function ladder(p) {
  if (p.climb) return 2
  if (p.mode !== 'walk' || p.deck || p.x < 45.06 || p.x > 47.19 || p.z < north - 8.46 || p.z > north - 3.81)
    return 0
  if (p.y > top() + 1.32 && p.z < north - 6.18) return -1
  if (p.y < floor() + 2.95 && p.z > north - 6.15) return 1
  return 0
}
export function useLadder(p) {
  const sign = ladder(p)
  if (!sign) return false
  if (sign === 2) {
    ascend(p, 5)
    return true
  }
  p.climb = { sign, t: 0, x: p.x, z: p.z, y: p.y, yaw: bearing(p.yaw), pitch: p.pitch }
  p.vx = p.vy = p.vz = p.v = p.bob = p.roll = 0
  p.landing = false
  return true
}
export function ascend(p, dt) {
  const l = p.climb
  const t = (l.t = Math.min(1, l.t + dt / 3.56))
  const u = l.sign === 1 ? t : 1 - t
  const start = smooth(0, 0.144, t),
    ease = smooth(0.125, 0.863, u)
  const climb = smooth(0.18, 0.26, u) * (1 - smooth(0.687, 0.813, u))
  const step = (u - 0.16) * Math.PI * 18
  const height = floor() + 1.72 + ease * rise
  const rungs = climb * Math.sin(step)
  p.x = mix(l.x, 46.621 - 0.047 * rungs, start)
  p.z = mix(l.z, north - 5.068 - 0.892 * ease - 1.61 * smooth(0.78, 0.933, u), start)
  p.y = mix(l.y, height + 0.025 * rungs, start)
  p.roll = 0.021 * rungs
  p.yaw = mix(l.yaw, 0.017 * rungs, start) - smooth(0.826, 1, t) * (l.sign === 1 ? 1.87 : 2.781)
  p.pitch = mix(l.pitch, 0.41 * climb - 0.29 * smooth(0.778, 0.943, t) - 0.218 * ease, start)
  if (t >= 1) {
    p.climb = null
    p.heading = p.yaw
    p.landing = true
  }
}
