// Section of the side press shared by the jamb, the door and the driver.
// The waist rises slightly towards the rear. Above it, follow the rake
// of the screen and B post, leaving the top seal against the roof.
import { stamp } from './press.js'
import { doors } from './openings.js'
import { axleStation } from './platform.js'
import { mix, ease, sin, PI, clamp } from './form.js'
const { min, max, abs } = Math
export function section(id) {
  const d = stamp(null, null, id, 2, true),
    cut = doors[id]
  const change = axleStation(id) - 1.44
  const stretch = (z) => z + change * max(-1, min(1, z / 0.968))
  const restore = (z) => z - max(-1, min(1, z / (0.968 + change))) * change
  const lower = d.side(1, 0, 0.125)[1],
    cap = d.height - (d.high ? 0.105 : 0.089)
  const knee = d.belt
  const gain = d.high ? 0.019 : d.gt ? 0.044 : 0.033
  const at = (v) => mix(knee, cap, v) + (d.gt ? 0.026 : 0.019) * sin(PI * v)
  // A height table keeps the upper cut on the same station as the glass.
  const lifts = []
  for (let i = 0; i <= 96; i++) {
    const y = mix(knee, cap, i / 96)
    let l = 0,
      r = 1
    for (let j = 0; j < 16; j++) {
      const mid = (l + r) * 0.5
      if (at(mid) < y) l = mid
      else r = mid
    }
    lifts.push((l + r) * 0.5)
  }
  const glass = (y) => {
    const t = clamp((y - knee) / (cap - knee)) * 96
    const i = min(95, Math.floor(t))
    return mix(lifts[i], lifts[i + 1], t - i)
  }
  const bow = (y) => clamp((y - lower) / (knee - lower))
  const rearY = (y) => {
    const bottom = cut.paired ? cut.post - 0.033 : cut.rearSill
    const stop = cut.paired ? cut.post : cut.back
    return (
      stretch(
        y > knee
          ? mix(stop, d.utility ? -0.512 : d.sport ? -0.466 : -0.196, glass(y))
          : mix(bottom, stop, ease(0.107, 0.847, bow(y))),
      ) + 0.0035
    )
  }
  const frontY = (y) => {
    const plain = mix(cut.frontSill, cut.front, ease(0.108, 0.846, bow(y)))
    if (y <= knee) return stretch(plain) - 0.0035
    const t = glass(y)
    const along = mix(d.nose, d.front, t) - 0.077
    return stretch(min(plain, along)) - 0.004
  }
  const roof = (z) => {
    const u = clamp((restore(z) - d.back) / (d.front - d.back))
    return cap - (d.high ? 0.035 : d.wagon && !d.hatch ? 0.039 : 0.062) * (2 * u - 1) ** 2 + 0.007
  }
  const width = (y, z) => {
    if (y <= knee) {
      const x = restore(z)
      return d.waist(1, x, clamp((y - d.base) / (d.crown(x) - d.base)))[0]
    }
    const t = glass(y)
    const rear = mix(d.rear, d.back, t)
    const u = clamp((restore(z) - rear) / (mix(d.nose, d.front, t) - rear))
    const tech = d.high ? 0.016 : d.gt ? 0.037 : 0.026
    const top = d.top + tech * sin(PI * u) - u * 0.017
    return mix(d.deck(mix(d.rear, d.nose, u), d.roofLine)[0], top, t) + gain * sin(PI * t)
  }
  function inside(x, y, z, dist) {
    const w = mix(d.w - 0.282, d.top - 0.073, clamp((y + 0.051 - knee) / (cap - knee)))
    dist[0] = abs(x) - w
    dist[1] = y - lower
    dist[2] = roof(z) - y
    dist[3] = z - rearY(y)
    dist[4] = frontY(y) - z
  }
  return { lower, cap, knee, rearY, frontY, width, roof, inside, d, cut, stretch }
}
