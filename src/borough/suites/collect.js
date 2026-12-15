// The small press from the markets also prints the books, pottery
// and keepsakes in a residence. Transform cached workshop vertices
// into one local mesh, even when every slot holds a different object.
import { Slab } from '../../bell/slab.js'
import { plate } from '../stores/stock.js'
import { catalogue } from '../stores/wares.js'

const { min, max, sin, cos, abs, round } = Math
const moulds = new Map()
function mould(kind) {
  let item = moulds.get(kind)
  if (!item) {
    item = plate(kind, catalogue[kind], (b) => {
      b.seal()
      return [b, null, {}]
    })
    moulds.set(kind, item)
  }
  return item
}
export const kiln = () => new Slab({})
export function stamp(B, kind, x, y, z, angle = 0, scale = 1, variant = 0, style = {}) {
  const {
    w,
    h,
    d,
    item: [b],
  } = mould(kind)
  let [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale]
  const c = cos(angle) * B.a - sin(angle) * B.b,
    s = sin(angle) * B.a + cos(angle) * B.b
  const [X, Y, Z] = B.point(x, y, z)
  const tint = style.tint?.map((v) => round(255 * v))
  const base = B.count,
    stop = base + b.count
  while (B.size < stop) B.reserve()
  if (b.normals && !B.normals) B.normals = new Int8Array(B.size * 12)
  for (let i = 0, j = base * 12; i < b.count * 12; i += 3, j += 3) {
    const u = b.p[i] * sx,
      v = b.p[i + 1] * sy,
      t = b.p[i + 2] * sz
    B.p[j] = X + u * c + t * s
    B.p[j + 1] = Y + v
    B.p[j + 2] = Z + t * c - u * s
    if (!b.normals) continue
    const l = b.normals[i],
      m = b.normals[i + 1],
      n = b.normals[i + 2]
    B.normals[j] = round(l * c + n * s)
    B.normals[j + 1] = m
    B.normals[j + 2] = round(n * c - l * s)
  }
  B.c.set(b.c.subarray(0, b.count * 16), base * 16)
  if (tint) {
    for (let j = base * 16; j < stop * 16; j += 4)
      if (B.c[j + 3] === 127 || B.c[j + 3] === 135) B.c.set(tint, j)
  }
  B.st.set(b.st.subarray(0, b.count * 8), base * 8)
  B.facets.set(b.facets.subarray(0, b.count), base)
  B.count = stop
  B.uvEnd = stop * 8
  B.colourEnd = stop * 16
  B.i.length = stop * 6
  // Chart values are at most 7168 in Y. Reserve a high bit for a
  // cabinet edition and still call into the volume for indirect light.
  const code = 16384 + (style.on === false ? 2048 : 0) + (tint ? 4096 : 0) + (variant & 1023)
  ;(B.editions ??= []).push([base, stop, code])
  if (style.shadow !== false)
    occlusion(B, x, y, z, w * sx * 0.538, d * sz * 0.538, angle, style.dark ?? 0.47)
  return { w: w * sx, h: h * sy, d: d * sz }
}
export function seal(B) {
  B.seal()
  if (!B.editions?.length) return
  const g = (B.indirect = new Uint16Array(B.count * 8))
  for (let [start, stop, code] of B.editions) {
    for (let j = start * 8 + 1; j < stop * 8; j += 2) g[j] = code
  }
}
export function occlusion(B, x, y, z, w, d, a = 0, strength = 0.47) {
  const S = (B.contact ??= new Slab({}))
  const [X, Y, Z] = B.point(x, y + 0.0015, z)
  const c = B.a * cos(a) - B.b * sin(a),
    s = B.a * sin(a) + B.b * cos(a)
  const at = (i, j) => [X + i * w * c * 1.41 + j * d * s * 1.41, Y, Z + j * d * c * 1.41 - i * w * s * 1.41]
  const tone = min(255, round(strength * 255)) << 16
  S.quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), tone)
}
export function footprint(kind) {
  const { w, h, d } = mould(kind)
  return { w, h, d }
}
