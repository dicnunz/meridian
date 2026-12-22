// Replay keyboard runs from the contact harness through actual browser
// events. The body and cameras move in the full game, including the
// approach to a bridge, the turn, and the return on the far side.
import { readFileSync } from 'node:fs'
import { audit as manoeuvre } from './manoeuvre.js'
import { shoreline as base } from '../../src/works/bounds.js'
import assert from 'node:assert/strict'
export async function audit(page, o = {}) {
  const route = JSON.parse(readFileSync('qa/lab/returnKeys.json', 'utf8')).find((x) => x.l === o.lane)
  assert(route)
  const { start, hz, steps, stop } = route
  let n = 0,
    j = 0
  const labels = o.labels ?? [2.4, 6.2, 9.5, 11.7, 13.8, 14.85, 16.43, 19.5, 24.45, 28.2]
  for (let step of steps) {
    n += step[0]
    if (n >= labels[j] * hz) step[2] = 'pass' + ++j
  }
  const run = await manoeuvre(page, {
    ...o,
    hz,
    start,
    now: start.now,
    first: 'approach',
    car: 'set',
    silent: true,
    steps,
  })
  const { summary, list, events } = run
  const off = Math.hypot(summary.x + base.x - stop[0], summary.z + base.z - stop[1])
  summary.off = off
  const spans = list.filter((x) => x.label)
  const lost = list.filter((x) => x.mode !== 'drive')
  summary.lost = lost.length
  summary.rough = Math.max(...list.map((x) => x.rough || 0))
  if (o.strict) {
    assert(!lost.length)
    assert(!events.length, JSON.stringify(events[0]))
    assert(off < 0.45, off)
  }
  return { summary, spans, events }
}
