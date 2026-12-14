import { range, pasture, sampleGrazer, grazers } from '../src/range.js'
import { ground, homeZ, setHeightMap, X, Z, C } from '../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let n = 0,
  entries = 0,
  minimum = Infinity,
  tree = Infinity,
  fast = 0
const trunks = [
  [-21, -17],
  [-18, -32],
  [-36, -8],
  [-22, -27],
  [-35, -62],
  [-45, -57],
]
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 32; j++) {
    if (!range(i, j)) continue
    assert(range(i + 64, j) && range(i - 64, j))
    n++
    for (let t = 0; t < 114; t += i || j !== -16 ? 1.47 : 0.051) {
      const group = grazers.map((_, k) => sampleGrazer(i, j, k, t))
      for (let a of group) {
        entries++
        assert(pasture(a.x, a.z, -1.5))
        assert(ground(a.x, a.z) > 0)
        fast = Math.max(fast, a.speed)
        const q = sampleGrazer(i, j, a.id, t + 0.001)
        const speed = Math.hypot(a.x - q.x, a.z - q.z) * 1000
        assert(Math.abs(speed - a.speed) < 0.003)
        for (let b of group) if (a !== b) minimum = Math.min(minimum, Math.hypot(a.x - b.x, a.z - b.z))
        if (!i && j === -16)
          for (let [x, z] of trunks) tree = Math.min(tree, Math.hypot(a.x - x, a.z - homeZ - z))
      }
    }
  }
console.log({ n, entries, minimum, tree, fast })
assert(n > 40 && tree > 2.2 && minimum > 3.12)
