// Compare the land model used by workers to every existing survey.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { surveyImage } from '../../encode.js'
import { C, L, X, Z, setHeightMap, urban, raw, ground } from '../../../src/land.js'
import { hamlet } from '../../../src/mill/plan.js'
import { suburbs } from '../../../src/counties/form.js'
import { streets } from '../../../src/roads/state.js'
import { station, atStation } from '../../../src/roads/chain.js'
import { maskField, cutFill } from './relief.js'

const base = surveyImage(undefined, true).rgba
const next = surveyImage().rgba
const keep = maskField()
let fixed = 0,
  wet = 0,
  work = 0
for (let k = 0; k < keep.length; k++) {
  const t = k * 4,
    h = base[t] * 256 + base[t + 1]
  assert.equal(base[t + 2], next[t + 2])
  if (h <= (256 + 5.5) * 64 || keep[k] === 1) {
    if (h <= (256 + 5.5) * 64) wet++
    else fixed++
    assert.equal(next[t] * 256 + next[t + 1], h + (cutFill.get(k) ?? 0))
  } else if (next[t] * 256 + next[t + 1] !== h) work++
}
function census() {
  const result = []
  for (let i = -32; i < 32; i++)
    for (let j = -31; j <= 31; j++) {
      result.push([i, j, urban(i, j), hamlet(i, j), suburbs(i, j)])
    }
  for (let i of [-65, -33, 32, 68])
    for (let j = -30; j <= 30; j++) {
      result.push([i, j, urban(i, j), hamlet(i, j), suburbs(i, j)])
    }
  return result
}
function check(net) {
  let surveyed = 0,
    steep = 0,
    climb = 0,
    peak = 0,
    over = 0
  const { ceil, abs, max } = Math
  for (let e of net.edges) {
    const count = ceil(e.length / 16)
    let h
    const run = e.length / count
    for (let j = 0; j <= count; j++) {
      const q = atStation(e, station(e, run * j))
      const y = max(3, raw(q.x, q.z))
      if (j > 0) {
        surveyed += run
        const d = abs(y - h)
        peak = max(d / run, peak)
        if (d > run * 0.14) steep += run
        if (d > run * 0.16) over += run
        climb += d
      }
      h = y
    }
  }
  return { surveyed, steep, over, peak, climb }
}
setHeightMap(next)
const net = streets()
const houses = [
  [32, -25217],
  [40, -25256],
  [-84, -25330],
]
const elevations = houses.map((p) => raw(...p))
const after = census(),
  result = check(net)
setHeightMap(base, { legacy: true })
assert.equal(streets(), null)
const drift = Math.max(...houses.map((p, i) => Math.abs(raw(...p) - elevations[i])))
console.log({ drift })
assert(drift < 0.006)
const before = census(),
  original = check(net)
assert.deepEqual(before, after)
assert(result.steep < original.steep * 0.004)
assert(result.over < 1200)
if (process.argv.includes('--strict')) {
  const expected = JSON.parse(readFileSync('qa/works/tmp/net.json'))
  const { roadPacket } = await import('../../../src/roads/table.js')
  assert.deepEqual(roadPacket, expected)
  assert.deepEqual(Buffer.from(next), readFileSync('qa/works/tmp/graded.rgba'))
}
console.log({ fixed, wet, work, addresses: after.length, original, result })
