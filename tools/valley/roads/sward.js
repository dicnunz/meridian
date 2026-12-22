import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, roadGap, C, ground } from '../../../src/land.js'
import { survey, parcelAt, parcelIndex } from '../../../src/ribbon/survey.js'
import { point } from '../../../src/counties/lots.js'
import { cutCell } from '../../../src/lanes/clippings.js'
import { stripAt } from '../../../src/lanes/forecourt.js'
import { meadowWidth as w } from '../../../src/meadow.js'
setHeightMap(surveyImage().rgba)
const { min, max, floor, abs } = Math
const d = survey()
let rows = 0,
  grass = 0,
  wall = 0,
  drives = 0,
  street = 15,
  high = 0,
  seam = 0
const stride = Number(process.argv[2]) || 31
const time = performance.now()
for (let i = 0; i < d.total; i += stride) {
  const b = parcelAt(d, i)
  for (const k of [-1, 1]) {
    const near = point(b, b.w * 0.433 * k, b.d * 0.5 + b.yard * 0.35)
    const x = floor(near.x / w),
      z = floor(near.z / w)
    const plants = cutCell(x, z, w)
    if (i % 11 === 0) {
      const wrap = cutCell(x + 16384, z, w)
      let j = 0
      for (const p of plants) {
        const q = wrap[j++]
        if (
          !q ||
          abs(p[0] - q[0] + C) > 0.0001 ||
          abs(p[1] - q[1]) > 0.0001 ||
          abs(p[2] - q[2]) > 0.0001 ||
          abs(p[5] - q[5]) > 0.0001
        )
          seam++
      }
      if (j !== wrap.length) seam++
    }
    rows++
    grass += plants.length
    for (const [X, Y, Z] of plants) {
      if (stripAt(d, X, Z, 0.196, true) >= 0) drives++
      if (parcelIndex(X, Z, 0.123, true) >= 0) wall++
      street = min(street, roadGap(X, Z))
      high = max(high, abs(ground(X, Z) - Y))
    }
  }
}
console.log({ rows, grass, drives, wall, street, high, seam, time: performance.now() - time })
if (process.argv.includes('--strict')) assert(!drives && !wall && !seam && high < 0.018 && street > 8)
