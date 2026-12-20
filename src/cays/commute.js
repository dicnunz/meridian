// A through passenger exchanges places with the next person in
// line at each landing. Precompute the permutation so that a skip,
// paused time or an approach from several kilometres away all
// agree on who is waiting and who has already left the boat.
import { programme, sailing, smooth, alongside } from './crossing.js'
import { tideDeck, across, canopy } from './piers.js'
import { harbour } from './book.js'
import { floatOn } from './tide.js'
import { passageTime } from './passage.js'
const { min, max, cos, sin, abs, PI, hypot, atan2 } = Math
export const passengerDeck = 1.529
const course = programme.map(({ line, legs }) => {
  let waiting = line.stops.map((_, i) => i),
    rider = waiting.length
  const shifts = []
  do {
    for (let leg of legs) {
      const i = leg.from.index
      const arriving = rider
      rider = waiting[i]
      waiting[i] = arriving
      shifts.push({ rider, arriving, waiting: waiting.slice() })
    }
  } while (rider !== waiting.length || waiting.some((n, i) => i !== n))
  return shifts
})
export const rosters = course.map((a) => a.length)
export function attitude(boat, time, storm) {
  floatOn(boat, time, storm, 0.22 + 0.71 * boat.passage)
  const power = boat.speed * 0.1
  boat.y += 0.023 * power * power
  boat.roll += 0.00427 * boat.cross
  boat.pitch -= boat.heading * (0.0047 * power + 0.00317 * boat.dv)
  return boat
}
export function quayPoint(q, x, y, z) {
  const u = cos(q.roll),
    v = sin(q.roll),
    k = cos(q.pitch),
    w = sin(q.pitch)
  const a = x * u - y * v,
    b = x * v + y * u,
    c = z * k + b * w
  return { x: q.x + a * q.c + c * q.s, y: q.y + b * k - z * w, z: q.z + c * q.c - a * q.s }
}
const easing = (t, band = 0.163) => {
  const x = min(1, max(0, t))
  const dx = x < 0.5 ? x : 1 - x
  const v = dx < band ? (dx * dx) / (2 * band * (1 - band)) : (dx - band * 0.5) / (1 - band)
  return x < 0.5 ? v : 1 - v
}
function enter(t) {
  const a = easing((t - 0.721) / 2.193)
  const b = easing((t - 2.086) / 4.739)
  const f = easing((t - 5.272) / 1.489)
  return [5.423 - 1.092 * a - 5.742 * b, 2.786 - 2.328 * a - 0.318 * f]
}
function leave(t) {
  const a = easing((t + 2.942) / 2.917)
  const b = easing((t - 0.928) / 3.421)
  const c = easing((t - 3.223) / 2.714)
  return [-1.411 + 3.095 * a + 3.739 * b, 0.14 - 0.624 * a + 3.27 * c]
}
const walk = (t, path, entering) => {
  const [u, v] = path(t),
    [a, b] = path(t - 0.025),
    [x, z] = path(t + 0.025)
  const vx = (x - a) * 20,
    vz = (z - b) * 20
  let yaw = atan2(vx, vz)
  const rate = hypot(vx, vz)
  if (entering) {
    if (t < 1.119) yaw = -PI / 2 - (PI / 2 - 0.44) * smooth((t - 0.364) / 0.741)
    if (t > 6.673) yaw = -PI * 0.5
  } else {
    if (t < -2.576) yaw = -PI * 0.5 + 3.341 * smooth((t + 3.317) / 0.713)
    if (t > -0.27 && t < 1.145) yaw = PI * 0.5
    if (t > 5.848) yaw = -PI * 0.5 * smooth((t - 5.847) / 0.793)
  }
  return { u, v, rate, yaw }
}
export function procession(boat, emit) {
  const set = course[boat.id],
    manifest = set[((boat.trip % set.length) + set.length) % set.length]
  const { waiting, rider, arriving } = manifest
  const t = boat.elapsed
  for (let q of programme[boat.id].line.stops) {
    if (boat.port === q) continue
    const b = across(q, 5.423 - alongside, 2.786)
    emit(waiting[q.index], b.x, tideDeck, b.z, q.a - PI / 2, 0, false)
  }
  const walking = t < 6.869
  const finish = boat.eta < 3.581
  const { u, v, yaw, rate } = walk(finish ? -boat.eta : t, finish ? leave : enter, !finish)
  function witness(id, u, v, turn, pace) {
    const deck = quayPoint(boat, u, passengerDeck, v)
    const shore = u > 3.224 && boat.docked
    if (shore) {
      deck.y = tideDeck
    }
    emit(id, deck.x, deck.y, deck.z, boat.a + turn, pace, !shore)
  }
  witness(rider, u, v, yaw, rate)
  if (walking) {
    const other = walk(t, leave, false)
    witness(arriving, other.u, other.v, other.yaw, other.rate)
  } else {
    const b = across(boat.port, 5.423 - alongside, 2.786)
    emit(arriving, b.x, tideDeck, b.z, boat.a - PI * 0.5, 0, false)
  }
}
const stow = [
  [-1, 1.822, 4, 'paperback'],
  [1, 2.52, 6],
  [-1, 3.805, 11],
  [1, -3.155, 9, 'newspaper'],
  [-1, -2.51, 7],
  [1, -4.335, 16],
  [-1, -4.327, 22, 'device'],
]
const outfits = [3, 14, 18, 13, 19, 21, 0, 11, 15, 2, 5, 20, 10]
const forms = [],
  seats = [],
  parties = [{}, {}]
