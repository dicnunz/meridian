import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { audit, sortie } from './turnout.js'
import { test } from './slipTrial.js'
const out = process.argv[2] || 'yardProof'
await test(async (page) => {
  const result = await audit(page, { out, dry: true })
  console.log(JSON.stringify(result.summary))
  assert.equal(result.summary.markers.length, 0)
})
if (process.argv.includes('--posts'))
  await test(async (page) => {
    const road = structuredClone(sortie.road)
    road[1][0] -= 72
    road.at(-1)[0] += 72
    const result = await audit(page, { out: out + 'Early', change: { road }, dry: true, flex: true })
    console.log(JSON.stringify(result.summary))
    const { markers } = result.summary
    assert.equal(markers.length, 3)
    assert(Math.abs(markers[0].k - 1173) < 5)
    assert(Math.abs(result.summary.distance - 92.273) < 0.1)
    assert.equal(result.summary.finalSpeed, 0)
    const trace = readFileSync('qa/works/tmp/' + out + 'Early/walk.json')
    const { stride } = JSON.parse(trace)
    assert(stride[1173][7] > 7)
    assert(markers.every((m) => stride[m.k][7] > 5))
  })
