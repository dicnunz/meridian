import { meshBytes } from '../../archive.js'
let styles
const rows = 7,
  stride = 2 + rows * 10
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
    const chart = new DataView(bytes.buffer, bytes.byteOffset + off, count * stride)
    off += count * stride
    return { flow, n, count, grain, chart }
  })
  if (off !== bytes.length) throw Error('Invalid hair record')
  return library
}
export function layHair(B, begin, style, size, idx, tone, hat) {
  if (!Array.isArray(headData) || !headData[4]) return
  styles ??= readGrooms(headData[4])
  const { n, flow, grain, count, chart } = styles[style]
  if (n !== size) throw Error('Groom shape mismatch')
  B.motion.fibres ??= []
  B.motion.fibres.push({ flow, grain, begin })
  if (count && !hat) weave(B, begin, idx, tone, chart, count)
}

// Each small ribbon grows out of the morphed haircut. Keep the same
// joint, hair dye and shoulder response as the lock directly beneath.
function weave(B, origin, indices, tone, data, count) {
  const start = B.pos.length / 3,
    size = count * rows * 2
  const flow = new Int8Array(3 * size)
  const grain = new Int8Array(3 * size)
  const uv = new Uint16Array(2 * size)
  const mat = B.tint[4 * origin + 3] + 3
  let k = 0,
    at = 0
  const P = B.pos
  const c = new Float32Array(3),
    w = new Float32Array(3)
  for (let strand = 0; strand < count; strand++) {
    const bright = data.getUint8(at++) / 128
    const seed = (data.getUint8(at++) % 254) - 127
    for (let j = 0; j < rows; j++) {
      const t = data.getUint16(at, true) * 3
      const a = (origin + indices[t]) * 3,
        b = (origin + indices[t + 1]) * 3,
        e = (origin + indices[t + 2]) * 3
      const u = data.getUint8(at + 2) / 255,
        v = data.getUint8(at + 3) / 255
      for (let q = 0; q < 3; q++) {
        c[q] = P[a + q] * u + P[b + q] * v + P[e + q] * (1 - u - v) + data.getInt8(at + 4 + q) * 0.0002
        w[q] = data.getInt8(at + 7 + q) * 0.00004
      }
      at += 10
      const left = B.vertex(c[0] - w[0], c[1] - w[1], c[2] - w[2], tone, mat, bright)
      B.vertex(c[0] + w[0], c[1] + w[1], c[2] + w[2], tone, mat, bright)
      uv[k * 2 + 2] = 65535
      uv[k * 2 + 1] = uv[k * 2 + 3] = Math.round((65535 * j) / (rows - 1))
      flow[k * 3] = flow[k * 3 + 3] = seed
      if (j > 0) B.index.push(left - 2, left - 1, left, left, left - 1, left + 1)
      k += 2
    }
    for (let j = k - 2 * rows; j < k; j += 2) {
      const a = (start + Math.max(j - 2, k - 2 * rows)) * 3,
        b = (start + Math.min(j + 2, k - 2)) * 3
      const x = P[b] + P[b + 3] - P[a] - P[a + 3]
      const y = P[b + 1] + P[b + 4] - P[a + 1] - P[a + 4]
      const z = P[b + 2] + P[b + 5] - P[a + 2] - P[a + 5]
      const d = 127 / (Math.sqrt(x * x + y * y + z * z) || 1)
      grain[j * 3] = grain[j * 3 + 3] = Math.round(d * x)
      grain[j * 3 + 1] = grain[j * 3 + 4] = Math.round(d * y)
      grain[j * 3 + 2] = grain[j * 3 + 5] = Math.round(d * z)
    }
  }
  B.motion.fibres.push({ flow, grain, begin: start })
  B.motion.layers.push({ begin: start, uv })
}
