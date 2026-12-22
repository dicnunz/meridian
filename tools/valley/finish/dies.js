// Export indexed, post-wheelbase panels, in the precise order requested
// by the worker. The closed door, sill and seat support all cast light
// onto each other before their shared chart is split at the door seams.
import { archive } from '../../encode.js'
import { makeAuto } from '../../../src/vehicles.js'
import { fittings } from '../../../src/motors/panel.js'
import { openSync, closeSync, writeSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

function exportPress(file) {
  globalThis.headData = archive('heads')
  const stream = openSync(file, 'w')
  const put = (data) => writeSync(stream, Buffer.from(data.buffer, data.byteOffset, data.byteLength))
  const pieces = []
  for (let i = 0; i < 8; i++)
    for (const parked of [true, false]) {
      const { body } = makeAuto(i, 2, parked)
      const all = [body, ...(parked ? fittings(i, undefined, true).map((t) => t.mesh) : [])]
      const size = all.map((g) => [g.attributes.position.count, g.index.count / 3])
      pieces.push(size)
      put(new Uint32Array(size.reduce(([x, y], [n, m]) => [x + n, y + m], [0, 0])))
      for (const k of ['position', 'normal']) for (const g of all) put(g.attributes[k].array)
      for (const g of all) {
        const k = g.attributes.tint
        put(Uint32Array.from({ length: k.count }, (_, j) => Math.round(k.getW(j))))
      }
      let offset = 0
      for (const g of all) {
        put(Uint32Array.from(g.index.array, (i) => i + offset))
        offset += g.attributes.position.count
      }
    }
  closeSync(stream)
  writeFileSync(file + '.json', JSON.stringify(pieces))
}
function arrange(file, light) {
  const pieces = JSON.parse(readFileSync(file + '.json'))
  const input = readFileSync(light)
  let cursor = 0
  const sections = []
  for (let i = 0; i < pieces.length; i++) {
    let vertices = input.readUInt32LE(cursor),
      faces = input.readUInt32LE(cursor + 4)
    cursor += 8
    for (const [j, [v, f]] of pieces[i].entries()) {
      const header = Buffer.alloc(8)
      header.writeUInt32LE(v)
      header.writeUInt32LE(f, 4)
      sections[j ? 16 + i + j - 1 : i] = Buffer.concat([header, input.subarray(cursor, cursor + v)])
      vertices -= v
      faces -= f
      cursor += v
    }
    assert(!vertices && !faces)
  }
  assert.equal(input.length, cursor)
  assert.equal(sections.length, 32)
  writeFileSync(light, Buffer.concat(sections))
}
if (process.argv[3]) arrange(process.argv[2], process.argv[3])
else exportPress(process.argv[2])
