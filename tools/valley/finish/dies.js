// Export indexed, post-wheelbase panels, in the precise order requested by
// the worker. The shell stays distinct from its transparent outer glazing.
import { archive } from '../../encode.js'
import { makeAuto } from '../../../src/vehicles.js'
import { openSync, closeSync, writeSync } from 'node:fs'
globalThis.headData = archive('heads')
const stream = openSync(process.argv[2], 'w')
const put = (data) => writeSync(stream, Buffer.from(data.buffer, data.byteOffset, data.byteLength))
for (let i = 0; i < 8; i++)
  for (const parked of [true, false]) {
    const { body } = makeAuto(i, 2, parked)
    const { position: p, normal: n, tint: k } = body.attributes
    const idx = body.index.array
    put(new Uint32Array([p.count, idx.length / 3]))
    put(p.array)
    put(n.array)
    const material = Uint32Array.from({ length: p.count }, (_, j) => Math.round(k.getW(j)))
    put(material)
    put(Uint32Array.from(idx))
  }
closeSync(stream)
