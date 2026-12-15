import { smooth, clamp, mix } from '../../land.js'
import { housePlan, landing, stopOutside, lobbyStop, suitePoint, loungePoint, rooms } from './census.js'
import { suiteFloor, suiteWalk } from './plan.js'

const { abs, min, max, sin, cos, atan2, PI } = Math
const { lift: Z } = housePlan
const zero = {
  hiker: null,
  walkRig: null,
  bob: 0,
  zoom: 1,
  stepOffset: 0,
  stepSpeed: 0,
  landing: false,
  roll: 0,
  v: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  wet: false,
  belt: 0,
  mode: 'walk',
}
const turn = (a, b) => atan2(sin(b - a), cos(b - a))
function parkingSpot(r) {
  const { x, y, z } = stopOutside(r)
  return { x, y, z, yaw: -r.yaw, pitch: -0.036 }
}
export function outside(p) {
  if (
    p.mode !== 'walk' ||
    p.deck ||
    p.lift ||
    p.cafeSeat ||
    p.wet ||
    p.tram ||
    p.pod ||
    p.plane ||
    p.derby ||
    p.match ||
    p.climb ||
    p.streetcar ||
    p.yard ||
    p.scope
  )
    return null
  for (const r of rooms) {
    if (abs(p.x - r.porch.x) > 4.51 || abs(p.z - r.porch.z) > 4.51 || abs(p.y - r.bottom - 1.72) > 1.181)
      continue
    const [u, v] = loungePoint(r, p.x, p.z)
    if (abs(u) > 1.528 || v > r.gate + 0.092 || v < r.gate - 3.894) continue
    if (cos(p.yaw + r.yaw) > -0.17) continue
    return r
  }
  return null
}
export function atExit(r, x, y, z) {
  return abs(x) < 1.161 && y < 2.798 && z < -8.627
}
// Trapezoidal velocity with curved transitions avoids the camera
// lurch on departure while keeping the ride brief even in Cedar Hill.
function phase(t, d, k) {
  const v = 1 / (d - k)
  const arc = (x) => v * 0.5 * (x - (sin((x * PI) / k) * k) / PI)
  if (t <= 0) return 0
  if (t >= d) return 1
  if (t < k) return arc(t)
  return t > d - k ? 1 - arc(d - t) : v * (t - k * 0.5)
}
export function platform(r, t) {
  const h = phase(t - r.rise, r.cruise, r.cruise * 0.247)
  return mix(r.bottom, r.top, h)
}
export function stateFor(r, k) {
  const t = !k ? r.span : k.up ? k.age : r.span - k.age
  const height = platform(r, t)
  const lobby = smooth(0.024, 0.847, t) - smooth(1.847, 2.697, t)
  const back = smooth(r.walk - 2.088, r.walk - 1.211, t) - smooth(r.walk + 0.086, r.rise - 0.071, t)
  const front = smooth(r.dock + 0.081, r.dock + 0.938, t) - smooth(r.span - 0.87, r.span - 0.017, t)
  return { lobby, back, front, height, t }
}

export function boardHouse(p, r) {
  if (p.lift || p.cafeSeat || (!p.deck && outside(p) !== r)) return
  const up = !p.deck
  const [u, v] = loungePoint(r, p.x, p.z)
  if (!up && !atExit(r, u, p.y - r.top, v)) return
  const yaw = (up ? PI : 0) - r.yaw
  Object.assign(p, zero, {
    deck: r,
    lift: {
      up,
      age: 0,
      house: true,
      from: { u, v, y: p.y, yaw: p.yaw, pitch: p.pitch },
      turn: turn(p.yaw, yaw),
    },
  })
  return (up ? r.name + ' · Level ' + r.floor : 'Courtyard') + ' · X to skip'
}

