// A village green connects the high street to the return road through
// surveyed gaps on both fronts. Coordinates below are in the same
// sheared drawing as the road and its shop plots.
const { max, min, round, sqrt } = Math

export function quarters(plan, garden) {
  const { half, turn } = plan
  if (garden.h < 108) return []
  const intervals = garden.cut
    ? [
        [-half, turn],
        [turn, half],
      ]
    : [[-half, half]]
  const spaces = []
  for (const [index, [left, right]] of intervals.entries()) {
    if (right - left < 109) continue
    const slot = (garden.side === 1 ? 2 : 0) + index
    const key = ((((plan.i & 63) << 6) + (plan.j + 32)) << 2) + slot
    spaces.push({ slot, key, plan, garden, left, right })
  }
  return spaces
}

export function pack(a, b) {
  const m = round(a * 8) + 2048,
    n = round(b * 8) + 2048
  return (m << 12) + n
}
export function unpack(code) {
  return [(code >> 12) * 0.125 - 256, (code & 4095) * 0.125 - 256]
}
export function signature(a, b) {
  return (((round(a * 8) * 13 + round(b * 8) * 7) % 71) + 71) % 71
}
export function curve(space, a, b, v, into = {}) {
  const { h, drift, side } = space.garden
  const s = signature(a, b)
  const length = h - 68
  const t = min(1, max(0, (v - 34) / length))
  const fade = t * t * (3 - 2 * t)
  const width = 4 * t * (1 - t)
  const amplitude = (s % 2 === 0 ? -1 : 1) * (1.806 + 0.053 * s)
  const reverse = ((s % 7) - 3) * 1.217
  const bow = amplitude + reverse * (2 * t - 1)
  const center = a + (b - a) * fade + width * width * bow
  const slope =
    drift / h +
    (6 * (b - a) * t * (1 - t) + 8 * width * (1 - 2 * t) * bow + width * width * 2 * reverse) / length
  into.x = space.plan.mx + center + (v * drift) / h
  into.z = space.plan.z + side * v
  into.u = center
  into.v = v
  into.scale = 1 / sqrt(1 + slope * slope)
  into.slope = slope
  return into
}

export function coordinates(space, u, v, into = {}) {
  const {
    garden: { h, drift, side },
    plan,
  } = space
  into.x = plan.mx + u + (drift * v) / h
  into.z = plan.z + v * side
  return into
}
