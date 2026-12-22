// Keep the survey coordinates, printing UVs and lightmap addresses at
// their original precision. Pigment is already eight bits per channel.
// The last byte identifies the material. Passing it as an unnormalised
// attribute keeps the identity exact even in a moving shadow program.
import { stride } from './casting.js'

export function forge(part) {
  const src = part.data
  const n = src.length / stride
  const data = new Float32Array(n * 7)
  const ink = new Uint8Array(n * 4)
  const facing = new Int16Array(n * 3)
  for (let i = 0; i < n; i++) {
    const j = i * stride,
      k = i * 7
    data[k] = src[j]
    data[k + 1] = src[j + 1]
    data[k + 2] = src[j + 2]
    data[k + 3] = src[j + 6]
    data[k + 4] = src[j + 7]
    data[k + 5] = src[j + 12]
    data[k + 6] = src[j + 13]
    for (let d = 0; d < 3; d++) {
      ink[i * 4 + d] = Math.round(src[j + 8 + d] * 255)
      facing[i * 3 + d] = Math.round(Math.max(-1, Math.min(1, src[j + 3 + d])) * 32767)
    }
    ink[i * 4 + 3] = src[j + 11]
  }
  return { data, ink, facing }
}