// Entering the courtyard starts the room worker. A rapid second X, or a
// saved position immediately after launch, can arrive before the worker.
// Wait behind closed lift doors in either case. The exit stays usable.
let ready = () => true
export function roomService(check) {
  ready = check
}
function finishRide(p, up) {
  const r = p.deck
  Object.assign(p, zero, up ? p.lift.to || landing(r) : parkingSpot(r), {
    deck: up ? r : null,
    lift: null,
    landing: !up,
  })
  p.heading = p.yaw
}
export function leaveHouse(p) {
  const k = p.lift
  if (k.waiting) {
    finishRide(p, false)
    return 'Back in the courtyard'
  }
  if (k.up && !ready()) {
    k.age = p.deck.dock
    k.waiting = 0.001
    k.skip = true
    cabinMotion(p, 0)
    return 'Preparing ' + p.deck.name
  }
  finishRide(p, k.up)
}
export function cabinMotion(p, dt) {
  const k = p.lift,
    r = p.deck
  k.age += dt
  if (k.up && k.age >= r.dock) {
    if (!ready()) {
      k.age = r.dock
      k.waiting = (k.waiting || 0.001) + dt
      if (k.waiting > 18) {
        finishRide(p, false)
        return
      }
    } else {
      k.waiting = 0
      if (k.skip) k.age = r.span
    }
  }
  const age = k.age
  if (age >= r.span) {
    finishRide(p, k.up)
    return
  }
  const { up, from } = k
  const t = up ? age : r.span - age
  const height = platform(r, t)
  // A smooth half step to align with the doors, then a straight walk
  // through a vaulted arcade. The top and bottom have independent gates.
  const walk = phase(t - 0.392, r.walk - 0.392, 0.788)
  const out = smooth(r.dock + 0.616, r.span - 0.246, t)
  const threshold = r.gate - lobbyStop(r)
  const approach = smooth(0.0, 0.883, age)
  const z = mix(mix(threshold, Z, walk), -9.897, out)
  const d = up ? threshold : -9.897
  const currentY = height + 1.72 - 0.065 * (1 - smooth(0.594, 1.439, t))
  const pt = suitePoint(r, mix(from.u, 0, approach), z + (from.v - d) * (1 - approach))
  const old = p.y
  p.x = pt.x
  p.z = pt.z
  p.y = currentY + (from.y - (up ? r.bottom + 1.655 : r.top + 1.72)) * (1 - approach)
  p.v = abs(p.y - old) / max(0.001, dt)
  p.bob = 0.019 * (sin(walk * PI) * sin((z - threshold) * 4.428) + sin(out * PI) * sin(out * 16.127))
  if (age < 0.987) {
    p.yaw = from.yaw + k.turn * approach
    p.pitch = mix(from.pitch, 0.067, approach)
  }
  // Retain free look during the trip and gently face the opening.
  const arrive = up ? r.dock - 0.788 : r.span - r.rise - 0.629
  if (age >= arrive) {
    k.aim ??= { yaw: p.yaw, angle: turn(p.yaw, (up ? PI : 0) - r.yaw), pitch: p.pitch }
    const a = smooth(arrive, arrive + 1.621, age)
    if (age <= arrive + 1.733) {
      p.yaw = k.aim.yaw + k.aim.angle * a
      p.pitch = mix(k.aim.pitch, up ? -0.046 : -0.036, a)
    }
  }
}

export function recallHouse(p, id, height) {
  const r = rooms.find((a) => a.id === id)
  if (!r) return false
  const y = r.top + 1.72 + (height || 0)
  if (suiteWalk(r, p.x, p.z, y)) p.y = suiteFloor(r, p.x, p.z, y) + 1.72
  else Object.assign(p, landing(r))
  Object.assign(p, zero, { deck: r, lift: null })
  p.heading = p.yaw
  if (!ready()) {
    const { x, y, z, yaw, pitch } = p
    p.lift = {
      house: true,
      up: true,
      to: { x, y, z, yaw, pitch },
      age: r.dock,
      from: { u: 0, v: r.gate - lobbyStop(r), y: r.bottom + 1.655 },
      skip: true,
    }
    Object.assign(p, suitePoint(r, 0, Z, PI, 0.067))
    cabinMotion(p, 0)
  }
  return true
}
export function suiteBookmark(p) {
  if (!p.deck?.suite) return {}
  if (p.lift) return p.lift.up ? p.lift.to || landing(p.deck) : { ...parkingSpot(p.deck), deck: undefined }
  const { x, y, z } = p.cafeSeat?.from || p
  return { loft: suiteFloor(p.deck, x, z, y) - p.deck.top }
}
