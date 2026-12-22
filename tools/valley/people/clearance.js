// Each fitted crown must clear the hair and skull, including the
// vented fold at the back of the knitted cap.
import { contacts } from './shell.js'
import { citizen } from '../../../src/figure.js'
import './crossCut.js'
import assert from 'node:assert/strict'
let tests = 0,
  clipped = 0,
  crowns = 0
for (let id of [3, 8, 13, 18, 23]) {
  const g = citizen(id, 2),
    { position: p, tint: t } = g.attributes
  const count = 48,
    rows = { 3: 8, 8: 10, 13: 8, 18: 10, 23: 8 }[id]
  let a = g.userData.neck.vertices
  while (a < p.count && Math.round(t.getW(a)) !== 4) a++
  assert(a < p.count)
  crowns++
  for (let type of [9, 11]) {
    for (let row = 0; row < rows - 1; row++) {
      const target = a + count * row
      const r = contacts(
        g,
        p.array,
        (i, j, k) => {
          if (
            i >= target &&
            i < target + count * 2 &&
            j >= target &&
            j < target + count * 2 &&
            k >= target &&
            k < target + count * 2
          )
            return 1
          if (Math.round(t.getW(i)) === type && p.getY(i) > 0.071) return -1
          return 0
        },
        g.userData.neck.indices,
      )
      tests += r.pairs
      clipped += r.collisions
    }
  }
}
console.log({ tests, clipped, crowns })
assert.equal(crowns, 5)
assert(tests > 100)
assert.equal(clipped, 0)
