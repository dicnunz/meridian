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
  for (let j = 0; j < limbs; j++) {
    let k = offset
    offset += 8
    const ax = numbers[k] / 30720,
      ay = numbers[k + 1] / 30720,
      az = numbers[k + 2] / 30720
    const bx = numbers[k + 3] / 30720,
      by = numbers[k + 4] / 30720,
      bz = numbers[k + 5] / 30720
    const r = numbers[k + 6] / 30720,
      s = numbers[k + 7] / 30720
    const d = Math.hypot(bx - ax, by - ay, bz - az)
    let dx = (bx - ax) / d,
      dy = (by - ay) / d,
      dz = (bz - az) / d
    const h = Math.hypot(dx, dz)
    const x = h ? dz / h : 1,
      z = h ? -dx / h : 0
    let n = r > 0.013 ? 12 : r > 0.0056 ? 7 : r > 0.003 ? 5 : 3
    const ring = (i, tip) => {
      const angle = (i / n) * Math.PI * 2
      let a = Math.cos(angle),
        b = Math.sin(angle)
      let nx = x * a + dy * z * b,
        ny = (dz * x - z * dx) * b,
        nz = z * a - dy * x * b
      const f = (tip ? s : r) * (1 + 0.059 * Math.cos(angle * 5))
      const extension = (tip ? 1 : -1) * Math.min(0.00165, f * 0.28)
      vertex(
        (tip ? bx : ax) + f * nx + extension * dx,
        (tip ? by : ay) + f * ny + extension * dy,
        (tip ? bz : az) + f * nz + extension * dz,
        nx,
        ny,
        nz,
        (i / n) * r * Math.PI * 2,
        tip ? d : 0,
        -1,
        0.94,
      )
    }
    for (let a = 0; a < n; a++) {
      strip()
      ring(a, false)
      ring(a + 1, false)
      ring(a + 1, true)
      ring(a, true)
    }
  }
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
