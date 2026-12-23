import { conversation } from '../valley/people/conversation.js'
import { waterPassengers } from './commute.js'
import { strand, travel } from './rambles.js'
import { invitations, traders } from './calls.js'
import { streets, offset, wallAt } from './lots.js'
import { local, harbourFloor, quay, harbour, toss } from './book.js'
export { inArcade } from './crosshall.js'
import { equip } from '../bell/baggage.js'
import { hearOutside } from '../borough/footways/ears.js'
import { giveWay, gradient } from '../borough/footways/traffic.js'
import { walkDelay } from '../neighbours.js'
import { carBlocks } from '../carshare.js'
const { sin, cos, min, max, abs, PI, floor } = Math
const clear = {
  hit(x, y, z, r) {
    const h = harbourFloor(x, z)
    return !h || abs(h - y + 1.573) > 0.647 || wallAt(x, y, z, r) || carBlocks(x, y, z, r)
  },
}
const assigned = [
  'Nell',
  'August',
  'Cora',
  'Benny',
  'Hiram',
  'Della',
  'Leo',
  'Esther',
  'Kit',
  'June',
  'Frank',
  'María',
  'Pino',
  'Fen',
  'Iris',
  'Hattie',
]
const outfits = [2, 0, 11, 6, 18, 14, 10, 17, 13, 8, 4, 5, 16, 3, 20, 23]
let chairs = []
const court = { x: harbour.x, z: harbour.z, floor: quay }
export function waiting() {
  chairs = []
  const random = toss(586432)
  const visitors = []
  function visit(x, z, a, base, kind, tag, pose, prop) {
    const actor = 7230870 + visitors.length
    visitors.push({
      x: x + harbour.x,
      z: z + harbour.z,
      a,
      tag,
      kind,
      prop,
      offset: random() * 16,
      pose: { actor, base, cays: true, borough: true, ...pose },
    })
  }
  for (let q of streets().mercato.stands) {
    const { x, z } = offset(q, 0.015, 0.588)
    const i = q.number
    visit(x, z, q.a, quay + 0.128, 'retail', outfits[i], {
      indoors: true,
      alias: assigned[i],
      role: i % 3 === 2 ? 'vendor' : 'service',
      local: traders[i],
      counter: { top: 0.883, side: i % 2 ? 1 : -1, quiet: 0.78 },
    })
    if (i % 3 === 1 && i !== 7) continue
    const side = i % 2 === 0 ? 1 : -1
    const edge = offset(q, side * (1.271 + random() * 0.908), 2.691)
    visit(
      edge.x,
      edge.z,
      q.a + PI + side * 0.174,
      quay + 0.027,
      'queue',
      floor(24 * random()),
      { indoors: true, role: 'vendor' },
      random() > 0.34 ? 'provisions' : null,
    )
  }
  const papers = ['paperback', 'newspaper', 'device', null, 'paperback', null, null]
  for (let seat of streets().furniture) {
    if (random() > 0.444) {
      chairs.push({
        ...seat,
        h: 1.325 + seat.y - quay,
        yaw: PI - seat.a,
        pitch: -0.07,
        quayside: 'Sit on bench',
      })
      continue
    }
    const paper = papers[floor(random() * papers.length)]
    const p = offset(seat, 0.752 * (random() - 0.5), 0.027)
    visit(
      p.x,
      p.z,
      seat.a,
      seat.y,
      'bench',
      floor(24 * random()),
      { role: paper ? 'rest' : 'listen', aboard: 'bench' },
      paper,
    )
  }
  const tables = new Map()
  for (let seat of streets().gardens.seats) {
    if (seat.order > 0.531) {
      chairs.push({
        ...seat,
        h: 1.281,
        yaw: PI - seat.a + 0.261 * seat.side,
        pitch: -0.169,
        quayside: 'Garden table',
      })
      continue
    }
    visit(seat.x, seat.z, seat.a, quay, 'café', floor(24 * random()), {
      role: 'rest',
      atTable: 0.812,
    })
    const key = seat.table.index
    if (!tables.has(key)) tables.set(key, [])
    tables.get(key).push(visitors[visitors.length - 1])
  }
  for (const [index, party] of tables) {
    const turns = conversation(party, 2650991 + index)
    for (let i = 0; i < turns.length; i++) party[i].turn = turns[i]
  }
  return visitors
}
export function quaySeat(p) {
  if (!local(p.x, p.z) || p.y < quay || p.y > quay + 2.47) return null
  company ??= waiting()
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  let spot,
    best = 3.87
  for (let chair of chairs) {
    const u = x - chair.x,
      v = z - chair.z
    const d = u * u + v * v
    if (d >= best || d > (chair.table ? 2.194 : 3.87)) continue
    // Approach from the side or the aisle. Don't pass through a
    // parasol post, the other place setting or a mooring post.
    if (chair.table && u * chair.s + v * chair.c > 0.711) continue
    if (
      wallAt(chair.x + harbour.x + u * 0.612, quay + 1.41, chair.z + harbour.z + v * 0.612, 0.157) &&
      d > 2.237
    )
      continue
    best = d
    spot = chair
  }
  return spot ? { spot, c: court } : null
}

