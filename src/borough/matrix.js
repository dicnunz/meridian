import { BufferAttribute, DynamicDrawUsage } from 'three'
import { R } from '../land.js'
import { bell } from '../bell/survey.js'
const { min, max, floor, cos, sin, sqrt } = Math
const stride = 6
// Only the index buffer is reordered. Any combination of adjacent
// sections is one WebGL call, including a driver mirror or a shadow map.
export function subdivide(g, pitch = 53) {
  const points = g.attributes.position.array
  const data = g.index.array
  const groups = new Map()
  const lookup = new Uint32Array(data.length / 3)
  for (let i = 0, j = 0; i < data.length; i += 3, j++) {
    const a = 3 * data[i],
      b = 3 * data[i + 1],
      c = 3 * data[i + 2]
    const midX = (points[a] + points[b] + points[c]) / (3 * pitch)
    const midZ = (points[a + 2] + points[b + 2] + points[c + 2]) / (3 * pitch)
    const k = floor(midX) + 8192 * floor(midZ)
    let r = groups.get(k)
    if (!r) {
      r = {
        x: Infinity,
        y: Infinity,
        z: Infinity,
        u: -Infinity,
        v: -Infinity,
        w: -Infinity,
        id: groups.size,
        size: 0,
        k,
      }
      groups.set(k, r)
    }
    lookup[j] = r.id
    r.size += 3
    r.x = min(r.x, points[a], points[b], points[c])
    r.y = min(r.y, points[a + 1], points[b + 1], points[c + 1])
    r.z = min(r.z, points[a + 2], points[b + 2], points[c + 2])
    r.u = max(r.u, points[a], points[b], points[c])
    r.v = max(r.v, points[a + 1], points[b + 1], points[c + 1])
    r.w = max(r.w, points[a + 2], points[b + 2], points[c + 2])
  }
  const records = new Float32Array(groups.size * stride)
  const extent = new Float32Array(3 * groups.size)
  const at = new Uint32Array(groups.size)
  let n = 0,
    j = 0
  for (let r of [...groups.values()].sort((a, b) => a.k - b.k)) {
    at[r.id] = n
    const q = j / 2
    extent[q] = (r.u - r.x) * 0.5
    extent[q + 1] = (r.v - r.y) * 0.5
    extent[q + 2] = (r.w - r.z) * 0.5
    records[j++] = (r.u + r.x) * 0.5
    records[j++] = (r.v + r.y) * 0.5
    records[j++] = (r.w + r.z) * 0.5
    records[j++] = 0.5 * Math.hypot(r.u - r.x, r.v - r.y, r.w - r.z)
    records[j++] = n
    n += r.size
    records[j++] = n
  }
  const sorted = new data.constructor(data.length)
  for (let i = 0, j = 0; i < data.length; i += 3, j++) {
    const id = lookup[j]
    const s = at[id]
    sorted[s] = data[i]
    sorted[s + 1] = data[i + 1]
    sorted[s + 2] = data[i + 2]
    at[id] += 3
  }
  g.index.array.set(sorted)
  g.userData.plat = records
  g.userData.extent = extent
  return g
}
// WebGL draws from the compacted buffer. Keep the immutable array for
// floor queries, tests and the next drawing, even on a second pass.
export function drawCells(g, padding = 1.21) {
  const source = g.index.array
  const k = g.userData.plat,
    extent = g.userData.extent
  const work = new source.constructor(source.length)
  const attr = new BufferAttribute(work, 1)
  attr.setUsage(DynamicDrawUsage)
  g.setIndex(attr)
  const mask = new Uint8Array(k.length / stride)
  let count = 0,
    ready = false
  function select(eye, frustum, reach = 1e9, skip = 0, screen = null) {
    const planes = frustum.planes
    let ox = bell.x - eye.x,
      oz = bell.z - eye.z
    let dirty = !ready
    for (let i = 0, j = 0; i < k.length; i += stride, j++) {
      let r = k[i + 3] * 1.016 + padding,
        h = k[i + 1]
      const x = ox + k[i],
        z = oz + k[i + 2]
      const limit = reach + r
      let on = 0
      if (x * x + z * z < limit * limit * 1.11) {
        const a = x / R,
          radius = R - h
        const u = radius * sin(a),
          v = R - eye.y - radius * cos(a)
        const dd = u * u + v * v + z * z
        if (dd < limit * limit && (!skip || sqrt(dd) + r > skip)) {
          on = 1
          for (let t = 0; t < 6; t++) {
            let p = planes[t],
              n = p.normal
            if (n.x * u + n.y * v + n.z * z + p.constant < -r) {
              on = 0
              break
            }
          }
          if (on && screen && extent) {
            // Bound the radial shear over the entire tile. Horizontal
            // offset bends into elevation and height bends into east.
            const n = i / 2,
              dx = extent[n],
              dy = extent[n + 1]
            const slope = (Math.abs(x) + dx) / R
            const chord = (dx * (radius + dy)) / R
            const ex = chord + dy * slope + 0.08,
              ey = dy + chord * slope + 0.08
            if (screen.hidden(u, v, z, ex, ey, extent[n + 2] + 0.08)) on = 0
          }
        }
      }
      if (on !== mask[j]) {
        mask[j] = on
        dirty = true
      }
    }
    if (!dirty) return count
    ready = true
    count = 0
    let first = -1
    // Buffer copies dominate arithmetic on a dense junction. Copy a span
    // of adjacent visible regions in one operation.
    for (let j = 0; j <= mask.length; j++) {
      if (mask[j]) {
        if (first === -1) first = k[j * stride + 4]
      } else if (first !== -1) {
        let last = k[(j - 1) * stride + 5]
        work.set(source.subarray(first, last), count)
        count += last - first
        first = -1
      }
    }
    g.setDrawRange(0, count)
    attr.clearUpdateRanges()
    if (count) {
      attr.addUpdateRange(0, count)
      attr.needsUpdate = true
    }
    return count
  }
  return { source, select, mask }
}
