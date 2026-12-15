// Reduce the animal scans for their three viewing distances. Weld UV
// seams and project the actual shape from 72 directions for a diffuse
// occlusion term. The game supplies the metal, rain and moving light.
import { readFileSync, writeFileSync } from 'node:fs'
import { MeshoptSimplifier as opt } from 'three/addons/libs/meshopt_simplifier.module.js'
import * as T from 'three'
const { min, max, abs, floor, ceil, round, sin, cos, sqrt, hypot, PI } = Math
const path = 'qa/casts/'
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
export const names = ['courser', 'pearl', 'wings', 'keeper', 'thunder', 'august', 'mane', 'king']
export function original(name) {
  const bin = readFileSync(path + name + '.bin')
  const doc = JSON.parse(readFileSync(path + name + '.gltf'))
  if (doc.nodes.length !== 1 || Object.keys(doc.nodes[0]).some((k) => k !== 'mesh' && k !== 'name'))
    throw Error('Apply glTF transforms before packing')
  function get(i) {
    const a = doc.accessors[i],
      b = doc.bufferViews[a.bufferView]
    if (b.byteStride) throw Error('Interleaved mesh')
    const cls = types[a.componentType]
    return new cls(
      bin.buffer,
      bin.byteOffset + (b.byteOffset || 0) + (a.byteOffset || 0),
      a.count * (a.type === 'VEC3' ? 3 : 1),
    )
  }
  const v = [],
    triangles = [],
    lookup = new Map()
  for (let p of doc.meshes[0].primitives) {
    const xyz = get(p.attributes.POSITION),
      indices = get(p.indices)
    const index = new Uint32Array(xyz.length / 3)
    for (let i = 0; i < xyz.length; i += 3) {
      const key = Array.from(xyz.subarray(i, i + 3), (q) => round(q * 1500000)).join(',')
      if (!lookup.has(key)) {
        lookup.set(key, v.length / 3)
        v.push(xyz[i], xyz[i + 1], xyz[i + 2])
      }
      index[i / 3] = lookup.get(key)
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = index[indices[i]],
        b = index[indices[i + 1]],
        c = index[indices[i + 2]]
      if (a !== b && a !== c && b !== c) triangles.push(a, b, c)
    }
  }
  const L = [Infinity, Infinity, Infinity],
    H = L.map((q) => -q)
  for (let i = 0; i < v.length; i++) {
    L[i % 3] = min(L[i % 3], v[i])
    H[i % 3] = max(H[i % 3], v[i])
  }
  const d = max(...H.map((q, i) => q - L[i]))
  const origin = [0.5 * (L[0] + H[0]), L[1], 0.5 * (L[2] + H[2])]
  const pos = Float32Array.from(v, (x, i) => (x - origin[i % 3]) / d)
  const tri = Uint32Array.from(triangles)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setIndex(new T.BufferAttribute(tri, 1))
  g.computeVertexNormals()
  return { pos, tri, normals: g.attributes.normal.array }
}
// Orthographic z buffer. The optional ID field produces a sheet of
// elevations used to judge proportions, balance and facing.
export function project({ pos, tri }, x, y, z, N, ids) {
  const r = hypot(x, z)
  const right = [z / r, 0, -x / r]
  const up = [(-x * y) / r, r, (-z * y) / r]
  const depth = new Float32Array(N * N).fill(-2)
  const projected = new Float32Array(pos.length)
  const span = N * (ids ? 0.787 : 0.563)
  for (let i = 0; i < pos.length; i += 3) {
    const a = pos[i],
      b = pos[i + 1] - 0.456,
      c = pos[i + 2]
    projected[i] = 0.5 * N - 0.5 + (a * right[0] + c * right[2]) * span
    projected[i + 1] = 0.5 * N - 0.5 - (a * up[0] + b * up[1] + c * up[2]) * span
    projected[i + 2] = a * x + b * y + c * z
  }
  for (let j = 0; j < tri.length; j += 3) {
    const a = tri[j] * 3,
      b = tri[j + 1] * 3,
      c = tri[j + 2] * 3
    const A = projected[a],
      B = projected[a + 1],
      H = projected[a + 2]
    const u = projected[b],
      v = projected[b + 1],
      d = projected[b + 2] - H
    const m = projected[c],
      n = projected[c + 1],
      e = projected[c + 2] - H
    const U = u - A,
      V = v - B,
      M = m - A,
      L = n - B,
      den = U * L - V * M
    if (abs(den) < 0.000001) continue
    const x0 = max(0, ceil(min(A, u, m))),
      x1 = min(N - 1, floor(max(A, u, m)))
    const y0 = max(0, ceil(min(B, v, n))),
      y1 = min(N - 1, floor(max(B, v, n)))
    for (let k = y0; k <= y1; k++)
      for (let h = x0; h <= x1; h++) {
        const s = ((h - A) * L - (k - B) * M) / den,
          t = (U * (k - B) - V * (h - A)) / den
        if (s < 0 || t < 0 || s + t > 1) continue
        const p = h + k * N
        const w = H + d * s + e * t
        if (w <= depth[p]) continue
        depth[p] = w
        if (ids) ids[p] = a
      }
  }
  return { projected, depth }
}
export function shade(mesh) {
  const n = mesh.pos.length / 3,
    N = 478
  const light = new Float32Array(n),
    weight = new Float32Array(n)
  const m = mesh.normals
  const samples = 72
  for (let j = 0; j < samples; j++) {
    const y = (2 * (j + 0.5)) / samples - 1,
      r = sqrt(1 - y * y),
      a = 2.39996323 * j
    const x = sin(a) * r,
      z = cos(a) * r
    const { projected: q, depth } = project(mesh, x, y, z, N)
    for (let i = 0; i < n; i++) {
      const v = i * 3,
        w = (0.843 + 0.157 * y) * (x * m[v] + y * m[v + 1] + z * m[v + 2])
      if (w <= 0) continue
      weight[i] += w
      const k = round(q[v]) + N * round(q[v + 1])
      const h = depth[k] - q[v + 2]
      if (h < 0.0022 + 0.00268 / max(0.134, w)) light[i] += w
    }
  }
  return light.map((q, i) => q / max(0.1, weight[i]))
}
function pack({ pos, tri }, light, size) {
  const indexes =
    tri.length <= size * 3
      ? new Uint32Array(tri)
      : opt.simplify(tri, pos, 3, size * 3, 0.183, ['Prune', 'RegularizeLight'])[0]
  const [map, n] = opt.compactMesh(indexes)
  if (n >= 65535 || n < 1) throw Error('Bad size')
  const m = indexes.length / 3
  const data = new Uint16Array(2 + n * 4 + indexes.length)
  data[0] = n
  data[1] = m
  for (let i = 0; i < map.length; i++) {
    const j = map[i]
    if (j >= n) continue
    data[4 * j + 2] = round((pos[i * 3] + 0.5) * 65535)
    data[4 * j + 3] = round(pos[i * 3 + 1] * 65535)
    data[4 * j + 4] = round((pos[i * 3 + 2] + 0.5) * 65535)
    data[4 * j + 5] = round(light[i] * 255)
  }
  data.set(indexes, 2 + n * 4)
  return Buffer.from(data.buffer)
}
async function make() {
  await opt.ready
  const N = 223,
    cols = 3
  const sheet = Buffer.alloc(N * N * cols * names.length * 3, 255)
  const buffers = []
  for (let [i, name] of names.entries()) {
    const obj = original(name)
    const light = shade(obj)
    const tiers = [18300, 2640, 353]
    const rows = tiers.map((q) => pack(obj, light, q))
    buffers.push(...rows)
    console.log(
      name,
      rows.map((row) => row.readUInt16LE(2)),
    )
    for (let ax = 0; ax < cols; ax++) {
      const ids = new Int32Array(N * N).fill(-1)
      const y = 0.245,
        x = sin(PI * 0.25 * ax) * sqrt(1 - y * y),
        z = cos(PI * 0.25 * ax) * sqrt(1 - y * y)
      project(obj, x, y, z, N, ids)
      for (let k = 0; k < ids.length; k++)
        if (ids[k] >= 0) {
          const p = ids[k],
            u = k % N,
            v = floor(k / N)
          const col =
            light[p / 3] *
            (0.619 + 0.218 * obj.normals[p + 1] + 0.331 * obj.normals[p + 2] - 0.061 * obj.normals[p])
          const first = 3 * (u + ax * N + N * cols * (v + i * N))
          for (let c = 0; c < 3; c++) sheet[first + c] = max(0, min(255, round(47 + 149 * col - c * 19)))
        }
    }
  }
  writeFileSync('assets/castings.dat', Buffer.concat(buffers))
  writeFileSync(
    path + 'views.ppm',
    Buffer.concat([Buffer.from('P6\n' + N * cols + ' ' + N * names.length + '\n255\n'), sheet]),
  )
}
if (process.argv[1]?.endsWith('/chase.js')) await make()
