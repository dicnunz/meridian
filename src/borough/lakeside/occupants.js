import { runningTime } from './intervals.js'
import { mod, smooth } from '../../land.js'
import { bell } from '../../bell/survey.js'
import { platforms, headway, schedule, tramAt, hourglass } from '../line.js'
import { clamp, delta } from '../axis.js'
import { railFloor, carPose, porch, carFromWorld, worldFromCar } from './carriage.js'
import { durationAt, levelAt, stairs } from './conductor.js'
import { commuters } from './passage.js'
import { chairs } from './saloon.js'
import { drivers } from './uniform.js'
const { abs, min, sign, PI, round, cos, sin, hypot, floor } = Math
const level = railFloor + 0.029
const ease = (x) => hourglass(clamp(x))
const mix = (a, b, q) => a + (b - a) * q
const identities = [
  [0, 6, 8, 3, 9],
  [2, 11, 13, 17, 22],
]
const constant = [4, 12, 15, 18, 20, 21, 23]
// The diagram of a repeating service has 7 cars + 8 waiting places
// in each direction through a vestibule. Keep all thirty identities.
// After a stop, each arrival rests on the island and boards the car
// behind. At the line seam the run index advances by another seven.
export const swap = 3.331
const repeat = 15
const sides = [-1, 1]
function rider(run, stopIndex, sign) {
  const h = mod(run - stopIndex, repeat)
  const side = sign < 0 ? 0 : 1
  return { key: 75243010 + side * repeat + h, face: identities[side][h % 5], type: 'return', h, side: sign }
}
function chairFor(id, j, side) {
  const left = ((id + j + Number(side < 0)) & 1) === 1
  return chairs[(side > 0 ? 9 : 0) + (left ? 10 : 0)]
}
// Sighted to the noses of the four steps. The first and last points
// define a cabin seat and a bench on the island. Positive z here is
// towards the front door. Reflect this drawing for the rear porch.
const timetable = new Map()
const token = (chair, alight, central) =>
  (Number(chair.side > 0) << 2) | (Number(alight) << 1) | Number(central)
