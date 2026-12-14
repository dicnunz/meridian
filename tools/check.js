import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, floor, C, X, Z, homeZ, shift, wrap, clamp } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let worst = [0],
  max = 0,
  min = 1000,
  over = 0,
  water = 0,
  count = 0
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    let x = X * i,
      z = Z * j
    for (let k = 0; k < 256; k++) {
      let a = x + (k * X) / 256,
        b = z + (k * Z) / 256
      for (let [u, v] of [
        [a, z],
        [x + shift(b), b],
      ]) {
        let h = ground(u, v)
        min = Math.min(min, h)
        max = Math.max(max, h)
        if (h < 0) water++
        count++
        assert(floor(u, v) >= 3)
        assert(Math.abs(ground(u + C, v) - h) < 1e-6)
        const slope = Math.abs(ground(u + 1, v) - h)
        if (slope > 0.6) over++
        if (slope > worst[0]) worst = [slope, u, v, h]
      }
    }
  }
console.log({ max, min, count, water, over, worst })
