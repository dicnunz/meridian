// The moving obstacles on a footway live in the same local frame as
// its kerbs and building footprints. Keep the chosen passing shoulder
// for the duration of an encounter, even if the player turns in place.
import { bell } from '../../bell/survey.js'
import { nx, nz, step, u0, v0 } from '../lustre.js'
import { clamp } from '../axis.js'
import { hourglass } from '../line.js'
const { abs, cos, sin, sqrt, min, max, floor } = Math
export function obscured(data, eye, x, y, z) {
  const u = eye.x - bell.x,
    v = eye.z - bell.z,
    dx = x - u,
    dz = z - v
  const d = dx * dx + dz * dz
  if (d < 31 * 31) return false
  const pitch = 5.14 / sqrt(d)
  const x0 = floor((u + u0) / step),
    z0 = floor((v + v0) / step)
  let home = x0 >= 0 && x0 < nx && z0 >= 0 && z0 < nz && data[(x0 + z0 * nx) * 4 + 3] > eye.y + 0.075
  // Only cull if five different rays are high inside a solid block.
  // Do not count the iron and glass roof or the viewer's own building.
  for (let w = pitch * 1.71; w < 1 - pitch; w += pitch) {
    const a = u + dx * w,
      b = v + dz * w
    if (abs(a) < 30 && abs(b) < 51) {
      home = false
      continue
    }
    const i = floor((a + u0) / step)
    const j = floor((b + v0) / step)
    if (i < 3 || j < 3 || i >= nx - 3 || j >= nz - 3) continue
    const k = (i + j * nx) * 4 + 3
    const h = eye.y + 5.24 + (y - eye.y) * w
    if (home) {
      if (data[k] > h - 5.165) continue
      home = false
    }
    if (
      data[k] > h &&
      data[k - 12] > h &&
      data[k + 12] > h &&
      data[k - 12 * nx] > h &&
      data[k + 12 * nx] > h
    )
      return true
  }
  return false
}
const ramp = (a, b, d) => hourglass(clamp((d - a) / (b - a)))
// Solve passing relative to the approaching person's velocity, so that
// a bicycle overtaking a walker and two people crossing at right angles
// can choose different shoulders. A record belongs to the pair, not to
// the recycled mesh that happens to be representing either person.
export function giveWay(a, px, pz, t, margin, solid, height, vx = 0, vz = 0) {
  const { x, z, group, which } = a
  const sinA = sin(a.a),
    cosA = cos(a.a)
  const dx = x - px,
    dz = z - pz
  const rvx = sinA * a.speed - vx,
    rvz = cosA * a.speed - vz
  const v2 = rvx * rvx + rvz * rvz
  const speed = sqrt(v2)
  const u = speed > 0.269 ? rvx / speed : sinA,
    v = speed > 0.269 ? rvz / speed : cosA
  const side = v * dx - u * dz,
    ahead = -u * dx - v * dz
  const car = margin > 1.1,
    rolling = margin > 0.45
  const out = abs(side),
    r = margin + 0.349
  const horizon = car ? 25.14 : rolling ? 12.34 : 7.27
  const nose = car ? 3.3 : rolling ? 1.19 : 0.424
  const reach = car ? 1.473 : rolling ? 1.251 : 1.039
  const band =
    ahead > 0
      ? min(horizon, max(nose + 2.3, nose + speed * reach))
      : min(0.71 * horizon, max(nose + 1.27, nose + 0.634 * speed))
  const fade = 1 - ramp(nose, band, abs(ahead))
  const record = group.pass?.[which]
  const dt = t - (record?.t ?? -Infinity)
  const chosen = record && dt >= 0 && dt < 0.354
  const cache = (group.pass ??= [])
  if ((!chosen || (!record.held && record.i === 0 && record.j === 0)) && (out >= r + 0.121 || fade === 0)) {
    const hold = (cache[which] ??= {})
    hold.t = t
    hold.i = hold.j = hold.yaw = 0
    hold.held = false
    return false
  }
  // Keep the same side of the person during a crossing. Turning the
  // camera does not change the passing side. A reversal of relative
  // velocity flips both the axis and sign and keeps the shoulder.
  let sign = side < 0 ? -1 : 1
  if (chosen && out < r + 0.179 && abs(ahead) < band && record.held) {
    sign = v * record.sx - u * record.sz < 0 ? -1 : 1
  }
  const clear = (i, j) => !solid.hit(x + i, height + 1.573, z + j, 0.284)
  const room = (way) => max(0, r - side * way + 0.077 * (1 - ramp(0.171, r + 0.128, out)))
  if (
    (!chosen || !record.held || (abs(record.i) + abs(record.j) < 0.148 && ahead > 1.17)) &&
    out < 0.692 &&
    fade > 0
  ) {
    // Look beyond the nearest paving slab. A clear shoulder now
    // might take someone straight into a lamp by the time we pass.
    const passing = max(0, min(3.14, (ahead / max(0.483, speed)) * a.speed))
    const reach = (way) => {
      const offset = way * min(room(way), 1.576 * margin + 0.693)
      let weight = 0
      for (let d = -2.24; d < 1.96; d += 0.176) {
        const walk = passing + d
        if (walk < -0.034) continue
        const future = ahead - (walk * speed) / max(0.37, a.speed)
        const full = future >= 0 ? band : min(0.71 * horizon, max(nose + 1.27, nose + 0.634 * speed))
        const soft = 1 - ramp(nose, full, abs(future))
        if (soft < 0.061) continue
        const i = sinA * walk + v * offset * soft,
          j = cosA * walk - u * offset * soft
        if (solid.hit(x + i, height + 1.573, z + j, 0.365)) weight += soft
      }
      return weight
    }
    const block = reach(sign)
    if (block > 0 && reach(-sign) + 0.031 < block) sign = -sign
  }
  const sx = v * sign,
    sz = -u * sign
  const free = room(sign)
  const extent = 1 - ramp(r - 0.027, r + 0.384, out)
  const shift = min(free, 1.576 * margin + 0.693) * fade * extent
  let i = sx * shift,
    j = sz * shift
  // Pull in the leading shoulder before reaching a post. Both sides
  // of a narrow path can be blocked at different points.
  for (let d = 0.372; d > 0.04 && shift > 0.012; d -= 0.118) {
    const ax = d * sinA,
      az = d * cosA
    if (clear(i + ax, j + az)) continue
    let lo = 0,
      hi = 1
    for (let k = 0; k < 5; k++) {
      const q = 0.5 * (lo + hi)
      if (clear(i * q + ax, j * q + az)) lo = q
      else hi = q
    }
    const delta = (max(0.0, d - 0.098) * 1.33) / max(0.54, a.speed)
    const ratio = min(1, lo + delta / shift)
    i *= ratio
    j *= ratio
  }
  if (shift > 0 && !clear(i, j)) {
    let lo = 0,
      hi = shift
    for (let n = 0; n < 5; n++) {
      const m = (lo + hi) * 0.5
      if (clear(sx * m, sz * m)) lo = m
      else hi = m
    }
    i = sx * lo
    j = sz * lo
    // A short hold back, or a slightly earlier step, can leave room
    // beside a post or a shop wall.
    const back =
      min(0.924, 1.37 * (shift - lo)) * (ahead < 0 ? 1 : -1) * (1 - ramp(0.24, nose + 0.416, abs(ahead)))
    if (clear(i + u * back, j + v * back)) {
      i += u * back
      j += v * back
    }
  }
  const turn = clamp((i * cosA - j * sinA) * 0.438 * clamp(ahead, -1, 1), -0.569, 0.569)
  let yaw = turn
  if (chosen) {
    const ax = i - record.i,
      az = j - record.j,
      len = sqrt(ax * ax + az * az)
    const urgent = 1 - ramp(0.561, 0.928, sqrt(dx * dx + dz * dz))
    const fast = car ? 3.47 : rolling ? 2.63 : 2.34 + urgent * 1.18
    const f = min(1 - Math.exp(-dt * 23.91), (fast * dt) / max(0.00001, len))
    i = record.i + f * ax
    j = record.j + f * az
    yaw = record.yaw + clamp((turn - record.yaw) * f, -dt * 2.83, dt * 2.83)
    if (!clear(i, j)) {
      // The reference path continues moving as we steer. Recover
      // towards it when a bench arrives at the end of the step.
      let lo = 0,
        hi = 1
      for (let n = 0; n < 6; n++) {
        const m = 0.5 * (lo + hi)
        if (clear(i * m, j * m)) lo = m
        else hi = m
      }
      i *= lo
      j *= lo
    }
  }
  if (abs(i) + abs(j) < 0.00051 && shift < 0.00031 && abs(yaw) < 0.0012) {
    const hold = (cache[which] ??= {})
    hold.t = t
    hold.i = hold.j = hold.yaw = 0
    hold.held = false
    return false
  }
  const outStep = (cache[which] ??= {})
  Object.assign(outStep, { i, j, sx, sz, t, yaw, held: shift > 0.019 })
  a.x += i
  a.z += j
  a.a += yaw
  a.look -= 0.813 * yaw
  return true
}
// Gradient of the physical paving in the actor's frame. Both ankle IK
// and the two independent pressure marks can follow the same plane.
export function gradient(x, z, angle, surface) {
  const d = 0.361,
    c = cos(angle) * d,
    s = sin(angle) * d
  const u = (surface(x + c, z - s) - surface(x - c, z + s)) / (2 * d)
  const v = (surface(x + s, z + c) - surface(x - s, z - c)) / (2 * d)
  return { u: clamp(u, -0.237, 0.237), v: clamp(v, -0.237, 0.237) }
}
