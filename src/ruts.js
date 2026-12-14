import { farmWays, clamp } from './land.js'

// Store both lateral distance and continuous distance travelled on
// each of the two routes. Interpolate a unit circle to avoid a UV seam
// every time the tread pattern wraps around.
const segments = farmWays.flatMap((way, k) => {
  let s = k ? 13.593 : 0
  return way.slice(1).map(([xx, zz], i) => {
    const [x, z] = way[i]
    const a = xx - x,
      b = zz - z,
      length = Math.hypot(a, b)
    const row = { x, z, a, b, t: 1 / (length * length), s, length }
    s += length
    return row
  })
})
export function soilSample(x, z) {
  let d2 = 64,
    along = 0,
    cross = 0
  for (const e of segments) {
    const dx = x - e.x,
      dz = z - e.z
    const t = clamp((dx * e.a + dz * e.b) * e.t)
    const u = dx - e.a * t,
      v = dz - e.b * t
    const rr = u * u + v * v
    if (rr < d2) {
      d2 = rr
      along = e.s + t * e.length
      cross = (v * e.a - u * e.b) / e.length
    }
  }
  return { distance: Math.sqrt(d2), phase: along * 2.1349, cross }
}
export function ruts() {
  const track = new Uint8Array(256 * 320 * 4)
  for (let j = 0; j < 320; j++)
    for (let i = 0; i < 256; i++) {
      const x = (i + 0.5) / 4 - 12,
        z = (j + 0.5) / 4 - 76
      const { distance, phase, cross } = soilSample(x, z)
      const k = (j * 256 + i) * 4
      track[k] = Math.round((255 * distance) / 8)
      track[k + 1] = Math.round(127.5 * (1 + Math.cos(phase)))
      track[k + 2] = Math.round(127.5 * (1 + Math.sin(phase)))
      track[k + 3] = Math.round(255 * clamp(0.5 + cross * 0.191))
    }
  return track
}
