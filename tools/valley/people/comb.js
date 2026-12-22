import { hairMesh, representatives, makeField } from './flow.js'
import { silk } from './silk.js'
import { trace } from './tangents.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const records = []
let size = 0
function block(bytes) {
  const view = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  records.push(view)
  size += view.length
}
for (let [style, id] of representatives.entries()) {
  const mesh = hairMesh(id, style >= 10 ? 12 : 11)
  assert.equal(mesh.style, style)
  const { n } = mesh
  const tree = makeField(mesh)
  const { flow, anisotropy, edge } = tree
  const surface = trace(mesh, tree)
  const guides = silk(mesh, tree, surface)
  block(Uint16Array.of(n, guides.length))
  block(flow)
  block(surface.grain)
  for (let record of guides) block(record)
  console.log('Groom', style, n, edge.size, anisotropy.toFixed(2))
}
const packet = Buffer.concat(records)
writeFileSync(process.argv[2] || 'assets/grooms.bin', packet)
console.log('Groom bytes', packet.length)
