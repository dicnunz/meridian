import assert from 'node:assert/strict'
import { setup } from '../road.js'
import { hash } from '../../../src/land.js'
import { C, wrapDelta } from '../../../src/roads/frame.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blockScope } from '../../../src/lanes/stream.js'
import { blocks } from '../../../src/lanes/blocks.js'
import { schedule, departures } from '../../../src/lanes/schedule.js'
const { round, max, sin, cos } = Math
const total = Number(process.argv[2]) || 2
const strict = process.argv.includes('--strict')
setup()
const d = survey(),
  { loops } = blocks(d),
  select = blockScope()
const tally = {
  vehicles: 0,
  main: 0,
  turn: 0,
  present: 0,
  checks: 0,
  biggest: 0,
  miss: 0,
  fail: 0,
  samples: 0,
}
const bad = [],
  timings = []
for (let step = 0; step < total; step++) {
  const list = [],
    uid = new Set(),
    time = 8.22 + 4521.73 * step
  for (const loop of loops) {
    const queue = schedule(d, loop)
    departures(d, queue, time, (v) => {
      assert(!uid.has(v.uid))
      uid.add(v.uid)
      list.push({ x: v.x, z: v.z, loop })
      if (v.leg.main) tally.main++
      if (v.turn) tally.turn++
    })
  }
  tally.vehicles += list.length
  for (let i = 0; i < list.length; i++) {
    const v = list[i]
    const range = [12, 60, 160, 411, 631, 829][i % 6]
    const radius = range * (1 - 0.001 * hash(i, 87))
    const a = 6.28 * hash(i, 21)
    const x = v.x + radius * sin(a) + ((i % 3) - 1) * C,
      z = v.z + radius * cos(a)
    const t = performance.now()
    const seen = select(d, x, z, range)
    timings.push(performance.now() - t)
    tally.samples++
    tally.biggest = max(tally.biggest, seen.size)
    if (!seen.has(v.loop)) tally.fail++
    if (i % 8) continue
    for (const u of list) {
      tally.checks++
      const dx = wrapDelta(u.x - x),
        dz = u.z - z
      if (dx * dx + dz * dz > range * range) continue
      tally.present++
      if (!seen.has(u.loop)) {
        if (tally.miss++ < 4) bad.push([i, v.loop.id, u.loop.id, range, dx, dz])
      }
    }
  }
}
timings.sort((a, b) => a - b)
console.log(
  tally,
  'block time (ms)',
  [0.5, 0.9, 0.95, 0.99, 1].map((q) => timings[round(q * (timings.length - 1))]),
  bad,
)
if (strict) assert.equal(tally.fail + tally.miss, 0)
