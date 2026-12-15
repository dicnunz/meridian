import { crests, shadowHeight } from '../src/downtown/capitals.js'
// Compare the projected six-sided ground shadow against an independent
// ray/box intersection. Also verify that the 23.5 m search can actually
// retrieve the correct dimensions on both sides of the longitude seam.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { blocksOf, shift, setHeightMap, mod, wrap, rng, X, Z, C, clamp } from '../src/land.js'
import { pitch, probes } from '../src/sundial.js'
import { surveyBlocks } from '../src/district.js'
import { surveyImage } from './encode.js'

setHeightMap(process.argv[2] ? readFileSync(process.argv[2]) : surveyImage().rgba)
const texture = surveyBlocks(),
  random = rng(71634)
const { sin, cos, hypot, PI, max, min, abs, round, floor } = Math
const lookup = (i, j, u, v) => {
  const slot = 64 + u + 6 + 13 * (v + 6)
  const x = 16 * mod(i + 32, 64) + (slot & 15),
    z = 16 * (j + 32) + (slot >> 4)
  return (x + 1024 * z) * 4
}
const lights = [7.49, 9.08, 9.62, 11.987, 12.5, 12.618, 13.81, 14, 15, 15.97, 16.588, 17.94].map((hour) => {
  const t = ((hour - 12.5) * PI) / 12,
    sx = sin(t),
    sy = max(0.14, 0.76 * cos(t)),
    sz = -0.48
  const y = max(sy, 0.299 * hypot(sx, sy, sz))
  return [sx / y, sz / y]
})
let lots = 0,
  tests = 0,
  valid = 0,
  checked = 0,
  seam = 0,
  retrieved = 0,
  edges = 0,
  worst = 0
function clipped(p, q, w, d, x, z) {
  // Intersect t in [0,1] with both independent axis ranges.
  const a = (-w - p) / x,
    b = (w - p) / x
  const c = (-d - q) / z,
    e = (d - q) / z
  const t1 = max(0, min(a, b), min(c, e)),
    t2 = min(1, max(a, b), max(c, e))
  return t2 >= t1 ? (t1 + t2) / 2 : null
}
for (let j = -31; j <= 31; j++)
  for (let i = -32; i <= 31; i++) {
    const fields = blocksOf(i, j)
    const upper = crests(fields, i, j)
    for (const tower of fields) {
      const key = lookup(i, j, tower.u, tower.v)
      const h = texture[key + 3] - 4
      const a = texture[key + 1] / 16,
        b = texture[key + 2] / 14
      assert(
        abs(a - tower.w * 0.5) < 0.032 &&
          abs(b - tower.d * 0.5) < 0.036 &&
          abs(h - shadowHeight(tower, upper.get(tower)) + 4) <= 0.5,
      )
      assert(X * 0.5 - 440 > 281 && Z * 0.5 - 353 > 281)
      lots++
      for (let [x, z] of lights)
        for (let k = 0; k < 4; k++) {
          const dx = x * h,
            dz = z * h,
            l = hypot(dx, dz)
          const m = k === 0 ? 0 : k === 3 ? 1.11 : random()
          const p = (random() - 0.5) * a * 3.31 - m * dx
          const q = (random() - 0.5) * b * 3.31 - m * dz
          const local = p * dz - q * dx
          const inside =
            abs(p + 0.5 * dx) <= a + 0.5 * abs(dx) &&
            abs(q + 0.5 * dz) <= b + 0.5 * abs(dz) &&
            abs(local) <= a * abs(dz) + b * abs(dx)
          tests++
          const t = clipped(p, q, a, b, dx, dz)
          assert.equal(t !== null, inside)
          if (!inside) continue
          valid++
          const along = -(p * dx + q * dz) / l
          if (along >= 258) continue
          const pointX = tower.a + p,
            pointZ = tower.b + q
          const u = wrap(pointX),
            v = pointZ
          const ix = round((u - shift(v)) / X),
            iz = round(v / Z)
          if (abs(pointX - u) > C * 0.5) seam++
          const distance = max(abs(u - shift(v) - ix * X), abs(v - iz * Z))
          worst = max(distance, worst)
          if (distance >= 713 || mod(i - ix, 64) || j !== iz) {
            edges++
            continue
          }
          checked++
          let hit = false
          for (let sample = 0; sample < probes; sample++) {
            const s = sample * pitch
            if (s > 244 * hypot(x, z) + 27) break
            const tx = u + (s * dx) / l,
              tz = v + (s * dz) / l
            const row = round((tz - iz * Z) / 56)
            const z0 = iz * Z + 56 * row
            const col = round((tx - ix * X - shift(z0)) / 64)
            if (row === tower.v && col === tower.u) {
              assert.equal(key, lookup(ix, iz, col, row))
              hit = true
              break
            }
          }
          if (hit) retrieved++
        }
    }
  }
console.log({ lots, tests, valid, checked, retrieved, seam, worst, edges })
assert.equal(checked, retrieved)
assert(seam > 0 && lots > 30000 && edges === 0)
