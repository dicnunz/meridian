import { meshBytes } from '../../archive.js'
import { smooth } from '../../land.js'
let stock
export function hide(b, lod) {
  if (!stock) {
    const data = meshBytes(dairyData)
    const layout = new Uint16Array(data.buffer, data.byteOffset, data.length / 2)
    const lower = meshBytes(dairyData[3])
    let f = 0
    let k = 0
    stock = Array.from({ length: 3 }, () => {
      const points = layout[k++],
        faces = layout[k++]
      const rest = new Int16Array(data.buffer, data.byteOffset + 2 * k, 3 * points)
      k += 3 * points
      const index = layout.subarray(k, k + 3 * faces)
      k += 3 * faces
      const ankle = lower.subarray(f, f + points)
      f += points
      return { rest, index, ankle }
    })
    if (k !== layout.length) throw new Error('Incomplete pasture rig')
  }
  let { rest, index } = stock[lod]
  b.rest()
  b.joint = 0
  const start = b.nodes.length
  for (let i = 0; i < rest.length; i += 3)
    b.vertex(rest[i] / 18000, rest[i + 1] / 18000, rest[i + 2] / 18000, 0xfff9e4, 11)
  for (let i of index) b.index.push(start + i)
  return stock[lod].ankle
}
// Only the nearest leg reaches a point on the flank. Its influence
// was solved along the surface from the four independent knees.
export function weight(x, y, z, leg) {
  const fore = z > 0
  const arm = 7 + (x > 0 ? 2 : 0) + (fore ? 0 : 4)
  if (y < 0.288 && leg > 0) return [arm + 1, 15 + (arm - 7) / 2, 1 - smooth(0.112, 0.257, y), 0, 1 - leg]
  if (y <= 0.524 && leg > 0) return [arm + 1, arm, leg * smooth(0.385, 0.513, y), 0, 1 - leg]
  if (z < 0.214) return [arm, 0, 1 - leg, 0, 0]
  const shoulder = smooth(0.211, 0.359, Math.abs(x)) * (1 - smooth(0.683, 0.94, z))
  const neck = smooth(0.304, 1.064, z + 0.271 * (y - 1.16) - 0.077 * shoulder) * smooth(0.571, 0.991, y)
  const head = smooth(0.883, 1.183, z + 0.351 * (y - 1.39))
  if (leg > 0) return [1, arm, leg, 0, (1 - leg) * (1 - neck)]
  return [1, 2, head, 0, (1 - head) * (1 - neck)]
}
