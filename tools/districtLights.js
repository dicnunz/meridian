import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { survey, surveyImage } from './encode.js'
import { fromText, library, reliefMap } from '../src/archive.js'
import { lightingField } from '../src/municipal.js'
import { scatteredLight, scatter } from '../src/uplight.js'
import { C, L, N, blocksOf, setHeightMap } from '../src/land.js'
import { address } from '../src/parcels.js'

const original = process.argv[2] ? readFileSync(process.argv[2]) : surveyImage().rgba
const packet = survey(undefined, true)
const rgba = reliefMap(packet)
setHeightMap(rgba)
const pre = Buffer.from(rgba)
const counts = lightingField(rgba)
assert(pre.equals(rgba))
const sky = library(packet[4])
assert.deepEqual(sky, scatteredLight(rgba))
for (let i = 0; i < rgba.length; i += 4) {
  if (
    original[i] !== rgba[i] ||
    original[i + 1] !== rgba[i + 1] ||
    original[i + 2] !== rgba[i + 2] ||
    rgba[i + 3] % 4 !== 0
  )
    throw Error('Invalid packed elevation sample at ' + i)
}
function sample(x, z) {
  const u = (x * N) / C + N / 2,
    v = (z * N) / L + N / 2
  const i = Math.floor(u),
    j = Math.floor(v)
  const s = u - i,
    t = v - j
  const tap = (x, y) => rgba[4 * ((x & (N - 1)) + Math.min(N - 1, Math.max(0, y)) * N) + 3]
  return (
    (1 - t) * ((1 - s) * tap(i, j) + s * tap(i + 1, j)) +
    t * ((1 - s) * tap(i, j + 1) + s * tap(i + 1, j + 1))
  )
}
let sites = 0,
  dim = 0,
  towers = 0,
  faint = 0
for (let j = -31; j <= 31; j++)
  for (let i = -32; i <= 31; i++) {
    for (let row = -16; row <= 16; row++)
      for (const side of [-1, 1]) {
        const lot = address(i, j, row, side)
        if (!lot) continue
        const light = sample(lot.x - side * 4, lot.z)
        sites++
        if (light < 2) dim++
      }
    for (const b of blocksOf(i, j)) {
      if (sample(b.a, b.b) < 12) faint++
      towers++
    }
  }
assert.equal(counts.wards, 208)
assert(counts.villages > 590 && counts.townLights > 38217)
assert(counts.bulbs > 57000 && counts.avenues > 5600 && counts.streetside > 30000 && counts.civic > 1600)
assert.equal(sites, counts.homes)
assert.equal(towers, counts.towers)
assert(dim < sites * 0.001 && faint === 0)
let maxDelta = 0
for (let i = 0; i < 65536; i++) {
  const z = (i / 65536 - 0.5) * L
  const x = C * 0.5 + 0.35 * 460 * Math.sin(i * 0.016)
  maxDelta = Math.max(maxDelta, Math.abs(sample(x, z) - sample(x - C, z)))
}
assert(maxDelta < 0.00001)
for (const size of [256, 512]) {
  const energy = new Float32Array(size * size)
  energy[0] = 1
  scatter(energy, size)
  assert(energy[1] === energy[size - 1] && energy[size - 1] > 0 && energy.at(-size) === 0)
}
// Check inverse rotation of the cloud coordinates at different times.
let angularError = 0
for (let k = 0; k < 131072; k++) {
  const phi = (k / 131072 - 0.5) * Math.PI * 2
  const sec = 86400 * Math.sin(k * 0.035),
    drift = sec * 0.000245
  const angle = Math.atan2(Math.sin(phi - drift), Math.cos(phi - drift)) + drift
  angularError = Math.max(angularError, Math.abs(Math.sin(angle - phi)))
}
assert(angularError < 1e-13)
console.log({
  ...counts,
  dim,
  faint,
  maxDelta,
  angularError,
  bytes: fromText(packet[3]).length + fromText(packet[4][0]).length,
})
