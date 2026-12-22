import { shelter } from '../valley/fauna/shelter.js'
import { BufferAttribute } from 'three'
import { houndModel } from './coat.js'
const { min, max, round } = Math
// The entire working dog, including moving pendants and guard hair,
// fits in a metre either side of its origin. Keep 30 micron precision
// at the paw. Integer joint numbers alternate with byte weights.
export function packed(shape, level) {
  const g = houndModel(shape, level)
  const { position, normal, tint, joint, secondary } = g.attributes
  const n = position.count
  const coords = new Int16Array(n * 3)
  const shade = new Int8Array(n * 3)
  const paint = new Uint8Array(n * 4)
  const main = new Uint8Array(n)
  const bones = new Uint8Array(n * 4)
  const byte = (x) => round(255 * min(1, max(0, x)))
  for (let i = 0; i < n; i++) {
    const k = i * 4
    main[i] = joint.array[i]
    for (let j = 0; j < 3; j++) {
      coords[3 * i + j] = round(position.array[i * 3 + j] * 32767)
      shade[3 * i + j] = round(min(1, max(-1, normal.array[i * 3 + j])) * 127)
      paint[k + j] = byte(tint.array[k + j])
    }
    paint[k + 3] = round(tint.array[k + 3])
    bones[k] = secondary.array[k]
    bones[k + 1] = byte(secondary.array[k + 1])
    bones[k + 2] = secondary.array[k + 2]
    bones[k + 3] = min(255 - bones[k + 1], byte(secondary.array[k + 3]))
  }
  g.setAttribute('position', new BufferAttribute(coords, 3, true))
  g.setAttribute('normal', new BufferAttribute(shade, 3, true))
  g.setAttribute('joint', new BufferAttribute(main, 1))
  g.setAttribute('tint', new BufferAttribute(paint, 4))
  g.setAttribute('secondary', new BufferAttribute(bones, 4))
  return g
}
const coats = new Map()
export const canineKey = (shape, lod) => 'dog' + shape + lod
export function wardrobe() {
  const list = []
  for (let lod = 0; lod < 3; lod++)
    for (let k = 0; k < 3; k++) list.push([packed(k, lod), null, canineKey(k, lod)])
  return list
}
export function model(shape, level) {
  const key = canineKey(shape, level)
  if (!coats.has(key)) coats.set(key, shelter(packed(shape, level), 4 + shape, level))
  return coats.get(key)
}
export function receiveHounds(rows) {
  for (let [g, , key] of rows)
    if (!coats.has(key)) coats.set(key, shelter(g, 4 + Number(key[3]), Number(key[4])))
}
