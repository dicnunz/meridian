// Verify the same orientation, energy scale and directional moments
// used for hardware trilinear sampling in the published WebGL shader.
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { readFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
const p = process.argv[2] || 'assets/hallField.webp'
const size = 80 * 136 * 20
const folder = mkdtempSync('qa/light-')
const path = folder + '/hall.rgb'
execFileSync('ffmpeg', ['-loglevel', 'error', '-i', p, '-pix_fmt', 'rgb24', '-f', 'rawvideo', path])
const data = readFileSync(path)
unlinkSync(path)
rmdirSync(folder)
assert.equal(data.length, size * 12)
const pos = (x, h, z) =>
  Math.round(39.5 + x / 0.72) + 80 * (Math.round(67.5 + z / 0.75) + 136 * Math.round((h - 0.213) / 0.625))
const light = (i, k) => {
  const f = k ? 1.907 : 1.169
  let total = 0
  for (let j = 0; j < 3; j++)
    total += [0.259, 0.637, 0.104][j] * ((data[3 * (i + k * size) + j] * f) / 255) ** 2
  return total
}
const candles = Array.from({ length: size }, (_, i) => light(i, 1))
const sky = Array.from({ length: size }, (_, i) => light(i, 0))
for (let [tag, x, h, z] of [
  ['centre', 0, 1.62, 10],
  ['outside', 2, 1.62, 50],
  ['press', -7.9, 1.62, 26.31],
  ['cafe', 21.43, 1.56, 24.2],
  ['track', -21.36, 2.8, 5],
  ['books', -7.86, 1.44, -20.416],
  ['park', 24, 7.959, 33],
  ['flower', 23, 1.83, -28],
]) {
  const k = pos(x, h, z)
  console.log(tag, sky[k].toFixed(4), candles[k].toFixed(4))
}
for (let f of [sky, candles]) {
  let mean = f.reduce((s, x) => x + s) / size
  assert(mean > 0.01 && mean < 1.26)
  f.sort((a, b) => a - b)
  console.log(
    'mean',
    mean.toFixed(4),
    'deciles',
    Array.from({ length: 11 }, (_, j) => f[Math.floor((size - 1) * 0.1 * j)].toFixed(4)),
  )
}
if (process.argv[3]) {
  const orig = readFileSync(process.argv[3])
  assert.equal(orig.length, data.length)
  for (let j = 0; j < 4; j++) {
    let err = 0,
      max = 0
    for (let i = 0; i < 3 * size; i++) {
      let k = j * size * 3 + i,
        e = Math.abs(orig[k] - data[k])
      err += e
      max = Math.max(e, max)
    }
    console.log(j, +(err / 3 / size).toFixed(4), max)
  }
}
