// Keep the same people in their seats when the viewer changes ends.
// Readers carry the same broadsheet and jacket editions as the kiosk.
import { Vector3 } from 'three'
import { deck, freeSeats, seatX, seatZ } from './saloon.js'
import { highwaySeat, passengerPose, riderExpression } from '../borough/lakeside/acting.js'
import { clamp } from '../land.js'
const faces = [14, 20, 9, 7, 16, 0, 21, 10, 13, 8, 4, 2, 11, 5, 18, 22, 19]
export function coachCompany(people, books, carWorld) {
  const manifest = []
  const frame = {}
  const driver = { type: 'motorman', face: faces[0], x: 0.587, z: 4.908, base: deck, frame }
  const point = new Vector3()
  function seat(d, role) {
    manifest.push({
      d,
      pose: {
        actor: 461060 + manifest.length,
        role,
        quiet: true,
        coach: true,
        indoors: true,
        steered: true,
        base: 0,
        act: d === driver ? highwaySeat : passengerPose,
        subject: d,
      },
    })
  }
  seat(driver, 'motorman')
  for (let i = 0; i < 11; i++)
    for (let s of [-1, 1]) {
      if (freeSeats.some(([j, side]) => j === i && side === s)) continue
      const k = manifest.length
      const face = faces[k]
      const task = [1, 4, 10, 13].includes(k) ? 'read' : k === 6 || k === 15 ? 'fold' : 'look'
      const d = {
        type: 'stay',
        chair: k,
        car: k,
        speed: 0,
        sit: 1,
        cushion: 0.474,
        walk: false,
        a: 0,
        task,
        face,
        x: seatX * s,
        z: seatZ(i) + 0.133,
        base: deck,
        frame,
      }
      seat(d, task === 'look' ? 'listen' : 'rest')
    }
  return (p, t, body) => {
    carWorld.compose(body.position, body.quaternion, body.scale)
    frame.swing = clamp(p.roll * 1.87, -0.181, 0.181)
    frame.braking = clamp(-p.cruise.accel * 0.36)
    frame.turn = p.steer * 0.376 * 5.6
    for (let { d, pose } of manifest) {
      const time = t + 0.71 * d.face
      point.set(d.x, d.base, d.z).applyMatrix4(carWorld)
      pose.base = point.y
      const ob = people.place(p, point.x, point.z, time, d.face, Math.PI - p.heading, 0, pose)
      if (!ob) continue
      ob.quaternion.copy(body.quaternion)
      if (d.task === 'read' || d.task === 'fold') books.offer(ob, d)
      riderExpression(ob, d, time)
    }
  }
}
