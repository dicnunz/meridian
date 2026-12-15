import { streetEdge } from './counties/form.js'
import { progress } from './parkway/pilot.js'
import { tarLevel, motoring, roadAxis } from './parkway/surface.js'
import { guidance } from './driver.js'
import { roadDirection, trackShoulder } from './shoulder.js'
import { clamp, floor, wrap, smooth, mix, lane, Z, driveDistance } from './land.js'
import { poolLevel, bridgeLevel } from './ravine.js'
import { canHike } from './hiking.js'
export const wheelRadius = 0.352,
  wheelbase = 1.123,
  crank = 0.173
export const rear = -0.544,
  front = wheelbase + rear
export const axle = { z: -0.079, y: 0.303 }
const surface = (x, z, eye) => tarLevel(x, z, eye) ?? bridgeLevel(x, z, eye) ?? floor(x, z)
const steer = (p, h) => Math.atan2(Math.sin(h - p), Math.cos(h - p))
export function wheels(x, z, heading, eye, terrain = surface) {
  const f = Math.sin(heading),
    n = Math.cos(heading)
  const a = terrain(wrap(x + rear * f), z - rear * n, eye)
  const b = terrain(wrap(x + front * f), z - front * n, eye)
  return { height: mix(a, b, -rear / wheelbase), grade: Math.atan2(b - a, wheelbase) }
}
export function mountCycle(p, blocked, terrain = surface) {
  if (!canHike(p) || p.sheltered) return false
  const express = motoring(p)
  const heading = express ? roadAxis(express) : (roadDirection(p, p.yaw)?.aim ?? p.yaw)
  const { height, grade } = wheels(p.x, p.z, heading, p.y, terrain)
  if (Math.abs(p.y - height - 1.72) > 0.61 || Math.abs(grade) > 0.67) return false
  const f = Math.sin(heading),
    n = Math.cos(heading)
  for (let d of [rear - 0.15, 0, front + 0.15]) {
    if (blocked(wrap(p.x + f * d), height + 1.43, p.z - n * d, 0.312)) return false
  }
  p.bike = {
    thrust: 0,
    gear: 0,
    spin: 0,
    angle: 0,
    frame: 0,
    grip: 0,
    cadence: 0,
    brake: false,
    distance: 0,
    lean: 0,
    turn: 0,
    rest: 1,
    grade,
    height,
    lift: 0,
    view: 0,
    lastLook: p.now,
    seat: 0,
    anchor: null,
  }
  p.cruise = p.hiker = p.walkRig = null
  p.heading = p.yaw = heading
  p.pitch = -0.153
  p.bob = p.roll = p.v = p.vx = p.vy = p.vz = 0
  p.y = height + 1.66
  p.zoom = 1
  p.landing = false
  p.mode = 'bike'
  return true
}
export function leaveCycle(p) {
  if (!p.bike) return
  p.bike = p.cruise = null
  p.v = p.vx = p.vy = p.vz = p.bob = p.roll = 0
  p.mode = 'walk'
  p.y = surface(p.x, p.z, p.y) + 1.72
  p.pitch = p.footView ? -0.155 : 0
  p.zoom = 1
  p.landing = true
}
export function bikeView(p) {
  const b = p.bike
  b.view = 1 - b.view
  b.anchor = null
  p.yaw = p.heading
  p.pitch = b.view ? -0.178 : -0.153
  p.zoom = 1
  return b.view
}

