// Ground locomotion in metres and seconds. Keep the collision point at
// the existing nominal standing height. Flex at the hip and the knee,
// then put the eye in that pose. This also keeps the floor, staircase,
// vehicle thresholds and which storey you are on independent of posture.
const { sin, cos, exp, abs, min, max, hypot, PI } = Math
const TAU = PI * 2
const limit = x => max(0, min(1, x))
const smooth = (a, b, x) => {
  const u = limit((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export function stance(h) {
  h.lowered = false
  h.fold = h.foldSpeed = h.sway = h.bank = h.nod = 0
  h.dip = h.dipSpeed = h.slope = h.accel = h.corner = h.effort = 0
  h.nextLift = h.lastStep = h.supported = -Infinity
  h.latch = h.perched = false
  h.launch = h.braced = -Infinity
  return h
}
export function lower(p, h) {
  if (p.vy !== 0 || p.carStep || p.slip || p.cafeSeat || p.wet) return
  h.lowered = !h.lowered
}
function knee(h, target, speed, dt) {
  // Closed-form critical damping, no dependence on the render rate.
  const e = exp(-speed * dt)
  const x = h.fold - target
  const q = (h.foldSpeed + speed * x) * dt
  h.fold = target + e * (x + q)
  h.foldSpeed = e * (h.foldSpeed - speed * q)
  if (abs(h.fold - target) + abs(h.foldSpeed) < .00028) {
    h.fold = target
    h.foldSpeed = 0
  }
}
// Integrate an acceleration-limited approach, switching to a smooth
// exponential inside the last fraction of the speed change. The handoff
// matches both velocity and acceleration. Return integrated distance.
export function advancePace(error, rate, cap, dt, h) {
  const limited = max(0, min(dt, error / cap - 1 / rate))
  const linear = cap * limited
  const tail = error - linear
  const t = dt - limited
  const rest = -Math.expm1(-t * rate)
  h.dv = linear + rest * tail
  return .5 * linear * limited + linear * t + tail * (t - rest / rate)
}
export function pace(p, h, f, s, boost, slow, leap, dt) {
  if (h.fold === undefined) stance(h)
  if (leap && !h.latch) h.nextLift = p.now + .107
  h.latch = !!leap
  if ((boost && (f || s)) || leap) h.lowered = false
  knee(h, h.lowered ? 1 : 0, h.lowered ? 14.91 : 18.08, dt)
  const norm = max(1, hypot(f, s))
  const walking = !!slow && !boost
  const quick = boost && !walking
  let forward = quick ? 7.625 : walking ? 1.467 : 2.906
  if (p.deck?.suite) forward = min(forward, quick ? 4.433 : 2.377)
  const across = forward * (quick ? .627 : .847)
  const back = forward * (quick ? .488 : .753)
  const scale = (1 - .543 * h.fold) * (1 - .28 * smooth(.011, .483, h.slope)) / norm
  const a = (f >= 0 ? forward : back) * f * scale, b = s * across * scale
  const u = sin(p.yaw), v = cos(p.yaw)
  h.gripSpeed = p.vy > 0 && p.now - h.launch < .472 && h.launch - h.braced < .075
    ? h.reachX * (u * a + v * b) + h.reachZ * (-v * a + u * b) : 0
  const vx = p.vx, vz = p.vz
  const dx = u * a + v * b - vx, dz = -v * a + u * b - vz
  const error = hypot(dx, dz)
  const air = p.vy !== 0
  const grip = (p.snow ? .791 : p.sheltered ? 1 : 1 - .118 * (p.roadWater || 0)) * (1 - .151 * h.fold)
  const braking = dx * vx + dz * vz < -1e-5 || (!s && !f)
  const brakingCap = 23.86
  const takeoffCap = 14.73
  const lateralCap = 22.4
  const sideRate = 19.3
  const cap = (air ? 3.93 : braking ? brakingCap : takeoffCap) * grip
  const rate = air ? 3.42 : braking ? 19.83 : 14.14
  // Measure the along-track and lateral accelerations in the
  // observer's frame before collision. Carry the momentum through a
  // jump, while still allowing the player to make a small adjustment.
  const target = hypot(a, b)
  if (target > .083 && !air) {
    // Plant the outside leg in a turn. Its braking action should
    // not disappear when a new forward push starts on the other leg.
    const xx = (dx + vx) / target, zz = (dz + vz) / target
    h.reachX = xx
    h.reachZ = zz
    const axial = xx * vx + zz * vz
    const side = xx * vz - zz * vx
    const drag = axial < -.01 || axial > target
    const residual = target - axial
    const direction = residual < 0 ? -1 : 1
    const lateral = side < 0 ? -1 : 1
    const drive = drag ? brakingCap : takeoffCap
    const ds = advancePace(abs(residual), drag ? 19.83 : 14.14, drive * grip, dt, h)
    const next = axial + h.dv * direction
    const cross = advancePace(abs(side), sideRate, lateralCap * grip, dt, h)
    const dv = side - lateral * h.dv
    const ahead = axial * dt + ds * direction
    const right = side * dt - lateral * cross
    h.dx = ahead * xx - right * zz
    h.dz = ahead * zz + right * xx
    p.vx = next * xx - dv * zz
    p.vz = next * zz + dv * xx
  } else {
    const ds = advancePace(error, rate, cap, dt, h)
    const k = error > 1e-8 ? 1 / error : 0
    h.dx = dt * vx + dx * (k * ds)
    h.dz = dt * vz + dz * (k * ds)
    const power = h.dv * k
    p.vx = vx + dx * power
    p.vz = vz + dz * power
  }
  if (abs(p.vx) + abs(p.vz) < .0011 && !f && !s) p.vx = p.vz = h.dx = h.dz = 0
  const g = (1 - exp(-dt * 9.44)) * (air ? .23 : 1)
  const ax = (p.vx - vx) / dt, az = (p.vz - vz) / dt
  h.accel += g * (u * ax - v * az - h.accel)
  h.corner += g * (v * ax + u * az - h.corner)
  p.v = hypot(p.vx, p.vz)
}
// The grace interval belongs to the last time a sole was supported.
// Consume it at take-off, even on a tiny ledge. A held key only makes
// one jump. A fresh press just before touching down is buffered.
export function spring(p, h, low) {
  if (p.vy <= 0 && p.y <= low + .031) h.supported = p.now
  const ready = p.now <= h.nextLift && p.now - h.supported < .068 && p.vy <= 0
  if (!ready) return false
  h.supported = h.nextLift = -Infinity
  h.launch = p.now
  return true
}
export function cushion(h, speed) {
  const k = smooth(1.201, 6.279, speed)
  if (k === 0) return 0
  h.dipSpeed = max(-5.51, h.dipSpeed - .428 - 4.771 * k)
  return k
}
export function eyeMotion(p, h, step, dt, strength) {
  const omega = 16.3
  const q = (h.dipSpeed + omega * h.dip) * dt
  const decay = exp(-omega * dt)
  h.dip = (h.dip + q) * decay
  h.dipSpeed = (h.dipSpeed - omega * q) * decay
  if (abs(h.dipSpeed) + abs(h.dip) < .000039) h.dip = h.dipSpeed = 0
  const run = smooth(1.951, 7.391, h.speed)
  const exertion = run * (1 - h.air)
  const active = smooth(.12, 2.56, h.speed) * (1 - h.air)
  h.effort += (exertion - h.effort) * (1 - exp(-(h.effort < exertion ? .912 : .254) * dt))
  h.slope += (step - h.slope) * (1 - exp(-8.6 * dt))
  const a = h.gait * TAU
  const eff = h.effort
  const breath = sin(p.now * 1.847 + .278 * sin(p.now * .99))
  const recovery = sin(3.37 * p.now + .13 * cos(2.19 * p.now))
  // The vestibular system cancels most head rotation during a stride.
  // Keep aim exact. The last small movement is only in the presentation.
  const weight = active * (1 - .515 * h.fold)
  const left = sin(a + .315)
  const swing = sin(2 * a - .169)
  const tension = smooth(.427, 1.638, h.speed) * (1 - .893 * h.air)
  const rise = -(.0119 + run * .0147) * cos(2 * a - .487) - .0021 * cos(4 * a - .271)
  const elevation = rise * tension * (1 - .527 * h.fold)
  const breathY = (.00126 * breath * (1 - active) + .00313 * recovery * eff)
  h.sway = strength * (weight * (.0159 + run * .0087) * left - .00047 * h.corner)
  h.bank = strength * (weight * (.00231 + .00524 * run) * sin(a - .58) - .00072 * h.corner)
  h.nod = strength * (weight * swing * (.00142 + run * .00267) - .00068 * h.accel + .087 * h.dip)
  return -.482 * h.fold + strength * (elevation + breathY + h.dip)
}
