import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, statSync } from 'node:fs'
import { fixtures } from './lighting/rooms.js'
import { writeScene, lamps } from './lighting/compile.js'
import { chambers, sheetWidth, sheetHeight } from '../src/transportUV.js'
const dir = mkdtempSync('qa/rooms-')
const stamps = JSON.parse(readFileSync('tools/lighting/registry.json'))
const areas = []
const sampleCount = {}
fixtures(process.argv[2], (data) => {
  const { x, y, w, h } = chambers[data.name]
  assert(x >= 0 && y >= 0 && x + w <= sheetWidth && y + h <= sheetHeight)
  for (const rect of areas) {
    assert(x >= rect[2] || y >= rect[3] || x + w <= rect[0] || y + h <= rect[1])
  }
  areas.push([x, y, x + w, y + h])
  for (const { w: across, component, n } of data.rects) {
    const uv = data.parts[component].indirect
    for (let i = n * 8; i < n * 8 + 8; i += 2) {
      if (!across) {
        assert(!uv[i] && !uv[i + 1])
        continue
      }
      assert(uv[i] > 2 * x && uv[i] < 2 * (x + w))
      assert(uv[i + 1] > 2 * y && uv[i + 1] < 2 * (y + h))
      assert(uv[i] % 2 === 1 && uv[i + 1] % 2 === 1)
    }
  }
  sampleCount[data.name] = data.pixels
  const stamp = writeScene(data, dir, lamps[data.name])
  assert.equal(
    stamp,
    stamps[data.name],
    data.name + ' geometry or lights changed. Re-bake the indoor diffuse texture.',
  )
})
assert.equal(areas.length, 3)
assert(statSync('assets/indirect.webp').size > 120000)
assert(Object.values(sampleCount).reduce((a, b) => a + b) > 5000000)
console.log('Daylight and practical samples, per layer', sampleCount)
