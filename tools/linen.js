import { linen, airDry, resetWash, hanging, line, sag } from '../src/linen.js'
import { ground, homeZ, setHeightMap } from '../src/land.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let start = performance.now()
const pieces = linen.map((a) => hanging(...a))
const top = ground(line.x, line.z)
let event
let min = 10,
  max = -10,
  reach = 0,
  peak = 0,
  maxResidual = 0,
  pins = 0,
  lowest = 10,
  steps = 0
for (let k = 0; k < 2048; k++) {
  const time = k / 64,
    storm = k >= 1200 ? 1 : 0
  let body =
    k < 409 || k > 810 ? null : { x: (time - 6.5) * 1.824, y: 1.72, z: 0.215 + Math.cos(time * 4) * 0.316 }
  for (let a of pieces) {
    airDry(a, 1 / 64, time, storm, body)
    steps++
    for (let j = 0; j < a.anchors.length; j++) {
      const h = j * 3
      const x = a.xyz[h],
        y = a.xyz[h + 1],
        z = a.xyz[h + 2]
      min = Math.min(min, y)
      max = Math.max(max, y)
      reach = Math.max(reach, Math.abs(z))
      if (k % 128 === 0) lowest = Math.min(lowest, top + y - ground(line.x + x, line.z + z))
      assert(Number.isFinite(x + y + z))
      if (a.anchors[j]) {
        pins++
        assert(Math.abs(y - sag(x)) < 0.0001)
        assert(Math.abs(x - a.flat[h]) < 0.0001 && z === 0)
      }
    }
    for (let j = 0; j < a.springs.length; j += 4) {
      let u = a.springs[j],
        v = a.springs[j + 1],
        d = a.springs[j + 2]
      const diff = (n) => a.xyz[u + n] - a.xyz[v + n]
      const length = Math.sqrt(diff(0) ** 2 + diff(1) ** 2 + diff(2) ** 2)
      peak = Math.max(peak, length / d)
      if (!body && length / d > maxResidual) {
        event = [k, u, v, j, a.kind]
        maxResidual = length / d
      }
    }
  }
}
for (let a of pieces) {
  resetWash(a)
  assert.deepEqual(a.xyz, a.flat)
}
console.log({
  steps,
  event,
  min,
  max,
  reach,
  peak,
  maxResidual,
  pins,
  lowest,
  ms: (performance.now() - start) / 2048,
})
assert(lowest > 0.28 && max < 3.11 && reach < 1.848)
assert(maxResidual < 1.23 && peak < 2.4)
