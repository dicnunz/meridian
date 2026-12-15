import { Matrix4, Vector4, Euler } from 'three'
import { bell } from '../../bell/survey.js'
import { crown } from '../embedded.js'
import { step, dist, lerp, sub, unit, clamp, cross } from '../axis.js'
import { atRail, hourglass, circuit, tramAt, schedule } from '../line.js'
const { max, min, sqrt, sin, cos, atan2, hypot, acos, PI, round } = Math

// Wheelbase, body and roof dimensions for the Hollis 150 series.
// +Z is forward. +X is to the motorman's left. Above a tangent the
// datum is the rail crown, so every moving part can be tested in place.
export const radius = 0.31
export const truck = 3.213
export const spindle = 0.813
export const halfTrack = 0.731
export const railFloor = 0.881
export const flank = 1.254
export const openDoor = 1.151
export const porch = 4.296
export const pocket = 0.619
export const leading = 5.568
export const endWall = 6.411
export const pickup = -1.423
export const insulator = 3.633
export const lever = 0.931
export const runner = 0.078
export const strapLevel = 2.934
export const barWidth = 0.424
export const firstStep = 0.246
export const glassRail = 1.633
export const headRail = 2.822
export const endPane = 0.665
export const part = Object.freeze({
  shell: 0,
  truck: 1, // 1–2
  wheels: 3, // 3–6
  elbow: 7, // 7–10
  bow: 11,
  door: 12, // 12–13
  tread: 14,
  wiper: 15,
  power: 16,
  handle: 17,
  strap: 18, // 18–19
  lever: 20,
  catcher: 21,
})
export const pieces = 22
export const bearing = (v) => atan2(v[0], v[1])
const angled = (v, h) => atan2(h, v)
// The curve cannot be represented by banking a rigid box on a tangent.
// Each axle sees both rail tops, each bogie follows a chord between its
// two axles. The two bolsters then set the carbody yaw and inclination.
export function rotatingAxle(s) {
  const { p, v } = atRail(s)
  const a = crown(step(p, v, 0, -halfTrack))
  const b = crown(step(p, v, 0, halfTrack))
  const roll = atan2(a - b, 2 * halfTrack)
  return { p, v, s, y: (a + b) * 0.5, roll }
}
function linked(a, b) {
  const span = dist(a.p, b.p)
  return {
    p: lerp(a.p, b.p, 0.5),
    v: unit(sub(b.p, a.p)),
    y: (a.y + b.y) * 0.5,
    roll: (a.roll + b.roll) * 0.5,
    pitch: angled(span, a.y - b.y),
    span,
  }
}
function bogie(s) {
  const a = rotatingAxle(s - spindle),
    b = rotatingAxle(s + spindle)
  return { ...linked(a, b), wheels: [a, b] }
}
export function controlForce(event) {
  if (event.managed) return event.braking
  // Integrate acceleration over the response time of the brake valve.
  // This also eases the hand, straps and gauges across discrete notches.
  const dt = 0.294
  return (tramAt(event.t - dt).velocity - tramAt(event.t + dt).velocity) / (dt * 2)
}
export function ridingFrame(event) {
  const { s, id, velocity } = event
  const braking = controlForce(event)
  const back = bogie(s - truck),
    fore = bogie(s + truck)
  const pose = linked(back, fore)
  const speed = velocity / 13.78
  const curvature = cross(back.v, fore.v) / (2 * truck)
  const bend = curvature * velocity * velocity
  const a = 2 * PI * (s / circuit)
  // The running joints excite the springs. A very small slow roll
  // under lateral load also drives the hanging hand straps.
  const bounce = (sin(179 * a + id * 0.42) + 0.53 * sin(227 * a) + 0.297 * sin(441 * a)) * 0.00469 * speed
  const load = speed * (0.611 * sin(113 * a + id * 5) + 0.318 * cos(a * 49) + 0.211 * sin(242 * a))
  const lean = load * 0.0031 - bend * 0.00545
  pose.y += bounce
  pose.pitch += braking * 0.00127 * min(1, speed * 4) + speed * 0.00078 * cos(a * 205)
  pose.roll += lean
  pose.heading = atan2(pose.v[0], -pose.v[1])
  pose.angle = bearing(pose.v)
  pose.braking = braking
  pose.bend = bend
  pose.swing = 0.021 * load - 0.064 * bend
  pose.heave = bounce
  pose.rear = back
  pose.front = fore
  return pose
}

