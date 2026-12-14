import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { X, Z, shift, setHeightMap, floor, ground, piers, jetty, wrap } from '../src/land.js'
import { launch, openWater, sail, moor } from '../src/sailing.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let attempts = 0,
  relocated = 0,
  maxLocal = 0
for (const pier of piers) {
  let p = { x: pier.x, z: pier.z, yaw: pier.yaw, now: 0 }
  for (let i = 0; i < 58; i++) {
    let x = p.x + i * pier.u,
      z = p.z + i * pier.v
    assert.equal(jetty(x, z), pier)
    assert(Math.abs(floor(x, z) - 1.04) < 0.001)
  }
  launch(p)
  assert(openWater(p.x, p.z))
  let x = p.x,
    z = p.z
  for (let j = 0; j < 756; j++) {
    p.now += 1 / 60
    sail(p, 1 / 60, 1, 0, false, false)
    assert(openWater(p.x, p.z))
  }
  let d = Math.hypot(p.x - x, p.z - z)
  console.log(pier.name, 'travel in water', d.toFixed(1), 'm')
  assert(d > 109)
  assert.equal(moor(p).name, pier.name)
}
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const x = i * X + shift(j * Z),
      z = j * Z + (j === -32 ? 30 : 0)
    if (ground(x, z) > -0.42) continue
    const p = { x, z, yaw: 1.57, now: 0 }
    launch(p)
    attempts++
    if (Math.hypot(wrap(x - p.x), z - p.z) > 100) relocated++
    else maxLocal = Math.max(maxLocal, Math.hypot(wrap(x - p.x), z - p.z))
    assert(openWater(p.x, p.z))
    for (let n = 0; n < 250; n++) {
      p.now += 1 / 60
      sail(p, 1 / 60, 1, Math.sin(n * 0.07), true, false)
      assert(openWater(p.x, p.z))
    }
  }
console.log({ attempts, relocated, maxLocal })
