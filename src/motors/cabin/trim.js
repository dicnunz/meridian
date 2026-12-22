// Build in millimetres relative to the driver's eye. Positive z points
// towards the rear of the car. Every face has an indexed, bevelled edge
// independent of the smooth crown so lettering can sit on a flat film.
import { Panels } from '../../vehicles.js'
import { sin, cos, PI, abs, sign, mix, seq, plus, unit, cross, dot, shift, sub, bead } from '../form.js'
export { Panels, sin, cos, PI, abs, sign, mix, seq, plus, unit, cross, dot, shift, sub, bead }
export const tau = 2 * PI
export const { max, min, hypot, exp, sqrt } = Math
export const black = 0x0d1115,
  seal = 0x17191d,
  sill = 0x262b2e,
  rubber = 0x16191d,
  nickel = 0xb2aba1,
  aluminium = 0x8b9192,
  gunmetal = 0x46494d,
  bone = 0xe4dec9
export const matte = 0,
  map = 1,
  speed = 2,
  rearGlass = 3,
  burr = 4,
  enamel = 5,
  chrome = 6,
  leather = 7,
  pilot = 8,
  knurl = 9,
  anodized = 10,
  weave = 11,
  cotton = 12,
  mesh = 13,
  twill = 14,
  coat = 15,
  glass = 16,
  dial = 17,
  legend = 18,
  bakelite = 19,
  leftGlass = 20,
  rightGlass = 21,
  plate = 22,
  louver = 23,
  needle = 24,
  frit = 25,
  alcantara = 26,
  hoodVent = 27,
  chronometer = 28
