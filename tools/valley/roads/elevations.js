// Verify the worker payload as well as the geometry before quantisation.
// Walk all of the tower lots including the end of the circular chart.
// Start the same street in another LOD and check windows individually.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, blocksOf, C } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { District } from '../../../src/downtown/envelope.js'
import { highrise } from '../../../src/skyline.js'
import { capital, crests } from '../../../src/downtown/capitals.js'
import { building } from '../../../src/counties/shell.js'
import { suburbs } from '../../../src/counties/form.js'
import { lots } from '../../../src/counties/lots.js'
import { hamlet } from '../../../src/mill/plan.js'
import { millPlots } from '../../../src/mill/plots.js'
import { unloadCargo, loadCargo } from '../../../src/cargo.js'
const { max, min, round, abs, hypot } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const sampled = process.argv.includes('--fast')
const wards = net.nodes.filter((n) => n && n.flags & 3).filter((n, k) => !sampled || k % 33 === 0)
const stats = {
  wards: 0,
  towers: 0,
  other: 0,
  faces: 0,
  openings: 0,
  matched: 0,
  worker: 0,
  seam: 0,
  worst: 0,
}
const seen = {}
const openings = new Array(10).fill(0)
function verify(bays, previous, record) {
  const { st, p, c, i, b, s } = bays
  const N = p.length / 12
  assert(Number.isInteger(N))
  assert.equal(st.length, N * 8)
  assert.equal(c.length, N * 16)
  assert.equal(b.length, N * 8)
  assert.equal(s.length, N * 16)
  assert.equal(i.length, N * 6)
  const end = new Map()
  for (let j = 0; j < N; j++) {
    const x = st[8 * j + 2],
      y = st[8 * j + 5]
    const u = s[16 * j + 2] / 4096,
      v = s[16 * j + 3] / 4096
    const codeByte = c[j * 16 + 3]
    const m = codeByte >= 16 ? 3 : codeByte
    if (codeByte >= 16) assert(codeByte - 16 < x)
    assert(x > 0 && y > 0 && Number.isInteger(x) && Number.isInteger(y))
    assert(m >= 1 && m <= 9 && x < 65536 && y < 65536)
    const L = j * 12
    const distance = hypot(p[L] - p[L + 3], p[L + 2] - p[L + 5])
    const real = p[L + 7] - p[L + 4]
    const err = max(abs(u - distance / x), abs(v - real / y))
    assert(
      err < 1 / 8192 + 0.0000001,
      `spacing ${err} ${distance / x} ${real / y} ${x}×${y} at ${p.slice(L, L + 3)}`,
    )
    assert(abs(hypot(b[j * 8], b[j * 8 + 1]) - 32767) < 0.86)
    assert(real > 2.2 && p[L + 10] > p[L + 1])
    const key =
      round(p[L] * 32) +
      ':' +
      round(p[L + 1] * 32) +
      ':' +
      round(p[L + 2] * 32) +
      ':' +
      round(p[L + 3] * 32) +
      ':' +
      round(p[L + 5] * 32) +
      ':' +
      round(p[L + 7] * 32)
    const code = [s[16 * j], s[16 * j + 1], m, x, y].join()
    if (previous?.has(key)) {
      assert.equal(code, previous.get(key), 'same elevation switched occupants ' + key)
      stats.matched++
    }
    end.set(key, code)
    if (record) {
      stats.faces++
      stats.openings += x * y
      stats.worst = max(stats.worst, err)
      openings[m] += x * y
      const a = (seen[m] ??= { min: Infinity, max: 0 })
      a.min = min(a.min, u)
      a.max = max(a.max, u)
    }
  }
  return end
}
function blocks(i, j, tier) {
  const B = new District(tier === 2)
  const blocks = blocksOf(i, j)
  const landmarks = crests(blocks, i, j)
  for (const lot of blocks) {
    const crown = landmarks.get(lot)
    highrise(B, null, lot, i, j, tier, crown)
    if (crown) capital(B, crown, tier)
  }
  return B
}
function checkCargo(B) {
  if (!B.bays.i.length) return
  const s = B.build()
  assert(s)
  const g = B.bays.finish(s)
  const { shipment } = loadCargo([[g, null, 'elevations']])
  const [[w]] = unloadCargo(shipment)
  assert(w.boundingSphere.equals(s.boundingSphere))
  for (const [key, a] of Object.entries(g.attributes)) {
    const q = w.attributes[key]
    assert.equal(q.itemSize, a.itemSize)
    assert.equal(q.normalized, a.normalized)
    assert.equal(q.count, g.attributes.position.count)
    assert.equal(q.array.constructor, a.array.constructor)
  }
  assert.equal(w.index.count, B.bays.i.length)
  stats.worker++
}
function streetscape(i, j) {
  const home = hamlet(i, j)
  const outer = suburbs(i, j)
  if (!home && !outer) return
  const plots = []
  if (home) plots.push(...millPlots(home).plots.filter((t) => t.kind !== 'granary'))
  if (outer) plots.push(...lots(outer).plots)
  const B = new District(true)
  for (const lot of plots) building(B, lot, 2)
  stats.other += plots.length
  verify(B.bays, null, true)
  checkCargo(B)
}
let count = 0
for (const n of wards) {
  const { i, j } = n
  if (n.flags & 1) {
    stats.wards++
    stats.towers += blocksOf(i, j).length
    const mid = blocks(i, j, 1)
    const base = verify(mid.bays, null, false)
    const close = blocks(i, j, 2)
    verify(close.bays, base, true)
    checkCargo(close)
    if (stats.wards % 19 === 1 || abs(i) === 32) {
      const far = blocks(i + 64, j, 1)
      assert.deepEqual(far.bays.st, mid.bays.st)
      assert.deepEqual(far.bays.s, mid.bays.s)
      for (let i = 0; i < mid.bays.p.length; i++)
        assert(abs(far.bays.p[i] - mid.bays.p[i] - (i % 3 === 0 ? C : 0)) < 0.0001)
      stats.seam++
    }
  }
  streetscape(i, j)
  if (++count % 100 === 0) console.log(count, stats.faces, stats.openings)
}
assert(stats.matched > 0 && stats.seam > 0)
console.log({ stats, openings, seen })
