import {
  Box3,
  Vector3,
  Sphere,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
} from 'three'
import { R } from '../land.js'
import { bell } from '../bell/survey.js'
const { floor, cos, sin, min, max } = Math
export const stride = 12
// In survey space. +Z is the public face and +X its left hand end
// when facing out. The last five values belong to the artist.
export const placement = (x, y, z, a = 0, k = 0, u = 0, v = 0, w = 0, f = 0, sx = 1, sy = 1, sz = 1) => [
  x,
  y,
  z,
  a,
  sx,
  sy,
  sz,
  k,
  u,
  v,
  w,
  f,
]
export function scopeOf(meshes, pad = 0.081) {
  const bounds = new Box3()
  for (let g of meshes) {
    if (!g.boundingBox) g.computeBoundingBox()
    bounds.union(g.boundingBox)
  }
  const q = bounds.getCenter(new Vector3()),
    s = bounds.getSize(new Vector3()).multiplyScalar(0.5)
  return [q.x, q.y, q.z, s.x + pad, s.y + pad, s.z + pad]
}
export function ordinate(r, scope) {
  const x = scope[0] * r[4],
    y = scope[1] * r[5],
    z = scope[2] * r[6]
  const c = cos(r[3]),
    s = sin(r[3])
  const disc = Math.hypot(scope[3] * r[4], scope[4] * r[5], scope[5] * r[6])
  return [x * c + z * s + r[0], y + r[1], z * c - x * s + r[2], disc]
}
function covering(discs) {
  let x = Infinity,
    y = x,
    z = x,
    X = -x,
    Y = -y,
    Z = -z
  for (let [u, v, w, r] of discs) {
    x = min(x, u - r)
    y = min(y, v - r)
    z = min(z, w - r)
    X = max(X, u + r)
    Y = max(Y, v + r)
    Z = max(Z, w + r)
  }
  return [(x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5, 0.5 * Math.hypot(X - x, Y - y, Z - z)]
}
export function layoutRows(input, scope, pitch = 78) {
  const regions = new Map()
  for (let row of input) {
    const b = ordinate(row, scope)
    const key = floor(b[0] / pitch) + floor(b[2] / pitch) * 8192
    let cell = regions.get(key)
    if (!cell) regions.set(key, (cell = { key, props: [], discs: [] }))
    cell.props.push(row)
    cell.discs.push(b)
  }
  const n = input.length,
    places = new Float32Array(n * stride),
    discs = new Float32Array(n * 4)
  const spans = [],
    boxes = []
  let index = 0,
    top = 0
  for (let { props, discs: items } of [...regions.values()].sort((a, b) => a.key - b.key)) {
    const box = covering(items)
    boxes.push(box)
    for (let j = 0; j < items.length; j++) {
      places.set(props[j], index * stride)
      discs.set(items[j], index * 4)
      top = max(top, items[j][3])
      index++
    }
    spans.push(...box, index)
  }
  return { places, discs, n, top, spans: new Float32Array(spans), total: covering(boxes) }
}
const sphere = new Sphere()
function visible(planes, x, y, z, rad, Y) {
  const a = x / R,
    s = sin(a * 0.5),
    r = R - Y
  sphere.center.set(r * sin(a), y + 2 * r * s * s, z)
  sphere.radius = rad * 1.013 + 0.001
  return planes.intersectsSphere(sphere)
}
export function possible(total, eye, far, planes = null) {
  const x = total[0] - (eye.x - bell.x),
    y = total[1] - eye.y,
    z = total[2] - (eye.z - bell.z)
  const r = total[3]
  return (
    far > 0 && x * x + y * y + z * z < (far + r) ** 2 && (!planes || visible(planes, x, y, z, r, total[1]))
  )
}
// The broad and detailed models share the exact same bound per address.
// Otherwise turning at an intersection can leave an empty strip between
// the two ranges. Keep a compact, ordered list for the GPU.
export function drawList(g, layout) {
  const mesh = new InstancedBufferGeometry()
  mesh.setIndex(g.index)
  for (let [name, attr] of Object.entries(g.attributes)) mesh.setAttribute(name, attr)
  const { places, n, discs, spans } = layout
  const data = new InstancedInterleavedBuffer(new Float32Array(n * stride), stride)
  data.setUsage(DynamicDrawUsage)
  const names = ['siting', 'stretch', 'detail']
  for (let k = 0; k < 3; k++)
    mesh.setAttribute(names[k], new InterleavedBufferAttribute(data, 4, k * 4, false))
  mesh.instanceCount = 0
  const ids = new Uint32Array(n)
  function select(eye, planes, near, far, screen = null) {
    const u = eye.x - bell.x,
      v = eye.y,
      w = eye.z - bell.z
    let count = 0,
      first = 0,
      dirty = false
    if (far > near)
      for (let a = 0; a < spans.length; a += 5) {
        const end = spans[a + 4]
        const x = spans[a] - u,
          y = spans[a + 1] - v,
          z = spans[a + 2] - w,
          r = spans[a + 3]
        const d = x * x + y * y + z * z
        if (
          d < (far + r) ** 2 &&
          (near <= r || d >= (near - r) ** 2) &&
          visible(planes, x, y, z, r, spans[a + 1])
        ) {
          for (let i = first; i < end; i++) {
            const j = i * 4
            const X = discs[j] - u,
              Y = discs[j + 1] - v,
              Z = discs[j + 2] - w,
              R = discs[j + 3]
            const D = X * X + Y * Y + Z * Z
            if (D >= (far + R) ** 2 || (near > 0 && D < (near + R) ** 2)) continue
            if (!visible(planes, X, Y, Z, R, discs[j + 1])) continue
            // visible() has already lifted and bent the entire assembly.
            // Always use the common bound to keep adjacent tiers joined.
            if (screen && screen.covered(sphere)) continue
            if (ids[count] !== i) dirty = true
            ids[count++] = i
          }
        }
        first = end
      }
    if (count && (dirty || count !== mesh.instanceCount)) {
      const dst = data.array
      for (let i = 0, j = 0; i < count; i++) {
        const off = ids[i] * stride
        for (let k = 0; k < stride; k++) dst[j++] = places[off + k]
      }
      data.clearUpdateRanges()
      data.addUpdateRange(0, count * stride)
      data.needsUpdate = true
    }
    mesh.instanceCount = count
    mesh.setDrawRange(0, count ? mesh.index.count : 0)
    return count
  }
  return { mesh, select, ids, data }
}
