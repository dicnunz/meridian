// Four local road charts. A segment only needs to be a function of
// chainage in its own chart. At an oblique pass that chart is rotated
// through 45 degrees. One trip around the hoop advances the sample
// coordinate by an integral number of knots, even in the diagonal charts.
const { PI, SQRT1_2: t, floor, round } = Math
export const R = 15000,
  C = 2 * PI * R,
  L = 100000,
  X = C / 64,
  Z = L / 64,
  N = 2048
export const knots = 8192,
  cells = 1024,
  stepX = C / cells,
  stepZ = L / cells
const horizontal = C / knots
export const frames = [
  { ux: 1, uz: 0, vx: 0, vz: 1, h: horizontal, orientation: 1 },
  { ux: 0, uz: 1, vx: 1, vz: 0, h: L / knots, orientation: -1 },
  { ux: t, uz: t, vx: -t, vz: t, h: horizontal * t, orientation: 1 },
  { ux: t, uz: -t, vx: t, vz: t, h: horizontal * t, orientation: 1 },
]
export const uAt = (f, x, z) => x * f.ux + z * f.uz
export const vAt = (f, x, z) => x * f.vx + z * f.vz
export const world = (f, u, v) => ({ x: u * f.ux + v * f.vx, z: u * f.uz + v * f.vz })
export const homeZ = -16 * Z - 180
export function shift(z) {
  const t = z - homeZ
  return 57 * Math.sin(t * 0.0027) + 16 * Math.sin(t * 0.009) + 7 * Math.sin(t * 0.017)
}
export const wrapDelta = (x) => x - C * round(x / C)
export const cellX = (x) => floor(x / stepX)
export const cellZ = (z) => floor(z / stepZ)
export const cell = (i, j) => ((i + 512) & 1023) + (j + 512) * 1024
export const nodeKey = (i, j) => ((i + 32) & 63) + (j + 32) * 64

export function hermite(a, b, x, y, t) {
  const r = 1 - t
  return a + (b - a) * t * t * (3 - 2 * t) + t * r * (x * r - y * t)
}
export function rise(a, b, x, y, t) {
  return (b - a) * 6 * t * (1 - t) + x * (1 + t * (3 * t - 4)) + y * t * (3 * t - 2)
}
export function bend(a, b, x, y, t) {
  return (b - a) * (6 - 12 * t) + x * (6 * t - 4) + y * (6 * t - 2)
}
