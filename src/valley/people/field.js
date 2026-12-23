// Cosine-weighted exposure in the unposed head joint. The first two
// directional moments point towards unobstructed light along the surface.
// A camera can circle a resident while an eyelid, fringe or ear is in
// shade. The material stays anchored to the resident through those turns.
import { meshBytes } from '../../archive.js'
const materials = [9, 8, 11, 12, 13, 10]
let actors
export function readFaces(data) {
  const bytes = meshBytes(data)
  const words = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
  let at = 0
  const library = Array.from({ length: 48 }, () => {
    const record = []
    for (let k of materials) {
      const n = words[at++]
      record[k] = words.subarray(at, at + n)
      at += n
    }
    return record
  })
  if (at !== words.length) throw Error('Bad portrait table')
  return library
}
export function dressFace(g, first, id, level) {
  // Source geometry is read without the lighting table while rebaking.
  if (!level || !Array.isArray(headData) || !headData[3]) return
  actors ??= readFaces(headData[3])
  const exposure = actors[(2 - level) * 24 + (id % 24)]
  const { joint, normal, tint, alternate, position } = g.attributes
  const next = new Int32Array(14)
  let hair = 0
  for (let i = first; i < joint.count; i++)
    if (joint.getX(i) === 2 && Math.round(tint.getW(i)) === 11) hair++
  const okHair = hair === exposure[11].length
  const gain = [0, 0, 0, 0, 0, 0, 0, 0, 0.571, 0.737, 0.35, 0.599, 0.452, 0.431]
  for (let i = first; i < joint.count; i++) {
    if (joint.getX(i) !== 2) continue
    const k = Math.round(tint.getW(i)),
      block = exposure[k]
    if (!block || (k === 11 && !okHair)) continue
    const word = block[next[k]++]
    if (word === undefined) continue
    // Vertices under the jaw follow the shoulders independently.
    // Fade the head-space directional field before the two-bone seam.
    const amount = k === 9 ? Math.max(0, Math.min(1, (position.getY(i) + 0.036) / 0.051)) : 1
    const weight = amount * amount * (3 - 2 * amount)
    const lost = (1 - (word & 63) / 63) * gain[k] * weight
    // Some red light penetrates the skin, especially in tight folds.
    tint.array[4 * i] *= 1 - lost * (k === 9 ? 0.872 : 1)
    tint.array[4 * i + 1] *= 1 - lost
    tint.array[4 * i + 2] *= 1 - lost * (k === 9 ? 0.989 : 1)
    if (!alternate) continue
    // Bind the bent normal in the secondary weight slot. Heads never
    // need a second bone here, the collar takes its weight from tint.w.
    const x = normal.getX(i),
      y = normal.getY(i),
      z = normal.getZ(i)
    const v = Math.abs(y) < 0.926
    const r = 1 / (Math.hypot(v ? x : y, z) || 1)
    const tx = v ? -r * z : 0,
      ty = v ? 0 : r * z,
      tz = v ? r * x : -r * y
    const a = (weight * (((word >> 6) & 31) - 16)) / 69,
      b = (weight * ((word >> 11) - 16)) / 69
    alternate.setXYZW(
      i,
      a * tx + b * (y * tz - z * ty),
      a * ty + b * (z * tx - x * tz),
      a * tz + b * (x * ty - y * tx),
      lost,
    )
  }
}
export const upperLight = `
float keySide(mat3 pose,vec4 guide){
   vec3 centre=pose*guide.xyz;
   float direct=dot(centre,sun)*day*(1.-.81*storm);
   float sky=centre.y*(.92+.17*storm);
   return clamp(1.+sky+1.84*direct,.581,1.327);
}
`
