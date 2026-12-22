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
  const strip = () => {
    let n = points.length / 3
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  offset = loft(numbers, offset, limbs, vertex, points, indices)
  for (let j = 0; j < shoots; j++) {
    let k = offset
    offset += 11
    const type = numbers[k + 9]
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
    strip()
    for (let i = 0; i < 4; i++) {
      let f = i === 0 || i === 3 ? -1 : 1,
        g = i < 2 ? 0 : 1
      vertex(
        (numbers[k] + f * vx + g * dx) / 30720,
        (numbers[k + 1] + f * vy + g * dy) / 30720,
        (numbers[k + 2] + f * vz + g * dz) / 30720,
        nx,
        ny,
        nz,
        f < 0 ? 0.002 : 0.998,
        g ? 0.998 : 0.002,
        type,
        lum,
      )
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
