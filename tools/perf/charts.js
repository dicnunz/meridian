// Prove the four metre charts survive wrap, filtering and a moving
// contact sheet on the smallest guaranteed WebGL 2 fragment budget.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { ruts } from '../../src/ruts.js'
import { pathAtlas } from '../../src/alder.js'
import { ravineTile } from '../../src/ravine.js'
import { groundCharts } from '../../src/surveyPaper.js'
import { nearMap } from '../../src/counties/underfoot.js'

setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const path = pathAtlas(ruts()),
  valley = ravineTile()
let copies = 0,
  expected
const texture = groundCharts(path, valley, {
  copyTextureToTexture(src, dst) {
    copies++
    assert.equal(dst, texture)
    const { data, width, height } = src.image
    assert.equal(width, 385)
    assert.equal(height, 385)
    for (let y = 0; y < height; y++) {
      const from = y * width * 4,
        to = y * dst.image.width * 4
      const row = data.subarray(from, from + width * 4)
      assert.deepEqual(dst.image.data.subarray(to, to + row.length), row)
      for (let j = 0; j < row.length; j += 4) {
        for (let k = 0; k < 3; k++)
          if (row[j + k] !== valley[from + j + k]) throw Error('Valley component changed')
        if (row[j + 3] !== expected[(from + j) / 4]) throw Error('Contact component changed')
      }
    }
  },
})
const { width, height, data } = texture.image
function immutable() {
  for (let y = 0; y < height; y++) {
    let from = (y * 1024 + 256) * 4,
      to = (y * width + 385) * 4
    assert.deepEqual(path.bytes.subarray(from, from + 3072), data.subarray(to, to + 3072))
  }
  for (let y = 0; y < 320; y++) {
    let from = y * 4096,
      to = (y + 448) * width * 4
    assert.deepEqual(path.bytes.subarray(from, from + 1024), data.subarray(to, to + 1024))
  }
}
assert.equal(width, 1153)
assert.equal(height, 768)
for (let y = 0; y < 385; y++)
  assert.deepEqual(
    valley.subarray(1540 * y, 1540 * (y + 1)),
    data.subarray(y * width * 4, y * width * 4 + 1540),
  )
immutable()
for (let j = 0; j < 24; j++) {
  expected = Uint8Array.from({ length: 385 * 385 }, (_, i) => (j * 31 + i * 1327) & 255)
  texture.userData.printContact(expected)
}
const field = {
  set(x, y, z) {
    Object.assign(this, { x, y, z })
  },
}
const transfer = nearMap({ track: { value: texture }, wardMap: { value: field } })
const bytes = new Uint8Array(256 * 256)
for (let j = 0; j < 25; j++) {
  const x = j * 38,
    z = (17 - j) * 38
  bytes.fill(34 + j)
  expected = new Uint8Array(385 * 385).fill(255)
  // West edge of the 256 px chart is 53 m East of the left clamp.
  for (let i = 35; i < 291; i++) expected.fill(34 + j, i * 385 + 106, i * 385 + 362)
  const lawn = { x: x - 43, z: z - 78.5, bytes }
  const groups = new Map([[String(j), [{ geometry: { userData: { lawn } } }]]])
  const key = [j, 17 - j, 0].join()
  transfer(key, groups)
  transfer(key, groups)
  assert.equal(field.z, 1)
  assert.equal(field.x, x)
  assert.equal(field.y, z)
}
transfer('', [])
assert.equal(field.z, 0)
assert.equal(copies, 49)
immutable()
console.log({
  width,
  height,
  fieldSamples: copies * 385 * 385,
  copies,
  immutableSamples: 768 * 768 + 320 * 256,
})
