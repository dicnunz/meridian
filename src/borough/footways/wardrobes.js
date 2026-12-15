// Heads and clothes have a common neck seam on each of the two
// mannequins. Pick the outfit independently from the sitter's face.
// Keep the original vertex, motion and index buffers for both meshes.
import { BufferGeometry } from 'three'
import { hash } from '../../land.js'
const shapes = [[], []]
const build = (i) => (i % 4 === 1 || i % 6 === 2 || i % 6 === 5 ? 1 : 0)
for (let i = 0; i < 24; i++) shapes[build(i)].push(i)
export function dressFor(id, actor) {
  const rack = shapes[build(id)]
  return rack[Math.floor(hash(actor, 42, 1831) * rack.length)]
}
const sections = new WeakMap()
function view(source, base, count) {
  const out = new BufferGeometry()
  for (let [key, attribute] of Object.entries(source.attributes)) out.setAttribute(key, attribute)
  out.setIndex(source.index)
  out.setDrawRange(base, count)
  return out
}
export function pieces(geo) {
  let parts = sections.get(geo)
  if (!parts) {
    const seam = geo.userData.neck.indices
    parts = { coat: view(geo, 0, seam), head: view(geo, seam, geo.index.count - seam) }
    sections.set(geo, parts)
  }
  return parts
}
export function blendSkin(tone, head, coat) {
  if (head === coat) return tone.set(1, 1, 1)
  const a = head.userData.neck.skin,
    b = coat.userData.neck.skin
  return tone.set(a[0] / b[0], a[1] / b[1], a[2] / b[2])
}
