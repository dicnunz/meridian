import { U } from '../render.js'
import { trafficId } from './issue.js'
import { incidents } from './claims.js'
import { roadModel } from '../parkway/depot.js'
import { motoring, contactPatch } from '../parkway/surface.js'
const { abs, PI, hypot } = Math
// The released vehicles stay visible in the same lighting and mirror
// passes as other cars. The flashers share one relay after an impact.
export function disabledCars(p, t, cars, lights, spray) {
  const eye = U.eye.value
  for (const e of incidents.values()) {
    if (e.bay) continue
    const b = e.body
    const d = hypot(b.x - eye.x, b.z - eye.z, e.y - eye.y)
    if (d > 324) continue
    const angle = PI - b.heading
    const deck = motoring({ x: b.x, z: b.z, y: e.y + 1.42 })
    const shape = b.id >= 8 ? roadModel(b.id, d < 48 ? 2 : d < 131 ? 1 : 0) : null
    const brake = abs(e.v) < 0.24 || t - e.when > 0.18
    const body = cars.place(
      b.x,
      b.z,
      angle,
      e.y + 0.012,
      e.colour,
      d,
      e.travel,
      brake,
      e.steer,
      0,
      false,
      deck ? contactPatch(deck) : null,
      shape,
    )
    body.userData.serial = trafficId(e.uid)
    body.userData.indicator = (t - e.when) % 0.743 < 0.358 ? 2 : 0
    body.userData.dents = e.dents
    lights.vehicle(eye, body, angle, b.id, d, brake)
    if (abs(e.v) > 1) spray.vehicle(b.x, e.y, b.z, angle, e.v, d, -body.rotation.x)
  }
}
