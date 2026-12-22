import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, hash, C } from '../../../src/land.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { outlines } from '../../../src/lanes/pavements.js'
import { streams, visitor, residentAt, sideWalk } from '../../../src/lanes/strollers.js'
import { neighbours, walker } from '../../../src/ribbon/outing.js'
import { survey } from '../../../src/ribbon/survey.js'
const { abs, atan2, hypot, cos, sin, max, min, floor, round } = Math
const runs = Number(process.argv[2]) || 6
const strict = process.argv.includes('--strict')
setHeightMap(surveyImage().rgba)
const d = survey(),
  lanes = d.lanes
const { loops } = outlines(lanes)
const smooth = process.argv.includes('--quality')
const tally = {
  routes: loops.length,
  actors: 0,
  streams: 0,
  checks: 0,
  pause: 0,
  crossing: 0,
  holds: 0,
  waitingCrossing: 0,
  travel: 0,
  approaches: 0,
  inner: 100,
  outer: 100,
  bump: 0,
  mixed: 0,
  maxSpeed: 0,
  maxError: 0,
  heading: 0,
  seam: 0,
  queries: 0,
  retrieved: 0,
  miss: 0,
  false: 0,
  ignored: 0,
}
const notes = {}
function issue(key, ...info) {
  const note = (notes[key] ??= { n: 0, samples: [] })
  note.n++
  if (note.samples.length < 4) note.samples.push(info)
}
const people = [],
  ids = new Set()
