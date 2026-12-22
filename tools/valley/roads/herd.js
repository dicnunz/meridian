import { raw, ground, setHeightMap } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
setHeightMap(surveyImage().rgba)

import { grazers, range, pasture, pastureOrigin, sampleGrazer } from '../../../src/range.js'
import { roadGap, X, Z, shift } from '../../../src/land.js'
let n = 0,
  edge = 36,
  min = 36,
  run = 0,
  off = 0,
  hit = 0,
  p = 0,
  odd = 0,
  extremes = []
for (let j = -31; j <= 31; j++)
  for (let i = -32; i < 32; i++)
    if (range(i, j)) {
      const u = pastureOrigin(i, j)
      n++
      if (Math.abs(u - i * X) > 16) off++
      for (let k = 0; k < grazers.length; k++)
        for (let s = 0; s < 180; s += 2.3) {
          const animal = sampleGrazer(i, j, k, s)
          min = Math.min(min, roadGap(animal.x, animal.z))
          if (!pasture(animal.x, animal.z)) odd++
          run++
        }
      for (let step = 0; step <= 72; step++) {
        const z = j * Z - 228 + step,
          x = u + shift(z)
        for (let side of [-9.6, -51.6]) {
          const gap = roadGap(x + side, z)
          edge = Math.min(edge, gap)
          if (gap < 7.16) {
            hit++
            if (extremes.length < 3) extremes.push([i, j, x + side, z, gap])
          }
          p++
        }
      }
    }
console.log({ n, run, off, edge, min, odd, hit, p, extremes })
import assert from 'node:assert/strict'
assert(n > 150 && odd === 0 && hit === 0 && min > 11 && off > 50 && edge > 7.7)
