import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { sites } from './spherical.js'

// Store the eight pairs as day in the upper half and night below.
// A 16 pixel azimuthal overrun on each edge supplies the lower mips.
const [source, output = 'assets/gloss.webp'] = process.argv.slice(2)
const names = []
for (let i = 0; i < 16; i++) {
  const prefix = source + '/sky' + i
  const data = JSON.parse(readFileSync(prefix + '.json'))
  assert.deepEqual(data.point, sites[i % 8])
  assert.equal(data.key, i)
  assert.equal(data.faces.length, 6)
  assert(data.half)
  assert(Math.abs(data.day - (i < 8 ? 1 : 0)) < 0.0001)
  const file = readFileSync(prefix + '.png')
  assert.equal(file.readUInt32BE(16), 832)
  assert.equal(file.readUInt32BE(20), 416)
  names.push(prefix + '.png')
}
execFileSync('montage', [
  ...names,
  '-tile',
  '4x4',
  '-geometry',
  '+0+0',
  '-background',
  'black',
  '-strip',
  '-quality',
  '94',
  '-define',
  'webp:method=6',
  output,
])
console.log(output, statSync(output).size)
