import { meshBytes } from '../../archive.js'
let styles
export function readGrooms(packet) {
  const bytes = meshBytes(packet),
    data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let off = 0
  const library = Array.from({ length: 14 }, () => {
    const n = data.getUint16(off, true)
    const count = data.getUint16(off + 2, true)
    off += 4
    const flow = new Int8Array(bytes.buffer, bytes.byteOffset + off, n * 3)
    const grain = new Int8Array(bytes.buffer, bytes.byteOffset + off + n * 3, n * 3)
    off += n * 6
    return { flow, n, count, grain }
  })
  if (off !== bytes.length) throw Error('Invalid hair record')
  return library
}
export function layHair(B, begin, style, size) {
  if (!Array.isArray(headData) || !headData[4]) return
  styles ??= readGrooms(headData[4])
  const { n, flow, grain } = styles[style]
  if (n !== size) throw Error('Groom shape mismatch')
  B.motion.fibres ??= []
  B.motion.fibres.push({ flow, grain, begin })
}
