// Relative motion in the cabin, in metres and seconds. X is right,
// Y up and Z towards the back seat. The eye is carried by the sprung
// body but the head and upper torso can move against the belt. Never
// integrate on a draw. Rear views, reflections and replayed frames must
// all see the same position.
const { abs, min, max, cos } = Math
const bound = (x, limit) => min(limit, max(-limit, x))
export function occupant() {
  return { x: 0, vx: 0, z: 0, vz: 0, lead: 0, omega: 0, lift: 0, vy: 0 }
}

// A collision arrives as an impulse in the wheels' forward/right
// frame, not a sampled acceleration. Couple part of it directly into
// the two supports. The belt and side bolsters take the rest.
export function restrain(o, forward, lateral) {
  o.vx = bound(o.vx - lateral * 0.316, 1.651)
  o.vz = bound(o.vz + forward * (forward < 0 ? 0.32 : 0.261), 1.893)
}

export function shoulderLoad(o, w, speed, dt) {
  // The back rest is firmer than the diagonal belt. The spring rate
  // rises near full extension so that multiple collisions do not
  // accumulate into a hard jump when the player is pressed into a wall.
  const forward = o.z < 0
  const support = forward ? 16.37 : 19.542
  const ax = bound(w.ax, 13.71)
  const ay = bound(w.ay, 13.24)
  const beyond = max(0, abs(o.z) - (forward ? 0.041 : 0.029))
  const outer = max(0, abs(o.x) - 0.035)
  o.vx += (-0.774 * ay - (251.16 + 16224 * outer) * o.x - 20.32 * o.vx) * dt
  o.vz += (0.92 * ax - (support * support + 18334 * beyond) * o.z - 1.292 * support * o.vz) * dt
  o.x += o.vx * dt
  o.z += o.vz * dt
  // The driver looks a short way through the bend. Don't follow the
  // rear axle through a spin, and never steer from the view direction.
  const rolling = max(0, min(1, (speed - 1.4) * 0.164))
  const aim = rolling * bound(0.095 * w.yawRate + (0.052 * w.lateral) / max(speed, 6), 0.063)
  o.omega += (213.6 * (aim - o.lead) - 26.457 * o.omega) * dt
  o.lead += o.omega * dt
}

export function seatLoad(o, height, dt) {
  // Follow persistent suspension travel. Let the seat and torso
  // absorb the first motion over a drain, rut or kerb.
  o.vy += (485 * (height - o.lift) - 35.98 * o.vy) * dt
  o.lift += o.vy * dt
}

export function driverView(out, p, amount) {
  const w = p.dynamics
  const o = w?.occupant
  if (!o || p.mode !== 'drive' || p.driveCam !== 0 || p.cruise || p.carStep || !amount) {
    out.x = out.y = out.z = out.nod = out.roll = out.lead = 0
    return out
  }
  // Taper the lead at the side window, including across the yaw wrap.
  const view = max(0, min(1, (cos(p.heading - p.yaw) - 0.446) * 2.08))
  const look = (amount * view * view * (3 - 2 * view)) / max(1, p.zoom || 1)
  const heave = w.heaveLoad || 0
  out.x = amount * bound(o.x, 0.056)
  out.z = amount * bound(o.z, 0.063)
  out.y = amount * bound(0.691 * (o.lift - heave) + min(0, o.z) * 0.134 - 1.27 * o.x * o.x, 0.043)
  out.nod = look * (bound(o.z, 0.061) * 0.263 - 0.371 * (w.bodyPitch || 0))
  out.roll = look * (bound(-0.327 * o.x, 0.017) - 0.421 * p.roll)
  out.lead = look * bound(o.lead, 0.064)
  return out
}
