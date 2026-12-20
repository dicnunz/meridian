import { BufferAttribute, BufferGeometry, InstancedBufferGeometry } from 'three'

// A patch is a grid of *independent* authored quads. Join cells only
// inside a single continuous parameterisation. Preserve its two end rings,
// original normals, texture seam, attachment weights and material number.
// Hard edges and the ends of swept pipes keep their exact survey points.
export function curveGrid(list, end, n, m, shape) {
  if (!(n > 0 && m > 0)) return
  let cols = n,
    rows = m
  const half = (x, floor) => Math.min(x, Math.max(floor, Math.ceil(x * 0.5)))
  switch (shape) {
    case 'lathe':
      cols = half(n, 6)
      break
    case 'pipe':
      cols = half(n, 4)
      break
    case 'bevel':
      cols = Math.min(n, 3)
      rows = Math.min(m, 3)
      break
    case 'arc':
      cols = half(n, 6)
      break
    case 'sphere':
      cols = half(n, 5)
      rows = half(m, 3)
      break
    case 'leaf':
      // The long palms must retain both lips and the crease above
      // the rachis. Otherwise the blades visibly move off their stems.
      cols = half(n, m >= 6 ? 2 : 1)
      rows = half(m, m >= 6 ? 5 : 2)
      break
    default:
      return
  }
  if (cols !== n || rows !== m) list.push(end - n * m, n, m, cols, rows)
}

export function curveIndex(source, list) {
  if (!list?.length) return
  let saving = 0
  for (let i = 0; i < list.length; i += 5) {
    saving += 6 * (list[i + 1] * list[i + 2] - list[i + 3] * list[i + 4])
  }
  // A second small index buffer is worthwhile on repeated shapes too.
  if (saving < 72 || saving < 0.063 * source.length) return
  const out = new source.constructor(source.length - saving)
  let prev = 0,
    target = 0
  for (let i = 0; i < list.length; i += 5) {
    const first = list[i],
      n = list[i + 1],
      m = list[i + 2],
      cols = list[i + 3],
      rows = list[i + 4]
    const start = first * 6
    if (start < prev) throw Error('Overlapping surface grids')
    if (start > prev) {
      out.set(source.subarray(prev, start), target)
      target += start - prev
    }
    for (let row = 0; row < rows; row++) {
      const top = first + n * Math.round((m * row) / rows)
      const bottom = first + n * (Math.round((m * (row + 1)) / rows) - 1)
      for (let col = 0; col < cols; col++) {
        const left = Math.round((n * col) / cols)
        const right = Math.round((n * (col + 1)) / cols) - 1
        const a = (top + left) * 4,
          c = (bottom + right) * 4 + 2
        out[target++] = a
        out[target++] = (top + right) * 4 + 1
        out[target++] = c
        out[target++] = a
        out[target++] = c
        out[target++] = (bottom + left) * 4 + 3
      }
    }
    prev = start + n * m * 6
  }
  if (target + source.length - prev !== out.length) throw Error('Invalid reduced grid')
  if (prev < source.length) out.set(source.subarray(prev), target)
  return out
}

// Only the index is new. The full draw, compact draw, shading and visitor
// collision all refer to the same underlying vertices. This also works for
// repeated girders and capitals without another per-instance allocation.
export function motionSurface(full) {
  const reduced = full.userData.curveIndex
  if (!reduced) return full
  const g = full.isInstancedBufferGeometry ? new InstancedBufferGeometry() : new BufferGeometry()
  if (full.isInstancedBufferGeometry) g.instanceCount = full.instanceCount
  for (const name of Object.keys(full.attributes)) g.setAttribute(name, full.attributes[name])
  g.setIndex(new BufferAttribute(reduced, 1))
  g.boundingSphere = full.boundingSphere
  g.userData = full.userData
  return g
}
