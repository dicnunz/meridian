// Bridge between the survey, cockpit instruments and free driving.
import { dynamics, driveFor, velocity, rockBody } from './dynamics.js'
import { vehicle, place } from './impacts.js'
import { sweep } from './walls.js'
import { stamp } from './dent.js'
import { ride } from './ride.js'
import { fleet } from './tuning.js'
import { treadAt } from '../footfall.js'
import { roadGrade } from '../parkway/surface.js'
import { clamp, floor, wrap } from '../land.js'
const { sin, cos, abs, atan } = Math
const softness = {
  tile: 0.024,
  steel: 0.084,
  wood: 0.152,
  gravel: 0.638,
  shore: 0.942,
  sand: 1,
  grass: 0.864,
  leaves: 0.856,
  snow: 0.73,
}

function fourCorners(p, w, x, z, angle) {
  if (w.patchX != null && abs(wrap(x - w.patchX)) + abs(z - w.patchZ) + abs(angle - w.patchH) * 2 < 0.279)
    return w.jostle
  const a = fleet[p.model]
  const s = sin(angle),
    c = cos(angle)
  const x1 = s * (a.length * 0.5),
    z1 = -c * (a.length * 0.5)
  const x2 = c * a.track,
    z2 = s * a.track
  const read = (u, v) => softness[treadAt(p, wrap(x + u), z + v, true)] || 0
  const l = read(x1 - x2, z1 - z2),
    r = read(x1 + x2, z1 + z2)
  const bl = read(-x1 - x2, -z1 - z2),
    br = read(-x1 + x2, -z1 + z2)
  const substrate = (w.substrate ??= new Float32Array(4))
  substrate[0] = l
  substrate[1] = r
  substrate[2] = bl
  substrate[3] = br
  w.patchX = x
  w.patchZ = z
  w.patchH = angle
  w.jostle = 0.25 * (l + r + bl + br)
  return w.jostle
}
export function throttle(p, dt, f, s, brake, quick) {
  p.assist = null
  const w = driveFor(p)
  const slope = roadGrade(p)
  w.onGrade = slope != null
  const rough = slope == null ? fourCorners(p, w, p.x, p.z, p.heading) : 0
  const a = fleet[p.model]
  const reach = 0.5 * a.length
  const dx = sin(p.heading) * reach,
    dz = -cos(p.heading) * reach
  const grade = slope ?? atan((floor(p.x + dx, p.z + dz) - floor(p.x - dx, p.z - dz)) / a.length)
  const left = cos(p.heading) * a.track,
    bankZ = sin(p.heading) * a.track
  const cross =
    slope == null
      ? (floor(p.x + left, p.z + bankZ) - floor(p.x - left, p.z - bankZ)) / (2 * a.track)
      : Math.tan(roadGrade(p, p.heading + Math.PI * 0.5))
  w.grade = grade
  w.cross = Math.atan(cross)
  const gradient = Math.tan(grade)
  w.ux = gradient * sin(p.heading) + cross * cos(p.heading)
  w.uz = -gradient * cos(p.heading) + cross * sin(p.heading)
  return dynamics(p, dt, f, s, brake, quick, sin(grade), rough)
}

export function impact(p, b, c, other) {
  const w = p.dynamics
  const du = (b.s * c.jx - b.c * c.jz) * b.im
  const dv = (b.c * c.jx + b.s * c.jz) * b.im
  if (du * du + dv * dv > 0.14) {
    rockBody(w, du, dv, p.now)
    stamp(p, b, c, Math.hypot(du, dv))
  }
  if (c.force < 1.165 || (p.rub && p.now - p.rub.at < 0.164 && c.force < p.rub.force * 1.17)) return
  const x = c.x - b.x,
    z = c.z - b.z
  p.rub = {
    at: p.now,
    force: c.force,
    energy: Math.hypot(du, dv),
    slide: c.slide,
    side: b.c * x + b.s * z,
    forward: b.s * x - b.c * z,
    across: dv,
    along: du,
    x: wrap(c.x),
    z: c.z,
    nx: c.nx,
    nz: c.nz,
    other,
  }
}
export function commitBody(p, b) {
  const w = p.dynamics
  p.x = wrap(b.x)
  p.z = clamp(b.z, -49992, 49992)
  p.yaw += b.heading - p.heading
  p.heading = b.heading
  p.v = b.s * b.vx - b.c * b.vz
  w.lateral = b.c * b.vx + b.s * b.vz
  w.yawRate = clamp(b.omega, -4.68, 4.68)
  velocity(p, w)
}
export function rollGround(p, dt, blocked, road) {
  const w = p.dynamics
  const b = vehicle((w.hull ??= {}), p.model, p.x, p.z, p.heading, p.v, w.lateral, w.yawRate)
  place(b, p.x, p.z, p.heading - w.turn)
  // Probe each bumper at its own height. Testing a downhill bumper at
  // the cabin height can clear a fence, then snag halfway along it.
  const barrier = (x, y, z, r) =>
    blocked(x, y + clamp(w.ux * (x - p.x) + w.uz * (z - p.z), -1.53, 1.53), z, r)
  sweep(b, p.y, p.x + w.dx, clamp(p.z + w.dz, -49992, 49992), p.heading, dt, barrier, (b, c) =>
    impact(p, b, c),
  )
  if (road) road(p, b, dt, blocked)
  commitBody(p, b)
}
// The height solver runs between the contact solve and the damper step.
// Resolving the spring at the previous height amplifies the next change
// of grade, particularly at low speeds over a small pavement lip.
export function settleGround(p, dt) {
  ride(p, p.dynamics, dt, fleet[p.model].softness)
}
// Standalone chassis trials supply ground height before calling.
export function advanceGround(p, dt, blocked, road) {
  rollGround(p, dt, blocked, road)
  settleGround(p, dt)
}
