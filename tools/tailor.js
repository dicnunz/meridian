// Precompute lighter meshes for people on the next platform and crowds.
// Meshoptimizer is bundled with Three. Keep a small attribute weight on each
// skin influence to stop elbows or kneecaps vanishing from the distant forms.
import { MeshoptSimplifier as reduce } from 'three/addons/libs/meshopt_simplifier.module.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { smallerHands } from './valley/people/digits.js'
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
  const lock = new Uint8Array(n)
  const byPoint = new Map()
  for (let i = 0; i < n; i++) {
    const key = v.readInt16LE(i * 12) + ',' + v.readInt16LE(i * 12 + 2) + ',' + v.readInt16LE(i * 12 + 4)
    let row = byPoint.get(key)
    if (!row) byPoint.set(key, (row = []))
    row.push(i)
    for (let j of row) {
      const gap = Math.hypot(
        (attr[17 * i + 15] - attr[17 * j + 15]) * 4,
        (attr[17 * i + 16] - attr[17 * j + 16]) * 3,
      )
      if (gap > (shape < 8 ? 0.047 : 0.19)) lock[j] = lock[i] = 2
    }
  }
  let full = indices
  if (shape >= 12) {
    const clipped = []
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2]
      if (Math.min(positions[3 * a + 1], positions[3 * b + 1], positions[3 * c + 1]) < 0.769) continue
      clipped.push(a, b, c)
    }
    full = new Uint16Array(clipped)
  }
  for (let l = 0; l < 2; l++) {
    const target =
      shape >= 12
        ? (shape === 12 ? [249, 102] : [72, 53])[l]
        : shape >= 8
          ? [341, 134][l]
          : [1632, shape === 2 ? 814 : shape === 4 ? 616 : 528][l]
    const weight = Array(15)
      .fill(l ? 0.014 : 0.017)
      .concat([shape < 8 ? 0.204 : 0.065, shape < 8 ? 0.204 : 0.065])
    const [ix, error] = reduce.simplifyWithAttributes(
      full,
      positions,
      3,
      attr,
      17,
      weight,
      lock,
      3 * Math.min(count, target),
      l ? (shape >= 8 ? 0.061 : 0.018) : 0.024,
      l ? ['Permissive', 'RegularizeLight'] : ['RegularizeLight'],
    )
    const output = compact[l]
    const vertices = [...new Set(ix)].sort((a, b) => a - b)
    const renumber = new Uint16Array(n)
    const hands = shape >= 12 ? smallerHands(l, item >= 14) : null
    const header = Buffer.alloc(4)
    header.writeUInt16LE(vertices.length + (hands?.count || 0))
    header.writeUInt16LE((ix.length + (hands?.indices.length || 0)) / 3, 2)
    output.push(header)
    for (const [i, j] of vertices.entries()) {
      output.push(v.subarray(j * 12, j * 12 + 12))
      renumber[j] = i
    }
    if (hands) output.push(hands.buffer)
    const faces = ix.map((j) => renumber[j])
    output.push(Buffer.from(faces.buffer, faces.byteOffset, faces.length * 2))
    if (hands)
      output.push(Buffer.from(new Uint16Array(hands.indices.map((x) => x + vertices.length)).buffer))
    console.error(item, l, count, vertices.length, ix.length / 3, error.toFixed(5))
  }
}
assert.equal(at, raw.length)
process.stdout.write(Buffer.concat([raw, ...compact.flat()]))
