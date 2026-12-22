import { roadGrade, tarLevel } from './parkway/surface.js'
import { floor, mix, clamp, smooth, wrap } from './land.js'
import { halfWidth, halfLength, roofHeight } from './motors/platform.js'
import { chassis } from './powertrain.js'

const { abs, min, max, exp, cos, sin, atan, atan2, tan, PI, acos } = Math
const delta = (to, from) => atan2(sin(to - from), cos(to - from))

// Exact step of a critically damped spring with fixed goal. Keep velocity
// with the view, independent of the rate at which the device can draw it.
function settle(old, key, goal, k, dt, limit = Infinity) {
  if (!old) return [goal, 0]
  if (dt === 0) return [old[key], old[key + 'Rate']]
  const d = old[key] - goal,
    v = old[key + 'Rate']
  const u = v + k * d,
    e = exp(-k * dt)
  const next = goal + (d + u * dt) * e
  const change = clamp(next - old[key], -dt * limit, dt * limit)
  return [old[key] + change, clamp((v - u * k * dt) * e, -limit, limit)]
}
export function chaseLens(p) {
  return p.mode === 'drive' && p.driveCam === 3 && !p.cruise?.passenger ? 4.61 * smooth(4, 46, abs(p.v)) : 0
}

// The driving rig orbits an axle-height target in station coordinates.
// Keep the simulation on the surveyed lane even while the eye is beside
// a fence, lifted over a crest or tucked in against a building.
export function recenter(p, dt) {
  if (p.driveCam !== 3 || Math.abs(p.v) < 1.6) return
  const wait = p.now - (p.lastLook ?? -6)
  const k = 1 - Math.exp(-dt * 3.42 * smooth(1.64, 2.96, wait))
  const a = p.heading - p.yaw
  p.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k
  p.pitch = mix(p.pitch, -0.148, k * 0.851)
}
export function followPose(p, fov, aspect, blocked) {
  const dt = p.now - p.lastRig
  const old = dt >= 0 && dt < 0.571 ? p.rig : null
  const f = tan((fov * PI) / 360)
  const w = p.cruise ? null : p.dynamics
  const trip = !!p.cruise?.passenger
  const speed = abs(p.v)
  const gap = p.now - (p.lastLook ?? -6)
  const handsOff = smooth(0.49, 1.412, gap)
  const size = roofHeight(p.model)
  const feeling = clamp(
    (w?.yawRate || 0) * 0.149 + p.roll * 0.427 - atan2(w?.lateral || 0, max(5.31, speed)) * 0.491,
    -0.473,
    0.473,
  )
  const [trail, trailRate] = settle(old, 'trail', feeling * handsOff, 16, dt, 2.4)
  const aim = p.yaw - trail
  const forward = sin(aim),
    north = cos(aim)
  const scale = clamp(0.644 / max(f, 0.253), 0.831, 1.664) * clamp((0.962 / aspect) ** 0.649, 1, 2.364)
  const length = halfLength(p.model),
    width = halfWidth(p.model)
  const range = p.model == null ? 7.236 : 6.014 + (size - 1.38) * 1.134 + (length - 2.32) * 0.598
  const spread = 0.0178 * speed + clamp((w?.ax || 0) * 0.029, -0.254, 0.217)
  const [radius, radiusRate] = settle(
    old,
    'radius',
    trip ? clamp((14.16 + spread) * scale, 11.8, 34.1) : clamp((range + spread) * scale, 5.49, 17.98),
    9.7,
    dt,
  )
  const y = p.y + (trip ? 0.233 : -0.644)
  const grade =
    roadGrade(p, aim) ??
    atan((floor(p.x + forward * 4, p.z - north * 4) - floor(p.x - forward * 4, p.z + north * 4)) / 8)
  const [tilt, tiltRate] = settle(old, 'tilt', clamp(grade, -0.407, 0.407), 13.5, dt, 0.947)
  const [roll, rollRate] = settle(old, 'roll', p.roll * 0.211, 14.7, dt, 0.268)
  const sky = atan((trip ? 0.32 : 0.284) * f)
  const base = clamp(
    -p.pitch + sky - tilt + (w?.bodyPitch || 0) * 0.218 - 0.024 * (1 - smooth(0, 17, speed)),
    0.026,
    1.413,
  )

  // Try a view alongside a wall first. Never pan across the centre line
  // while looking for an opening. A post can clear a few frames later,
  // so release the shoulder gradually. Test the entire boom, including
  // intermediate views, against the deck and nearby buildings.
  function clear(yaw, arm, pad = 0, maxRay = radius, from = 0, lead = 0) {
    const px = lead ? p.x + wrap(p.x - old.x) * lead : p.x
    const py = lead ? y + (y - old.y) * lead : y
    const pz = lead ? p.z + (p.z - old.z) * lead : p.z
    const dx = -sin(yaw) * cos(arm),
      dz = cos(yaw) * cos(arm),
      dy = sin(arm)
    function hit(t) {
      const x = wrap(px + dx * t),
        z = pz + dz * t,
        h = py + dy * t
      return (
        h < (tarLevel(x, z, p.y) ?? floor(x, z)) + 0.293 ||
        blocked(x, h + 0.473 - pad, z, 0.251 + pad * 0.28)
      )
    }
    const step = 0.488
    let last = from
    while (last < maxRay) {
      let t = min(last + step, maxRay)
      if (hit(t)) {
        // Close the gap continuously when braking towards a wall.
        for (let i = 0; i < 6; i++) {
          const mid = (t + last) * 0.5
          if (hit(mid)) t = mid
          else last = mid
        }
        return last
      }
      last = t
    }
    return maxRay
  }
  const guard = 0.254 + clamp(-p.v * 0.083, 0, 0.669)
  let center = clear(aim, base, guard)
  let over = 0
  // Probe for the top of a bonnet, low fence, or tailgate before
  // its silhouette crosses the optical path. Rise over it gradually
  // without switching to the other shoulder.
  if (center < radius * 0.963) {
    let lo = 0,
      hi = 0.416
    const high = clear(aim, base + hi, guard)
    if (high >= radius - 0.053 && high * cos(base + hi) > center * cos(base) + 0.269) {
      for (let i = 0; i < 4; i++) {
        const a = (lo + hi) * 0.5
        if (clear(aim, base + a, guard) > radius - 0.06) hi = a
        else lo = a
      }
      over = hi
      center = radius
    }
  }
  let goal = 0
  const bias = old?.bias || 0
  if (!trip && handsOff > 0.001 && center < radius * 0.948) {
    const swing = clamp(
      acos(clamp((center - 0.117 + clamp(p.v * 0.172, -0.635, 0)) / radius)),
      0.329,
      1.405,
    )
    const side = abs(bias) > 0.109 ? Math.sign(bias) : 1
    const penalty = radius * 0.123
    let score = center - penalty * abs(bias)
    for (const sign of [side, -side]) {
      if (sign !== side && abs(bias) > 0.313) continue
      for (const angle of [swing, min(1.37, swing + 0.331)]) {
        const test = angle * sign * handsOff
        const d = clear(aim + test, base)
        const merit = d - penalty * (abs(test) * 0.711 + abs(test - bias))
        if (merit > score) {
          goal = test
          score = merit
        }
        if (d > radius - 0.038) break
      }
    }
  }
  const returning = abs(goal) < abs(bias)
  const pan = old && dt > 0 ? delta(aim, old.yaw - bias) / dt : 0
  const rate = returning && pan * bias < 0 ? max(0.412, 1.164 - abs(pan) * 0.721) : 1.252
  const [offset, biasRate] = settle(old, 'bias', goal, returning ? 6.22 : 10.48, dt, rate)
  const yaw = aim + offset
  const sight = abs(offset) < 0.00001 && center === radius && !over ? center : clear(yaw, base)
  const minimum = trip ? 7.551 : 3.642 + (size - 1.382) * 0.811
  let liftGoal = over
  if (!over && sight < minimum + 0.36) {
    let score = sight
    for (const a of [0.123, 0.29, 0.551, 0.861, 1.291, 1.523]) {
      const arm = min(1.526, base + a)
      const d = clear(yaw, arm)
      const merit = min(d, minimum + 0.86) - a * 1.347
      if (merit > score || (d > minimum && score < minimum - 0.42)) {
        score = merit
        liftGoal = arm - base
      }
      if (d > minimum + 0.86 || arm > 1.524) break
    }
  }
  let [lift, liftRate] = settle(old, 'lift', liftGoal, liftGoal > 0.001 ? 15.3 : 6.825, dt, 2.48)
  let arm = clamp(base + lift, 0.023, 1.526)
  let free = abs(arm - base) < 0.00001 ? sight : clear(yaw, arm)
  if (free < (trip ? 6.2 : 2.697) && liftGoal > lift) {
    lift = liftGoal
    liftRate = 0
    arm = base + lift
    free = clear(yaw, arm)
  }
  let lengthNow = old ? min(free, mix(old.distance, free, 1 - exp(-dt * 5.361))) : free
  // A shoulder can brush a pillar even while the vehicle moves away.
  // Project the outer part of the boom through the next fraction of
  // the arc. Start pulling in before the corner reaches the lens.
  if (old && dt > 0 && !trip) {
    const omega = delta(yaw, old.yaw) / dt
    if (abs(omega) > 0.247 || abs(offset) > 0.023) {
      const t = min(0.243, 0.465 / (abs(omega) + 0.0001), 3.54 / (speed + 0.001))
      const next = clear(yaw + t * omega, arm, 0.105, radius, radius * 0.573, t / dt)
      if (next < lengthNow)
        lengthNow = min(
          lengthNow,
          max(old.distance - 8.1 * dt, mix(old.distance, next, 1 - exp(-dt * 15.712))),
        )
    }
  }
  const distance = clear(yaw, arm, 0, lengthNow, max(0, (Math.ceil(lengthNow / 0.488) - 1) * 0.488))
  const reach = distance * cos(arm),
    h = y + distance * sin(arm)
  const x = p.x - sin(yaw) * reach,
    z = p.z + cos(yaw) * reach
  // Keep the closer tyre inside the frame in a tight space. Resolve
  // this in view space, so it still holds at a steep driveway or crest.
  const a = delta(yaw, p.heading)
  const edge = abs(cos(a)) * (length - 0.331) + abs(sin(a)) * width
  const gradeEdge = tilt * cos(offset)
  const eye = 1.51 + (chassis[p.model]?.[5] || 0)
  const bottom =
    atan(0.872 * f) - atan2(h - p.y + eye + edge * tan(gradeEdge) - 0.069, max(0.021, reach - edge))
  const nominal = sky - arm
  const margin = trip || arm > 1.124 ? 0 : clamp(nominal - bottom, 0, 0.324)
  const [crop, cropRate] = settle(old, 'crop', margin, 14, dt, 1.249)
  const pitch = nominal - max(margin - 0.018, crop)
  p.lastRig = p.now
  p.rig = {
    distance,
    x: p.x,
    y,
    z: p.z,
    yaw,
    arm,
    trail,
    trailRate,
    radius,
    radiusRate,
    tilt,
    tiltRate,
    roll,
    rollRate,
    bias: offset,
    biasRate,
    lift,
    liftRate,
    crop,
    cropRate,
  }
  return { x, y: h, z, yaw, pitch, roll }
}
