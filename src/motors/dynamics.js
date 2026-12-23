// A planar two-axle model. The longitudinal and lateral speeds live in
// the rotating frame at the centre of mass. The draw coordinates describe
// the middle of the wheelbase. Heading increases to the driver's right.
import { occupant, restrain, shoulderLoad } from './occupant.js'
import { fleet } from './tuning.js'
import { engine, gears } from './transmission.js'
const { sin, cos, atan2, atan, abs, sign, min, max, exp, sqrt, tan, tanh, ceil } = Math
const g = 9.81
const clamp = (x, a = 0, b = 1) => min(b, max(x, a))
const mix = (a, b, k) => a + (b - a) * k
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const approach = (x, y, k, h) => mix(x, y, 1 - exp(-h * k))
function settle(x, v, target, w, damping, h) {
  // Semi-implicit spring. The forces are applied at 240 Hz or faster.
  return v + (w * w * (target - x) - 2 * damping * w * v) * h
}
export function newDrive(p) {
  const a = fleet[p.model]
  const speed = abs(p.v)
  let gear = 0
  while (gear < 6 && a.ratio * speed * gears[gear] > 0.81 * a.limit) gear++
  return (p.dynamics = {
    model: p.model,
    occupant: occupant(),
    source: p.borrow?.id,
    last: p.now,
    dir: p.v < -0.13 ? -1 : 1,
    gear,
    rpm: max(a.idle, speed * a.ratio * gears[gear]),
    neutral: 0,
    rest: speed < 0.137 ? 0.69 : 0,
    shifting: 0,
    event: 0,
    lockout: 0,
    gas: 0,
    brake: 0,
    motor: 0,
    lateral: 0,
    yawRate: 0,
    steering: 0,
    axleLoad: 0,
    ax: 0,
    ay: 0,
    pitch: 0,
    pitchRate: 0,
    lean: 0,
    leanRate: 0,
    slip: 0,
    slipFront: 0,
    slipRear: 0,
    wheelSlip: 0,
    traction: 1,
    rough: 0,
    rumble: 0,
    turn: 0,
    impact: 0,
    collisionAt: -1e6,
    meters: 0,
    spin: 0,
    dx: 0,
    dz: 0,
  })
}
export function driveFor(p) {
  const w = p.dynamics
  return !w ||
    w.model !== p.model ||
    w.source !== p.borrow?.id ||
    p.now < w.last - 0.001 ||
    p.now > w.last + 0.51
    ? newDrive(p)
    : w
}
export function velocity(p, w = p.dynamics) {
  const s = sin(p.heading),
    c = cos(p.heading)
  const across = w.lateral - w.yawRate * fleet[p.model].offset
  const planar = p.v * (w.run ?? 1)
  p.vx = planar * s + across * c
  p.vz = -planar * c + across * s
}
// Applied by the contact solver in world coordinates. Moment about the
// mass centre, positive for a clockwise turn seen from above the road.
export function impulse(p, x, z, angular) {
  const s = sin(p.heading),
    c = cos(p.heading),
    w = driveFor(p)
  const a = fleet[p.model]
  const dv = (x * s - z * c) / a.mass
  const dl = (x * c + z * s) / a.mass
  p.v += dv
  w.lateral += dl
  w.yawRate = clamp(w.yawRate + angular / (a.inertia * a.mass), -4.68, 4.68)
  rockBody(w, dv, dl, p.now)
  velocity(p, w)
}
export function rockBody(w, dv, dl, now) {
  restrain(w.occupant, dv, dl)
  w.pitchRate += clamp(dv * 0.047, -0.59, 0.59)
  w.leanRate += clamp(dl * 0.067, -0.86, 0.86)
  w.impact = max(w.impact, min(1, (dv * dv + dl * dl) * 0.019))
  w.collisionAt = now
}
function lateral(slip, peak, stiffness) {
  // A progressive shoulder and a shallow decline past peak grip.
  const a = abs(slip)
  return -peak * tanh(stiffness * slip) * (1 - 0.134 * ease(0.147, 0.82, a))
}
function roll(h, a, w, ctrl, speed, pedal, brake, sport, dt, friction, grade, rough) {
  engine(w.model, a, w, speed, pedal, brake, sport, dt)
  const s = abs(speed)
  const peak = g * friction
  const steeringRange = min(
    a.lock,
    atan((13.94 * a.length) / (s * s + (13.94 * a.length) / tan(a.lock))) + 0.0126 * ease(5, 23, s),
  )
  const target = steeringRange * ctrl * (0.724 + 0.276 * abs(ctrl))
  const returning = target * w.steering <= 0 || abs(target) < abs(w.steering)
  const busy = ease(2, 31, s)
  const reach = returning ? 3.96 : 2.56
  const rate = a.response * mix(reach, returning ? 0.607 : 0.364, busy)
  // A tapped key has a finite speed at the rack. A held key reaches full
  // lock in a car park but still has usable travel on the open road.
  const amount = target - w.steering
  const response = returning ? 15.1 : mix(8.96, 5.86, busy)
  w.steering += clamp(amount * (1 - exp(-dt * response * a.response)), -rate * dt, rate * dt)
  const steer = w.steering
  const cs = cos(steer),
    sn = sin(steer)
  const steerY = w.lateral + a.a * w.yawRate
  const fore = cs * speed + sn * steerY
  const frontAngle = atan2(cs * steerY - sn * speed, max(3.9, abs(fore)))
  const rearAngle = atan2(w.lateral - a.b * w.yawRate, max(3.9, s))

  // The stability pump can only create yaw by applying differential
  // brake force. No heading correction, speed governor or road following.
  const request = (tan(steer) * speed) / (a.length * (1 + 0.000711 * s * s))
  const permissible = (peak * (0.938 - 0.497 * w.brake)) / max(s, 1)
  const drift = sign(rearAngle) * max(0, abs(rearAngle) - 0.072)
  const aim = clamp(request, -permissible, permissible)
  const deviation = aim - w.yawRate
  const correcting = sign(w.yawRate) * deviation < 0 || abs(drift) > 0.023
  const error = sign(deviation) * max(0, abs(deviation) - 0.034)
  const safety = ease(2.6, 8.4, s) * ease(0.17, 0.55, w.impact > 0 ? 1 - w.impact : 1)
  const yawPressure = (error * (correcting ? 9.42 : 0.45) + drift * 12.6 * sign(speed)) * safety
  const moment = clamp(yawPressure * a.inertia, -peak * 0.235 * a.track, peak * 0.235 * a.track)
  const cut = ease(0.066, 0.277, abs(rearAngle)) * safety
  const balance = clamp(a.front - (a.cg * w.axleLoad) / (g * a.length), 0.286, 0.826)
  const front = peak * balance,
    rear = peak - front
  const stop = w.brake > 0.001
  const reverse = sign(speed)
  const retarding =
    0.139 +
    rough * (0.348 + 0.023 * s + 0.00145 * s * s) * (1 - 0.823 * w.brake) +
    a.drag * s * s +
    (1 - w.brake) * (1 - w.gas) * (0.192 + 0.011 * s + 0.077 * ease(4, 17, s))
  const engineBrake = min(s / dt, retarding) * reverse
  // ABS distributes braking across the loaded tyres. Leave some of the
  // contact patch available to steer even under hard braking.
  const brakeLoad = min(s / dt, w.brake * peak * 0.981)
  const split = clamp(mix(a.drive, balance, 0.089 + w.gas * 0.058), 0, 1)
  const bias = clamp(balance + 0.018, 0.4, 0.83)
  const drive = stop && w.brake > 0.5 ? 0 : w.motor * (1 - 0.797 * cut)
  const demandF = drive * split - reverse * brakeLoad * bias
  const demandR = drive * (1 - split) - reverse * brakeLoad * (1 - bias)
  const absCorner = w.brake * ease(0.015, 0.121, abs(rearAngle))
  const reserveF = clamp(
    0.991 -
      (0.183 - 0.083 * w.brake) * ease(0.023, 0.121, abs(frontAngle)) -
      0.121 * ease(0.19, 0.53, abs(frontAngle)),
    0.663,
    1,
  )
  const reserveR = clamp(
    0.985 -
      0.208 * absCorner -
      0.244 * ease(0.03, 0.184, abs(rearAngle)) -
      0.081 * ease(0.181, 0.547, abs(rearAngle)),
    0.443,
    1,
  )
  const frontLimit = front * reserveF,
    rearLimit = rear * reserveR
  let frontX = clamp(demandF, -frontLimit, frontLimit)
  let rearX = clamp(demandR, -rearLimit, rearLimit)
  if (!stop && a.drive > 0.12 && a.drive < 0.84) {
    // Torque transfer through the centre coupling. The rear axle of a
    // loaded truck can take torque that the lightly loaded nose cannot.
    const unused = drive - frontX - rearX
    rearX = clamp(rearX + unused * 0.76, -rearLimit, rearLimit)
    frontX = clamp(drive - rearX, -frontLimit, frontLimit)
  }
  const frontY = lateral(frontAngle, sqrt(max(0, front * front - frontX * frontX)), 12.67 * a.response)
  const rearY = lateral(rearAngle, sqrt(max(0, rear * rear - rearX * rearX)), 15.41 * a.response)
  const steerForce = frontX * sn + frontY * cs
  const ax =
    frontX * cs -
    frontY * sn +
    rearX -
    engineBrake -
    g * grade -
    ((reverse * abs(moment)) / a.track) * (1 - w.brake) * 0.812
  // Air resistance and gravity decelerate the vehicle independently
  // of contact forces. Only tyre force shifts load between the axles.
  w.axleLoad = approach(w.axleLoad, frontX * cs - frontY * sn + rearX, 14, dt)
  const ay = steerForce + rearY
  const yaw = (a.a * steerForce - a.b * rearY + moment) / a.inertia

  // Follow the tyre forces while rolling. At walking speed use no-slip
  // geometry at the rear contact, blending continuously to the dynamic
  // solution. During a collision the impulse must remain free to rotate.
  const rolling = ease(1.67, 6.46, s)
  let angular = w.yawRate + yaw * dt
  const low =
    (1 - ease(0.12, 0.82, w.impact)) *
    (1 - rolling) *
    (1 - ease(0.76, 4, abs(w.lateral))) *
    (1 - exp(-dt * 29))
  const rollingRate = clamp((tan(steer) * speed) / a.length, -peak / max(0.55, s), peak / max(0.55, s))
  angular = mix(angular, rollingRate, low)
  const change = (angular + w.yawRate) * 0.5 * dt
  const cd = cos(change),
    sd = sin(change)
  const u = speed + ax * dt,
    v = w.lateral + ay * dt
  let along = u * cd + v * sd
  let side = mix(v * cd - u * sd, a.b * rollingRate, low)
  if ((stop || !pedal) && speed * along < 0 && abs(speed) < 0.48) along = 0
  if (abs(along) < 0.044 && (w.brake > 0.036 || (!pedal && abs(grade) < 0.128))) {
    along = 0
    if (abs(side) < 0.007) side = 0
    if (abs(angular) < 0.002) angular = 0
  }
  const oldSide = w.lateral - w.yawRate * a.offset,
    newSide = side - angular * a.offset
  const s0 = sin(h),
    c0 = cos(h),
    s1 = sin(h + change),
    c1 = cos(h + change)
  // Speed and the odometer follow the inclined roadway. Project only
  // the forward component onto the survey when updating the map.
  w.dx += 0.5 * dt * (w.run * (speed * s0 + along * s1) + oldSide * c0 + newSide * c1)
  w.dz += 0.5 * dt * (-w.run * (speed * c0 + along * c1) + oldSide * s0 + newSide * s1)
  w.yawRate = angular
  w.lateral = side
  w.ax = approach(w.ax, clamp(ax, -17, 13), 12.7, dt)
  w.ay = approach(w.ay, mix(rollingRate * speed, ay, rolling), 14.69, dt)
  const load = 0.0001 + abs(drive)
  const wheelSlip = stop ? 0 : clamp(1 - (abs(frontX) + abs(rearX)) / load) * ease(0.74, 2.5, load)
  w.wheelSlip = approach(w.wheelSlip, wheelSlip, 17, dt)
  w.slipFront = frontAngle
  w.slipRear = rearAngle
  w.slip = approach(w.slip, clamp(max(abs(frontAngle), abs(rearAngle)) / 0.264) * ease(3.6, 13, s), 21, dt)
  w.spin += (0.5 * (speed + along) + w.dir * w.wheelSlip * 4.7) * dt
  w.meters += dt * sqrt(speed * speed + oldSide * oldSide)
  w.turn += change
  // Damped body roll and pitch reflect the acceleration measured at the
  // contact points. Their angles and rates are shared by both cameras.
  const lift = clamp(0.0034 * a.softness * w.ax, -0.049, 0.034)
  const lean = clamp(0.00695 * a.softness * w.ay, -0.095, 0.095)
  w.pitchRate = settle(w.pitch, w.pitchRate, lift, 12.8 / a.softness, 0.749, dt)
  w.pitch += w.pitchRate * dt
  w.leanRate = settle(w.lean, w.leanRate, lean, 11.7 / a.softness, 0.729, dt)
  w.lean += w.leanRate * dt
  shoulderLoad(w.occupant, w, speed, dt)
  w.impact *= exp(-dt * 3.854)
  return along
}

