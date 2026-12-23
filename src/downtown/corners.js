// One paving survey per corner. The two zebra crossings have separate
// drops and share the rounded coping between them. Both walls of the
// corner meet the top at the very same sampled coordinates.
import { ground, hash, shift, smooth } from '../land.js'
import { court } from '../counties/flagstones.js'

const { abs, min, max, floor, sin, cos, hypot, PI } = Math
const kerb = 4.649,
  turn = 6.254,
  verge = 9.147
const sides = [-1, 1]
const step = [
  kerb - 0.073,
  kerb - 0.053,
  kerb,
  kerb + 0.211,
  kerb + 0.258,
  kerb + 0.875,
  turn,
  6.969,
  7.85,
  8.731,
  verge,
]
const boundary = step.indexOf(turn)
const blocks = new WeakMap()

export function corners(town, width) {
  let chart = blocks.get(town)
  if (chart) return chart
  chart = new Map()
  for (const u of sides)
    for (const v of sides) {
      const a = floor((shift(town.z + 10 * v) + u * 11) / width)
      const b = floor((v * 11) / width)
      const key = a + 64 * b
      const ink = floor(65535 * hash(town.i & 63, town.j, 9078))
      let pages = chart.get(key)
      if (!pages) chart.set(key, (pages = []))
      pages.push({ x: town.x, z: town.z, u, v, ink })
    }
  blocks.set(town, chart)
  return chart
}
const course = (end) => [
  turn,
  6.969,
  7.85,
  8.731,
  verge,
  9.67,
  10.92,
  12.51,
  14.01,
  15.5,
  17.65,
  19.67,
  20.87,
  ...(end > 24 ? [22.45, 24.44, 25.911] : [22.137]),
  end,
]
const axes = [course(27.036), course(23.036)]
export function corner(B, row) {
  const { x, z, u: sx, v: sz, ink } = row
  B.origin(0, 0, 0)
  function vertex(u, v, r, h) {
    const latitude = z + v * sz
    const shear = shift(latitude + 0.5) - shift(latitude - 0.5)
    const factor = hypot(1, shear) - 1
    const left = 1 - smooth(kerb, 7.85, u)
    const join = smooth(8.42, 13.44, v)
    const scale = 1 + factor * (left + (1 - left) * join)
    const a = x + shift(latitude) + sx * u * scale
    const y = ground(a, latitude)
    if (y < 3.1) return null
    r = min(r, u, v)
    const d = r - kerb
    const along = max(u, v)
    const crossing = smooth(0.854, 1.772, abs(along - 7.85))
    const taper = min(crossing, smooth(0.333, 2.34, min(27.036 - u, 23.036 - v)))
    const lip = 0.022 + 0.077 * taper
    let level
    if (h === 0) level = -0.137
    else if (h <= 3) level = h === 1 ? lip - 0.029 : h === 3 ? lip - 0.004 : lip
    else level = 0.033 + 0.034 * taper * (1 - smooth(0.258, 4.498, d))
    return [a, y + level, latitude, u, v, d, verge - r]
  }
  function segment(a, b, n, swap) {
    if ((sx !== sz) !== swap) [a, b] = [b, a]
    for (let k = 0; k < n; k++) {
      if (!a[k] || !b[k] || !a[k + 1] || !b[k + 1]) continue
      if (k < 2) B.quad(a[k], a[k + 1], b[k + 1], b[k], 0xbab2a5, 61, 0.211, 1.46, k ? 0.91 : 0.69)
      else court(B, a[k], a[k + 1], b[k + 1], b[k], ink, 0, 7)
    }
  }
  const tip = vertex(turn, turn, turn, boundary)
  let before, pair
  for (let j = 0; j <= 14; j++) {
    const angle = (j * PI) / 28
    const a = cos(angle),
      b = sin(angle)
    const part = step
      .slice(0, boundary)
      .map((r, k) => vertex(turn - (turn - r) * a, turn - (turn - r) * b, r, k))
    if (j) segment(before, part, boundary - 1, false)
    // Join the two inner triangles as one quad. Keep the sequence of
    // four vertices per six indices used by the streaming culler.
    if (!(j % 2)) {
      const inner = part.at(-1)
      if (j && tip && inner && pair && before.at(-1)) {
        const a = sx === sz ? pair : inner,
          b = sx === sz ? inner : pair
        court(B, a, tip, b, before.at(-1), ink, 0, 7)
      }
      pair = inner
    }
    before = part
  }
  for (const axis of [0, 1]) {
    let last = null,
      previous = 0
    for (const u of axes[axis]) {
      const band = step.map((v, k) => (axis ? vertex(v, u, v, k) : vertex(u, v, v, k)))
      if (last) segment(last, band, axis && previous < verge ? boundary : step.length - 1, !!axis)
      last = band
      previous = u
    }
  }
}