export const identity = (x, y, z) => [x, y, z]
export const anchor = (x, y, z, rx = 0, ry = 0, rz = 0, world = identity) => {
  const a = cos(rx),
    b = sin(rx),
    c = cos(ry),
    d = sin(ry),
    e = cos(rz),
    f = sin(rz)
  return (u, v, w = 0) => {
    const i = u * e - v * f,
      j = v * e + u * f
    const k = j * a - w * b,
      l = w * a + j * b
    return world(x + c * i + d * l, y + k, z - d * i + c * l)
  }
}
export const local = (p, x, y, z, rx, ry, rz) => anchor(x, y, z, rx, ry, rz, p)
export function rounded(w, h, r, segments = 6) {
  const a = w * 0.5,
    b = h * 0.5
  const radius = min(a, b, r)
  const ring = []
  for (let j = 0; j < 4; j++) {
    const xx = j === 0 || j === 3 ? 1 : -1,
      yy = j <= 1 ? 1 : -1
    for (let i = 0; i <= segments; i++) {
      const t = (j + i / segments) * PI * 0.5
      const x = xx * (a - radius) + cos(t) * radius,
        y = yy * (b - radius) + sin(t) * radius
      const p = ring.at(-1)
      if (!p || hypot(x - p[0], y - p[1]) > 0.0001) ring.push([x, y, cos(t), sin(t)])
    }
  }
  if (hypot(ring.at(-1)[0] - ring[0][0], ring.at(-1)[1] - ring[0][1]) > 0.0001) ring.push(ring[0])
  else ring[ring.length - 1] = ring[0]
  return ring
}
// Each control is [distance inward, depth, optional scale]. The same
// perimeter can carry the turned metal, its seal and a lens insert.
export function edge(B, p, w, h, r, profile, col, m = matte, n = 6) {
  const ring = rounded(w, h, r, n)
  B.patch(
    ring,
    profile,
    ([x, y, u, v], [t, z, q = 1]) => p((x - u * t) * q, (y - v * t) * q, z),
    col,
    m,
    true,
  )
}
export function face(B, p, w, h, r, col, m = matte, n = 6, region) {
  const ring = rounded(w, h, r, n)
  const i = B.positions.length / 3
  for (const [x, y] of ring) {
    B.positions.push(...p(x, y, 0))
    B.tints.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, m)
    B.uv.push(x / w + 0.5, y / h + 0.5)
  }
  const last = B.pole(i, ring.length - 1, p(0, 0, 0), col, m)
  B.uv[2 * last + 1] = 0.5
  if (region) placeUV(B, i, ...region)
}
export function placeUV(B, k, x = 0, y = 0, u = 1, v = 1) {
  for (let i = k * 2; i < B.uv.length; i += 2) {
    B.uv[i] = x + u * B.uv[i]
    B.uv[i + 1] = y + v * B.uv[i + 1]
  }
}
export function pad(B, p, w, h, d, r, b, col, m = matte, n = 5, both = false) {
  const a = min(b, d * 0.45, r * 0.91)
  edge(
    B,
    p,
    w,
    h,
    r,
    [
      [a, -d],
      [a * 0.294, -d + a * 0.294],
      [0, -d + a],
      [0, -a],
      [a * 0.293, -a * 0.293],
      [a, 0],
    ],
    col,
    m,
    n,
  )
  face(B, p, w - 2 * a, h - 2 * a, r - a, col, m, n)
  if (both) face(B, local(p, 0, 0, -d), w - 2 * a, h - 2 * a, r - a, col, m, n)
}
export function ring(B, p, r, profile, col, m = matte, n = 32) {
  B.patch(n, profile, (u, [q, z]) => p((r + q) * cos(u * tau), (r + q) * sin(u * tau), z), col, m, true)
}
export function disk(B, p, r, d, col, m = matte, n = 26, lip = 0.71) {
  const b = min(d * 0.392, lip)
  ring(
    B,
    p,
    r,
    [
      [-b, -d],
      [0, -d + b],
      [0, -b],
      [-b * 0.261, -b * 0.261],
      [-b, 0],
    ],
    col,
    m,
    n,
  )
  face(B, p, (r - b) * 2, (r - b) * 2, r - b, col, m, max(3, Math.round(n / 4)))
}
export function welt(B, curve, r, col, m = matte, segments = 6, closed = false) {
  bead(B, curve, r, col, m, segments, [0, 1, 0], closed)
}
export function stow(B, scale = 0.001) {
  const g = B.build()
  if (!g) return
  const pos = g.attributes.position.array
  for (let i = 0; i < pos.length; i++) pos[i] *= scale
  return g
}
export function stitch(B, path, thickness, col, m = cotton, step = 6.1) {
  let span = 0,
    current = 0
  const ends = [0]
  for (let i = 1; i < path.length; i++) {
    span += hypot(...sub(path[i], path[i - 1]))
    ends.push(span)
  }
  const samples = max(1, Math.round(span / step)),
    length = span / samples
  const point = (s) => {
    while (current + 2 < path.length && s > ends[current + 1]) current++
    const u = (s - ends[current]) / (ends[current + 1] - ends[current] || 1)
    return path[current].map((x, j) => mix(x, path[current + 1][j], u))
  }
  for (let i = 0; i < samples; i++) {
    const a = point((i + 0.093) * length),
      b = point((i + 0.777) * length)
    B.rod(a, b, thickness, col, m, 5)
  }
}
export const motifs = [
  // Dash, upholstery, piping, stitch, surround finish, colour, face, illumination, script
  [0x302f32, 0x252528, 0x534234, 0xaca299, burr, 0x5d3822, 0x171f24, 0xe4ded0, 'MARLOW'],
  [0x303133, 0x3d3933, 0x533626, 0xbc8f58, anodized, 0x757171, 0x20221e, 0xffad4d, 'FIELD'],
  [0x242832, 0x5e4532, 0x824527, 0xc3966c, burr, 0x966244, 0x12222f, 0xc5e3e6, 'ESTATE'],
  [0x2f333a, 0x303842, 0x885029, 0xd7985f, coat, 0x91472a, 0x24242a, 0xff7647, 'LARK'],
  [0x252831, 0x46332a, 0x986944, 0xe2ba8a, anodized, 0x777576, 0x1b252b, 0xe1eaea, 'NORTH'],
  [0x202328, 0x341e1d, 0x75251e, 0xbe7158, twill, 0x4e5052, 0x131619, 0xf68a5c, 'VELOCE'],
  [0x2c2b2a, 0x8f7558, 0x654931, 0xccae85, burr, 0x794527, 0x272723, 0xffeac4, 'SOVEREIGN'],
  [0x212733, 0x191f24, 0x194052, 0x7b9fa1, twill, 0x404748, 0x101b25, 0xaecfdb, 'SIX'],
]
export function spec(id) {
  const [skin, seat, pipe, thread, grain, fillet, ink, lit, badge] = motifs[id]
  const gt = id === 5 || id === 7,
    manual = id === 1 || id === 6 || id === 2 || gt
  const high = id === 1 || id === 4
  return {
    id,
    skin,
    seat,
    pipe,
    thread,
    grain,
    fillet,
    ink,
    lit,
    badge,
    gt,
    high,
    manual,
    estate: id === 2,
    lux: id === 6,
    utility: id === 1,
    small: id === 3,
  }
}
