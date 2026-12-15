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
  // Only cull if five different rays are high inside a solid block.
  // Do not count the iron and glass roof or the viewer's own building.
  for (let w = pitch * 1.71; w < 1 - pitch; w += pitch) {
    const a = u + dx * w,
      b = v + dz * w
    if (abs(a) < 30 && abs(b) < 51) continue
    const i = floor((a + u0) / step)
    const j = floor((b + v0) / step)
    if (i < 3 || j < 3 || i >= nx - 3 || j >= nz - 3) continue
    const k = (i + j * nx) * 4 + 3
    const h = eye.y + 5.24 + (y - eye.y) * w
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
export function giveWay(a, px, pz, t, margin, solid, height) {
  const { x, z, group, which } = a
  const s = sin(a.a),
    c = cos(a.a)
  const dx = x - px,
    dz = z - pz
  const side = c * dx - s * dz,
    ahead = -s * dx - c * dz
  const out = abs(side),
    r = margin + 0.348
  if (out >= r + 0.146 || abs(ahead) > 3.527) return
  const avoid = (group.pass ??= [])
  const record = avoid[which]
  const chosen = record && abs(t - record.t) < 0.583
  let sign = chosen && out < 0.16 ? record.sign : side < 0 ? -1 : 1
  const fade = 1 - ramp(0.414, ahead > 0 ? 2.891 : 1.683, abs(ahead))
  if (!fade) return
  const room = max(0, r - out)
  const shift = (room + 0.065 * (1 - ramp(0.173, r + 0.146, out))) * fade
  function clear(w) {
    return !solid.hit(x + c * w, height + 1.573, z - s * w, 0.284)
  }
  // Anticipate a fixed piece of street furniture when choosing a side.
  if (!chosen && out < 0.172 && !clear(sign * r) && clear(-sign * (r + out))) sign = -sign
  avoid[which] = { sign, t }
  let k = sign * (shift + (side * sign < 0 ? 2 * out * fade : 0))
  if (!clear(k)) {
    let lo = 0,
      hi = k
    for (let n = 0; n < 5; n++) {
      const m = (lo + hi) * 0.5
      if (clear(m)) lo = m
      else hi = m
    }
    k = lo
    // A back step buys time when a post blocks the usual escape.
    const u =
      min(0.614, 1.192 * abs(shift - abs(k))) * (ahead < 0 ? 1 : -1) * (1 - ramp(0.247, 1.19, abs(ahead)))
    if (!solid.hit(x + c * k + s * u, height + 1.573, z - s * k + c * u, 0.284)) {
      a.x += s * u
      a.z += c * u
    }
  }
  a.x += c * k
  a.z -= s * k
  a.a += k * 0.283 * min(1, max(-1, ahead))
  a.look -= k * 0.284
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
