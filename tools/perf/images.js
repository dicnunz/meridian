import { strict as assert } from 'node:assert'
import { texturePlan, initialMap, decodeMaps } from '../../src/texturePlan.js'

const desktop = texturePlan(null, 8, false)
const tablet = texturePlan(null, undefined, true)
const lean = texturePlan(null, 2, false)
assert.equal(desktop.level, 0)
assert.equal(tablet.level, 1)
assert.equal(lean.level, 2)
assert.equal(texturePlan(null, 4, false).level, 1)
assert.equal(texturePlan(null, undefined, false).level, 0)
assert.equal(texturePlan('full', 2, true).level, 0)
assert.equal(texturePlan('compact', 2, false).level, 1)
assert.equal(texturePlan('light', 16, false).level, 2)
for (const name of [
  'linePlates.webp',
  'biomes.jpg',
  'print_02-0.jpg',
  'shophands.webp',
  'hallField.webp',
  'cumulus.png',
  'printer.webp',
]) {
  assert.equal(lean.step(name, 4096, 4096), 1)
  assert(initialMap(name))
}
assert.equal(tablet.step('wardrobe.webp', 3072, 2304), 2)
assert.equal(desktop.step('wardrobe.webp', 3072, 2304), 1)
assert.equal(lean.step('wardrobe.webp', 3072, 2304), 4)
assert.equal(lean.step('atrium.webp', 4096, 4096), 2)
assert.equal(lean.step('mill.webp', 1024, 1024), 1)
for (const f of [
  'height.png',
  'suite.webp',
  'suiteField.webp',
  'roomCards.webp',
  'outingCards.webp',
  'journeys.webp',
  'bridges.webp',
  'trials.webp',
  'humus.webp',
  'rosette.webp',
  'underleaf.webp',
  'cistern.webp',
  'angular.webp',
  'filemarks.webp',
])
  assert(!initialMap(f))
const batch = Object.fromEntries(Array.from({ length: 119 }, (_, i) => ['t' + i + '.jpg', i]))
batch['trials.webp'] = -1
let peaks = []
for (const plan of [desktop, tablet, lean]) {
  const seen = new Set()
  let inFlight = 0,
    peak = 0
  await decodeMaps(batch, plan, async ([name, i]) => {
    assert(!seen.has(name))
    assert(i >= 0)
    seen.add(name)
    peak = Math.max(peak, ++inFlight)
    await new Promise((done) => setImmediate(done))
    inFlight--
  })
  assert.equal(seen.size, 119)
  assert.equal(peak, plan.parallel)
  peaks.push(peak)
}
await assert.rejects(
  decodeMaps(batch, lean, async ([, i]) => {
    if (i === 13) throw Error('Decode failed')
  }),
  /Decode failed/,
)
console.log({ peaks })
