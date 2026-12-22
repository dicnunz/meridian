import { profile } from './profile.js'
import { library } from '../../archive.js'
import { linings } from './speech.js'
// The middle-distance model reuses original points on the actual
// head and the corresponding points on all twelve expression bases.
// Material seams, registration around the lids and the shirt hem
// survive the change of mesh.
export function middleHead(source) {
  const bytes = library(profile)
  const u = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
  const count = u[0]
  const pick = u.subarray(1, count + 1),
    indices = u.subarray(1 + count)
  const proxy = new Int32Array(source.count).fill(-1)
  for (let i = 0; i < count; i++) proxy[pick[i]] = i
  function subset(a, stride) {
    const b = new a.constructor(count * stride)
    for (let i = 0; i < count; i++)
      for (let j = 0; j < stride; j++) b[i * stride + j] = a[pick[i] * stride + j]
    return b
  }
  return {
    count,
    indices,
    proxy,
    lining: subset(linings(source), 1),
    coord: subset(source.coord, 2),
    collar: subset(source.collar, 1),
    colors: subset(source.colors, 3),
    mesh: source.mesh.map((a) => subset(a, 3)),
  }
}
