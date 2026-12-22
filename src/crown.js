import { loft } from './valley/limbs.js'
import * as T from 'three'
import { meshBytes } from './archive.js'
// The same limb and leaf buffers are used for garden and urban trees.
// Each placement system owns only its compacted instance attributes.
function form(numbers, offset) {
  const limbs = numbers[offset++],
    shoots = numbers[offset++]
  const points = [],
    normals = [],
    st = [],
    info = [],
    indices = []
  const vertex = (x, y, z, nx, ny, nz, u, v, id, light) => {
    points.push(x, y, z)
    normals.push(nx, ny, nz)
    st.push(u, v)
    info.push(id, light)
  }

  offset = loft(numbers, offset, limbs, vertex, points, indices)
  for (let j = 0; j < shoots; j++) {
    let k = offset
    offset += 11
    const type = numbers[k + 9] & 15,
      fold = (numbers[k + 9] >> 4) / 1024
    const lum = numbers[k + 10] / 4096
    const vx = numbers[k + 3],
      vy = numbers[k + 4],
      vz = numbers[k + 5]
    let dx = numbers[k + 6],
      dy = numbers[k + 7],
      dz = numbers[k + 8]
    let nx = vy * dz - vz * dy,
      ny = vz * dx - vx * dz,
      nz = vx * dy - vy * dx
    let len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    // Mature shoots curve along the midrib. Encode both halves in
    // six vertices and share the two at the crease. The shading
    // normal rolls continuously from the underside to the light.
    const root = points.length / 3
    const columns = fold ? 3 : 2
    const w = Math.hypot(vx, vy, vz)
    for (let i = 0; i < columns; i++) {
      const f = (2 * i) / (columns - 1) - 1
      const extent = f * Math.cos(fold),
        depth = Math.abs(f) * w * Math.sin(fold)
      const angle = f * fold
      const cn = Math.cos(angle),
        sn = -Math.sin(angle) / w
      for (let g = 0; g < 2; g++) {
        vertex(
          (numbers[k] + extent * vx + depth * nx + g * dx) / 30720,
          (numbers[k + 1] + extent * vy + depth * ny + g * dy) / 30720,
          (numbers[k + 2] + extent * vz + depth * nz + g * dz) / 30720,
          cn * nx + sn * vx,
          cn * ny + sn * vy,
          cn * nz + sn * vz,
          0.5 + f * 0.498,
          g ? 0.998 : 0.002,
          type,
          lum,
        )
      }
      if (i === 0) continue
      const n = root + (i - 1) * 2
      indices.push(n, n + 2, n + 3, n, n + 3, n + 1)
    }
  }
  const g = new T.BufferGeometry()
  for (let [name, values, size] of [
    ['position', points, 3],
    ['normal', normals, 3],
    ['uv', st, 2],
    ['info', info, 2],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(values, size))
  }
  g.setIndex(indices)
  return { g, offset }
}

export function crownModels(numbers) {
  const result = []
  let k = 0
  for (let i = 0; i < 12; i++) {
    const { g, offset } = form(numbers, k)
    result.push(g)
    k = offset
  }
  return result
}
let stock
export function treeStock() {
  return (stock ||= crownModels(new Int16Array(meshBytes(treeData).buffer)))
}
