import { readFileSync, writeFileSync } from 'node:fs'
import { MeshoptSimplifier as opt } from 'three/addons/libs/meshopt_simplifier.module.js'

await opt.ready
const budgets = process.argv[4]
  ? JSON.parse(process.argv[4])
  : [
      3200, 1600, 2900, 3100, 3200, 3700, 680, 1360, 1450, 1880, 1180, 2400, 2400, 1380, 1780, 1860, 1100,
      1710, 6120, 4720, 900, 1270, 1540, 4200, 1730, 590, 1980, 2180, 620, 880, 4920, 2780, 690, 1110, 2710,
      620,
    ]
const data = readFileSync(process.argv[2])
let offset = 0
let out = []
let high = 0,
  low = 0
for (let i = 0; i < budgets.length; i++) {
  let n = data.readUInt32LE(offset),
    tri = data.readUInt32LE(offset + 4)
  const size = data.subarray(offset + 8, offset + 20)
  offset += 20
  const src = new Float32Array(data.buffer, data.byteOffset + offset, n * 8)
  offset += n * 32
  const faces = new Uint32Array(data.buffer, data.byteOffset + offset, tri * 3)
  offset += tri * 12
  const pos = new Float32Array(3 * n),
    attr = new Float32Array(5 * n)
  for (let j = 0; j < n; j++) {
    pos.set(src.subarray(j * 8, j * 8 + 3), j * 3)
    attr.set(src.subarray(j * 8 + 3, j * 8 + 8), j * 5)
  }
  function reduce(input, target, small) {
    if (input.length <= target * 3) return new Uint32Array(input)
    const weights = small ? [0.024, 0.024, 0.024, 0.117, 0.117] : [0.092, 0.092, 0.092, 0.69, 0.69]
    // Keep UV islands intact for the close meshes. The boulder has a
    // separate island per face in places, so it uses a triplanar shader.
    const flags = ['Prune', 'RegularizeLight']
    if (small || i === 24) flags.unshift('Permissive')
    let result = opt.simplifyWithAttributes(
      input,
      pos,
      3,
      attr,
      5,
      weights,
      null,
      target * 3,
      small ? 0.29 : 0.068,
      flags,
    )
    return result[0]
  }
  const near = reduce(faces, budgets[i], false)
  const far = reduce(near, Math.round(budgets[i] * 0.139), true)
  const all = new Uint32Array(near.length + far.length)
  all.set(near, 0)
  all.set(far, near.length)
  const [map, count] = opt.compactMesh(all)
  console.log(i, tri, near.length / 3, far.length / 3, count)
  high += near.length / 3
  low += far.length / 3
  if (count >= 65535 || !near.length || !far.length) throw Error('Empty or oversized model ' + i)
  const header = Buffer.alloc(24)
  header.writeUInt32LE(count, 0)
  header.writeUInt32LE(near.length, 4)
  header.writeUInt32LE(far.length, 8)
  size.copy(header, 12)
  const pack = Buffer.alloc(count * 14)
  for (let v = 0; v < map.length; v++) {
    const j = map[v]
    if (j >= count) continue
    for (let a = 0; a < 3; a++) {
      pack.writeInt16LE(Math.round(src[v * 8 + a] * 16384), j * 14 + 2 * a)
      pack.writeInt8(Math.round(src[v * 8 + a + 3] * 127), j * 14 + 6 + a)
    }
    for (let a = 0; a < 2; a++)
      pack.writeUInt16LE(Math.round(src[v * 8 + 6 + a] * 65535), j * 14 + 10 + 2 * a)
  }
  out.push(header, pack, Buffer.from(new Uint16Array(all).buffer))
}
if (offset !== data.length) throw Error('Object count mismatch')
const bytes = Buffer.concat(out)
console.log('triangles', high, low, 'packed bytes', bytes.byteLength)
writeFileSync(process.argv[3] || 'assets/props.dat', bytes)
