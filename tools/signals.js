import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { swaths } from '../src/parkway/swath.js'
import { sitLamps } from '../src/parkway/balustrade.js'
import { installSigns } from '../src/parkway/signalSites.js'
import { paintPanel } from '../src/parkway/panels.js'
import { slots } from '../src/parkway/highwayType.js'
import { gantry } from '../src/parkway/guideway.js'
import { enterToward, closestFork, exitId } from '../src/parkway/guideposts.js'
import { crossings, landmark } from '../src/parkway/crossings.js'
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
const zones = swaths(net)
sitLamps(net)
const { frames, missed, totals } = installSigns(net)
const { roads, lanes, links, interchanges } = net
const tolls = links.filter((l) => l.from)
assert.deepEqual(missed, [])
assert.equal(totals.truss, tolls.length)
assert.equal(totals.nose, tolls.length)
assert.equal(totals.span, 2 * crossings.length)
assert.equal(totals.gate, 2 * interchanges.length)
assert.equal(totals.local, 2 * interchanges.length)
assert.equal(totals.speed, links.length)
for (let kind of ['tableFork', 'rightTurn', 'leftTurn', 'giveWay', 'noEntry'])
  assert.equal(totals[kind], 2 * interchanges.length)
for (const c of interchanges) {
  assert.equal(c.posts.length, 10)
  for (const post of c.posts) {
    assert(net.landings.mast(post.p.x, post.p.y + 1.72, post.p.z, 0.215))
    assert(net.landings.keep(c, post.p.x, post.p.z, 1.1))
  }
}
assert(totals.kilometre > 900)
const { max, min, abs } = Math
let faces = 0,
  marks = 0,
  error = 0,
  fastenings = 0
const words = new Set()
const sink = {
  at: 0,
  data: new Float32Array(16 * 380),
  reserve() {
    this.at = 16 * this.count++
    assert(this.at < this.data.length)
    return this.data
  },
}
for (const q of frames) {
  const { r, side, s, w, p, kind } = q
  if (r.closed) assert(!landmark(r, s, 18.9))
  assert(q.panels.length && q.panels.length <= 3)
  for (const panel of q.panels) {
    paintPanel(panel)
    faces++
    assert(panel.layers.length <= slots)
    for (const l of panel.layers) {
      marks++
      if (l.word) words.add(l.word)
      assert(l.w > 0 && l.h > 0)
      assert(abs(l.x) + l.w * 0.5 <= panel.w * 0.5 - 0.02)
      assert(abs(l.y) + l.h * 0.5 <= panel.h * 0.5 - 0.02)
    }
  }
  for (let i = 0; i < 3; i++) {
    sink.count = 0
    gantry(i, q, sink)
    assert(sink.count >= q.panels.length + 1)
    const data = sink.data
    for (let n = 0; n < sink.count; n++) {
      for (let j = n * 16; j < (n + 1) * 16; j++) assert(Number.isFinite(data[j]))
      assert(data[16 * n + 3] > 0 && data[16 * n + 8] > 0)
    }
    if (i === 0) fastenings += sink.count
  }
  const info = q.panels[0].notice
  if (['truss', 'nose', 'advance'].includes(kind)) {
    const fork = closestFork(r, s, side)
    const l = lanes[q.tag].link
    assert.equal(fork.link.lane.id, q.tag)
    assert.equal(info.label, exitId(l))
    assert.equal(info.name, l.node.name)
    if (l.to) assert.deepEqual(info.turn, enterToward(l))
    if (kind === 'truss') {
      assert(fork.gap > 80 && fork.gap <= 530)
      const e = abs(fork.gap - q.panels[1].notice.distance)
      assert(e <= 25)
      error = max(error, e)
      for (let f of q.panels) assert(f.y - f.h * 0.5 > 5.9)
    }
    if (kind === 'nose') assert(fork.gap <= 43)
  } else if (kind === 'gate') assert.deepEqual(info, enterToward(r.link))
  else if (kind === 'table') {
    assert.equal(info.miles.length, 3)
    const [a, b, c] = info.miles
    assert(a.m < b.m && b.m < c.m)
  } else if (kind === 'span') assert.equal(info.route, r.id)
}
assert.equal(
  frames.length,
  zones.zones.reduce((s, z) => s + (z.signs?.length || 0), 0),
)
console.log({
  frames: frames.length,
  faces,
  marks,
  labels: words.size,
  fastenings,
  worstMetres: error,
  totals,
})
