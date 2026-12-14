import { readFileSync } from 'node:fs'
import { ground, woods, X, Z, shift, hash, setHeightMap } from '../src/land.js'
setHeightMap(readFileSync('/tmp/heights'))
let towns = [],
  peaks = [],
  forest = [],
  lakes = []
for (let i = -31; i <= 31; i++)
  for (let j = -31; j <= 31; j++) {
    let z = j * Z,
      x = i * X + shift(z),
      h = ground(x, z),
      w = woods(x, z),
      a = [i, j, h | 0, Math.round(w * 100)]
    if (hash(i & 63, j, 836) > 0.862 && h > 20 && h < 55) towns.push(a)
    if (h > 420) peaks.push(a)
    if (w > 0.86 && h > 20) forest.push(a)
    if (h < -110) lakes.push(a)
  }
for (let a of [towns, peaks, forest, lakes])
  console.log(
    a.length,
    a.filter((v, i) => i % Math.ceil(a.length / 10) === 0),
  )
