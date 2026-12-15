import * as T from 'three'
import { U, mesh, camera } from '../render.js'
import { bell } from '../bell/survey.js'
import { trafficSkin } from '../motor.js'
import { autoColours, makeAuto } from '../vehicles.js'
import { atKerb } from '../carshare.js'
import { curbFleet } from './parking.js'
import { observe, carDistrict, inTraffic, indicator } from './driving.js'
import { pose, carProgress } from './dispatch.js'
import { frameAt } from './routes.js'
import { distanceCars } from './distantFleet.js'
import { grade } from './grade.js'
import { cobble } from './line.js'
const { sin, cos, max, min, abs, atan2 } = Math

const cap = 228
function train(mat, variant, tier) {
  const { body } = makeAuto(variant, tier)
  const g = new T.InstancedBufferGeometry()
  g.setIndex(body.index)
  for (let [key, a] of Object.entries(body.attributes)) g.setAttribute(key, a)
  const list = ['positioning', 'spindle', 'controls', 'tone']
  const attrs = list.map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * cap), 4)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  })
  const [where, turn, spin, tone] = attrs
  const o = mesh(g, mat, 1)
  o.userData.kind = 'fleet'
  o.userData.bays = (_eye, fast) => {
    o.layers.mask = g.instanceCount ? (tier && !fast ? 3 : 1) : 0
  }
  let count = 0
  function add(point, q, id, travel, brake, steer, signal) {
    if (count >= cap) return
    const c = autoColours[id % 16]
    where.setXYZW(count, point.x, point.y, point.z, 1)
    turn.setXYZW(count, q.x, q.y, q.z, q.w)
    spin.setXYZW(count, cos(travel / 0.37), sin(travel / 0.37), brake, steer)
    tone.setXYZW(
      count,
      (c >> 16) / 255,
      ((c >> 8) & 255) / 255,
      (c & 255) / 255,
      (id % 32) + 32 * (1 + signal),
    )
    count++
  }
  function finish() {
    g.instanceCount = count
    o.visible = count > 0
    if (count > 0)
      for (let a of attrs) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, 4 * count)
        a.needsUpdate = true
      }
    count = 0
  }
  return { add, finish }
}
const ascending = (a, b) => a.d - b.d
export function boulevard(cars, lights, spray) {
  const mat = trafficSkin()
  const batches = Array.from({ length: 16 }, (_, i) => train(mat, i & 7, i >> 3))
  const shell = new T.Object3D()
  const parked = curbFleet()
  const flow = carDistrict()
  let distant
  const candidates = []
  return (p, t) => {
    const quick = U.fast.value
    const range = quick ? 923 : 3554
    if (inTraffic(p, range)) {
      const frac = observe(p, t)
      // The moving roster is populated by the first simulation step.
      distant ??= distanceCars(flow.drivers.length + parked.length + 4)
      const eye = U.eye.value
      const u = eye.x - bell.x,
        v = eye.z - bell.z
      const zoom = min(1, max(0.239, camera.fov / 62))
      const split = Math.min(quick ? 301 : 566, (quick ? 132 : 231) / zoom)
      const splitSq = split * split
      candidates.length = 0
      for (let d of flow.drivers) {
        if (d.hero) continue
        const { p: point, v: forward } = frameAt(d, carProgress(d, frac))
        let dx = point[0] - u,
          dz = point[1] - v
        if (abs(dx) > range || abs(dz) > range) continue
        let distance = dx * dx + dz * dz
        if (distance > range * range || distance < 0.731) continue
        const y = grade(point[0], point[1]) + cobble
        distance += (eye.y - y) ** 2
        if (distance > range * range) continue
        if (distance > splitSq)
          distant.add(point[0], y, point[1], forward[0], forward[1], d.style, +(d.brake || d.speed < 0.17))
        else candidates.push({ d: distance, car: d })
      }
      for (let c of parked) {
        let dx = c.x - eye.x,
          dz = c.z - eye.z
        if (abs(dx) > range || abs(dz) > range) continue
        const dist = dx * dx + dz * dz + (c.y - eye.y) ** 2
        if (dist > range * range || dist < 0.131 || !atKerb(c)) continue
        if (dist > splitSq) distant.add(c.x - bell.x, c.y, c.z - bell.z, c.s, -c.c, c.colour, -1)
        else candidates.push({ d: dist, bay: c })
      }
      candidates.sort(ascending)
      for (let item of candidates) {
        const car = item.car
        const where = item.bay
        let x,
          z,
          ang,
          y,
          style,
          travel = 0,
          stop = false,
          steer = 0,
          speed = 0,
          signal = 0
        if (car) {
          const a = pose(car, frac)
          x = bell.x + a.p[0]
          z = bell.z + a.p[1]
          ang = atan2(a.v[0], a.v[1])
          y = grade(...a.p) + cobble
          style = car.style
          travel = a.travel
          speed = a.speed
          stop = a.brake
          steer = a.turn
          signal = indicator(car, t)
        } else {
          x = where.x
          z = where.z
          y = where.y
          ang = Math.PI - where.heading
          style = where.colour
        }
        const d = Math.sqrt(item.d)
        const rank = d * zoom
        const variant = (style >> 4) & 7
        if (car && d < 92) {
          if (!p.pass || p.pass.d > d) p.pass = { d, x: x - p.x, z: z - p.z, angle: ang }
          if (speed > 1.4) spray.vehicle(x, y, z, ang, speed, d)
        }
        if (where && d < 52 && U.autoCount.value < 12)
          U.autoPose.value[U.autoCount.value++].set(x - eye.x, z - eye.z, where.s, -where.c)
        if (rank < (quick ? (car ? 12 : 6) : car ? 35 : 14)) {
          const body = cars.place(x, z, ang, y, style, d, travel, stop, -steer, steer * 0.086, !!where)
          body.userData.indicator = signal
          if (car) lights.vehicle(eye, body, ang, variant, d, stop)
          continue
        }
        const tier = rank < (quick ? (car ? 48 : 31) : car ? 121 : 82) ? 1 : 0
        const dx = sin(ang),
          dz = cos(ang)
        const at = (h, j) => grade(x - bell.x + dx * h + dz * j, z - bell.z + dz * h - dx * j)
        let pitch = (at(-1.44, 0) - at(1.44, 0)) / 2.88
        let lean = (at(0, 0.88) - at(0, -0.88)) / 1.76
        shell.position.set(x, y, z)
        shell.rotation.set(pitch, ang, lean + steer * 0.088, 'YXZ')
        if (car && d < 187) lights.vehicle(eye, shell, ang, variant, d, stop)
        batches[variant + 8 * tier].add(
          shell.position,
          shell.quaternion,
          style,
          travel,
          where ? -1 : +stop,
          -steer,
          signal,
        )
      }
    }
    distant?.finish()
    for (let b of batches) b.finish()
  }
}