export function dynamics(p, dt, throttle, right, brake, quick, grade = 0, roughness = 0) {
  const w = driveFor(p),
    a = fleet[p.model]
  w.last = p.now
  w.turn = w.spin = w.dx = w.dz = w.meters = 0
  w.event = 0
  w.rough = approach(w.rough, roughness, 13.2, dt)
  const rain = clamp(p.roadWater ?? p.rainLevel ?? 0)
  const wetGrip = p.snow ? 0.53 : 0.19
  // The component of weight normal to the contact patch falls on
  // grades. Also handle a step in the survey without a zero divisor.
  w.run = sqrt(max(0.074, 1 - grade * grade))
  const friction = w.run * a.grip * (1 - wetGrip * rain) * (1 - (0.285 + 0.188 * rain) * w.rough)
  w.traction = friction
  const steps = ceil(dt * 240 - 1e-9)
  const h = dt / max(1, steps)
  for (let i = 0; i < steps; i++) {
    p.v = roll(p.heading + w.turn, a, w, right, p.v, throttle, brake, quick, h, friction, grade, w.rough)
  }
  p.heading += w.turn
  p.yaw += w.turn
  p.roll = w.lean
  p.steer = w.steering / a.lock
  p.braking = w.brake > 0.074 || p.now < p.warnUntil
  p.trip += w.meters
  p.wheelTravel = (p.wheelTravel || 0) + w.spin
  velocity(p, w)
  return w
}
