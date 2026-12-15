import { pivot, bevel, patch, turned, pipe, pathOf } from '../../craft.js'
import { M, blade, circle, disc, jewel, remap } from '../../bell/iron.js'
import { tint } from '../bond.js'
import { hash } from '../../land.js'
export { pivot, bevel, patch, turned, pipe, pathOf, M, blade, circle, disc, jewel, remap, tint, hash }
export const { PI, cos, sin, hypot, min, max, sqrt, pow, abs, atan2 } = Math
export const tau = PI * 2,
  either = [-1, 1]
export const L = Object.freeze({
  oak: 140,
  plank: 141,
  panel: 142,
  iron: 143,
  copper: 144,
  grain: 145,
  jade: 146,
  brick: 147,
  plaster: 148,
  aggregate: 149,
  tile: 150,
  zellige: 151,
  canework: 152,
  marble: 153,
  leather: 154,
  linen: 155,
  chenille: 156,
  plaid: 157,
  carpet: 158,
  bed: 159,
  velvet: 160,
  printed: 161,
  corduroy: 162,
  damask: 163,
  paper: 164,
  gloss: 165,
  binding: 166,
  foliage: 167,
  lacquer: 168,
  opal: 169,
  light: 170,
  led: 171,
  wicker: 172,
  fabric: 173,
  glass: 174,
  back: 175,
  clay: 176,
  glaze: 177,
  render: 178,
  quartz: 179,
  etch: 180,
  knurl: 181,
  mirror: 182,
  disc: 183,
  album: 184,
  sound: 185,
  silk: 186,
  gold: 187,
  brushed: 188,
  bone: 189,
  scarf: 190,
  denim: 191,
  stone: 192,
  water: 193,
  basalt: 194,
  nickel: 195,
  enamel: 196,
  rib: 197,
  canvas: 198,
  switch: 199,
  plate: 200,
  clock: 201,
  tuner: 202,
  lift: 203,
  crest: 204,
  level: 205,
  letter: 206,
  door: 207,
  needle: 208,
  bedPrint: 209,
  dial: 210,
  signal: 211,
  rope: 212,
  portrait: 213,
  record: 214,
  steam: 215,
  flow: 216,
  parquet: 217,
  lamp: 218,
  cove: 219,
  periodical: 220,
  print: 221,
  soundLamp: 222,
  oakStripe: 223,
  shopLamp: 224,
  alcove: 225,
  split: 226,
})
export const chalk = 0xe3dac9,
  iron = 0x303432,
  steel = 0xabb4b1,
  ivory = 0xeee4d0,
  pale = 0xe6d3a4,
  white = 0xfff5d8,
  ink = 0x1e2022,
  jet = 0x101213,
  sage = 0x52634b,
  jade = 0x296359,
  rust = 0xad4e2b,
  umber = 0x71452c,
  cream = 0xffde99,
  cloth = 0xc8b48e,
  rose = 0x9b4936,
  bronze = 0x865632,
  gold = 0xd8aa59,
  brass = 0xbb8446,
  copper = 0xba6a39,
  ebony = 0x31201a,
  walnut = 0x855436,
  chestnut = 0x78442c,
  oak = 0xab774d,
  ash = 0xc89f6b,
  shine = 0xfff0c9,
  teal = 0x234842,
  slate = 0x394345,
  cloud = 0xd1d5ce,
  clay = 0xb16146
