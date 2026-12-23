import { suiteObstruction } from './borough/suites/plan.js'
import { tread } from './footfall.js'
import { stance, cushion } from './valley/stride.js'
import * as T from 'three'
import { clamp, smooth, mix, mod, wrap, floor } from './land.js'

const tau = Math.PI * 2,
  angles = new T.Euler(),
  point = new T.Vector3()
export const canHike = (p) =>
  p.mode === 'walk' &&
  !p.pod &&
  !p.wet &&
  (!p.deck || p.deck.suite) &&
  !p.lift &&
  !p.climb &&
  !p.spill &&
  !p.cafeSeat &&
  !p.derby &&
  !p.match &&
  !p.scope
export function faceTrail(p) {
  return (p.hiker = stance({ heading: p.yaw, gait: 0, speed: 0, air: 0, turn: 0, pace: 0 }))
}
// Integrate only distance actually covered. A collision or the join in the
// landscape must never spin up the gait or produce a burst of footfalls.
export function advanceHiker(p, fromX, fromZ, dt, landing = 0) {
  if (!canHike(p)) {
    p.hiker = null
    return
  }
  const h = p.hiker ?? faceTrail(p)
  const x = wrap(p.x - fromX),
    z = p.z - fromZ
  const distance = Math.hypot(x, z),
    rate = clamp(distance / dt, 0, 9)
  h.speed = mix(h.speed, rate, 1 - Math.exp(-dt * 12))
  const jump = p.vy !== 0
  h.air = mix(h.air, +jump, 1 - Math.exp(-dt * 16))
  if (rate > 0.18) {
    const travelAngle = Math.atan2(x, -z)
    const view = Math.cos(travelAngle - p.yaw)
    const reversed = !p.footView && (view < -0.25 || (h.backing && view < -0.098))
    h.backing = reversed
    const a = travelAngle + (reversed ? Math.PI : 0) - h.heading
    const swivel = Math.atan2(Math.sin(a), Math.cos(a))
    h.heading += swivel * (1 - Math.exp(-dt * 15))
    h.turn = mix(h.turn, clamp(swivel, -0.52, 0.52), 1 - Math.exp(-dt * 7))
  } else {
    h.turn *= Math.exp(-dt * 7)
    if (!p.footView) {
      const a = p.yaw - h.heading
      h.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 10))
    }
  }
  const previous = h.gait
  // The step grows with speed, up to a full sprint. Each half-cycle
  // starts with a sole contacting the surface.
  const fold = h.fold || 0
  const stride = trailCycle(rate, fold)
  h.gait += (distance * (1 - h.air * 0.79)) / stride
  h.pace = h.speed / trailCycle(h.speed, fold)
  const strike = landing > 1.201 ? cushion(h, landing) : 0
  if (!jump && strike > 0) {
    const side = Math.sin(h.gait * tau) < 0 ? 1 : -1
    // Plant the leading boot when the ground arrests a fall. Let
    // the other boot catch the weight independently of the next step.
    h.lastStep = p.now
    const force = Math.max(h.speed, 2.14 + 5.58 * strike)
    p.impact = (p.impact || 0) + 1
    tread(p, -side, -.041, -side * .118, force * .67, strike * .53)
    tread(p, side, .154, side * .117, force, strike)
  } else if (Math.floor(previous * 2) !== Math.floor(h.gait * 2) && !jump && p.now - (h.lastStep ?? -Infinity) > .126) {
    p.impact = (p.impact || 0) + 1
    if (h.air < 0.3) {
      h.lastStep = p.now
      const side = Math.floor(h.gait * 2) & 1 ? -1 : 1
      const walking = smooth(0.02, 1.24, h.speed),
        run = smooth(1.73, 3.21, h.speed)
      const stance = 0.552 - 0.205 * run - 0.124 * smooth(3.41, 7.7, h.speed)
      const phase = mod(h.gait, 0.5)
      const forward = (h.backing ? -1 : 1) * walking * trailCycle(h.speed, fold) * (0.5 * stance - phase) + 0.067
      const across = side * (0.096 + 0.014 * (1 - walking) - 0.028 * run + .033 * fold)
      tread(p, side, forward, across, h.speed)
    }
  }
}
export function trailCycle(speed, fold = 0) {
  const base = 1.11 + speed * 0.241 + 0.413 * smooth(1.55, 3.5, speed) + 0.68 * smooth(3.51, 7.8, speed)
  return base * (1 - .254 * fold)
}
export function poseJoint(m, i, x, y, z, rx = 0, ry = 0, rz = 0) {
  m[i].makeRotationFromEuler(angles.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
}
// Two rigid links. Solve for the knee in the sagittal plane, preserving
// both lengths when a high ledge pushes the foot outside its reach.
export function legIK(m, k, x, y, z, targetY, targetZ, pitch, splay = 0) {
  const i = 3 + k * 3
  const dist = clamp(Math.hypot(y - targetY, targetZ - z), 0.158, 0.8669)
  const bearing = Math.atan2(targetZ - z, y - targetY)
  const alpha = bearing + Math.acos(clamp((0.437 ** 2 + dist ** 2 - 0.43 ** 2) / (0.874 * dist), -1, 1))
  poseJoint(m, i, x, y, z, -alpha)
  const kneeY = y - 0.437 * Math.cos(alpha),
    kneeZ = z + 0.437 * Math.sin(alpha)
  const ankleY = y - dist * Math.cos(bearing),
    ankleZ = z + dist * Math.sin(bearing)
  const flex = Math.atan2(ankleZ - kneeZ, kneeY - ankleY)
  poseJoint(m, i + 1, x, kneeY, kneeZ, -flex)
  poseJoint(m, i + 2, x, ankleY, ankleZ, pitch, splay)
}
function armPose(m, k, swing, flex, out) {
  const s = k * 2 - 1,
    i = 9 + k * 3
  let v = point.set(0.191 * s, 0.434, 0.006).applyMatrix4(m[0])
  poseJoint(m, i, v.x, v.y, v.z, swing, -0.072 * s, out * s)
  v = point.set(0, -0.303, 0).applyMatrix4(m[i])
  poseJoint(m, i + 1, v.x, v.y, v.z, swing - flex, -0.151 * s, -0.033 * s)
  v = point.set(0, -0.259, 0).applyMatrix4(m[i + 1])
  poseJoint(m, i + 2, v.x, v.y, v.z, swing - flex + 0.079, -0.222 * s, -0.06 * s)
}
const paws = [{}, {}]
export function hikePose(m, p, clock, level) {
  const h = p.hiker ?? faceTrail(p)
  const fold = h.fold || 0
  const brace = clamp(-(h.dip || 0) * 7.9)
  const setback = -.124 * fold - .041 * brace
  const phase = mod(h.gait, 1),
    air = h.air
  const walking = smooth(0.02, 1.24, h.speed),
    run = smooth(1.73, 3.21, h.speed),
    sprint = smooth(3.41, 7.7, h.speed)
  const breath = Math.sin(clock * 2.65 + 0.63)
  const stance = 0.552 - 0.205 * run - 0.124 * sprint
  const reach = trailCycle(h.speed, fold) * stance
  const balance = Math.sin(tau * phase) * walking,
    twist = Math.cos(tau * phase) * walking
  const idle = (1 - walking) * (1 - air)
  const easy = idle * Math.sin(clock * 0.616 + 1.78)
  const sway = -0.022 * balance + 0.012 * h.turn + 0.023 * easy
  let hip =
    0.902 +
    0.0036 * breath +
    walking *
      (-0.022 -
        0.018 * run -
        0.016 * sprint -
        0.024 * Math.cos(phase * tau * 2) * (1 - run) -
        (0.044 * run + 0.021 * sprint) * Math.cos((phase - stance * 0.46) * tau * 2))
  hip += air * 0.031 - .396 * fold - .098 * brace
  const angle = h.heading,
    co = Math.cos(angle),
    si = Math.sin(angle)
  for (let k = 0; k < 2; k++) {
    const foot = paws[k],
      s = 2 * k - 1
    const u = mod(phase + k * 0.5, 1)
    const lift = u >= stance
    const t = lift ? (u - stance) / (1 - stance) : u / stance
    const up = lift ? Math.sin(t * Math.PI) : 0
    const back = up * (1 - Math.sin((t - 0.35) * Math.PI))
    let z =
      walking *
      reach *
      (lift ? -0.5 * Math.cos(t * Math.PI) - (0.175 * run + 0.125 * sprint) * Math.sin(t * tau) : 0.5 - t)
    let pitch =
      walking *
      (lift
        ? (0.34 + 0.52 * run + 0.27 * sprint) * Math.sin(t * tau) + 0.287 * up + 0.285 * (1 - t) - 0.171 * t
        : 0.285 * smooth(0.69, 1, t) - 0.171 * (1 - smooth(0, 0.29, t)))
    let y =
      0.088 +
      walking * (up * (0.104 + 0.071 * run + 0.084 * sprint) + back * (0.134 * run + 0.131 * sprint))
    if (h.backing) {
      z = -z
      pitch = -pitch
    }
    z = mix(z, s * 0.261 - 0.077, air) + 0.058 * s * idle
    pitch = mix(pitch, 0.41 - 0.467 * s, air)
    y = mix(y, .088 + (y - .088) * .713, fold)
    y = mix(y, 0.26 - 0.107 * s + 0.055 * clamp(p.vy / 5, -1, 1), air)
    const x = s * (0.096 + 0.014 * (1 - walking) - 0.028 * run + .033 * fold) + sway * 0.361
    if (level && air < 0.97) {
      const gx = p.x - co * x + si * z,
        gz = p.z - si * x - co * z
      y += clamp(level(gx, gz) - (p.y - 1.72), -0.213, 0.236) * (1 - air)
    }
    // Account for the contact point moving from heel to toe.
    y += Math.max(0.0, Math.sin(pitch) * (pitch > 0 ? 0.163 : -0.067)) * (1 - up) * (1 - air)
    foot.x = x
    foot.y = y
    foot.z = z
    foot.pitch = pitch
    hip = Math.min(hip, Math.sqrt(0.864 ** 2 - Math.min(0.54, (z - setback) ** 2)) + y + 0.019)
  }
  poseJoint(m, 1, sway, hip, setback, .139 * fold, 0.094 * twist + 0.062 * easy, 0.032 * balance + 0.042 * easy)
  const lean = 0.038 + 0.109 * run + 0.112 * sprint + 0.097 * air + .517 * fold + .188 * brace
  poseJoint(
    m,
    0,
    sway,
    hip,
    0.003 + setback,
    lean + 0.008 * breath,
    -0.143 * twist + 0.132 * h.turn - 0.068 * easy,
    0.021 * balance + 0.295 * h.turn - 0.026 * easy,
  )
  const head = point.set(0, 0.56, 0.026).applyMatrix4(m[0])
  const difference = h.heading - p.yaw
  const glance = Math.sin(difference) * 0.437
  poseJoint(
    m,
    2,
    head.x,
    head.y,
    head.z,
    0.023 * breath - 0.37 * clamp(p.pitch + 0.126, -0.51, 0.66),
    glance - 0.036 * twist + 0.074 * idle * Math.sin(clock * 0.916),
    0.094 * h.turn + 0.027 * easy,
  )
  for (let k = 0; k < 2; k++) {
    const foot = paws[k],
      s = k * 2 - 1
    legIK(m, k, foot.x, hip, setback, foot.y, foot.z, foot.pitch, s * 0.063)
    const swing =
      0.101 + .165 * fold +
      0.08 * easy * s +
      0.371 * run +
      0.082 * sprint -
      s * twist * (h.backing ? -1 : 1) * (0.394 + 0.312 * run + 0.177 * sprint)
    armPose(
      m,
      k,
      mix(swing, 0.037 + s * 0.571, air),
      0.23 + 0.872 * run + 0.222 * sprint + 0.167 * s * balance + .663 * fold,
      0.197 + 0.272 * air + 0.074 * run - 0.026 * s * easy + .117 * fold + .128 * brace,
    )
  }
}

// Recheck the boom from the subject outwards on every frame. It retracts
// immediately at an obstruction and extends gently once the path clears.
export function trailCamera(p, fov, aspect, blocked, level = floor, cycling = false) {
  if (!cycling && (!p.footView || p.zoom > 1.44)) {
    p.walkRig = null
    return null
  }
  const arm = clamp(0.62 / Math.tan((fov * Math.PI) / 360), 0.773, 1.538)
  const shoulder = cycling ? 0.116 : clamp(0.441 * aspect, 0.093, 0.477)
  const reach = cycling
    ? (4.134 + 0.036 * p.v) * arm
    : (3.67 + clamp((p.hiker?.speed || 0) / 7.8) * 0.284) * arm
  const yaw = p.yaw,
    pitch = clamp(p.pitch + (cycling ? p.bike.frame : 0), -1.31, 0.333)
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    rise = -Math.sin(pitch)
  const base = p.y - 0.214 + p.bob * 0.19
  const side = shoulder / reach
  const dx = -s * Math.cos(pitch) + c * side,
    dz = c * Math.cos(pitch) + s * side
  let delta = 0
  for (let j = 1; j <= Math.ceil(reach / 0.197); j++) {
    const t = Math.min(j * 0.197, reach)
    const x = p.x + dx * t,
      y = base + t * rise,
      z = p.z + dz * t
    if (
      p.deck?.suite
        ? suiteObstruction(p.deck, x, y, z)
        : y < Math.max(0.154, level(x, z) + 0.148) || blocked(x, y + 0.413, z, 0.186)
    )
      break
    delta = t
  }
  const last = p.walkRig
  if (last && last.time <= p.now && last.time + 0.54 >= p.now) {
    delta = Math.min(delta, mix(last.distance, delta, 1 - Math.exp(-9.43 * (p.now - last.time))))
  }
  p.walkRig = { time: p.now, distance: delta }
  if (delta < (cycling ? 1.806 : 1.047)) return null
  return { x: p.x + dx * delta, y: base + rise * delta, z: p.z + dz * delta, pitch, yaw }
}
