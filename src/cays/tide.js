import { lakeAt } from '../swell.js'
import { harbour } from './book.js'
const { abs, atan, sin, hypot, min, max } = Math
// The plan yaws around its shore bearings, so the roll axis is +X,
// while a positive pitch lifts the aft (-Z) side of a hull.
export function floatOn(o, time, storm, attenuation = 1) {
  const l = o.m.l * o.sz,
    b = o.m.b * o.sx
  const d = l * 0.675,
    w = b * 0.721,
    x = o.x + harbour.x,
    z = o.z + harbour.z
  const at = (u, v) => lakeAt(x + u * o.c + v * o.s, z + v * o.c - u * o.s, time, storm).height
  const a = at(w, d),
    q = at(-w, d),
    e = at(w, -d),
    f = at(-w, -d)
  const j = at(w, 0),
    k = at(-w, 0)
  const v = (a + q + e + f + (j + k) * 1.518) / 7.036
  const sway = (a - q + e - f + (j - k) * 1.732) / (w * 7.464)
  const slant = (e + f - a - q) / (d * 4)
  const wind = sin(o.code * 4.33 + 1.196 * time) * (1 + 0.811 * storm) * 0.011
  const freedom = min(1, 2.8 / b)
  o.y = v * attenuation
  o.roll = (atan(sway) * 0.842 + wind * freedom) * attenuation
  o.pitch = atan(slant) * 0.896 * attenuation
  return o
}
export function current(boats, p, time, storm) {
  const u = p.x - harbour.x,
    v = p.z - harbour.z
  if (abs(u) > 1510 || abs(v) > 1574 || p.y > 840) return
  for (const o of boats) {
    const x = o.x - u,
      z = o.z - v
    if (abs(x) > 477 || abs(z) > 477) continue
    const delta = max(0, min(1, (421 - hypot(x, p.y, z)) / 151))
    if (delta > 0) floatOn(o, time, storm, delta)
    else o.y = o.roll = o.pitch = 0
  }
}
