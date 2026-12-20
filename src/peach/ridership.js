import { lunchGuests } from './straw.js'
import { performers } from './comet.js'
import { fairVoices } from './sunday.js'
import { roundTrip } from './equestrian.js'
import { wheel, common, cabinAt, cabinPoint } from './bearings.js'
import { rideTime } from './riding.js'
const { PI, cos, sin, hypot, abs } = Math
const seats = new Map()
export function fairCompany(p, time, people, U) {
  const e = U.eye.value
  const x = e.x - common.x,
    z = e.z - common.z
  if (abs(x) > 178 || abs(z) > 156 || e.y > 284) return
  performers(p, time, people, U)
  roundTrip(p, time, people, U)
  fairVoices(p, time, people, U)
  lunchGuests(p, time, people, U)
  const speed = U.fast.value,
    c = p.pastime?.fair
  const privateSeat = c?.ride === 0 ? c.slot : -1
  const clock = rideTime(p, time)
  const limit = speed ? 31.78 : 54.12
  if (hypot(x - wheel.x, z - wheel.z) < limit + wheel.radius) {
    const car = {}
    for (let k = 0; k < wheel.cars; k++) {
      if (k % 7 === 0 && k !== privateSeat) continue
      cabinAt(clock, k, car)
      const d = hypot(car.x - x, car.y - e.y - 1.71, car.z - z)
      if (d > limit) continue
      const double = k % 3 === 0 || k % 4 === 1
      for (let side of [-1, 1]) {
        const seat = 2 * k + (side + 1) * 0.5
        const inFrame = k === privateSeat
        // Keep both sightlines clear of the player on board. The
        // seated passenger is visible from the tracking cameras.
        if (inFrame && side < 0 && c.view < 2) continue
        if (!double && (inFrame ? side > 0 : side === (k % 2 ? -1 : 1))) continue
        const q = cabinPoint(car, 1.304 * side, -wheel.shoe, 0.246 * sin(2.846 * seat))
        let pose = seats.get(seat)
        if (!pose) {
          pose = {
            actor: 8791645 + seat,
            borough: true,
            quiet: true,
            fair: true,
            indoors: true,
            aboard: 'bench',
            role: seat % 5 === 0 ? 'chat' : 'listen',
          }
          seats.set(seat, pose)
        }
        pose.base = q.y + 0.018
        pose.look = side * (0.228 + 0.361 * sin(0.624 * time + seat) + 0.293 * cos(car.angle))
        const who = (seat * 13 + Math.floor(k * 0.527) + 11) % 24
        people.place(p, common.x + q.x, common.z + q.z, time + 0.531 * seat, who, -PI * 0.5 * side, 0, pose)
      }
    }
  }
}
