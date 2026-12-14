import * as T from 'three'
import { south, terminalDoor, lock, enterTerminal } from './south.js'
import { rotationRate, separation, placeExplorer, homeLook } from './orbit.js'

const { PI, min, max, hypot, abs, sin, cos, atan2, exp, round } = Math
const tau = PI * 2
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const mix = (a, b, f) => a + f * (b - a)
const turn = (x) => atan2(sin(x), cos(x))
function ease(a, b, u) {
  const x = clamp((u - a) / (b - a))
  return x * x * (3 - 2 * x)
}
function slope(a, b, u) {
  const x = clamp((u - a) / (b - a))
  return (6 * x * (1 - x)) / (b - a)
}
export const dockRadius = (15000 - south.top - lock.y) / 1000
export const dockZ = (south.z + lock.z) / 1000
export const dockAngle = south.x / 15000
export const launchSpan = 62.4
const release = 14.8,
  run = launchSpan - release,
  radial = 14.28,
  reach = 4.414
const railTime = [2.96, 37.43]
const point = (r, a, z) => ({ x: r * sin(a), y: -r * cos(a), z })
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)

// Coordinates are inertial kilometres. While in the tube the carriage is
// locked to the habitat. After release its angular velocity falls smoothly
// to zero. Reading the path backwards acquires the moving dock on return.
export function transferPoint(u, clock, inbound = false) {
  u = clamp(u, 0, launchSpan)
  const t = max(0, u - release),
    dir = inbound ? -1 : 1
  const theta = dockAngle + rotationRate * (clock - (dir * t * t) / (2 * run))
  const radius = dockRadius + radial * ease(release, launchSpan, u)
  const z = dockZ + reach * ease(...railTime, u)
  const q = point(radius, theta, z)
  const rate = rotationRate * (1 - t / run)
  const dr = dir * radial * slope(release, launchSpan, u)
  const vz = dir * reach * slope(...railTime, u)
  const vx = dr * sin(theta) - rate * q.y
  const vy = -dr * cos(theta) + rate * q.x
  return { ...q, radius, theta, vx, vy, vz, dr, rate }
}
// The entire exterior distance field is Lipschitz continuous. Marching no
// farther than the clearance at each sample checks the space between them.
function clearChord(a, b) {
  const length = dist(a, b)
  if (length < 0.001) return true
  let t = 0
  for (let j = 0; j < 3000 && t < 1; j++) {
    const d = separation(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t))
    if (d < 0.17) return false
    t += (0.881 * d) / length
  }
  return t >= 1
}
export function plotReturn(q, clock) {
  const start = { x: q.x, y: q.y, z: q.z }
  const duration = clamp(14 + dist(start, transferPoint(launchSpan, clock, true)) * 0.241, 14, 65)
  const end = transferPoint(launchSpan, clock + duration, true)
  const radius = hypot(start.x, start.y),
    phase = atan2(start.x, -start.y)
  const theta = turn(end.theta - phase)
  const direct = clearChord(start, end)
  const z0 = clamp(start.z, -163, 163),
    outer = 40.12
  // In an obstructed approach, first go out beyond the collector tips.
  // Cross to the correct bearing there, then turn inward from the south.
  function at(s) {
    if (direct) {
      const t = ease(0, duration, s)
      return { x: mix(start.x, end.x, t), y: mix(start.y, end.y, t), z: mix(start.z, end.z, t) }
    }
    const u = s / duration
    if (u < 0.303) {
      const t = ease(0, 0.303, u)
      return point(mix(radius, outer, t), phase, mix(start.z, z0, t))
    }
    if (u < 0.807) {
      const t = ease(0.303, 0.807, u)
      return point(outer, phase + t * theta, mix(z0, end.z, t))
    }
    return point(mix(outer, end.radius, ease(0.807, 1, u)), end.theta, end.z)
  }
  return { duration, at, direct, end }
}

const euler = new T.Euler()
const spin = new T.Quaternion(),
  head = new T.Quaternion()
