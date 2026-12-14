// Store just the subset of original hair indices needed for the middle
// resolution. This preserves the swept silhouette and attachment weights.
import { MeshoptSimplifier as reduce } from 'three/addons/libs/meshopt_simplifier.module.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
await reduce.ready
const bytes = fs.readFileSync(0)
let at = 0
const extract = (n, signed = false) => {
  const v = new (signed ? Int16Array : Uint16Array)(bytes.buffer, bytes.byteOffset + 2 * at, n)
  at += n
  return v
}
const [count, styles] = extract(2)
const keys = extract(count * 12 * 3, true)
const output = []
for (let k = 0; k < styles; k++) {
  const [n, length] = extract(2)
  const scale = extract(36)
  const refs = extract(n * 8, true),
    uv = extract(n * 2),
    ix = extract(length * 3)
  if (k >= 10) continue
  const pos = new Float32Array(n * 3),
    attrs = Float32Array.from(uv, (q) => q / 65535)
  for (let j = 0; j < n; j++) {
    const q = j * 8
    const w = refs[q + 3] / 4096,
      v = refs[q + 4] / 4096
    for (let axis = 0; axis < 3; axis++) {
      pos[j * 3 + axis] =
        0.00005 *
          (w * keys[refs[q] * 3 + axis] +
            v * keys[refs[q + 1] * 3 + axis] +
            (1 - w - v) * keys[refs[q + 2] * 3 + axis]) +
        scale[axis] * refs[q + 5 + axis] * 1e-9
    }
  }
  const [indexes] = reduce.simplifyWithAttributes(
    ix,
    pos,
    3,
    attrs,
    2,
    [0.196, 0.196],
    null,
    Math.min(3 * (k === 4 ? 1230 : 856), ix.length),
    0.051,
    ['Permissive', 'RegularizeLight'],
  )
  const keep = [...new Set(indexes)].sort((a, b) => a - b)
  const renumber = new Uint16Array(n)
  keep.forEach((j, i) => (renumber[j] = i))
  const record = new Uint16Array([
    keep.length,
    indexes.length / 3,
    ...keep,
    ...indexes.map((i) => renumber[i]),
  ])
  console.error(k, n, length, keep.length, indexes.length / 3)
  output.push(Buffer.from(record.buffer))
}
assert.equal(at * 2, bytes.byteLength)
process.stdout.write(Buffer.concat(output))