function channel(chair, out, central) {
  const s = chair.side,
    x = chair.x,
    z = abs(chair.z),
    a = -90 * s
  const bench = central
    ? [
        [5.835, -2.754, 5.267, 0, 0],
        [7.32, -2.844, 7.081, 7, 0],
        [7.955, -2.844, 7.21, 65, 0],
        [8.32, -2.844, 7.21, 68, 0],
      ]
    : [
        [5.132, -2.891, 4.269, 57, 0],
        [5.35, -2.953, 4.318, 85, 0],
        [5.618, -3.092, 4.318, 90, 0.112],
        [6.211, -3.443, 4.318, 90, 1],
      ]
  const queue = central
    ? [
        [-5.75, -2.844, 7.21, 68, 0],
        [-5.379, -2.844, 7.196, 97, 0],
        [-4.844, -2.632, 6.988, 154, 0],
        [-3.99, -2.494, 6.037, 173, 0],
      ]
    : [
        [-5.51, -3.443, 4.318, 90, 1],
        [-4.95, -3.142, 4.318, 90, 0.369],
        [-4.635, -2.934, 4.321, 85, 0],
        [-4.124, -2.61, 4.564, 26, 0],
        [-3.312, -2.481, 5.418, 14, 0],
      ]
  const keys = out
    ? [
        [-2.917, x, z, a, 1],
        [-2.41, 0.532 * s, z, a, 0.449],
        [-1.971, 0.317 * s, z, a, 0],
        [-1.728, s * 0.149, z + 0.065, a * 0.59, 0],
        [-1.43, s * 0.04, 3.177, -4, 0],
        [-0.908, -0.021, 3.8, -11, 0],
        [-0.449, -0.163, 4.087, -54, 0],
        [0.027, -0.382, porch - 0.127, -87, 0],
        [0.977, -0.418, porch - 0.127, -90, 0],
        [1.352, -0.704, porch - 0.13, -90, 0],
        [1.761, -1.002, porch - 0.146, -90, 0],
        [2.141, -1.249, porch - 0.159, -93, 0],
        [2.444, -1.497, porch - 0.172, -113, 0],
        [2.89, -1.879, porch - 0.488, -137, 0],
        [3.48, -2.371, 3.42, -114, 0],
        [4.032, -2.708, 3.467, -37, 0],
        [4.627, -2.772, 3.899, 0, 0],
        ...bench,
      ]
    : [
        ...queue,
        [-2.859, -2.552, 5.738, 49, 0],
        [-2.13, -2.579, 5.852, 113, 0],
        [-0.391, -2.579, 5.852, 122, 0],
        [1.835, -2.579, 5.852, 129, 0],
        [2.716, -2.384, 5.39, 154, 0],
        [3.544, -1.832, 4.64, 132, 0],
        [3.926, -1.465, porch + 0.154, 97, 0],
        [4.19, -1.262, porch + 0.149, 91, 0],
        [4.559, -1.005, porch + 0.142, 90, 0],
        [4.944, -0.734, porch + 0.142, 90, 0],
        [5.371, -0.325, porch + 0.142, 103, 0],
        [5.882, -0.017, 4.118, 161, 0],
        [6.368, 0.027, 3.553, 182, 0],
        [6.829, 0.159 * s, 3.016, 180 + 23 * s, 0],
        [7.208, 0.306 * s, z, 180 + 67 * s, 0],
        [7.609, 0.401 * s, z, 180 + 90 * s, 0],
        [8.342, x, z, a, 1],
      ]
  // Time of the centre of support on alternate feet. Two planted
  // feet at each end and during the wait for the doors. Four short
  // strides put each sole on an individual tread.
  const supports = out
    ? [
        -2.719, -2.278, -1.853, -1.431, -0.906, -0.419, 0.112, 0.46, 0.885, 1.325, 1.727, 2.073, 2.351,
        2.69, 3.139, 3.562, 4.051, 4.577, 5.024, 5.499, 5.925, 6.348, 6.896, 7.349, 7.907,
      ]
    : [
        -5.327, -4.944, -4.624, -4.238, -3.762, -3.316, -2.837, -2.418, -1.951, 1.32, 1.893, 2.314, 2.752,
        3.184, 3.587, 3.964, 4.227, 4.53, 4.932, 5.371, 5.841, 6.37, 6.875, 7.27, 7.668, 8.148, 8.521,
      ]
  for (let i = 0; i < keys.length; i++) {
    const r = keys[i]
    r[3] *= PI / 180
    if (i) r[3] = keys[i - 1][3] + delta(r[3] - keys[i - 1][3])
  }
  function slope(i, k) {
    if (i <= 0 || i === keys.length - 1) return 0
    const u = keys[i - 1],
      v = keys[i],
      w = keys[i + 1]
    const a = (v[k] - u[k]) / (v[0] - u[0])
    const b = (w[k] - v[k]) / (w[0] - v[0])
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  function at(time) {
    let i = 0
    while (i < keys.length - 2 && keys[i + 1][0] < time) i++
    const v = keys[i],
      w = keys[i + 1]
    const h = w[0] - v[0],
      t = clamp((time - v[0]) / h),
      l = hourglass(t)
    const p = (k) => mix(v[k], w[k], l) + h * t * (1 - t) * ((1 - t) * slope(i, k) - t * slope(i + 1, k))
    const speed = (k) =>
      (6 * t * (1 - t) * (w[k] - v[k])) / h +
      (1 - t) * (1 - 3 * t) * slope(i, k) +
      t * (3 * t - 2) * slope(i + 1, k)
    return { x: p(1), z: p(2), a: p(3), sit: clamp(p(4)), speed: hypot(speed(1), speed(2)) }
  }
  const contacts = []
  const stepAt = (time, flip) => {
    const { x, z, a, sit } = at(time)
    const shift = 0.096 * flip
    const h = 0.42 * sit
    return { x: x + h * sin(a) + shift * cos(a), z: z + h * cos(a) - shift * sin(a), a: a + flip * 0.073 }
  }
  for (let i = 0; i < supports.length; i++) {
    const time = supports[i],
      flip = i % 2 ? 1 : -1
    const p = stepAt(time, flip)
    const j = i - (out ? 10 : 16)
    // Equal width treads at both doorways.
    if (j >= -1 && j <= 2)
      p.x = out ? [-0.704, -0.921, -1.099, -1.317][j + 1] : [-1.377, -1.159, -0.963, -0.739][j + 1]
    contacts.push(p)
  }
  function pair(time) {
    const n = supports.length
    let i = 0
    while (i < n && supports[i] < time) i++
    return sides.map((flip, b) => {
      const j = i % 2 === b ? i : i + 1
      const start = j === b ? supports[0] - 0.465 : supports[j - 2]
      const end = j >= n ? supports[n - 1] + 0.421 : supports[j]
      const a = contacts[j - 2] || stepAt(-100, flip)
      const z = contacts[j] || stepAt(100, flip)
      const k = clamp((time - start) / (end - start))
      const v = clamp((k - 0.232) / 0.536)
      const w = hourglass(v)
      const step = hypot(a.x - z.x, a.z - z.z)
      const rise = min(1, step / 0.39) * sin(PI * v)
      return {
        x: mix(a.x, z.x, w),
        z: mix(a.z, z.z, w),
        a: a.a + delta(z.a - a.a) * w,
        lift: rise,
        from: a,
        to: z,
        step: v,
        heel: 0.372 * sin(2 * PI * v) * min(1, step / 0.612),
      }
    })
  }
  return { at, pair, first: keys[0][0], last: keys.at(-1)[0] }
}
function boardingPath(chair, out, central) {
  const k = token(chair, out, central)
  if (!timetable.has(k)) timetable.set(k, channel(chair, out, central))
  return timetable.get(k)
}
export function sole(frame, stop, x, z) {
  if (x > -0.688 || (abs(z) < 3.5 && x > -1.45) || !stop) return level
  const p = worldFromCar(frame, x, 0, z)
  const h = levelAt(stop, [p.x - bell.x, p.z - bell.z])
  const outer = (h - p.y) / frame.matrix.elements[5]
  if (x < -1.54) return outer
  return stairs(x, outer) + 0.016 * ease((x + 0.929) / 0.2)
}
function tread(frame, stop, q, sign) {
  const { x, z } = q
  if (abs(z - porch) > 0.526 || x < -1.455 || x > -0.68) return sole(frame, stop, x, z * sign)
  if (x < -1.204) return 0.248
  if (x < -1.046) return 0.464
  if (x < -0.822) return 0.679
  return 0.891
}
export function tracePath(frame, stop, chair, out, age, sign) {
  const path = boardingPath(chair, out, !stop.index)
  const { x, z, a, sit, speed } = path.at(age)
  const yaw = sign < 0 ? PI - a : a
  const feet = path.pair(age)
  for (const foot of feet) {
    foot.z *= sign
    foot.a = sign < 0 ? PI - foot.a : foot.a
    const a = tread(frame, stop, foot.from, sign)
    const b = tread(frame, stop, foot.to, sign)
    foot.floor = mix(
      a,
      b,
      abs(a - b) < 0.09
        ? hourglass(foot.step)
        : a < b
          ? ease(foot.step / 0.742)
          : ease((foot.step - 0.258) / 0.742),
    )
  }
  if (sign < 0) feet.reverse()
  const platform = x < -1.545
  const base = sole(frame, stop, x, z * sign)
  const chairIndex = !platform && sit > 0.01 ? chair.index : -1
  return {
    x,
    z: z * sign,
    a: yaw,
    sit,
    chair: chairIndex,
    speed,
    feet,
    base,
    frame,
    platform,
    stop: stop.index,
    walk: age > path.first && age < path.last,
    out,
    age,
  }
}
const arrangements = [
  [[2, 13, 7, 15]],
  [[6, 14, 2, 11]],
  [[3, 12, 17]],
  [
    [1, 12, 6, 3],
    [8, 17, 15],
  ],
  [[4, 13, 7]],
  [[2, 11, 5, 17]],
  [[3, 14, 12, 8]],
]
function pastime(id, slot) {
  for (let [a, b, c, d] of arrangements[id]) {
    if (slot === a || slot === b) {
      const partner = chairs[slot === a ? b : a],
        seat = chairs[slot]
      return {
        task: 'chat',
        reply: slot === a ? -1 : 1,
        offset: Math.atan2((partner.z - seat.z) * seat.side, 2 * abs(seat.x)),
        pair: 75243200 + id * 20 + a,
      }
    }
    if (slot === c) return { task: 'read' }
    if (slot === d) return { task: 'fold' }
  }
  return { task: 'watch' }
}
function seated(frame, chair) {
  return {
    frame,
    x: chair.x,
    z: chair.z,
    a: chair.angle,
    sit: 1,
    speed: 0,
    base: level,
    chair: chair.index,
  }
}
export function carriageGuests(now, frame, event, take) {
  const { here: d, next, id } = event
  const leg = d.index
  const run = round((runningTime(now, id) - event.t) / headway)
  const age = durationAt(event)
  const fixed = commuters(id)
  for (let i = 0; i < fixed.length; i++) {
    const slot = fixed[i]
    const f = constant[(5 * i + 3 * id) % 7]
    take({
      key: 75243200 + id * 20 + slot,
      face: f,
      type: 'stay',
      origin: slot,
      car: id,
      ...pastime(id, slot),
      ...seated(frame, chairs[slot]),
    })
  }
  for (let sign of sides) {
    const leaving = age < swap || event.eta <= 3
    // Boarded on the previous run round the seam.
    const row = leaving ? (event.eta <= 3 ? leg : leg - 1) : leg
    const seat = chairFor(id, row, sign)
    const who = rider(run, row, sign)
    let p
    if (event.eta <= 3) p = tracePath(frame, next, seat, true, -event.eta, sign)
    else if (age < 8.48) p = tracePath(frame, d, seat, leaving, age, sign)
    else p = seated(frame, seat)
    take({ ...who, ...p, car: id })
  }
  take({
    frame,
    key: 75243601 + id,
    face: drivers[id],
    type: 'motorman',
    x: 0.032,
    z: 5.411,
    a: 0,
    base: level,
    sit: 0,
    speed: 0,
    car: id,
    chair: -1,
  })
}

const docks = new Map()
function berth(i) {
  let f = docks.get(i)
  if (!f) {
    f = carPose(tramAt(schedule.legs[i].start + 0.1))
    docks.set(i, f)
  }
  return f
}
export function platformGuests(now, stop, take) {
  const j = stop.index
  const s = now - schedule.legs[j].start
  const n = floor((s - swap) / headway) + 1
  const age = s - n * headway // relative to the first departure still ahead
  const out = age < -headway * 0.5
  const previous = n - 1
  const car = mod(out ? previous : n, 7)
  const frame = berth(j)
  for (let side of sides) {
    const chair = chairFor(car, out ? j - 1 : j, side)
    const p = tracePath(frame, stop, chair, out, out ? headway + age : age, side)
    take({ ...rider(n, j, side), ...p, car })
  }
}
// A traveller set waiting at the rear door will still be there when
// that car is seen from the front. No state accrues while off screen.
export function peopleNearby(now, x, z, near, range, take) {
  if (near) carriageGuests(now, near.pose, near.e, take)
  for (let d of platforms) {
    const dx = d.p[0] + bell.x - x,
      dz = d.p[1] + bell.z - z
    if (abs(dx) <= range && abs(dz) <= range) platformGuests(now, d, take)
  }
}

export function makeRoom(d, p, eye) {
  if (!d.walk || d.sit > 0.17) return
  const q = p.streetcar
  if ((q && q.view !== 0) || (p.mode !== 'walk' && !q)) return
  const m = carFromWorld(d.frame, eye.x, eye.y, eye.z)
  const x = d.x - m.x,
    z = d.z - m.z
  if (abs(m.y - d.base - 1.43) > 1.13 || abs(x) > 0.93 || abs(z) > 0.99) return
  const early = 1 - smooth(0.39, 0.937, hypot(x, z))
  const h = abs(d.z)
  const onLanding = 1 - smooth(1.29, 1.916, -d.x)
  // A visitor waiting at the entrance has the right of way. Keep
  // moving down one side of the steps, with both feet on the tread.
  const aside = (d.out ? -1 : 1) * sign(d.z)
  const end = smooth(3.24, 3.683, h)
  const along = early * aside * end * (0.124 + 0.213 * (1 - onLanding))
  const across = (-0.213 + 0.342 * smooth(0.021, 0.368, x)) * early * end * smooth(-0.926, -0.272, d.x)
  d.z += along
  d.x += across
  for (let foot of d.feet) {
    foot.z += along
    foot.x += across
  }
}
