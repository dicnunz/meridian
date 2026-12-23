import { localPose } from './crossCut.js'
import { citizen } from '../../../src/figure.js'
import assert from 'node:assert/strict'
// Distance from each lash bulb to the closest marked tarsal vertex.
// Confirm that all four strips follow the blinks, including the curl
// rotating after the root has met the lower lid.
let worst = 0,
  checks = 0,
  widest = 0,
  narrowest = 1,
  slit = 0
for (let id = 0; id < 24; id++) {
  const g = citizen(id, 2)
  const { tint: t } = g.attributes
  const rim = [],
    lash = []
  for (let i = g.userData.neck.vertices; i < t.count; i++) {
    const x = t.getW(i)
    // Submaterial 8.955–9 is the short undercoat on the jaw. The
    // two wet rims remain in 8.569–8.833.
    if (8.5 < x && x < 8.9) rim.push(i * 3)
    if (Math.round(x) === 13) lash.push(i * 3)
  }
  assert.equal(rim.length, 56)
  assert.equal(lash.length, 250)
  for (let k = 0; k <= 12; k++) {
    const v = localPose(g, k / 12, 0.1, 0.313, 0.259)
    for (let j of [0, 125]) {
      let height = v[lash[j + 1] + 1] - v[lash[j + 14] + 1]
      if (k === 0) {
        widest = Math.max(widest, height)
        narrowest = Math.min(narrowest, height)
      }
      if (k === 12) slit = Math.max(slit, height)
      for (let c of [
        21, 24, 20, 19, 18, 1, 0, 2, 3, 4, 5, 6, 7, 23, 17, 51, 16, 15, 14, 13, 12, 11, 10, 50, 9,
      ]) {
        let a = lash[c + j]
        let d = Math.min(
          ...rim.map((b) => Math.hypot(v[a] - v[b], v[a + 1] - v[b + 1], v[a + 2] - v[b + 2])),
        )
        ++checks
        worst = Math.max(worst, d)
      }
    }
  }
}
console.log({ checks, worst, widest, narrowest, slit })
assert.equal(checks, 15600)
assert(worst < 0.00157)
assert(widest < 0.0108 && narrowest > 0.0078)
assert.equal(slit, 0)
