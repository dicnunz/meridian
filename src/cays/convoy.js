import { nearbyEngine } from '../motors/earshot.js'
import { trafficId } from '../motors/issue.js'
import { claimed, harbourKey } from '../motors/claims.js'
import { local, harbourFloor } from './book.js'
import { quayCars } from './avenues.js'
const { abs, hypot, atan2 } = Math
export function convoy(p, t, cars, lights, spray, U) {
  const eye = U.eye.value
  if (!local(eye.x, eye.z, 432) || eye.y > 361 || eye.y < -0.52) return
  quayCars.observe(p, t)
  const range = U.fast.value ? 145 : 282
  for (let c of quayCars.cars) {
    if (claimed(harbourKey(c.id))) continue
    const x = c.x,
      z = c.z,
      dx = x - eye.x,
      dz = z - eye.z
    if (abs(dx) > range || abs(dz) > range) continue
    const h = harbourFloor(x, z)
    const dist = hypot(dx, dz, h - eye.y)
    if (dist > range) continue
    const d = hypot(p.x - x, p.z - z, p.y - h)
    const angle = atan2(c.fx, c.fz)
    if (d < 137) nearbyEngine(p, harbourKey(c.id), x, h, z, angle, c.velocity, (c.plate >> 4) & 7)
    if (!p.pass || d < p.pass.d) p.pass = { x: x - p.x, z: z - p.z, d, angle }
    const body = cars.place(x, z, angle, h, c.plate, dist, c.progress, c.brake, c.steer, -c.steer * 0.019)
    body.userData.serial = trafficId(harbourKey(c.id))
    body.userData.indicator = c.light
    lights.vehicle(eye, body, angle, (c.plate >> 4) & 7, dist, c.brake)
    if (dist < 58) spray.vehicle(x, h, z, angle, c.velocity, dist, -body.rotation.x)
  }
}
