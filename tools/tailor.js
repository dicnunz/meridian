// Precompute lighter meshes for people on the next platform and crowds.
// Meshoptimizer is bundled with Three. Keep a small attribute weight on each
// skin influence to stop elbows or kneecaps vanishing from the distant forms.
import { MeshoptSimplifier as reduce } from 'three/addons/libs/meshopt_simplifier.module.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
await reduce.ready
const raw = fs.readFileSync(0)
let at = 0
const block = (n) => {
  const b = raw.subarray(at, at + n)
  at += n
  return b
}
const compact = [[], []]
for (let item = 0; item < 28; item++) {
  const shape = item % 14
  const head = block(4)
  const n = head.readUInt16LE(),
    count = head.readUInt16LE(2)
  const v = block(12 * n)
  const t = block(6 * count)
  const positions = new Float32Array(n * 3),
    attr = new Float32Array(n * 17)
  const indices = new Uint16Array(t.buffer, t.byteOffset, count * 3)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) positions[i * 3 + j] = v.readInt16LE(12 * i + 2 * j) * 0.00005
    positions[i * 3 + 1] = Math.abs(positions[i * 3 + 1])
    const mask = v.readUInt16LE(i * 12 + 10),
      w = (mask >> 8) / 255
    attr[i * 17 + (mask & 15)] = 1 - w
    attr[i * 17 + ((mask >> 4) & 15)] += w
    attr[i * 17 + 15] = v.readUInt16LE(i * 12 + 6) / 65535
    attr[i * 17 + 16] = v.readUInt16LE(i * 12 + 8) / 65535
  }
  for (let l = 0; l < 2; l++) {
    const target = shape >= 12 ? [244, 60][l] : shape >= 8 ? [332, 90][l] : [1480, 456][l]
    const weight = Array(15)
      .fill(l ? 0.005 : 0.012)
      .concat([0.073, 0.073])
    const [ix, error] = reduce.simplifyWithAttributes(
      indices,
      positions,
      3,
      attr,
      17,
      weight,
      null,
      3 * Math.min(count, target),
      l ? 0.135 : 0.072,
      l ? ['Permissive', 'RegularizeLight'] : ['RegularizeLight'],
    )
    const output = compact[l]
    const vertices = [...new Set(ix)].sort((a, b) => a - b)
    const renumber = new Uint16Array(n)
    const header = Buffer.alloc(4)
    header.writeUInt16LE(vertices.length)
    header.writeUInt16LE(ix.length / 3, 2)
    output.push(header)
    for (const [i, j] of vertices.entries()) {
      output.push(v.subarray(j * 12, j * 12 + 12))
      renumber[j] = i
    }
    const faces = ix.map((j) => renumber[j])
    output.push(Buffer.from(faces.buffer, faces.byteOffset, faces.length * 2))
    console.error(item, l, count, vertices.length, ix.length / 3, error.toFixed(5))
  }
}
assert.equal(at, raw.length)
process.stdout.write(Buffer.concat([raw, ...compact.flat()]))
