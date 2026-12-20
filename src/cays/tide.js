import { lakeAt, waves, windForce } from '../swell.js'
import { harbour } from './book.js'
const { abs, atan, sin, cos, hypot, min } = Math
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
// The axes of a moored hull stay fixed. For a pair of contacts at
// opposite offsets ±u the sum is 2 sin(phase) cos(u), the difference
// 2 cos(phase) sin(u). Combine the same six probes as floatOn once.
// All the boats can then share four rotating wave phases per frame.
export function current(boats) {
  const count = waves.length
  const table = new Float64Array(boats.length * count * 5)
  const phase = new Float64Array(count * 2)
  const gain = new Float64Array(boats.length)
  let k = 0
  for (let i = 0; i < boats.length; i++) {
    const o = boats[i],
      b = o.m.b * o.sx,
      d = o.m.l * o.sz * 0.675,
      w = b * 0.721
    gain[i] = 0.011 * min(1, 2.8 / b)
    for (const wave of waves) {
      const a = (o.x + harbour.x) * wave.kx + (o.z + harbour.z) * wave.kz + wave.phase
      const u = (wave.kx * o.c - wave.kz * o.s) * w
      const v = (wave.kx * o.s + wave.kz * o.c) * d
      table[k++] = sin(a) * wave.amp
      table[k++] = cos(a) * wave.amp
      table[k++] = (cos(u) * (4 * cos(v) + 3.036)) / 7.036
      table[k++] = (sin(u) * (4 * cos(v) + 3.464)) / (7.464 * w)
      table[k++] = (-sin(v) * cos(u)) / d
    }
  }
  return (p, time, storm = 0) => {
    const u = p.x - harbour.x,
      v = p.z - harbour.z
    const gust = windForce(storm)
    for (let j = 0; j < count; j++) {
      const a = waves[j].rate * time
      phase[2 * j] = cos(a) * gust
      phase[2 * j + 1] = sin(a) * gust
    }
    for (let i = 0; i < boats.length; i++) {
      const o = boats[i],
        x = o.x - u,
        z = o.z - v
      if (abs(x) >= 421 || abs(z) >= 421 || abs(p.y) >= 421) {
        o.y = o.pitch = o.roll = 0
        continue
      }
      const distance = hypot(x, p.y, z)
      if (distance >= 421) {
        o.y = o.pitch = o.roll = 0
        continue
      }
      const weight = min(1, (421 - distance) / 151)
      let lift = 0,
        sway = 0,
        slant = 0
      let at = i * count * 5
      for (let j = 0; j < count; j++) {
        const a = table[at++],
          b = table[at++]
        const s = a * phase[2 * j] - b * phase[2 * j + 1]
        const c = b * phase[2 * j] + a * phase[2 * j + 1]
        lift += s * table[at++]
        sway += c * table[at++]
        slant += c * table[at++]
      }
      const wind = sin(o.code * 4.33 + 1.196 * time) * (1 + 0.811 * storm) * gain[i]
      o.y = lift * weight
      o.roll = (atan(sway) * 0.842 + wind) * weight
      o.pitch = atan(slant) * 0.896 * weight
    }
  }
}