const sidewalk = (x, z) => harbourFloor(x, z) ?? quay
let walks, company
const passers = (hour) => (hour > 23.6 || hour < 4.661 ? 0.274 : hour > 21.75 || hour < 6.284 ? 0.669 : 1)
export function portCompany(p, time, people, U) {
  const eye = U.eye.value
  if (eye.y > 102 || eye.y < -0.621 || !local(eye.x, eye.z, 109)) return
  walks ??= strand()
  company ??= waiting()
  const fast = U.fast.value
  const active = passers(U.civicHour.value)
  const wet = U.rainLevel.value > 0.052 && U.snowfall.value <= 0.49
  const range = fast ? 41 : 85.3,
    range2 = range * range
  const busy = p.pastime || p.tour
  const guest = busy
    ? 0
    : p.mode === 'drive'
      ? 1.318
      : p.mode === 'bike'
        ? 0.582
        : p.mode === 'walk'
          ? 0.37
          : 0
  function show(o, dist, t, speed, seat, paired, base) {
    // Visitors wait behind the flower counter while the lens is
    // on the turntable, instead of walking through the composition.
    if (p.pastime?.petal && dist < 1.97 && !o.pose.counter) return
    const pose = o.pose
    pose.base = base
    pose.quiet = o.sealed || dist > 225 || !!busy || o.away
    if (!pose.quiet && !pose.local) pose.local = invitations[(pose.actor * 7 + o.tag) % invitations.length]
    if (!o.sealed && dist < 225) hearOutside(pose, t, o.x, o.z, speed, o.tag, paired, seat && !!o.prop)
    const body = people.place(p, o.x, o.z, t, o.tag, o.a, speed, pose)
    if (o.prop && (pose.indoors || !wet || seat)) equip(body, o.prop, t, speed, 1, seat, false, eye, fast)
  }
  waterPassengers(p, time, eye, U.storm.value, active, range, show)
  for (let q of company) {
    const pose = q.pose
    const seated = q.kind === 'bench' || q.kind === 'café'
    const dx = eye.x - q.x,
      dz = eye.z - q.z
    const d = dx * dx + dz * dz + (eye.y - pose.base - 1.531) ** 2
    if (d > range2) continue
    if (active < 0.4 && q.kind !== 'retail' && pose.actor % 4 !== 0) continue
    const t = time + q.offset
    const look = sin(t * 0.612 + q.tag) * cos(t * 0.266)
    const forward = dx * sin(q.a) + dz * cos(q.a),
      across = dx * cos(q.a) - dz * sin(q.a)
    const hello = forward > 0 ? min(1, max(0, 1.534 - d * 0.067)) : 0
    pose.look = 0.179 * look + hello * min(0.32, max(-0.32, across * 0.184))
    if (q.turn) {
      pose.exchange = active >= 0.4 ? q.turn(time) : null
      pose.role = pose.exchange ? 'listen' : 'rest'
      if (pose.exchange) pose.look *= 0.13
    }
    q.away = forward < -0.1 && !seated
    if (pose.counter) pose.counter.quiet = 1 - hello
    show(q, d, t, 0, seated, !seated || !!pose.exchange, pose.base)
  }
  const x = eye.x,
    z = eye.z
  for (let track of walks.routes) {
    if (x < track.x0 - range || x > track.x1 + range || z < track.z0 - range || z > track.z1 + range)
      continue
    const shop = track.kind === 'shop'
    for (let q of track.crew) {
      if (active < 1 && ((q.id * 367) % 1000) * 0.001 > active) continue
      const pose = q.pose,
        t = time + q.shift
      const lag = walkDelay(q.actor, time)
      const pace = (time - (lag?.lag || 0)) * q.speed + q.pace
      travel(track, pace, q.side * sin(t * 0.674), q)
      const dx = x - q.x,
        dz = z - q.z
      if (abs(dx) > range || abs(dz) > range) continue
      const h = track.level ?? harbourFloor(q.x, q.z)
      const d = dx * dx + dz * dz + (eye.y - h - 1.426) ** 2
      if (d > range2) continue
      q.rate = (lag?.speed ?? 1) * q.speed
      q.look = 0.139 * sin(t * 0.891) + 0.165 * cos(t * 0.539)
      if (guest && d < 194) giveWay(q, p.x, p.z, time, guest, clear, h, p.vx ?? 0, p.vz ?? 0)
      pose.indoors = shop
      pose.look = q.look
      pose.grade = track.kind === 'bridge' && d < 596 ? gradient(q.x, q.z, q.a, sidewalk) : null
      show(q, d, t, q.rate, false, shop || q.id % 5 === 0, track.level ?? harbourFloor(q.x, q.z))
    }
  }
}