for (const loop of loops) {
  for (const stream of streams(d, loop)) {
    tally.streams++
    for (let i = 0; i < stream.n; i++) {
      const person = visitor(stream, i)
      if (ids.has(person.actor)) throw Error('Address reuse')
      ids.add(person.actor)
      people.push({ loop, stream, person })
    }
  }
}
tally.actors = people.length
const links = d.walk.segments.map((row) => neighbours(d, row)).filter(Boolean)
const chip = (x) => floor((x / C) * 8192)
const key = (x, z) => (x & 8191) + 8192 * z
const pct = (a) => {
  a.sort((a, b) => a - b)
  return [0, 0.05, 0.5, 0.9, 0.99, 1].map((t) => +a[floor((a.length - 1) * t)].toFixed(5))
}
const costs = []
const peaks = []
for (let i = 0; i < runs; i++) {
  const span = i === 0 ? 8.22 : i === 1 ? -103514.577 : 248.39751 * (i * i + 21)
  const paper = new Map()
  const nap = (id) => (i % 3 === 2 && id % 7 === 3 ? { start: span - 3.75, lag: 3.41, speed: 0 } : null)
  for (const { loop, stream, person } of people) {
    const stop = nap(person.actor)
    const active = stop && residentAt(loop, stream, person, stop.start).hold
    if (active) tally.holds++
    else if (stop) tally.ignored++
    const t = span - (active ? stop.lag : 0)
    const q = residentAt(loop, stream, person, t)
    const x = q.x,
      z = q.z
    if (q.speed > tally.maxSpeed) tally.maxSpeed = q.speed
    if (q.wait > 0.9) tally.pause++
    if (q.crossing) {
      tally.crossing++
      if (q.wait > 0.1) tally.waitingCrossing++
    }
    const dt = 0.0073
    const b = residentAt(loop, stream, person, t + dt)
    const u = wrapDelta(b.x - x) / dt,
      v = (b.z - z) / dt
    const speed = hypot(u, v)
    const eps = abs(speed - q.speed)
    if (q.turn === b.turn && b.slot === q.slot) {
      tally.maxError = max(tally.maxError, eps)
      if (!(eps < 0.112)) issue('error', person.actor, q.leg.e.id, t, eps)
    }
    if (hypot(u, v) > 0.031) {
      const miss = abs(atan2(u * cos(q.angle) - v * sin(q.angle), v * cos(q.angle) + u * sin(q.angle)))
      tally.heading = max(miss, tally.heading)
      if (!(miss < 0.17)) issue('heading', person.actor, q.leg.e.id, t, miss)
    }
    if (!(ground(x, z) > 2.01 && speed < 3.19)) issue('point', person.actor, x, z, speed, q.speed)
    if (q.speed > 0.1) tally.travel++
    tally.checks++
    const k = key(chip(x), chip(z))
    if (!paper.has(k)) paper.set(k, [])
    paper.get(k).push({
      x,
      z,
      actor: person.actor,
      loop: loop.id,
      s: stream.sign,
      mainWalk: q.leg.mainWalk,
      street: q.leg.e.id,
      turn: !!q.turn,
      angle: q.angle,
      speed: q.speed,
    })
  }
  function contact(g, main) {
    const x0 = chip(g.x),
      z0 = chip(g.z)
    for (let x = x0 - 1; x <= x0 + 1; x++)
      for (let z = z0 - 1; z <= z0 + 1; z++) {
        const list = paper.get(key(x, z))
        if (list)
          for (const q of list) {
            if (!main && g.actor >= q.actor) continue
            const dx = wrapDelta(g.x - q.x),
              dz = g.z - q.z
            if (abs(dx) > 4 || abs(dz) > 4) continue
            const distance = hypot(dx, dz)
            tally.approaches++
            if (main) {
              tally.outer = min(tally.outer, distance)
              if (distance < 0.42) {
                tally.mixed++
                issue('mixed', span, g, q, distance)
              }
            } else {
              tally.inner = min(tally.inner, distance)
              if (distance < 0.52) {
                tally.bump++
                issue('bump', span, g, q, distance)
              }
            }
          }
      }
  }
  for (const list of paper.values()) for (const q of list) contact(q, false)
  for (const a of links) {
    for (const guy of a.group) {
      const p = walker(a, guy, span)
      contact({ actor: guy.actor, x: p.x, z: p.z, street: a.e.id, angle: p.angle }, true)
    }
  }
  const n = Math.ceil((lanes.edges.length * 2.1) / runs)
  for (let j = 0; j < n; j++) {
    const e = lanes.edges[((i * n + j) * 1873) % lanes.edges.length]
    const s = j % 3 === 1 ? hash(j, i) * e.length : j % 3 === 2 ? 6.2 : e.length - 6.2
    const p = alongLane(e, s)
    const a = (j % 3) - 1
    p.x = wrapDelta(p.x) + a * C
    const radius = j % 5 === 0 ? 58 : 105.87
    const expected = new Map()
    const wx = chip(p.x + radius),
      wz = chip(p.z + radius)
    for (let x = chip(p.x - radius); x <= wx; x++)
      for (let z = chip(p.z - radius); z <= wz; z++) {
        const list = paper.get(key(x, z))
        if (list)
          for (const q of list)
            if (wrapDelta(q.x - p.x) ** 2 + (q.z - p.z) ** 2 < radius * radius) expected.set(q.actor, q)
      }
    const start = performance.now()
    let shown = 0
    sideWalk(p, radius, span, 1, nap, (loop, person, v, speed, ds) => {
      const match = expected.get(person.actor)
      if (!match || abs(p.x - v.x) > radius || hypot(wrapDelta(v.x - match.x), v.z - match.z) > 0.0003) {
        issue('extra', e.id, p.x, p.z, person.actor, !!match)
        tally.false++
      }
      if (a) tally.seam++
      tally.retrieved++
      expected.delete(person.actor)
      shown++
    })
    costs.push(performance.now() - start)
    if (expected.size) {
      tally.miss += expected.size
      issue('missing', e.id, Array.from(expected.keys()).slice(0, 2), s)
    }
    peaks.push(shown)
    tally.queries++
  }
}
console.log(tally, pct(costs), pct(peaks))
console.log(JSON.stringify(notes).slice(0, 4000))
if (strict) {
  assert(!tally.miss && !tally.false && !tally.waitingCrossing && !tally.bump)
  assert(!notes.point && !notes.error && !notes.heading)
  if (smooth) assert(!tally.mixed)
}
