// Match each local turn to a gap in the current arterial timetable.
// All four possible drivers are included, even for service waves that
// will run mostly empty. Check the entire length of the shared lane.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, hash } from '../../../src/land.js'
import { foot } from '../../../src/roads/tiles.js'
import { beside } from '../../../src/roads/movements.js'
import { departure } from '../../../src/roads/pace.js'
import { period } from '../../../src/roads/pulse.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blocks, prepareCircuit, rearAt } from '../../../src/lanes/blocks.js'
import { setPace, instant, cycleAt, crossing } from '../../../src/lanes/timing.js'
const { min, max, abs, floor, ceil, round } = Math
const pct = (a) => {
  a.sort((x, y) => x - y)
  return [0, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 1].map((t) => +a[floor(t * (a.length - 1))].toFixed(3))
}
const phase = (x) => x - period * floor(x / period)
setHeightMap(surveyImage().rgba)
const d = survey()
const { loops } = blocks(d)
const pad = Number(process.argv[2]) || 14.7
const pitch = Number(process.argv[3]) || 1.012
const p = {}
function call(l, k, s) {
  let lo = l.from.time[k],
    hi = l.waves * period + l.to.time[k]
  for (let j = 0; j < 24; j++) {
    const t = (lo + hi) * 0.5
    if (departure(l, k, t, t, p).at < s) lo = t
    else hi = t
  }
  return 0.5 * (lo + hi)
}
function surveyGap(t, q) {
  const l = q.route.lane
  const data = []
  const first = t.a + 2.542,
    last = t.b - 0.573
  const count = ceil((last - first) / pitch)
  let before = 0
  for (let j = 0; j <= count; j++) {
    const s = first + (j * (last - first)) / count
    rearAt(q.loop, cycleAt(q.loop, s), p)
    const point = foot(q.e, p.x + p.fx * 1.451, p.z + p.fz * 1.451, true)
    const u = beside(l, point) - l.offset
    assert(u >= pad && u <= l.length - pad)
    assert(u >= before - 0.129)
    before = u
    const start = [],
      end = []
    for (let k = 0; k < 4; k++) {
      start.push(call(l, k, u - pad))
      end.push(call(l, k, u + pad))
    }
    data.push({ s, start, end })
  }
  return data
}
function fit(t, data) {
  const lo = [1e6, 1e6, 1e6, 1e6],
    hi = [-1e6, -1e6, -1e6, -1e6]
  for (const { s, start, end } of data) {
    const at = instant(t, s)
    for (let k = 0; k < 4; k++) {
      lo[k] = min(lo[k], start[k] - at)
      hi[k] = max(hi[k], end[k] - at)
    }
  }
  const list = []
  for (let k = 0; k < 4; k++) {
    const begin = phase(lo[k]),
      finish = begin + hi[k] - lo[k]
    list.push([begin, finish], [begin - period, finish - period], [begin + period, finish + period])
  }
  list.sort((a, b) => a[0] - b[0])
  let tail = list[0][1],
    span = -1e5,
    at = 0
  for (let j = 1; j < list.length; j++) {
    const [start, end] = list[j]
    if (start >= 0 && start < period && start - tail > span) {
      span = start - tail
      at = phase(0.5 * (tail + start))
    }
    tail = max(tail, end)
  }
  return { span, at }
}
function plan(q) {
  const t = crossing(q),
    data = surveyGap(t, q)
  let best = null
  const desired = 13.12 + hash(q.loop.id, q.e.id, 7812) * 4.85
  for (let i = 0; i < 15; i++) {
    const cap = 10.25 + i * 0.8125
    setPace(t, cap)
    const a = fit(t, data)
    const score = a.span - 0.283 * abs(cap - desired)
    if (!best || best.score < score) best = { ...a, cap, i, score }
  }
  return best
}
const results = [],
  distance = [],
  duration = [],
  slots = [],
  miss = [],
  res = [],
  skipped = []
let v = 0,
  n = 0,
  missing = 0
for (const loop of loops) {
  if (!loop.main) continue
  prepareCircuit(d, loop)
  const ok = results.length
  let select = true
  for (const q of loop.legs) {
    if (!q.main) continue
    const a = plan(q)
    results.push(a.span)
    distance.push(q.route.length)
    duration.push(setPace(crossing(q), a.cap).duration)
    slots.push(a.cap)
    if (a.span < 0.543) {
      miss.push(q.route.length)
      if (skipped.length < 6) skipped.push([q.loop.id, q.index, q.e.id, q.route.length, a.span])
      select = false
    }
    res.push([loop.id, q.index, a.at, a.i, a.span])
  }
  if (select) {
    v += loop.run
    n++
  } else missing += results.length - ok
}
console.log({
  pad,
  pitch,
  n,
  v,
  total: results.length,
  miss: miss.length,
  missing,
  skipped,
  distance: pct(distance),
  duration: pct(duration),
  gap: pct(results),
  slots: pct(slots),
})
if (miss.length) console.log('Missed', pct(miss))
if (process.argv.includes('--dump')) writeFileSync('qa/lab/reservations.json', JSON.stringify(res))

if (process.argv.includes('--save') || process.argv.includes('--check')) {
  assert.equal(miss.length, 0)
  assert.equal(totalLinks(), res.length)
  const output = Buffer.alloc(res.length * 4)
  for (let k = 0; k < res.length; k++) {
    const [id, j, t, i, w] = res[k]
    output.writeUInt16LE(round(t * 1024), k * 4)
    output.writeUInt16LE(i + 16 * floor(128 * w * 0.5), k * 4 + 2)
  }
  const path = 'src/lanes/dispatch.js'
  const content =
    "// Computed by tools/valley/roads/intake.js. One safe window per main connection.\nexport const dispatch = '" +
    output.toString('base64') +
    "'\n"
  if (process.argv.includes('--check')) assert(readFileSync(path, 'utf8') === content)
  else writeFileSync(path, content)
}
function totalLinks() {
  return loops.reduce((n, l) => n + l.legs.filter((q) => q.main).length, 0)
}
