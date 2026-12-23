// Keep the measured wedges on either side of a shop entrance together.
// Use one set of coordinates for the entire frontage, including the three
// adjoining strips and across changes of crossfall. The other dimension
// follows the house, not the line of the (often curved) storm drain.
import { BufferGeometry, BufferAttribute } from 'three'
const { round, min, max } = Math
function mm(v) {
  return min(32767, max(-32767, round(v * 1000)))
}

export function flagstone(B, span, a, b, c, d, left, right) {
  const bed = (B.stones ??= { xyz: [], survey: [], dye: [], course: [], index: [] })
  const { tint, seed, material, width, centre, base, shelter } = span
  const k = bed.xyz.length / 3
  for (const p of [a, b, c, d]) {
    bed.xyz.push(...B.point(...p))
    bed.survey.push(
      mm(p[0] - centre),
      mm(p[2] - base),
      mm((p === a || p === d ? left : right) - p[2]),
      mm(width * 0.5),
    )
    bed.dye.push((tint >> 16) & 255, (tint >> 8) & 255, tint & 255, material)
    bed.course.push(seed & 65535, round(shelter * 1000))
  }
  bed.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
}
// Follow the sampled curve of a public kerb. The last four values in a
// survey point measure the local footprint without a world-space offset.
export function court(B, a, b, c, d, seed, trees, style) {
  const bed = (B.stones ??= { xyz: [], survey: [], dye: [], course: [], index: [] })
  const k = bed.xyz.length / 3
  for (const p of [a, b, c, d]) {
    bed.xyz.push(p[0], p[1], p[2])
    bed.survey.push(mm(p[3]), mm(p[4]), mm(p[5]), mm(p[6]))
    bed.dye.push(146, 139, 123, style)
    bed.course.push(seed, round(trees * 1000))
  }
  bed.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
}
export function pavingBed(bed) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(bed.xyz), 3))
  g.setAttribute('court', new BufferAttribute(new Int16Array(bed.survey), 4))
  g.setAttribute('stone', new BufferAttribute(new Uint8Array(bed.dye), 4))
  g.setAttribute('blockCode', new BufferAttribute(new Uint16Array(bed.course), 2))
  g.setIndex(bed.index)
  g.userData.bounds = []
  g.userData.roofs = []
  return g
}
