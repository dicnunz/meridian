// Keep the exact rounded field under thousands of broad contact shadows,
// luminous shop windows and street lights including falloffs on the rim.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rng, setHeightMap } from '../../src/land.js'
import { grade } from '../../src/borough/grade.js'
import { lanternField, nx, nz, step, u0, v0 } from '../../src/borough/lustre.js'

setHeightMap(readFileSync(process.argv[2]))
const field = lanternField()
const pixels = new Uint8Array(nx * nz * 4)
function direct(x, z, r, energy, id, edge) {
  const i = (x + u0) / step - 0.5,
    j = (z + v0) / step - 0.5
  for (
    let row = Math.max(0, Math.ceil(j - edge / step));
    row <= Math.min(nz - 1, Math.floor(j + edge / step));
    row++
  ) {
    const b = (row - j) * step
    for (
      let col = Math.max(0, Math.ceil(i - edge / step));
      col <= Math.min(nx - 1, Math.floor(i + edge / step));
      col++
    ) {
      const a = (col - i) * step
      const q = (a * a + b * b) / (r * r)
      const k = (row * nx + col) * 4 + id
      pixels[k] = Math.min(255, pixels[k] + Math.round((energy * Math.exp(-0.267 * q)) / (1 + 1.218 * q)))
    }
  }
}
const random = rng(810421)
const n = 13500
for (let a = 0; a < n; a++) {
  const x = (random() * nx - 2) * step - u0,
    z = (random() * nz + 3) * step - v0
  const r = 0.01 + random() ** 3 * 11
  const e = [0, 0.4999, 0.5, 0.5001, 4.87 * random(), 255 * random(), 1, 260, 315][a % 9]
  switch (a % 5) {
    case 0: {
      const y = grade(x, z) + 0.2 + r,
        h = Math.max(3.647, (y - grade(x, z)) * 0.924 + 0.427)
      field.glow(x, y, z, e / 126)
      direct(x, z, h, (e / 126) * 126, 0, h * 3.094)
      break
    }
    case 1:
      field.shop(x, z, r, e / 137)
      direct(x, z, r, (e / 137) * 137, 2, r * 3.1)
      break
    default:
      field.shade(x, z, r, e / 255)
      direct(x, z, r, (e / 255) * 255, 1, Math.max(1.312, r * 2.819))
  }
}
let count = 0
for (let i = 0; i < pixels.length; i++) {
  if (pixels[i] !== field.data[i])
    throw Error('Different lighting at ' + i + ' ' + pixels[i] + ' -> ' + field.data[i])
  if (pixels[i]) count++
}
assert(count > 270000)
console.log({ lights: n, lit: count, bytes: pixels.length })