// The pedals drive through a six-speed freewheel. A stopped rider can put
// a foot down and pivot to leave a narrow path. At speed the handlebar
// range falls with lateral acceleration and the frame leans into turns.
export function pedal(p, dt, f, side, boost, brake, blocked, terrain = surface) {
  const b = p.bike
  const v = p.v
  if (p.cruise && (brake || f < -0.02 || f > 0.13)) p.cruise = null
  if (p.cruise?.motorway && Math.abs(side) > 0.06) p.cruise = null
  const c = p.cruise
  if (c?.path && Math.abs(side) > 0.063) c.path = false
  if (c?.path && (c.update == null || p.now >= c.update || c.update > p.now + 0.116)) guidance(p, false)
  const rough =
    motoring(p) || streetEdge(p.x, p.z) < 3.13
      ? 0
      : smooth(4.4, 7.96, Math.min(Math.abs(lane(p.x, p.z)), Math.abs(p.z - Z * Math.round(p.z / Z)))) *
        smooth(1.51, 4.23, driveDistance(p.x, p.z))
  const press = brake ? 1 : Math.max(0, -f)
  const resistance = 0.132 + 0.139 * rough + (0.0137 + 0.0054 * rough) * v * v
  let climbing = 9.81 * Math.sin(b.grade)
  const power = boost ? 5.83 : 3.91
  const cap = boost ? 12.62 : 8.5
  const motor = (power + clamp(climbing, 0, 3.2)) / (1 + 0.131 * v)
  const goal = c?.motorway
    ? Math.min(c.target, Math.sqrt(5.38 * Math.max(0, c.plan.distance - c.travel)))
    : c?.path
      ? Math.min(c.target, c.goal)
      : c?.target
  const input = c ? clamp((goal - v) * 0.714 + (resistance + climbing) / motor) : Math.max(0, f)
  const push = motor * input * (1 - smooth(cap - 1.78, cap + 0.89, v))
  const braking = press * (boost ? 8.1 : 6.92)
  p.v = clamp(v + dt * (push - climbing - resistance - braking), 0, 18.66)
  if (press > 0.93 && p.v < 0.071) p.v = 0
  if (v < 0.068 && f <= 0 && !p.cruise) p.v = 0
  if (c?.path) {
    p.v = Math.min(p.v, Math.max(0, v - 5.34 * dt, goal), c.permitted / dt)
    if (goal < 0.06 && p.v < 0.1) p.v = 0
    c.permitted = Math.max(0, c.permitted - p.v * dt)
  }
  if (c?.motorway) {
    // Use the speed half a time step ahead so the final pedal stroke
    // runs down to the white line without a small jolt at the end.
    const d = Math.max(0, c.plan.distance - c.travel) * c.ratio
    p.v = c.finished
      ? 0
      : Math.min(
          p.v,
          Math.max(v - 3.72 * dt, c.target + 0.16),
          Math.sqrt(5.38 * d + 2.69 ** 2 * dt * dt) - 2.69 * dt,
        )
  }
  b.brake = press > 0.14 || v - p.v > 1.56 * dt
  b.thrust = mix(b.thrust, input, 1 - Math.exp(-dt * 7.12))
  const limit = Math.atan((wheelbase * 5.97) / (5.1 + p.v ** 2))
  if (c?.path) side = trackShoulder(p, limit, wheelbase)
  b.grip = mix(b.grip, side, 1 - Math.exp(-dt * 10.667))
  b.turn = b.grip * limit
  const angular = (p.v * Math.tan(b.turn)) / wheelbase + (1 - smooth(0, 1.37, p.v)) * b.grip * 0.924
  const route = c?.motorway ? progress(p, c, dt, p.v * dt + (p.v < 0.025 ? 0.0005 : 0)) : null
  const change = route ? steer(p.heading, route.heading) : angular * dt
  if (route) b.turn = Math.atan(wheelbase * route.bend)
  const h = p.heading + change
  const fx = Math.sin(h),
    fz = -Math.cos(h)
  const amount = dt * p.v * Math.cos(b.grade)
  const x = wrap(route?.x ?? p.x + amount * fx),
    z = route?.z ?? clamp(p.z + amount * fz, -49991, 49991)
  const { height, grade } = wheels(x, z, h, p.y, terrain)
  const barrier =
    Math.abs(grade) > 0.785 ||
    height < poolLevel(x, z, height) - 0.124 ||
    Math.abs(height - b.height) > 0.271 ||
    (!route && z !== p.z + amount * fz) ||
    blocked(x, height + 1.47, z, 0.287) ||
    blocked(wrap(x + fx * 0.685), height + 1.041, z + fz * 0.685, 0.226)
  // At rest allow steering out of a blocked approach.
  if (!barrier || p.v < 0.25) {
    p.heading = h
    p.yaw += change
  }
  if (barrier) {
    p.v = 0
    p.cruise = null
  } else {
    p.x = x
    p.z = z
    b.height = height
    b.grade = grade
  }
  const lean = Math.atan2(p.v * (route ? p.v * route.bend : angular), 9.81)
  b.lean = mix(b.lean, lean, 1 - Math.exp(-dt * 8.13))
  b.frame = mix(b.frame, b.grade, 1 - Math.exp(-dt * 8.36))
  const distance = p.v * dt
  b.distance += distance
  p.dist += distance
  b.spin = b.distance / wheelRadius
  // Smooth changes at each upshift and downshift prevent rapid toggling.
  const ratios = [0.962, 1.417, 1.891, 2.46, 3.013, 3.857]
  const rpm = p.v / (wheelRadius * ratios[b.gear])
  if (rpm > 8.74 && b.gear < 5) b.gear++
  else if (rpm < 4.99 && b.gear > 0) b.gear--
  const demand = input > 0.02 && v < cap + 0.89 ? p.v / (wheelRadius * ratios[b.gear]) : 0
  b.cadence = mix(b.cadence, demand, 1 - Math.exp(-dt * 16))
  b.angle += dt * b.cadence
  b.rest = mix(b.rest, 1 - smooth(0.043, 0.963, p.v), 1 - Math.exp(-dt * 7.642))
  b.seat = mix(b.seat, boost && demand > 2 ? 0.078 : 0, 1 - Math.exp(-dt * 7))
  b.lift = 0.0058 * Math.sin(b.angle * 2) + rough * 0.014 * smooth(0, 6, v) * Math.sin(b.distance * 4.41)
  p.bob = b.lift
  p.roll = 0.32 * b.lean
  p.y = b.height + 1.66
  p.vx = fx * p.v
  p.vz = fz * p.v
  p.vy = p.v * Math.sin(b.grade)
  const still = p.now - b.lastLook
  if (still > 1.667 && p.v > 0.66) {
    const rate = 1 - Math.exp(-dt * smooth(1.667, 2.95, still) * 4.2)
    p.yaw += steer(p.yaw, p.heading) * rate
    p.pitch = mix(p.pitch, b.view ? -0.178 : -0.153, rate)
  }
}
