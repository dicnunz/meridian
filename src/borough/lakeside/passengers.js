import { coachCompany } from '../../parkway/company.js'
import { readingRack } from './bindery.js'
import { Matrix4, Vector4 } from 'three'
import { bell } from '../../bell/survey.js'
import { uni, U } from '../../render.js'
import { serviceClock } from '../timing.js'
import { stopPins } from './waybill.js'
import { peopleNearby, makeRoom } from './occupants.js'
import { worldFromCar } from './carriage.js'
import { streetcarNear } from './conductor.js'
import { wheelPose, passengerPose, attachRider, riderExpression } from './acting.js'

const { min, abs, hypot } = Math
const recollections = [
  [
    0,
    'There’s a darkroom under the roof at Central. I keep the first picture I made there in an envelope in my coat.',
  ],
  [1, 'My mother says she could set her clock by the car from North Gate. She was the one who drove it.'],
  [2, 'When the shops put out their lights I like walking past the windows at Glass Market.'],
  [3, 'I’ll go as far as Basin Bridge. You can pick out the high towers on the way up the hill.'],
  [4, 'Last night I rode all the way round. The lake was still pink when I got back to the Quays.'],
  [5, 'I used to count the rows of windows on Foundry Lane. I never got the same number twice.'],
  [
    6,
    'The trick is to sit facing the other way when you come to Mill Park. You can see the lake for longer.',
  ],
  [7, 'Ever been to the Dawn Garden? Take the lift up from the Exchange. Pack something to drink.'],
  [0, 'Hear that? First the bell, then the wheels. Under the glass at Central the whole roof sings along.'],
  [2, 'My favourite part is the turn before Glass Market. Watch those leather straps swing out together.'],
  [
    4,
    'At the Quays, walk down past the end of the platform. You can see the line curve all the way south.',
  ],
  [7, 'At Exchange Square, look out for the green roof. I used to wave to my dad through that window.'],
  [
    0,
    'I know exactly how far it is to Central. Enough time for one chapter if I don’t look out the window.',
  ],
  [
    3,
    'Once, at Basin Bridge, my hat blew under a bench. A stranger brought it back to me on the next car.',
  ],
  [
    6,
    'Mill Park is my stop. I love the sound of the doors sliding open just before the air on the platform hits you.',
  ],
  [
    7,
    'Get out at Exchange Square and walk the last block. Sometimes you can hear the piano from the arcade.',
  ],
].map(([index, line]) => [stopPins[index], line])
function story(d) {
  if (d.task === 'read') return recollections[12]
  if (d.task === 'fold') return recollections[3]
  return recollections[d.key % recollections.length]
}
export function streetcarParty(people) {
  const books = readingRack()
  const carWorld = new Matrix4()
  uni('cabInterior', carWorld)
  uni('seatMask', 0)
  uni('saloonCar', -1)
  const shins = Array.from({ length: 6 }, () => new Vector4(0, 0, 0, 0))
  uni('inTheAisle', shins)
  const aboard = coachCompany(people, books, carWorld)
  return function riders(p, t, coach) {
    books.reset()
    const eye = U.eye.value
    carWorld.makeTranslation(0, -473, 0)
    U.seatMask.value = 0
    U.saloonCar.value = -1
    if (coach) return aboard(p, t, coach)
    if (
      eye.y < -22 ||
      eye.y > 136 ||
      eye.x < bell.x - 1264 ||
      eye.x > bell.x + 137 ||
      abs(eye.z - bell.z) > 398
    )
      return
    const now = serviceClock(t)
    const range = U.fast.value ? 63 : 109
    const near = streetcarNear(eye.x, eye.z, now, range, p.streetcar)
    let n = 0
    if (near) {
      const f = near.pose
      carWorld.copy(f.matrix).setPosition(bell.x + f.p[0], f.y, bell.z + f.p[1])
      U.saloonCar.value = near.e.id
    }
    for (let s of shins) s.w = 0
    peopleNearby(now, eye.x, eye.z, near, range, (d) => {
      makeRoom(d, p, eye)
      const w = worldFromCar(d.frame, d.x, d.base, d.z)
      const driver = d.type === 'motorman'
      const inCar = !d.platform
      if (inCar && d.car === U.saloonCar.value) {
        if (d.chair >= 0 && d.sit > 0.361) U.seatMask.value |= 1 << d.chair
        else if (n < shins.length) shins[n++].set(d.x, d.z, d.base, min(1, 1.43 * (1 - d.sit)))
      }
      // Only the driver shares the visitor's eye in cab view.
      const q = p.streetcar
      const cabEye = driver && q?.id === d.car && q.view === 1
      if (driver) d.event = near.e
      const dist = hypot(w.x - eye.x, w.z - eye.z, w.y + 1.436 - eye.y)
      if (!driver && d.walk && dist < 0.221) return
      const time = t + 0.207 * d.face
      const role = driver ? 'motorman' : d.task === 'chat' ? 'chat' : d.task === 'read' ? 'rest' : 'listen'
      const pose = {
        role,
        actor: d.key,
        walk: d.sit < 0.451,
        steered: true,
        indoors: true,
        base: w.y,
        hiddenHead: cabEye,
        cab: inCar ? d.car : null,
        quiet: driver || d.walk,
        local: story(d),
        subject: d,
        act: driver ? wheelPose : passengerPose,
      }
      const ob = people.place(p, w.x, w.z, time, d.face, d.frame.angle + d.a, d.speed, pose)
      if (!ob) return
      attachRider(ob, d)
      if ((d.task === 'read' || d.task === 'fold') && dist < (U.fast.value ? 19 : 46)) books.offer(ob, d)
      if (!ob.userData.inConversation) riderExpression(ob, d, time)
    })
  }
}