const axis = new T.Vector3(0, 0, 1)
function rotate(q, pitch, yaw, roll = 0) {
  return q.setFromEuler(euler.set(pitch, -yaw, roll, 'YXZ'))
}
function trackView(g, q, pos, u) {
  const arm = ease(13.31, 33.58, u)
  const hub = ease(35.41, launchSpan, u)
  // At the turn, reveal the spoke passing below the windows before
  // straightening the horizon and handing control back to the pilot.
  const z = pos.z - mix(50, 0, hub)
  const up = atan2(pos.radius - 9.786 * (1 - hub), max(1, z))
  const pitch = g.inbound ? up * ease(11.7, 29.69, u) : up * arm + 0.12 * sin(arm * PI)
  const yaw = g.inbound ? 0 : PI * (1 - arm)
  const theta = pos.theta
  const heading = spin.setFromAxisAngle(axis, theta)
  rotate(q, pitch, yaw).premultiply(heading)
  if (hub > 0) {
    const relative = atan2(sin(theta), cos(theta) * cos(pitch))
    const roll = theta - g.unwind + turn(relative - theta)
    q.multiply(head.setFromAxisAngle(axis, -roll * hub))
  }
}
// Parallel-transport the camera along the return path. A moving target
// crossing the north pole must not flip the cockpit through half a turn.
function rendezvousView(route, initial) {
  const frames = [],
    steps = 144
  const start = homeLook(route.at(0)),
    end = homeLook(route.end)
  const first = rotate(new T.Quaternion(), start.pitch, start.yaw)
  const direction = (u) => {
    const p = route.at(u * route.duration)
    return new T.Vector3(-p.x, -p.y, -p.z).normalize()
  }
  let prev = direction(0)
  frames.push(first)
  for (let i = 1; i <= steps; i++) {
    const v = direction(i / steps)
    const delta = new T.Quaternion().setFromUnitVectors(prev, v)
    frames.push(delta.multiply(frames.at(-1)))
    prev = v
  }
  const offset = first.clone().invert().multiply(initial)
  const target = rotate(new T.Quaternion(), end.pitch, end.yaw)
  const correction = frames.at(-1).clone().invert().multiply(target)
  const local = new T.Quaternion()
  return (q, t) => {
    const i = clamp(Math.floor(t * steps), 0, steps - 1)
    q.copy(frames[i]).slerp(frames[i + 1], t * steps - i)
    if (t < 0.339) q.multiply(local.identity().slerp(offset, 1 - ease(0, 0.339, t)))
    if (t > 0.546) q.multiply(local.identity().slerp(correction, ease(0.546, 1, t)))
  }
}
function alignView(p, g, pos, u, dt) {
  const q = g.attitude
  if (pos) trackView(g, q, pos, u)
  else {
    g.route.view(q, g.age / g.route.duration)
  }
  const returnToCentre = g.age - g.lastLook > 2.17 || g.total - g.age < 2.2
  if (returnToCentre) {
    g.look *= exp(-dt * 2.462)
    g.tilt *= exp(-dt * 2.462)
  }
  const weight = ease(0, 1.244, g.total - g.age)
  p.pod.headPitch = g.tilt * weight
  p.pod.headYaw = g.look * weight
  q.multiply(rotate(head, p.pod.headPitch, p.pod.headYaw))
  euler.setFromQuaternion(q, 'YXZ')
  p.yaw = -euler.y
  p.pitch = euler.x
  p.roll = euler.z
  p.heading = p.yaw
}
function moveTo(p, pos) {
  const q = p.pod
  q.x = pos.x
  q.y = pos.y
  q.z = pos.z
  q.clearance = max(0, separation(q.x, q.y, q.z))
  p.vx = pos.vx
  p.vy = pos.vy
  p.vz = pos.vz
  p.v = hypot(pos.vx, pos.vy, pos.vz) * 1000
}
export function freeLook(g, dx, dy) {
  if (!dx && !dy) return
  g.look = clamp(g.look + dx, -1.357, 1.357)
  g.tilt = clamp(g.tilt - dy, -1.238, 0.986)
  g.lastLook = g.age
}
function gate(p, route) {
  const q = p.pod
  const total = launchSpan + (route?.duration || 0)
  const end = route?.end || transferPoint(launchSpan, p.now + total)
  q.gate = {
    inbound: !!route,
    route,
    total,
    age: 0,
    look: 0,
    tilt: 0,
    lastLook: -99,
    unwind: tau * round(end.theta / tau),
    attitude: new T.Quaternion(),
    initial: rotate(new T.Quaternion(), p.pitch, p.yaw, p.roll),
  }
  if (route) route.view = rendezvousView(route, q.gate.initial)
  q.cabin = true
  q.terminal = true
  p.cruise = null
  p.zoom = 1
  stepPassage(p, 0)
}
export function departSouth(p) {
  const back = { ...terminalDoor, yaw: 0, pitch: -0.102, z: south.z + 1.34 }
  placeExplorer(p, true, back)
  gate(p, null)
}
export function returnSouth(p) {
  const route = plotReturn(p.pod, p.now)
  gate(p, route)
}
function arrive(p) {
  enterTerminal(p)
  p.z = south.z + 1.34
  p.yaw = 0
  p.pitch = -0.071
}
function releaseControls(p) {
  const q = p.pod
  q.gate = null
  q.headYaw = q.headPitch = 0
  q.thrust = 0
  p.cruise = null
  p.v = p.vx = p.vy = p.vz = p.roll = 0
  p.zoom = 1
  const h = homeLook(q)
  p.yaw = p.heading = h.yaw
  p.pitch = h.pitch
}
export function skipPassage(p) {
  const g = p.pod.gate
  if (g.inbound) return arrive(p)
  moveTo(p, transferPoint(launchSpan, p.now))
  releaseControls(p)
}
export function stepPassage(p, dt) {
  const q = p.pod,
    g = q.gate
  g.age = min(g.total, g.age + dt)
  if (g.age >= g.total - 0.0000001) {
    if (g.inbound) return arrive(p)
    moveTo(p, transferPoint(launchSpan, p.now))
    releaseControls(p)
    return
  }
  const u = g.inbound ? g.total - g.age : g.age
  if (u > launchSpan) {
    const a = g.route.at(g.age)
    const h = 0.002,
      b = g.route.at(g.age - h),
      c = g.route.at(g.age + h)
    moveTo(p, {
      ...a,
      vx: (c.x - b.x) / (0.002 * 2),
      vy: (c.y - b.y) / (0.002 * 2),
      vz: (c.z - b.z) / (0.002 * 2),
    })
    alignView(p, g, null, u, dt)
    g.stage = 'Rendezvous'
    g.distance = dist(q, g.route.end) * 1000
    g.tube = 0
    g.lock = 1
    g.speed = p.v
  } else {
    const pos = transferPoint(u, p.now, g.inbound)
    moveTo(p, pos)
    alignView(p, g, pos, u, dt)
    g.distance = (q.z - dockZ) * 1000
    g.speed = hypot(pos.vz, pos.dr) * 1000
    g.tube = 1 - ease(lock.length + 7, lock.length + 2616, g.distance)
    g.lock = ease(0.474, 3.181, u)
    g.stage = g.inbound
      ? u < 3.2
        ? 'Docking'
        : g.distance <= lock.length
          ? 'Capture'
          : 'Approach'
      : u < 3.22
        ? 'Door cycle'
        : g.distance < lock.length
          ? 'Departure'
          : u < 34
            ? 'Separation'
            : 'Meridian orbit'
    if (g.distance < lock.length) q.clearance = lock.radius / 1000
  }
  q.thrust = clamp(0.181 + g.speed * 0.00113, 0, 0.931)
  g.seconds = Math.ceil(g.total - g.age)
}
