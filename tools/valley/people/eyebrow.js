import { localPose } from './crossCut.js'
import { contacts } from './shell.js'
import { citizen } from '../../../src/figure.js'
import assert from 'node:assert/strict'
// At full stretch, the arched strands may never sink into the eyelid
// or disappear through the forehead. Also check that a raised brow has
// an attached inner corner rather than translating as one rigid piece.
let nodes = 0,
  total = 0,
  checks = 0,
  count = 0,
  max = 0
for (let id = 0; id < 24; id++) {
  const g = citizen(id, 2),
    { tint: t, browDelta: dy } = g.attributes
  let crest = 0,
    low = 1
  for (let i = g.userData.neck.vertices; i < t.count; i++) {
    if (Math.round(t.getW(i)) !== 12) continue
    assert(t.getW(i) > 12.01)
    const d = dy.getY(i) * 0.0127
    low = Math.min(low, d)
    crest = Math.max(crest, d)
    nodes++
  }
  assert(crest > 0.0042 && crest - low > 0.003)
  max = Math.max(max, crest)
  for (let k = 0; k < 12; k++) {
    const v = localPose(g, (k % 3) / 2, (k % 2) * 0.754, 0.49, Math.floor(k / 3) / 3)
    const pair = contacts(
      g,
      v,
      (i) => {
        const y = Math.round(t.getW(i))
        if (y === 12) return 1
        if (y === 9 && v[i * 3 + 1] > 0.1 && v[i * 3 + 1] < 0.19 && v[i * 3 + 2] > 0.05) return -1
        return 0
      },
      g.userData.neck.indices,
    )
    total += pair.pairs
    count += pair.collisions
    checks++
  }
}
console.log({ total, count, nodes, checks, max })
assert.equal(nodes, 24 * 126)
assert(total > 150000)
assert.equal(count, 0)
