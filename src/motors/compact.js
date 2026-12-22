// The expensive nearby bodies and their glazing run on the normal
// material. Store positions within 42 microns, the normal and UV as fixed
// point, the colour as bytes, and leave the axle/blink payload intact.
// Unlike half-floats this resolves an offset even on the lower valance.
import { BufferAttribute } from 'three'
import { library } from '../archive.js'
import { halfTrack } from './platform.js'
let charts
function table() {
  if (charts) return charts
  if (typeof coachLight === 'undefined' || !coachLight) return []
  const bytes = library(coachLight)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const data = []
  let start = 0
  while (start < bytes.length) {
    const count = view.getUint32(start, true)
    const faces = view.getUint32(start + 4, true)
    start += 8
    const samples = bytes.subarray(start, start + count)
    start += count
    data.push({ count, faces, samples })
  }
  if ((data.length !== 16 && data.length !== 32) || start !== bytes.length)
    throw Error('Invalid coach lighting tables')
  return (charts = data)
}
const { round } = Math
function fixed(attribute, scale, normalized = false) {
  const src = attribute.array
  const dest = new Int16Array(src.length)
  for (let j = 0; j < src.length; j++) dest[j] = round(src[j] * scale)
  return new BufferAttribute(dest, attribute.itemSize, normalized)
}
function coordinates(g, position) {
  const src = position.array
  const p = new Int16Array(src.length)
  for (let i = 0; i < p.length; i += 3) {
    p[i] = round(src[i] * 24800)
    p[i + 1] = round((src[i + 1] - 0.985) * 31200)
    p[i + 2] = round(src[i + 2] * 12000)
  }
  g.setAttribute('position', new BufferAttribute(p, 3))
  // Within the tiny knurls and facial details the occasional adjacent
  // pair resolves to one sample. Skip the resulting zero-width triangle.
  const ix = g.index.array
  let k = 0
  for (let j = 0; j < ix.length; j += 3) {
    const a = 3 * ix[j],
      b = 3 * ix[j + 1],
      c = 3 * ix[j + 2]
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2]
    if (ux * vy === uy * vx && uy * vz === uz * vy && ux * vz === uz * vx) continue
    ix[k++] = ix[j]
    ix[k++] = ix[j + 1]
    ix[k++] = ix[j + 2]
  }
  if (k < ix.length) g.setIndex(new BufferAttribute(ix.subarray(0, k), 1))
}
export function pack(g, id, data) {
  if (!g) return
  const { position, normal, uv, tint } = g.attributes
  const { count } = position
  // Bounds must remain in metres even when a view reuses the draw buffers.
  g.computeBoundingSphere()
  const table = data?.count === count && data?.faces * 3 === g.index.count ? data.samples : null
  const rgba = new Uint16Array(count * 4)
  const address = (round(halfTrack(id) * 1000) - 768) * 256
  const k = tint.array
  for (let i = 0; i < count; i++) {
    const j = i * 4
    const cast = round(k[j + 3])
    rgba[j] = round(k[j] * 255) + round(k[j + 1] * 255) * 256
    rgba[j + 1] = round(k[j + 2] * 255) + (table ? table[i] : 63) * 256
    rgba[j + 2] = 32768 + round((k[j + 3] - cast) * 65536)
    rgba[j + 3] = address + cast
  }
  coordinates(g, position)
  g.setAttribute('normal', fixed(normal, 32767, true))
  g.setAttribute('uv', fixed(uv, 10500))
  g.setAttribute('tint', new BufferAttribute(rgba, 4))
  g.userData.forged = true
  if (table) g.userData.measured = true
}
export function panelLight(id, part) {
  return table()[16 + id * 2 + part]
}
export function compactCar(shape, id, parked) {
  const chart = table()[id * 2 + (parked ? 0 : 1)]
  pack(shape.body, id, chart)
  pack(shape.windows, id, null)
  return shape
}
