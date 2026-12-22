import { contacts } from './shell.js'
import { field } from './crossCut.js'
import assert from 'node:assert/strict'
import { citizen } from '../../../src/figure.js'

import { margin, outside } from '../../../src/valley/people/orbit.js'
import { profile } from '../../../src/valley/people/profile.js'
import { library } from '../../../src/archive.js'
// Build the lining from loops shared with the near model. A separate
// strip turns behind the wet rim and seals the socket around the cap.
// Test the outward-facing side up to and including that rim.
function inner(g) {
  const bytes = library(profile)
  const words = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
  const pick = words.subarray(1, 1 + words[0])
  const first = g.userData.neck.vertices
  const at = (i) => first + pick.indexOf(i)
  const edge = new Set(margin.flat().map(at)),
    near = new Set(outside.flat().map(at))
  const border = new Set(),
    tri = g.index.array
  for (let j = g.userData.neck.indices; j < tri.length; j += 3) {
    const cut = [tri[j], tri[j + 1], tri[j + 2]]
    if (cut.some((v) => edge.has(v))) for (let v of cut) if (!edge.has(v) && !near.has(v)) border.add(v)
  }
  return border
}
let pairs = 0,
  collisions = 0,
  checks = 0,
  eyes = 0,
  over = 0,
  lo = Infinity
for (let i = 0; i < 24; i++) {
  let g = citizen(i, 1)
  let { tint: T, position: P, uv } = g.attributes
  const omit = inner(g)
  assert(omit.size > 48 && omit.size <= 112)
  const pick = (a, b, c) => {
    const t = Math.round(T.getW(a))
    if (t === 8) return 1
    if (t !== 9 || omit.has(a) || omit.has(b) || omit.has(c) || uv.getX(a) === 0) return 0
    if (P.getY(a) < 0.088 || P.getY(a) > 0.169 || P.getZ(a) < 0.052) return 0
    return -1
  }
  let result = contacts(g, P.array, pick, g.userData.neck.indices)
  pairs += result.pairs
  collisions += result.collisions
  if (result.collisions) console.log('cross', i, result)
  for (let side of [-1, 1]) {
    let stat = field(g, P.array, 8, side * 0.0315, 0.1235, 0.042, 0.043, 0.0001, omit)
    ++eyes
    checks += stat.count
    over += stat.failed
    lo = Math.min(lo, stat.free)
    if (stat.failed) console.log('overlap', i, side, stat)
  }
}
console.log({ pairs, collisions, checks, eyes, over, lo })
assert.equal(over, 0)
assert.equal(collisions, 0)
assert(lo > 10000)