// Plane along X, with +Z pointing at the room.
export function front(B, x, y, z, w, h, c, m = 0, s = 1, t = 1) {
  const left = x - w * 0.5,
    right = x + w * 0.5,
    top = y + h * 0.5,
    low = y - h * 0.5
  B.quad([left, low, z], [right, low, z], [right, top, z], [left, top, z], c, m, w * s, h * t)
}
export function horizontal(B, x, y, z, w, d, c, m = 0, up = true) {
  const left = x - w * 0.5,
    right = x + w * 0.5,
    a = z + d * (up ? 0.5 : -0.5),
    b = z - d * (up ? 0.5 : -0.5)
  B.quad([left, y, a], [right, y, a], [right, y, b], [left, y, b], c, m, w, d)
}
export function soft(B, x, y, z, w, h, d, r, c, m) {
  bevel(B, x, y, z, w, h, d, r, c, m, { coarse: true })
}
export function bead(B, a, b, r, c = brass, m = M.brass, n = 7) {
  pipe(B, [a, b], r, c, m, n)
}
export function oval(B, x, y, z, rx, ry, rz, c, m, n = 11, k = 6, a = 0) {
  patch(
    B,
    n,
    k,
    (u, v) => {
      const th = tau * u,
        f = (v - 0.5) * PI,
        dx = sin(th) * cos(f),
        dy = sin(f),
        dz = cos(th) * cos(f)
      const rot = (x, y, z) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]
      const [sx, sy, sz] = rot(dx * rx, dy * ry, dz * rz)
      return [[x + sx, y + sy, z + sz], rot(dx / rx, dy / ry, dz / rz), u * tau * rx, v * PI * ry]
    },
    c,
    m,
  )
}
export function roundPath(w, d, r, n = 4) {
  const edge = []
  for (let i = 0; i < 4; i++) {
    const x = (i < 2 ? 1 : -1) * (w * 0.5 - r),
      z = (i === 0 || i === 3 ? 1 : -1) * (d * 0.5 - r)
    for (let j = 0; j <= n; j++) {
      let a = (i + j / n) * PI * 0.5
      edge.push([x + r * sin(a), z + r * cos(a)])
    }
  }
  edge.push(edge[0])
  return edge
}
export function lip(B, x, y, z, w, h, d, r, c = brass, m = M.brass, round = 0.004) {
  const pts = roundPath(w, h, r)
  pipe(
    B,
    pts.map(([u, v]) => [x + u, y + v, z]),
    round,
    c,
    m,
    d,
  )
}
// Apron, recessed panel and narrow projecting bead of a cabinet door.
export function panel(B, x, y, z, w, h, c, m = L.grain, band = 0.043) {
  const f = band
  B.box(x, y, z - 0.015, w, h, 0.021, c, m)
  for (let a of either) {
    B.box(x + a * (w - f) * 0.5, y, z, w === 0 ? 0 : f, h, 0.019, c, m)
    B.box(x, y + a * (h - f) * 0.5, z, w - 2 * f, f, 0.019, c, m)
    B.box(x + a * ((w - 0.006) * 0.5 - f), y, z - 0.002, 0.006, h - 2 * f, 0.012, tint(c, 1.052), m)
    B.box(x, y + a * ((h - 0.006) * 0.5 - f), z - 0.002, w - 2 * f - 0.007, 0.006, 0.012, tint(c, 1.052), m)
  }
}
export function pull(B, x, y, z, w, vertical = false, c = gold) {
  const point = (u, v) => [x + (vertical ? 0 : u), y + (vertical ? u : 0), z + v]
  const l = w * 0.5
  pipe(
    B,
    [
      point(-l, 0),
      point(-l, 0.026),
      point(-l + 0.005, 0.033),
      point(-l + 0.012, 0.036),
      point(l - 0.012, 0.036),
      point(l - 0.005, 0.033),
      point(l, 0.026),
      point(l, 0),
    ],
    0.0062,
    c,
    M.brass,
    7,
  )
  for (let side of either) disc(B, ...point(side * l, 0.002), 0.014, c, M.brass, 12)
}
export function turnedLeg(B, x, y, z, r, h, c = walnut, m = L.grain) {
  const v = (a, b) => [a * r, b * h]
  turned(
    B,
    x,
    y,
    z,
    [v(0.63, 0), v(0.66, 0.075), v(0.92, 0.731), v(0.98, 0.749), v(0.99, 0.801), v(0.93, 0.819), v(1, 1)],
    c,
    m,
    10,
  )
  B.tube(x, y, z, r * 0.686, h * 0.084, brass, M.brass, 10)
}
export function vector(face) {
  const d = hypot(...face) || 1
  return face.map((a) => a / d)
}
export function curve(p, q, t) {
  return p.map((v, i) => v + (q[i] - v) * t)
}
export function line(p, q) {
  return q.map((v, i) => v - p[i])
}
export function cross([a, b, c], [x, y, z]) {
  return [b * z - c * y, c * x - a * z, a * y - b * x]
}
export function sampled(B, n, k, pos, c, m, s = 1, t = 1) {
  // Keep the weave and the light on a common differentiable surface.
  const d = 0.000357
  patch(
    B,
    n,
    k,
    (u, v) => {
      const a = line(pos(u - d, v), pos(u + d, v)),
        b = line(pos(u, v - d), pos(u, v + d))
      const N = vector(cross(a, b))
      return [pos(u, v), N, s * u, t * v]
    },
    c,
    m,
  )
}
