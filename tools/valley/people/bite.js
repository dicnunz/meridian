import assert from 'node:assert/strict'
import { localPose, field } from './crossCut.js'
import { citizen } from '../../../src/figure.js'
let count = 0,
  over = 0,
  open = 0,
  worst = null,
  expressions = 0
for (let i = 0; i < 24; i++) {
  const g = citizen(i, 2),
    { uv, tint, position, joint } = g.attributes
  const n = g.userData.neck.vertices
  let oral = 0,
    orbit = 0,
    arches = 0
  for (let k = n; k < uv.count; k++) {
    if (Math.round(tint.getW(k)) === 6) {
      assert.equal(joint.getX(k), 2)
      arches++
    }
    if (Math.round(tint.getW(k)) !== 9 || uv.getX(k) > 0) continue
    if (uv.getY(k) > 0.99) oral++
    else if (uv.getY(k) > 0.49) orbit++
  }
  assert.equal(oral, 446)
  assert.equal(orbit, 616)
  assert.equal(arches, 592)
  const y = position.getY(n + 550)
  for (let [smile, part] of [
    [0, 0],
    [0.164, 0.111],
    [0.471, 0.581],
    [0.614, 0.217],
    [1, 0],
    [1, 1],
    [0, 1],
    [0.319, 0.901],
    [0.667, 0.829],
  ]) {
    const v = localPose(g, 0.071, smile, part, 0.217)
    const row = field(g, v, 6, 0, y, 0.054, 0.043, 0.0001)
    count += row.count
    over += row.failed
    open += row.free
    ++expressions
    if (!worst || row.top > worst.top) worst = { id: i, smile, part, ...row }
    if (row.failed > 0)
      console.log(
        'Outside lip',
        i,
        smile,
        part,
        row.failed,
        row.where.map((q) => +(q * 1e3).toFixed(2)),
      )
  }
}
console.log({ count, expressions, over, open, worst })
assert.equal(over, 0)
