import fs from 'node:fs'
import assert from 'node:assert/strict'
import { archive, survey, surveyImage } from './encode.js'
import { library, fromText, reliefMap, readRelief } from '../src/archive.js'

const grid = survey()
const original = surveyImage().rgba
if (process.argv[2]) assert(fs.readFileSync(process.argv[2]).equals(original))
assert(Buffer.from(original).equals(reliefMap(grid)))
assert(Buffer.from(original).equals(await readRelief(grid)))
const illuminated = survey(undefined, true)
assert.deepEqual(await readRelief(illuminated), reliefMap(illuminated))
const Stream = globalThis.DecompressionStream
try {
  globalThis.DecompressionStream = class {
    constructor() {
      throw Error('This format is not supported')
    }
  }
  assert.deepEqual(await readRelief(illuminated), reliefMap(illuminated))
  globalThis.DecompressionStream = undefined
  assert.deepEqual(await readRelief(grid), reliefMap(grid))
} finally {
  globalThis.DecompressionStream = Stream
}
let meshes = 0,
  bytes = 0,
  archived = 0
for (const f of fs.readdirSync('assets').filter((n) => n.endsWith('.dat'))) {
  const source = fs.readFileSync('assets/' + f)
  const packet = archive(f.slice(0, -4))
  assert(source.equals(library(packet)))
  assert(source.equals(fromText(source.toString('base64'))))
  bytes += source.length
  archived += fromText(packet[0]).length
  meshes++
}
let viaFallback = false
const builtin = Uint8Array.fromBase64
try {
  Uint8Array.fromBase64 = undefined
  assert(Buffer.from(original).equals(reliefMap(grid)))
  viaFallback = true
} finally {
  if (builtin) Uint8Array.fromBase64 = builtin
  else delete Uint8Array.fromBase64
}
console.log({
  terrain: original.length / 4,
  packedGrid: fromText(grid[0]).length,
  meshes,
  bytes,
  archived,
  viaFallback,
})