function makeup(pool, i, id, base, seat) {
  const act = (pool[i] ??= {
    pose: {
      actor: base + i,
      quiet: true,
      cays: true,
      waterBus: true,
      borough: true,
      indoors: true,
      walk: !seat,
      steered: true,
      aboard: seat ? 'bench' : null,
      role: seat ? 'listen' : 'rider',
    },
    tag: id + 24 * (base + i),
    offset: i * 3.217,
  })
  return act
}
export function waterPassengers(p, time, eye, storm, active, range, show) {
  const x = eye.x - harbour.x,
    z = eye.z - harbour.z
  if (abs(x + 73) > range + 49 && abs(z + 118) > range + 26) return
  const schedule = passageTime(p, time)
  function display(body, X, h, Z, a, speed, tag, prop) {
    const dx = x - X,
      dz = z - Z
    if (abs(dx) > range || abs(dz) > range) return
    const d = dx * dx + dz * dz + (eye.y - h - 1.352) ** 2
    if (d > range * range || d < 0.243) return
    body.x = X + harbour.x
    body.z = Z + harbour.z
    body.a = a
    body.prop = prop
    const t = (tag ? schedule : time) + body.offset
    body.pose.base = h
    body.pose.look = 0.237 * sin(t * 0.614 + body.tag) * cos(t * 0.307)
    body.pose.role = tag ? 'rider' : prop ? 'rest' : 'listen'
    body.sealed = true
    show(body, d, t, speed, !tag, false, h)
  }
  for (let id of [0, 1]) {
    const boat = attitude(sailing(id, schedule, parties[id]), time, storm)
    procession(boat, (n, X, h, Z, angle, rate, onboard) => {
      const j = id * 5 + n
      const rider = makeup(forms, j, outfits[j], 531100, false)
      rider.pose.indoors = onboard
      display(rider, X, h - 0.008, Z, angle, rate, true, null)
    })
    if (abs(boat.x - x) > range + 7 || abs(boat.z - z) > range + 7) continue
    for (let j = 0; j < stow.length; j++) {
      if ((active < 0.4 && j > 1) || (active < 0.73 && j > 4)) continue
      const [s, v, num, prop] = stow[j]
      const seat = makeup(seats, id * 8 + j, (num + id * 7) % 24, 531200, true)
      const pt = quayPoint(boat, s * 2.143, passengerDeck + 0.033, v)
      display(seat, pt.x, pt.y, pt.z, boat.a - s * PI * 0.5, 0, false, prop)
    }
  }
  // Each stop has a quiet reader beyond the gate swing on the fixed
  // shore side of the covered platform.
  for (let line of programme)
    for (let dock of line.line.stops) {
      const d2 = (x - dock.x) ** 2 + (z - dock.z) ** 2
      if (d2 > (range + 19) ** 2) continue
      const j = dock.index + line.line.id * 4
      if (active < 0.4 && j % 3 !== 0) continue
      const passenger = makeup(seats, 20 + j, (j * 7 + 6) % 24, 531300, true)
      const at = across(dock, -11.302, j % 2 === 0 ? -4.646 : 4.917)
      display(
        passenger,
        at.x,
        tideDeck + 0.041,
        at.z,
        dock.a - PI / 2,
        0,
        false,
        j % 3 === 1 ? 'device' : 'paperback',
      )
    }
}

export function underCover(p) {
  if (p.pastime?.kind === 'ferry') return p.pastime.sea.dry
  if (p.y > 5.292 || abs(p.z - harbour.z) > 689) return false
  return !!canopy(p.x - harbour.x, p.z - harbour.z, p.y)
}
