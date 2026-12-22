// A photographed roof bridge or shop can sit on an isolated terrace.
// Reject any new terrain that would invalidate the corresponding old URL.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { urban, setHeightMap, ground, C } from '../../../src/land.js'
import { landmarks, roofById, concourses, premise, nearbyPlot } from '../../../src/cityPlans.js'
import { highWalks, pickSpan } from '../../../src/downtown/atlas.js'
setHeightMap(surveyImage().rgba)
const shops = landmarks(),
  walks = highWalks()
assert.deepEqual(
  shops.map((q) => q.name),
  ['Lightwell Gallery', 'Juniper Books', 'The Winter Garden', 'Copper Market'],
)
assert.deepEqual(
  walks.map((q) => q.name),
  ['Sunbow', 'Orangery', 'High Wire', 'Lantern Walk'],
)
for (let q of shops) {
  const d = nearbyPlot(q.x, q.z)
  assert.equal(d?.id, q.plot, q.name)
  assert(d.atrium && d.floor >= ground(d.a, d.b))
}
for (let q of walks) {
  const d = roofById(q.deck, q.x, q.z)
  assert.equal(d?.link?.id, q.skywalk, q.name)
}
let open = 0,
  towers = 0,
  crossings = 0
for (let j = -31; j < 32; j++)
  for (let i = -32; i < 32; i++)
    if (urban(i, j))
      for (let d of concourses(i, j).values()) {
        open++
        if (d.lift) towers++
        assert.equal(nearbyPlot(d.a, d.b)?.id, d.id)
        const link = d.link
        if (!link || link.west !== d.u) continue
        crossings++
        const b = premise(i, j, link.east, d.v)
        assert(b?.lift && b.link === link)
        for (let t of [0.01, 0.49, 0.99]) {
          const x = link.x0 + t * link.span,
            z = link.z
          const pin = pickSpan(x, z, 0.1)
          assert.equal(pin?.skywalk, link.id)
          assert.equal(roofById(pin.deck, pin.x, pin.z)?.id, pin.deck)
          assert.equal(pickSpan(x + C, z, 0.1)?.skywalk, link.id)
        }
      }
console.log({ open, towers, crossings, named: walks.length + shops.length })
assert(open > 14900 && towers > 5991 && crossings >= 135)
