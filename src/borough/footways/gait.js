import { placeSole } from './soles.js'
import { anchor, stance } from './plant.js'
import { Euler, Vector3, Matrix4 } from 'three'
import { mod, clamp, hash, smooth } from '../../land.js'
const rot = new Euler(),
  rock = new Matrix4(),
  bodyPoint = new Vector3(),
  tau = Math.PI * 2
const feet = [{}, {}]
const thigh = 0.437,
  shin = 0.378
const reach = thigh + shin - 0.00175
function joint(m, i, x, y, z, pitch = 0, yaw = 0, roll = 0) {
  m[i].makeRotationFromEuler(rot.set(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z)
}
// Align the local -Y axis with the bone. Keeping both signed lateral
// and sagittal angles makes the knee meet the ankle on cross-slopes.
function connect(m, i, x, y, z, dx, dy, dz) {
  joint(m, i, x, y, z, -Math.atan2(dz, -dy), 0, Math.atan2(dx, Math.hypot(dy, dz)))
}
function solve(m, f, i, hip) {
  let dx = f.x - f.hx,
    dy = f.y - hip,
    dz = f.z - f.hz
  const d = Math.hypot(dx, dy, dz)
  const along = (thigh * thigh - shin * shin + d * d) / (2 * d)
  const height = Math.sqrt(Math.max(0, thigh * thigh - along * along))
  const ex = dx / d,
    ey = dy / d,
    ez = dz / d
  // Project the knee pole onto the plane perpendicular to the leg.
  const outward = f.side * 0.037
  const dot = outward * ex + ez
  const r = height / Math.sqrt(1 + outward * outward - dot * dot)
  const a = along - dot * r
  const x = ex * a + outward * r,
    y = ey * a,
    z = ez * a + r
  connect(m, i, f.hx, hip, f.hz, x, y, z)
  connect(m, i + 1, f.hx + x, hip + y, f.hz + z, dx - x, dy - y, dz - z)
  joint(m, i + 2, f.x, f.y, f.z, f.angle, f.turn, f.roll)
  if (f.roll) m[i + 2].multiply(rock.makeRotationX(f.rock))
}
// The velocity of the contact point in the stance phase exactly
// cancels travel. During swing the cubic starts and ends with that
// same velocity. Rock from heel to ball as the knee comes through.
export function track(
  f,
  u,
  pace,
  cadence,
  weight,
  ratioXZ,
  s,
  off,
  slope,
  build,
  root = null,
  costume = build,
) {
  const delta = (pace * stance) / cadence
  // With a more upturned heel the ankle has to sit lower at
  // impact. Keep that foot a little closer to the pelvis.
  const front = build ? 0.363 : 0.439
  const lift = u > stance
  const v = lift ? (u - stance) / (1 - stance) : u / stance
  const arc = lift ? Math.sin(v * Math.PI) : 0
  const q = (1 - stance) / stance
  const sweep = lift
    ? front - 1 + (1 + q) * v * v * (3 - 2 * v) - q * v + 0.133 * arc * arc * (1 - 2 * v)
    : front - v
  const push = 0.67 * weight,
    strike = -0.238 * weight
  // Carry the heel upward past toe-off. Peaking at toe-off
  // makes the knee reverse direction at the start of swing.
  const roll =
    strike * (1 - smooth(0, 0.122, u)) +
    push * smooth(0.4, 0.643, u) +
    (strike - push) * smooth(0.684, 0.947, u)
  placeSole(f, build, costume, roll)
  const base = s * (0.098 + (0.03 * build - 0.018) * off)
  const x = base * (1 - weight) + s * (0.066 - 0.009 * build + 0.014 * arc * arc) * weight
  const z = sweep * delta + s * 0.061 * off * (1 - weight)
  f.side = s
  f.x = x
  f.z = z
  f.turn = s * (0.087 + 0.029 * off - 0.024 * weight)
  if (root) anchor(root, s < 0 ? 0 : 1, f, u, lift, v, !pace)
  const sn = Math.sin(f.turn),
    cs = Math.cos(f.turn)
  const du = slope ? slope.u * ratioXZ : 0,
    dv = slope ? slope.v * ratioXZ : 0
  const across = du * cs - dv * sn,
    forward = du * sn + dv * cs
  // Build a tangent frame first, then rock around the axis across
  // the shoe. Turning on a grade changes both pitch and roll.
  const L = Math.sqrt(1 + forward * forward)
  const offset = f.sweep / L
  const len = Math.sqrt(1 + du * du + dv * dv)
  const liftNormal = (f.clearance - 0.087) / len
  f.x += offset * sn - du * liftNormal
  f.z += offset * cs - dv * liftNormal
  const grade = f.x * du + f.z * dv
  f.y =
    grade +
    f.clearance * len +
    0.00031 +
    weight * arc * arc * (0.042 + 0.009 * v + 0.067 * v * (1 - arc) * (1 - arc))
  f.roll = across ? Math.atan2(across, L) : 0
  f.angle = (f.roll ? 0 : roll) - (forward ? Math.atan(forward) : 0)
  f.rock = roll
}
export function stride(
  m,
  id,
  seconds,
  speed = 1.25,
  glance = 0,
  slope = null,
  ratioXZ = 1,
  subject = id,
  root = null,
  costume = id,
) {
  const actor = subject % 969977
  const pace = clamp(speed / ratioXZ, 0, 1.804)
  const build = id % 4 === 1 || id % 6 === 2 || id % 6 === 5 ? 1 : 0
  const cadence = Math.max(0.94 + 0.099 * hash(actor, 83, 7), pace * 0.811)
  const gait = Math.min(1, pace / 1.163)
  // Integrate frequency. Multiplying a moving clock by a changing
  // cadence makes the whole body strobe during a slow-down.
  const phase =
    root && root.dt >= 0
      ? mod(root.phase + 0.5 * root.dt * (root.cadence + cadence), 1)
      : mod(seconds * cadence, 1)
  if (root) {
    // Keep one monotonically counted half-stride for the heel foley.
    // Reset on teleport. Never emit hits during stopped or repeated frames.
    if (root.dt !== 0) root.strike = root.dt > 0 && Math.floor(root.phase * 2) !== Math.floor(phase * 2)
    if (root.dt < 0) root.beat = Math.floor(phase * 2)
    else if (root.dt && root.strike) ++root.beat
    root.cadence = cadence
    root.phase = phase
  }
  const t = phase * tau
  const turn = Math.cos(t - 0.156) * gait,
    shift = Math.sin(t - 0.06) * gait
  const breath = Math.sin(seconds * 2.54 + id)
  const trait = hash(actor, 623, 61)
  const idle = 1 - gait
  const bias = 2 * hash(actor, 21, 501) - 1
  const off = idle * (0.713 * Math.sin(seconds * 0.632 + id * 1.09) + 0.221 * bias)
  const sway = -0.019 * shift + 0.024 * off
  let hip = 0.896 + 0.0013 * breath - gait * (0.025 + 0.023 * Math.cos(t * 2 + 0.29))
  const roll = 0.026 * shift + 0.026 * off
  const yaw = 0.137 * turn + 0.038 * off
  for (let k = 0; k < 2; k++) {
    let f = feet[k],
      s = k * 2 - 1
    track(f, mod(phase + 0.5 * k, 1), pace, cadence, gait, ratioXZ, s, bias, slope, build, root, costume)
    f.hx = sway + s * 0.094 * Math.cos(yaw)
    f.hz = -s * 0.094 * Math.sin(yaw)
    const dx = f.x - f.hx,
      dz = f.z - f.hz
    // A step onto a camber can require the pelvis to sink a little
    // extra. Never extend the shin, and keep the planted heel down.
    const limit = f.y + Math.sqrt(Math.max(0.059, reach * reach - dx * dx - dz * dz))
    const q = Math.max(0, 1 - Math.abs(hip - limit) / 0.004)
    hip = Math.min(hip, limit) - q * q * 0.001
  }
  joint(m, 1, sway, hip, 0, 0, yaw, roll)
  const lean = 0.025 + 0.044 * gait + 0.023 * bias + 0.008 * breath
  const shoulderTurn = -0.123 * turn + 0.067 * off
  joint(m, 0, sway, hip, 0.004, lean, shoulderTurn, -0.027 * shift - 0.056 * off + 0.009 * breath)
  const point = bodyPoint.set(0, 0.56, 0.026).applyMatrix4(m[0])
  joint(
    m,
    2,
    point.x,
    point.y,
    point.z,
    0.025 + 0.017 * breath + 0.022 * turn + 0.028 * idle * bias + (root?.tilt || 0),
    0.061 * Math.sin(seconds * (0.605 + trait * 0.231) + actor) + glance + 0.059 * off,
    0.018 * shift - 0.036 * off,
  )
  for (let k = 0; k < 2; k++) {
    const s = k * 2 - 1,
      arm = 9 + 3 * k
    solve(m, feet[k], k * 3 + 3, hip)
    const shoulder = bodyPoint.set(s * 0.19, 0.431, 0.008).applyMatrix4(m[0])
    const reach = -s * (0.291 + 0.091 * trait) * gait * Math.cos(t - 0.219)
    const angle = reach + 0.119 - 0.047 * gait + 0.039 * off * s + 0.016 * breath
    joint(
      m,
      arm,
      shoulder.x,
      shoulder.y,
      shoulder.z,
      angle,
      -0.061 * s,
      s * (0.114 + 0.028 * trait + 0.029 * gait + 0.031 * reach),
    )
    const elbow = bodyPoint.set(0, -0.303, 0).applyMatrix4(m[arm])
    const flex = 0.221 + 0.099 * trait + 0.042 * gait + s * (0.119 * shift + 0.078 * turn - 0.023 * off)
    const wrist = angle - flex
    joint(
      m,
      arm + 1,
      elbow.x,
      elbow.y,
      elbow.z,
      wrist,
      -s * (0.172 + 0.071 * trait),
      -s * (0.047 + 0.021 * shift),
    )
    const palm = bodyPoint.set(0, -0.259, 0).applyMatrix4(m[arm + 1])
    joint(
      m,
      arm + 2,
      palm.x,
      palm.y,
      palm.z,
      wrist + 0.108 + 0.041 * shift * s,
      -s * (0.377 + 0.094 * trait + 0.123 * turn),
      -s * (0.067 + 0.041 * shift),
    )
  }
}
