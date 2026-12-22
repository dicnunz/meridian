import { trafficId } from '../motors/issue.js'
import { claimed } from '../motors/claims.js'
import { axleStation, lensFactor, detailAt } from '../motors/platform.js'
import { branchFleet } from '../lanes/fleet.js'
import { localTraffic } from '../counties/flow.js'
import * as T from 'three'
import { wrap } from '../land.js'
import { U, camera } from '../render.js'
import { train } from '../platoon.js'
import { infrastructure } from './rightOfWay.js'
import { roadModel } from './depot.js'
import { distantTraffic } from './tailLights.js'
const { atan, atan2, max, min, sqrt, floor, hypot } = Math
const byDistance = (a, b) => a.d2 - b.d2
function grade(u) {
  return { x: u.pitch * u.fx - u.camber * u.fz, z: u.pitch * u.fz + u.camber * u.fx }
}
export function vehiclesAbove(cars, lamps, spray, mat, batches) {
  const truck = []
  const load = roadModel
  const mid = (v, tier) => (truck[v * 2 + tier] ??= train(mat, v, tier, load(v, tier)))
  const shell = new T.Object3D()
  const stats = { samples: 0, regular: 0, high: 0, bulk: 0, coach: 0, fleet: 0 }
  const net = infrastructure()
  if (!net) return () => {}
  net.population = stats
  net.audible = []
  const far = distantTraffic()
  const near = [],
    pool = []
  let range = 0,
    split = 0
  function put(u, d2) {
    if (claimed(u.uid)) return
    stats.samples++
    const freight = u.variant >= 8
    if (d2 > split * (freight ? 2.397 : 1)) {
      far.put(u)
      stats.fleet++
      return
    }
    const c = (pool[near.length] ??= {})
    // The analytic schedules may carry a lane and an entire road plan.
    // Retain just the pose, lights, size and identity in the draw pool.
    c.x = u.x
    c.y = u.y
    c.z = u.z
    c.uid = u.uid
    c.id = u.id
    c.variant = u.variant
    c.mileage = u.mileage
    c.width = u.width
    c.length = u.length
    c.speed = u.speed
    c.branch = !!u.branch
    c.load = u.branch ? u.load : null
    c.brake = u.brake
    c.signal = u.signal
    c.curve = u.curve
    c.pitch = u.pitch
    c.camber = u.camber
    c.fx = u.fx
    c.fz = u.fz
    c.d2 = d2
    near.push(c)
  }
  return (p, t) => {
    const traffic = net.traffic
    const eye = U.eye.value
    const zoom = lensFactor(camera.fov)
    const quick = U.fast.value
    const night = U.day.value < 0.68
    stats.samples = stats.regular = stats.high = stats.bulk = stats.coach = stats.fleet = 0
    near.length = 0
    range = quick ? (night ? 3316 : 1993) : night ? 9592 : 5577
    split = min(quick ? 394 : 814, (quick ? 161 : 314) / zoom) ** 2
    traffic.view(p, t, eye, range, put)
    localTraffic.view(p, t, eye, quick ? 902 : night ? 2671 : 1724, split, put)
    branchFleet.view(p, t, eye, quick ? 411 : night ? 829 : 631, put)
    near.sort(byDistance)
    net.audible.length = 0
    for (let u of near) {
      const d = sqrt(u.d2)
      if (d < 0.371) continue
      const v = u.variant,
        large = v >= 8,
        rank = d * zoom
      stats.regular++
      if (large) stats.bulk++
      if (v === 8) stats.coach++
      const angle = atan2(u.fx, u.fz)
      const turn = atan((large ? 5.7 : 2 * axleStation(v)) * u.curve)
      const lean = u.load ? -u.load.bodyLean : -turn * 0.129
      const signal = floor((t + 0.07 * (u.uid & 15)) * 2.762) % 2 === 0 ? u.signal : 0
      const x = eye.x + wrap(u.x - eye.x),
        z = u.z
      const y = u.y + 0.012
      const stop = u.brake || u.speed < 0.238
      const detail = large
        ? rank < (quick ? 23 : 53)
          ? 2
          : rank < (quick ? 84 : 185)
            ? 1
            : 0
        : detailAt(rank, false, quick)
      if (detail === 2) {
        // Spend the dense geometry and the separate transparent
        // pass only where a driver or passenger is actually visible.
        const build = large ? load(v, 2) : null
        const body = cars.place(
          x,
          z,
          angle,
          y,
          u.id,
          d,
          u.mileage,
          stop,
          turn,
          u.load ? 0 : lean,
          false,
          u.branch ? null : grade(u),
          build,
        )
        body.userData.serial = trafficId(u.uid)
        body.userData.indicator = signal
        body.userData.passingLoad = u.load
        lamps.vehicle(eye, body, angle, v, d, stop, u)
        stats.high++
      } else {
        const group = large ? mid(v, detail) : batches[v + 8 * detail]
        shell.position.set(x, y, z)
        shell.rotation.set(-atan(u.pitch), angle, -atan(u.camber) + lean, 'YXZ')
        if (d < 188) lamps.vehicle(eye, shell, angle, v, d, stop, u)
        group.add(shell.position, shell.quaternion, u.id, u.mileage, +stop, turn, signal, trafficId(u.uid))
      }
      if (d < 157) net.audible.push(u)
      if (d < 105) {
        const shift = large ? (v === 8 ? 2.42 : 1.161) : 0
        spray.vehicle(x - shift * u.fx, y - u.pitch * shift, z - shift * u.fz, angle, u.speed, d, u.pitch)
        const dx = wrap(x - p.x),
          dz = z - p.z
        const dist = hypot(dx, p.y - u.y, dz)
        if (!p.pass || dist < p.pass.d)
          p.pass = { d: dist, x: dx, z: dz, angle, express: true, speed: u.speed, large, uid: u.uid }
      }
    }
    for (let batch of truck) batch?.finish()
    far.end()
  }
}
