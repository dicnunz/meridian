import { BufferAttribute } from 'three'
import { meshBytes } from '../../archive.js'
let coats
export function shelter(g, type, level) {
  // Model authoring tools operate on the unshaded asset. In the
  // game all residents share a single read-only table on the main thread.
  if (typeof fleeceData === 'undefined') return g
  if (!coats) {
    const data = meshBytes(fleeceData)
    const sizes = new DataView(data.buffer, data.byteOffset, data.length)
    let k = 0
    coats = Array.from({ length: 21 }, () => {
      const n = sizes.getUint32(k, true)
      k += 4
      const values = data.subarray(k, k + n)
      k += n
      return new BufferAttribute(values, 1, true)
    })
    if (k !== data.length) throw Error('Incomplete animal lighting')
  }
  const attr = coats[3 * type + level]
  if (attr.count !== g.attributes.position.count) throw Error('Outdated animal lighting')
  g.setAttribute('undercoat', attr)
  return g
}
