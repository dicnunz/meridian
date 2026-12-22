// The car in the street and the instrument panel share the pilot's
// eye datum. Only the head and the hinge move while getting in or out.
// Duration, seat height, jamb width and aperture all vary by vehicle.
import { Euler, Quaternion, Vector3, Object3D } from 'three'
import { floor, wrap, clamp } from '../land.js'
import { axleStation, halfTrack, halfWidth } from './platform.js'
import { doors } from './openings.js'
import { windowLine } from './cabin/glasshouse.js'
import { spec } from './cabin/trim.js'
const { sin, cos, min, max, abs, atan, atan2, PI, hypot, sqrt } = Math
const blend = (a, b, t) => a + (b - a) * t
function ease(a, b, t) {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const delta = (x) => atan2(sin(x), cos(x))
function surface(car, id) {
  const { x, y, z, c, s, patch } = car
  if (patch) {
    return { h: y, pitch: atan(patch.x * s - patch.z * c), bank: atan(patch.x * c + patch.z * s) }
  }
  const t = halfTrack(id),
    w = axleStation(id)
  const sample = (u, v) => floor(wrap(x + u * c + v * s), z + u * s - v * c)
  const fl = sample(-t, w),
    fr = sample(t, w),
    rl = sample(-t, -w),
    rr = sample(t, -w)
  return {
    h: (fl + fr + rl + rr) * 0.25,
    pitch: atan((fl + fr - rl - rr) / (4 * w)),
    bank: atan((fr + rr - fl - rl) / (4 * t)),
  }
}
const scratch = new Vector3(),
  eyeVector = new Vector3()
const euler = new Euler(0, 0, 0, 'YXZ')
const lastRig = new WeakMap()
export function noteRig(p, rig) {
  lastRig.set(p, rig)
}
function toLocal(d, spot) {
  const c = d.car
  const v = scratch
    .set(wrap(spot.x - c.x), spot.y + (spot.bob || 0) - d.h, spot.z - c.z)
    .applyQuaternion(d.inv)
  return [v.x, v.y, v.z]
}
function openTime(u, d) {
  const peak = d.cap,
    late = d.late
  // Walking back from the front wing, pass the mirror before pulling
  // the handle. This matters most on the taller cab of the pickup.
  const a = ease(0.026 + late * 0.129, 0.346 + late * 0.054, u),
    tap = ease(0.319 + late * 0.054, 0.414 + late * 0.027, u)
  const b = 1 - ease(0.702, 0.958, u)
  const catchUp = Math.sin(PI * ease(0.956, 0.999, u))
  return peak * (a - 0.017 * tap) * b + 0.011 * catchUp
}
const seats = []
function eyeFor(id) {
  return (seats[id] ??= windowLine(spec(id)).eye)
}
export function startStep(p, old, car, door) {
  if (!car || !door || car.rolling || (p.driveCam !== 0 && p.driveCam !== 3)) return
  const board = p.mode === 'drive',
    walk = board ? old : p,
    drive = board ? p : old
  const id = (car.colour >> 4) & 7
  const { h, pitch, bank } = surface(car, id)
  const hand = door.u < 0 ? -1 : 1
  const angle = car.heading
  const frame = new Quaternion().setFromEuler(euler.set(pitch, -angle, bank, 'YXZ'))
  const hinge = doors[id]
  const chase = drive.driveCam === 3
  const wait = hand > 0 ? 0.239 : 0
  const d = {
    car,
    id,
    hand,
    h,
    pitch,
    bank,
    frame,
    inv: frame.clone().invert(),
    board,
    start: p.now,
    length: (board ? 1.573 : 1.503) + wait - (chase ? 0.113 : 0),
    chase,
    rig: lastRig.get(p),
    cap: door.swing,
    gate: { x: -hand * hinge.side, z: hinge.hinge, c: 1, s: 0 },
    shift: new Vector3(),
    footYaw: delta(walk.yaw - angle),
    footPitch: walk.pitch,
    footRoll: walk.roll || 0,
    driveYaw: delta(drive.yaw - angle),
    drivePitch: drive.pitch,
    driveRoll: drive.roll || 0,
    eye: eyeFor(id),
  }
  d.foot = toLocal(d, walk)
  d.late = ease(0.175, 1.77, -d.foot[2])
  const w = halfWidth(id)
  d.edge = max(w + 0.387, min(abs(door.u), w + 1.071))
  d.back = max(-door.v, 0.39)
  if (chase && !board && (!d.rig || hypot(wrap(d.rig.x - car.x), d.rig.z - car.z) > 17)) {
    d.rig = {
      x: car.x - 6.9 * car.s,
      z: car.z + 6.9 * car.c,
      y: h + 2.51,
      yaw: angle,
      pitch: -0.184,
      roll: 0,
    }
  }
  if (!chase) pace(d, p)
  p.carStep = d
  advanceStep(p, p.now)
  return d
}
export function advanceStep(p, now) {
  const d = p.carStep
  if (!d) return null
  const t = (now - d.start) / d.length
  if (
    t < -0.001 ||
    t >= 1 ||
    d.chase !== (p.driveCam === 3) ||
    p.mode !== (d.board ? 'drive' : 'walk') ||
    (d.board && p.borrow !== d.car) ||
    d.car.rolling
  ) {
    p.carStep = null
    return null
  }
  d.elapsed = clamp(t)
  d.u = progress(d.arc, d.board ? d.elapsed : 1 - d.elapsed)
  d.angle = openTime(d.u, d)
  d.gate.c = cos(d.angle)
  d.gate.s = -d.hand * sin(d.angle)
  d.outside = d.chase || d.u < 0.64
  d.gate.near = d.chase ? 0 : ease(0.436, 0.641, d.u)
  const delay = d.hand > 0 ? 0.046 : 0
  d.firstGrip = ease(0.648 + delay, 0.912 + delay, d.u)
  d.closeGrip = ease(0.733 + delay, 0.992, d.u)
  return d
}
// Keep the driver's head behind the moving edge before ducking under
// the rail. Use local coordinates so this works on a side slope and
// when crossing the meridian at either end of the circumference.
export function stepView(d, p, eye, camera) {
  const { u, frame, hand: s, foot, car, gate, back } = d
  const [seat, high, ahead] = d.eye
  const w = halfWidth(d.id)
  let x = foot[0],
    y = foot[1],
    z = foot[2]
  let yaw = d.footYaw,
    pitch = d.footPitch,
    roll = d.footRoll
  // Take half a step towards the rear corner of the opening.
  const aim = ease(0, 0.298, u),
    duck = ease(0.217, 0.581, u)
  const slide = ease(0.329, 0.694, u)
  const lean = -s * 1.137
  yaw += delta(lean - yaw) * aim
  yaw = delta(yaw)
  pitch = blend(pitch, -0.397, aim)
  roll = blend(roll, -s * 0.044, aim)
  x = blend(x, s * d.edge, aim)
  y = blend(y, 1.624, aim)
  z = blend(z, back + 0.145, aim)
  if (!d.chase) {
    const far = s > 0
    const settle = ease(far ? 0.593 : 0.516, 0.842, u)
    const reach = ease(0.417, 0.716, u)
    x = blend(x, s * (w - 0.491), slide)
    x = blend(x, -seat, settle)
    y = blend(y, high - (far ? 0.104 : 0.157), duck)
    y = blend(y, high, ease(0.578, 0.843, u))
    // One small compression as the seat takes the driver's weight.
    y -= 0.048 * sin(PI * ease(0.631, 0.824, u))
    const panel = doors[d.id]
    const width = (panel.hinge - panel.end) * sin(d.cap) + (panel.side - 0.727) * (1 - cos(d.cap))
    const along = ease(0.713 + 0.946 * width, 0.697 + 0.126 * width, abs(x))
    const stepBack = max(back + 0.145, -panel.end + 0.256)
    z = blend(z, stepBack, ease(0.125, 0.31, u))
    z = blend(z, -ahead - 0.166, along * ease(0.29, 0.389, u))
    z = blend(z, -ahead, ease(0.567, 0.844, u))
    yaw = blend(yaw, -s * 0.226, ease(0.308, 0.636, u))
    yaw = blend(yaw, d.driveYaw, ease(0.575, 0.847, u))
    pitch = blend(pitch, -0.437, duck)
    pitch = blend(pitch, d.drivePitch, ease(0.628, 0.953, u))
    roll = blend(roll, s * 0.087, reach)
    roll = blend(roll, d.driveRoll * 0.19, ease(0.6, 0.846, u))
  } else {
    const rig = d.rig
    if (!rig) return
    const dest = toLocal(d, rig)
    const swivel = ease(0.263, 0.977, u),
      arc = sin(PI * swivel)
    x = blend(x, dest[0], swivel) + arc * s * 1.513
    z = blend(z, dest[2], swivel)
    y = blend(y, dest[1], swivel) + arc * 0.386
    yaw = blend(yaw, delta(rig.yaw - car.heading), swivel)
    pitch = blend(pitch, rig.pitch, swivel)
    roll = blend(roll, rig.roll || 0, swivel)
  }

  const free = d.chase ? ease(0.614, 0.975, u) : 0
  const tilt = d.pitch * (1 - free)
  const cross = blend(0, d.bank, ease(0.317, 0.565, u)) * (1 - free)
  const head = eyeVector.set(x, y, z).applyQuaternion(frame)
  d.shift.set(-seat, high, -ahead).applyQuaternion(frame).sub(head)
  eye.set(p.x + wrap(car.x - p.x) + head.x, d.h + head.y, car.z + head.z)
  camera.rotation.set(tilt * ease(0.27, 0.533, u), -car.heading, cross, 'YXZ')
  camera.quaternion.multiply(swing.setFromEuler(euler.set(pitch, -yaw, roll, 'YXZ')))
}
const swing = new Quaternion()
// Parametrise by camera travel. A tight door used to squeeze most of
// the head movement into two frames as the pillar went by. Include
// the glance and latch so neither is starved of time at the endpoints.
const rigging = new Object3D(),
  sampleEye = new Vector3(),
  lastEye = new Vector3(),
  lastLook = new Quaternion()
function pace(d, p) {
  const count = 84,
    arc = (d.arc = new Float32Array(count + 1))
  let a = 0
  for (let i = 0; i <= count; i++) {
    d.u = i / count
    stepView(d, p, sampleEye, rigging)
    const current = openTime(d.u, d)
    if (i) {
      const v = sampleEye.distanceTo(lastEye)
      const spin = rigging.quaternion.angleTo(lastLook)
      // Give both hands time to reach the rim, even with the eye
      // almost stationary above the seat. The right hand gets ahead
      // while the left closes the door (reversed across the console).
      const reach = 1.19 + 2.517 * ease(0.601, 0.73, d.u)
      arc[i] = arc[i - 1] + max(reach / count, v, 0.591 * spin, 0.412 * abs(current - a))
    }
    a = current
    lastLook.copy(rigging.quaternion)
    lastEye.copy(sampleEye)
  }
  const total = arc[count]
  for (let i = 0; i < count; i++) arc[i] /= total
  arc[count] = 1
  d.length = clamp(total / 2.58, d.length, d.length + 1.239)
}
function progress(arc, t) {
  if (!arc) return t
  const end = arc.length - 1
  const ramp = 0.068
  const m = min(t, 1 - t),
    s = (m < ramp ? (0.5 * m * m) / ramp : m - 0.5 * ramp) / (1 - ramp)
  const f = t > 0.5 ? 1 - s : s
  let lo = 0,
    hi = end
  while (hi - lo > 1) {
    const k = (hi + lo) >> 1
    if (arc[k] > f) hi = k
    else lo = k
  }
  return (lo + (f - arc[lo]) / (arc[hi] - arc[lo])) / end
}
