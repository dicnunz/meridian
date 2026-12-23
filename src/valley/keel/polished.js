// Static boats and piers are quantised independently so the forward
// edge of each knurled screw survives the scale of the larger wharf.
import * as T from 'three'
import { library } from '../../archive.js'
export function unpackYard(packet) {
  const data = packet instanceof Uint8Array ? packet : library(packet)
  let ptr = 0
  function take(type, n) {
    const out = new type(data.buffer, data.byteOffset + ptr, n)
    ptr += n * type.BYTES_PER_ELEMENT
    ptr = (ptr + 3) & ~3
    return out
  }
  const [version, count] = take(Uint32Array, 2)
  if (version !== 345786 || count !== 5) throw Error('Wrong marine casting')
  const out = []
  for (let j = 0; j < count; j++) {
    const [n, n0, n1, n2] = take(Uint32Array, 4),
      l = n0 + n1 + n2
    const [a, b, c, w, h, d] = take(Float32Array, 6)
    const g = new T.BufferGeometry()
    function restore(width, C, unit, name) {
      const codes = take(C, width * n)
      const values = new C(width * n)
      for (let i = 0; i < width; i++) {
        let v = 0
        for (let k = 0; k < n; k++) {
          const x = codes[k + i * n]
          v += x
          values[k * width + i] = v
        }
      }
      if (name) g.setAttribute(name, new T.BufferAttribute(values, width, unit))
      return values
    }
    const xyz = restore(3, Uint16Array, false),
      pos = new Float32Array(n * 3)
    for (let k = 0; k < n * 3; k += 3) {
      pos[k] = a + xyz[k] * w
      pos[k + 1] = b + xyz[k + 1] * h
      pos[k + 2] = c + xyz[k + 2] * d
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    restore(3, Int8Array, true, 'normal')
    restore(2, Uint16Array, true, 'uv')
    restore(4, Uint8Array, true, 'tint')
    restore(2, Uint8Array, true, 'reach')
    const idx = n > 65535 ? new Uint32Array(l) : new Uint16Array(l)
    const lo = take(Uint16Array, l)
    const hi = n > 65535 ? take(Int8Array, l) : null
    for (let i = 0, v = 0; i < l; i++) {
      v += hi ? lo[i] + 65536 * hi[i] : lo[i]
      idx[i] = v
    }
    g.setIndex(new T.BufferAttribute(idx, 1))
    g.userData.cuts = [n0, n0 + n1, l]
    g.computeBoundingSphere()
    g.computeBoundingBox()
    out.push(g)
  }
  if (ptr !== data.length) throw Error('Incomplete marine casting')
  return out
}
