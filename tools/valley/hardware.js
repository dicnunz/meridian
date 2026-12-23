// Cast out from a hinge station to the outer metal of the door or
// wing. This check uses the actual cut and stretched die, including
// both shoulders of the lower sill and the curve of each fender.
import { makeAuto } from '../../src/vehicles.js'
import { section } from '../../src/motors/jamb.js'
import { doors } from '../../src/motors/openings.js'
import { archive } from '../encode.js'
import assert from 'node:assert/strict'
globalThis.headData = archive('heads')
const { min, max, abs } = Math
function side(g, k, h) {
  const p = g.attributes.position.array,
    it = g.index.array,
    u = g.attributes.tint.array
  const tris = []
  for (let i = 0; i < it.length; i += 3) {
    const a = it[i],
      b = it[i + 1],
      c = it[i + 2]
    if (Math.round(u[a * 4 + 3]) !== 50) continue
    const x = p[3 * a],
      y = p[3 * a + 1],
      z = p[3 * a + 2]
    const X = p[3 * b],
      Y = p[3 * b + 1],
      Z = p[3 * b + 2]
    const A = p[3 * c],
      B = p[3 * c + 1],
      C = p[3 * c + 2]
    if (
      min(y, Y, B) > h + 0.113 ||
      max(y, Y, B) < h - 0.113 ||
      min(z, Z, C) > k + 0.195 ||
      max(z, Z, C) < k - 0.136 ||
      max(x, X, A) < 0.719
    )
      continue
    const det = (Y - y) * (C - z) - (Z - z) * (B - y)
    if (abs(det) < 1e-9) continue
    tris.push((j, l) => {
      const b = ((j - y) * (C - z) - (l - z) * (B - y)) / det
      const c = ((l - z) * (Y - y) - (j - y) * (Z - z)) / det
      const a = 1 - b - c
      return min(a, b, c) < -1e-6 ? 0 : x * a + X * b + A * c
    })
  }
  return (y, z) => {
    let hit = 0
    for (const ray of tris) hit = max(hit, ray(y, z))
    return hit
  }
}
const reports = []
let trials = 0
for (let i = 0; i < 8; i++) {
  const { body } = makeAuto(i, 2, true)
  const f = section(i),
    d = doors[i]
  const row = { model: i, side: d.side }
  for (let [name, a] of [
    ['lower', 0.205],
    ['upper', 0.777],
  ]) {
    const h = f.lower + (f.knee - f.lower) * a
    const out = side(body, d.hinge, h)
    let gap = 10,
      shell = 10,
      count = 0
    for (let j = -48; j <= 48; j += 2)
      for (let l = -50; l <= 106; l += 2) {
        const x = out(h + j * 0.001, d.hinge + l * 0.001)
        if (x < 0.7) continue
        shell = min(shell, x)
        let wall = -1
        if (abs(j) <= 28 && l >= -8 && l <= 104) wall = 0.009
        if (abs(j) <= 23 && l <= 4 && l >= -48) wall = max(0.003, wall)
        if (abs(j) <= 47 && abs(l) <= 11) wall = max(Math.sqrt(121 - l * l) / 1000, wall)
        if (abs(j) <= 27 && abs(l) <= 17) wall = max(Math.sqrt(289 - l * l) / 1000, wall)
        if (wall >= 0) {
          gap = min(gap, x - d.side - wall)
          count++
          trials++
        }
      }
    row[name] = [count, shell, gap].map((x) => +x.toFixed(5))
  }
  reports.push(row)
}
console.log(reports, trials)
if (process.env.STRICT) {
  for (let row of reports)
    for (let test of [row.lower, row.upper]) {
      assert(test[0] > 1250)
      assert(test[2] > 0.008, 'hinge below paint ' + row.model + ' ' + test)
    }
}