export function worldFromCar(q, x, y, z) {
  const m = q.matrix.elements
  return {
    x: bell.x + m[12] + x * m[0] + y * m[4] + z * m[8],
    y: m[13] + x * m[1] + y * m[5] + z * m[9],
    z: bell.z + m[14] + x * m[2] + y * m[6] + z * m[10],
  }
}
export function carFromWorld(q, x, y, z) {
  const m = q.matrix.elements
  x -= bell.x + m[12]
  y -= m[13]
  z -= bell.z + m[14]
  return {
    x: x * m[0] + y * m[1] + z * m[2],
    y: x * m[4] + y * m[5] + z * m[6],
    z: x * m[8] + y * m[9] + z * m[10],
  }
}
export const carDirection = (q, x, y, z) => {
  const m = q.matrix.elements
  return {
    x: x * m[0] + y * m[4] + z * m[8],
    y: x * m[1] + y * m[5] + z * m[9],
    z: x * m[2] + y * m[6] + z * m[10],
  }
}
const around = new Euler(0, 0, 0, 'YXZ')
const origin = new Matrix4()
function chassis(m, f) {
  return m
    .makeRotationFromEuler(around.set(f.pitch || 0, bearing(f.v), f.roll, 'YXZ'))
    .setPosition(f.p[0], f.y, f.p[1])
}
const wheelAngle = (2 * PI * round(circuit / (2 * PI * radius))) / circuit
// The narrow top tangent of the carbon shoe lies in a plane attached
// to a pitched, rocking car. Solve for the live wire in that plane.
export function pickupPoint(event, pose, wires) {
  const m = pose.matrix.elements
  const c = hypot(m[8], m[10])
  let h = pose.y + 4.719
  let hit, point
  for (let i = 0; i < 3; i++) {
    const reach = (pickup - (h - pose.y) * m[9]) / c
    const p = step(pose.p, pose.v, reach, 0)
    hit = wires.register(event.s + reach, p, pose.v)
    h = hit.h
  }
  point = carFromWorld(pose, bell.x + hit.x[0], hit.h, bell.z + hit.x[1])
  return { ...point, track: hit }
}
function positionBow(rig, event, pose, wires) {
  const point = pickupPoint(event, pose, wires)
  const { frames } = rig
  const y = point.y - runner
  const height = (y - insulator) * 0.5
  const angle = acos(clamp(height / lever, -1, 1))
  const reach = sqrt(max(0, lever * lever - height * height))
  const car = frames[part.shell]
  for (let j = 0; j < 2; j++) {
    const k = j * 2 - 1
    frames[part.elbow + j * 2]
      .makeRotationX(angle * k)
      .setPosition(0, insulator, pickup)
      .premultiply(car)
    frames[part.elbow + 1 + j * 2]
      .makeRotationX(-angle * k)
      .setPosition(0, y - height, pickup + k * reach)
      .premultiply(car)
  }
  frames[part.bow].makeTranslation(0, y, pickup).premultiply(car)
  rig.point = point
}
function positionTrucks(rig, event, pose) {
  const { frames } = rig
  for (let i = 0; i < 2; i++) {
    const train = i ? pose.front : pose.rear
    const m = chassis(frames[part.truck + i], train)
    for (let side = 0; side < 2; side++) {
      const axle = train.wheels[side]
      // Centre the tread at the local tangent and give the journals
      // enough travel to follow a change of slope independently.
      const n = chassis(frames[part.wheels + i * 2 + side], axle)
      n.multiply(origin.makeTranslation(0, radius, 0))
      n.multiply(origin.makeRotationX(axle.s * wheelAngle))
    }
  }
}
export const leafTravel = (door) => hourglass(clamp((door - 0.128) / 0.872))
export const footTravel = (door) => hourglass(clamp(door * 2.08))
export const doorOut = (door) => hourglass(clamp(door * 5.73))
// The staff and the controls are rigged to the same two moving frames.
export function drivingMechanism(m, e, f) {
  const coast = hourglass(clamp(e.velocity * 1.43))
  const traction = e.managed ? clamp(e.pull) : hourglass(clamp(-f.braking * 0.857))
  const handle =
    -0.421 + 0.503 * coast - 0.392 * hourglass(clamp(f.braking * 0.714)) * coast + 0.681 * traction
  m[part.power].makeRotationY(handle).setPosition(0.352, 1.944, 5.948)
  const valve = e.managed ? max(0, min(1.406, f.braking), e.valve * 1.406) : max(0, f.braking)
  m[part.lever].makeRotationX(0.06 + valve * 0.103).setPosition(-0.243, 1.827, 5.989)
  return handle
}
function accessories(rig, e, f, weather, request) {
  const m = rig.frames,
    door = e.door
  const extension = leafTravel(door) * pocket,
    slide = -doorOut(door) * 0.096
  for (let i = 0; i < 2; i++) {
    const side = 2 * i - 1
    m[part.door + i].makeTranslation(slide, 0, extension * side)
    m[part.strap + i]
      .makeRotationFromEuler(
        around.set(
          f.braking * 0.041 * min(1, e.velocity * 0.63),
          0,
          f.swing + ((0.016 * e.velocity) / 14) * sin(e.t * 5.384 + i * 1.643),
          'YXZ',
        ),
      )
      .setPosition(side * barWidth, strapLevel, 0)
  }
  m[part.tread].makeTranslation(-0.18 * footTravel(door), 0, 0)
  const wiping = hourglass(clamp((weather - 0.16) * 2))
  // Keep the wiper motor running even when the car is stopped.
  // A stationary driving turn can last as long as the visitor likes.
  const phase = ((2 * PI * (322 + e.id * 6)) / schedule.period) * (e.wipeTime ?? e.t)
  const sweep = 1.73 * wiping * (0.5 - 0.5 * cos(phase))
  rig.clear = [phase % (2 * PI), wiping]
  m[part.wiper].makeRotationZ(-0.893 + sweep).setPosition(0, 2.719, endWall + 0.047)
  drivingMechanism(m, e, f)
  const pull = request > 0 ? 0.049 * sin(PI * clamp(request, 0, 1)) : 0
  m[part.handle].makeTranslation(0, -pull, 0)
  m[part.catcher].makeRotationX(0.029 * f.swing).setPosition(0, 0.412, endWall - 0.163)
  for (let i = part.door; i < pieces; i++) m[i].premultiply(m[0])
}

export function carPose(event, target = new Matrix4()) {
  const pose = ridingFrame(event)
  pose.matrix = chassis(target, pose)
  return pose
}
export function tramRig() {
  const rig = {
    frames: Array.from({ length: pieces }, () => new Matrix4()),
    info: new Vector4(),
    saloon: new Vector4(),
    pose: null,
    point: null,
    update(e, wires, weather = 0, request = 0) {
      const pose = carPose(e, rig.frames[0])
      rig.pose = pose
      rig.event = e
      positionTrucks(rig, e, pose)
      positionBow(rig, e, pose, wires)
      accessories(rig, e, pose, weather, request)
      // Body controls in the same units as the lettered dials.
      rig.info.set(
        e.door,
        e.velocity,
        clamp(2.681 + pose.braking * 1.436 + 0.26 * sin((e.t * 32 * PI) / schedule.period), 0.16, 5),
        e.dwell ? 1 : 0,
      )
      rig.saloon.set(pose.braking, request, e.next.index, e.id)
      return pose
    },
  }
  return rig
}
