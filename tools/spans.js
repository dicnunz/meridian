import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { Batch } from '../src/batch.js'
import { ground, setHeightMap, shift, X, Z } from '../src/land.js'
import { bridges, glasswater } from '../src/spans.js'

// Work on the actual bridge geometry. Test the full stripe width at every
// water crossing, including the hangers at the slanted Glasswater junction.
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const failed = []
let samples = 0,
  crossings = 0,
  patches = 0,
  largest = 0,
  minimum = Infinity
let closest
const inspect = (array, tint, i, j, main) => {
  const z0 = j * Z,
    x0 = X * i + shift(z0)
  function probe(x, y, z) {
    if (y <= 3.07 || y >= 7.95 || (!main && (Math.abs(z - z0) > 17 || Math.abs(x - x0) > 17))) return
    const width = Math.min(Math.abs(z - z0), Math.abs(x - shift(z) - X * i))
    samples++
    if (width < minimum) {
      minimum = width
      closest = { x, y, z, i, j, width, main }
    }
    if (width < 4.31 && failed.length < 10) failed.push({ i, j, x, y, z, width, main })
  }
  for (let k = 0; k < array.length; k += 12) {
    if (tint[(k / 3) * 4 + 3] === 208) continue
    for (let n = 0; n < 4; n++) {
      const index = k + 3 * n,
        next = k + 3 * ((n + 1) % 4)
      const x = array[index],
        y = array[index + 1],
        z = array[index + 2]
      if (Math.max(y, array[next + 1]) <= 3.07 || Math.min(y, array[next + 1]) >= 7.95) continue
      const dx = array[next] - x,
        dy = array[next + 1] - y,
        dz = array[next + 2] - z
      const steps = main ? Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) * 3)) : 1
      for (let s = 0; s < steps; s++)
        probe(x + (dx * s) / steps, y + (dy * s) / steps, z + (dz * s) / steps)
    }
  }
}
const structure = new Batch()
glasswater(structure, 4 * X + shift(-13 * Z), -13 * Z)
inspect(structure.p, structure.c, 4, -13, true)
const towerMinimum = minimum
const details = closest
for (let j = -31; j <= 31; j++)
  for (let i = -32; i < 32; i++) {
    const z = j * Z,
      x = i * X + shift(z)
    if (ground(x, z) > 0) continue
    if ([-21, 0, 21].some((t) => [-21, 0, 21].some((u) => ground(x + t, z + u) > 1))) continue
    crossings++
    for (let v = Math.floor((z - 17) / 32) * 32; v < z + 17; v += 32)
      for (let u = Math.floor((x - 17) / 32) * 32; u < x + 17; u += 32) {
        const geo = bridges(u, v, 32)
        if (!geo) continue
        patches++
        const { position, tint } = geo.attributes
        largest = Math.max(largest, position.count)
        inspect(position.array, tint.array, i, j, false)
        geo.dispose()
      }
  }
console.log({ crossings, patches, samples, largest, towerMinimum, details, minimum, closest, failed })
assert(crossings > 10 && samples > 10000)
assert(!failed.length)
