// Order the dashboard index once in the workshop. With the driver
// looking through the windscreen we can select a conservative prefix
// and skip the seats, centre console, headliner and much of both doors
// without extra draw calls, geometry buffers or per-frame uploads.
import { Matrix4 } from 'three'
const { max, min, abs, floor } = Math
const pitch = 0.129,
  aspect = 1.74,
  scale = 24,
  last = 110
// The driver can lean under acceleration or roll. Extend both sides of
// all clip planes by the full allowed movement of the eye (metres).
const pad = 0.075
function order(g) {
  const p = g.attributes.position.array,
    index = g.index.array
  const bins = new Uint8Array(index.length / 3)
  const spans = new Array(last + 1).fill(0)
  for (let i = 0; i < index.length; i += 3) {
    let lowX = Infinity,
      highX = -Infinity,
      lowY = Infinity,
      highY = -Infinity,
      depth = -Infinity
    for (let v = 0; v < 3; v++) {
      const j = index[i + v] * 3,
        x = p[j],
        y = p[j + 1],
        z = p[j + 2],
        h = y - z * pitch
      lowX = min(lowX, x)
      highX = max(highX, x)
      lowY = min(lowY, h)
      highY = max(highY, h)
      depth = max(depth, -z - pitch * y)
    }
    const wide = max(0, lowX - pad, -highX - pad, aspect * (lowY - pad), aspect * (-highY - pad))
    const slot = depth <= -pad ? last : min(last, floor((scale * wide) / (depth + pad)))
    spans[slot] += 3
    bins[i / 3] = slot
  }
  for (let i = 1; i <= last; i++) spans[i] += spans[i - 1]
  const order = index.slice(),
    end = spans.slice()
  for (let i = index.length - 3; i >= 0; i -= 3) {
    const j = (end[bins[i / 3]] -= 3)
    index[j] = order[i]
    index[j + 1] = order[i + 1]
    index[j + 2] = order[i + 2]
  }
  return spans
}
export function orderCabin(g) {
  g.userData.sectors = order(g)
}
const local = new Matrix4()
export function cone(camera, matrixWorld) {
  const p = camera.projectionMatrix.elements
  const e = local.copy(matrixWorld).invert().multiply(camera.matrixWorld).elements
  if (max(abs(e[12]), abs(e[13] - pitch * e[14]), abs(e[14] + pitch * e[13])) > pad - 0.0002) return last
  let bound = 0
  // Over a convex frustum whose four rays have positive forward depth,
  // each linear ratio reaches its maximum on one of those corner rays.
  for (let i = 0; i < 4; i++) {
    const a = ((i & 1 ? 1 : -1) + p[8]) / p[0],
      b = ((i & 2 ? 1 : -1) + p[9]) / p[5]
    const x = a * e[0] + b * e[4] - e[8],
      y = a * e[1] + b * e[5] - e[9],
      z = a * e[2] + b * e[6] - e[10]
    const d = -z - y * pitch
    if (!(d > 1e-5)) return last
    bound = max(bound, abs(x) / d, (aspect * abs(y - z * pitch)) / d)
  }
  return min(last, floor(scale * bound + 0.002))
}
export function cropCabin(renderer, scene, camera, g) {
  const ends = g.userData.sectors
  g.setDrawRange(0, ends ? ends[cone(camera, this.matrixWorld)] : Infinity)
}
