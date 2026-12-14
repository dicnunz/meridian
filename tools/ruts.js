import { farmWays, driveDistance, setHeightMap, ground, homeZ } from '../src/land.js'
import { ruts, soilSample } from '../src/ruts.js'
import { windmill as wind } from '../src/pump.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const t = ruts()
let near = 0,
  delta = 0
for (let j = 0; j < 320; j++)
  for (let i = 0; i < 256; i++) {
    const x = (i + 0.5) / 4 - 12,
      z = (j + 0.5) / 4 - 76
    const d = driveDistance(x, z + homeZ)
    const k = (j * 256 + i) * 4
    const err = Math.abs(d - (t[k] / 255) * 8)
    if (d > 4.61) continue
    delta = Math.max(delta, err)
    assert(err < 4.01 / 255)
    const norm = Math.hypot(t[k + 1] / 127.5 - 1, t[k + 2] / 127.5 - 1)
    assert(Math.abs(norm - 1) < 0.006)
    near++
  }
let clearance = 1000,
  length = 0,
  samples = 0
for (const path of farmWays)
  for (let j = 1; j < path.length; j++) {
    const [x, z] = path[j - 1],
      dx = path[j][0] - x,
      dz = path[j][1] - z
    const d = Math.hypot(dx, dz)
    length += d
    for (let s = 0; s < d; s += 0.029) {
      const a = x + (s * dx) / d,
        b = z + (s * dz) / d
      const { distance } = soilSample(a, b)
      assert(distance < 1e-6)
      const dxw = Math.abs(a - wind.x),
        dzw = Math.abs(b + homeZ - wind.z)
      const x1 = Math.abs(a - (wind.x + 2.276)),
        z1 = Math.abs(b + homeZ - wind.z + 0.014)
      const width = 1.24
      const gap =
        Math.min(
          Math.hypot(Math.max(0, dxw - 1.4635), Math.max(0, dzw - 1.5445)),
          Math.hypot(Math.max(0, x1 - 0.6485), Math.max(0, z1 - 1.342)),
        ) - width
      clearance = Math.min(gap, clearance)
      samples++
    }
  }
const legs = [-1, 1].flatMap((x) =>
  [-1, 1].map((z) => ground(wind.x + x * 1.458, wind.z + z * 1.458) - ground(wind.x, wind.z)),
)
assert(legs.every((v) => v < 0.29 && v > -0.357))
assert(clearance > 1.67)
assert(wind.hub - wind.radius > 8.893)
console.log({ near, delta, clearance, samples, length, legs })
