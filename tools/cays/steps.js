// Verify the walking field on the actual island survey. Reservation
// footprints include the parked hire cars. Moving traffic gives way to a
// visitor and is independently driven in circuits.js and flow.js.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../../src/land.js'
import { carBlocks, pickupSpot } from '../../src/carshare.js'
import { walking } from '../../src/borough/guides/walking.js'
import { streets, wallAt } from '../../src/cays/lots.js'
import { harbour, harbourFloor, pin, global, links, islands } from '../../src/cays/book.js'
import { portAction } from '../../src/cays/actions.js'
import { blocks, landingSpots, spans, bookOfNames, streetAt } from '../../src/cays/directory.js'
import { approach, footways, fieldFor, portJourney } from '../../src/cays/laneGuide.js'
import { strand, travel } from '../../src/cays/rambles.js'
setHeightMap(readFileSync(process.argv[2]))
const { min, max, round, hypot, ceil, abs } = Math
const { nodes, edges } = footways(),
  H = streets()
const { marks, bicycles } = bookOfNames()
const principal = [pin(), ...marks, ...landingSpots, ...blocks, ...spans]
const sites = [...principal, ...bicycles, ...H.bays.map(pickupSpot)]
const foot = (o) => ({ ...o, y: harbourFloor(o.x, o.z) + 1.72, mode: 'walk', now: 31.25, yaw: o.yaw ?? 0 })
const position = (q) => [q.x - harbour.x, q.z - harbour.z]
const limit = 18
const failures = []
let errors = 0
function complain(title, data) {
  if (errors++ < limit) failures.push({ title, ...data })
}
let checked = 0,
  clearance = 0,
  footway = 0
const kinds = {}
function probe(x, z, where, r = 0.301) {
  checked++
  const y = harbourFloor(x, z)
  if (!y || !Number.isFinite(x + z)) complain('missing floor', { x, z, where })
  else if (wallAt(x, y + 1.72, z, r) || carBlocks(x, y + 1.72, z, r))
    complain('blocked', { x, z, y, where })
  return y
}
const tested = new Set()
function point(a) {
  return a.map((n) => round(n * 1000)).join('/')
}
const measure = (a, b, id, margin = 0.301) => {
  const A = point(a),
    B = point(b)
  const key = A < B ? A + '>' + B : B + '>' + A
  if (tested.has(key)) return
  tested.add(key)
  const d = hypot(b[0] - a[0], b[1] - a[1])
  const n = max(1, ceil(d / 0.107))
  let last
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = harbour.x + a[0] + t * (b[0] - a[0]),
      z = harbour.z + a[1] + t * (b[1] - a[1])
    const y = probe(x, z, id, margin)
    if (i && d / n > 0.031) clearance = max(clearance, (abs(y - last) * n) / d)
    last = y
  }
}
const reach = new Set([0])
for (let i of reach) for (let q of nodes[i].routes) reach.add(q.dest)
assert.equal(reach.size, nodes.length)
for (let e of edges) {
  measure(e.a.p, e.b.p, e.kind, 0.343)
  footway += e.length
  kinds[e.kind] = (kinds[e.kind] || 0) + 1
}
assert.equal(kinds.bridge, links.length * 2)
assert.equal(kinds.crossing, islands.length * 8)
for (let q of blocks) assert.equal(streetAt(q.x, q.z, 92), q)
for (let q of spans) assert.equal(streetAt(q.x, q.z, 122), q)
for (let q of marks.slice(1, 2)) assert.equal(portAction(foot(q), {})?.label, 'Climb Watch Light')
for (let q of landingSpots) assert.equal(portAction(foot(q), {})?.label, 'Board ' + q.kind)
for (let q of bicycles) assert.equal(portAction(foot(q), {})?.cycle?.id, q.rack)
for (let q of sites) {
  probe(q.x, q.z, q.name || q.vehicle)
  const joins = approach(q)
  if (!joins.length) complain('no access', q)
  for (let link of joins) {
    for (let j = 1; j < link.trail.length; j++) measure(link.trail[j - 1], link.trail[j], 'doorway')
  }
}
console.log({
  nodes: nodes.length,
  links: edges.length,
  footway,
  kinds,
  checked,
  clearance,
  errors,
  failures,
})
assert.equal(errors, 0)
let journeys = 0,
  replans = 0,
  longest = 0,
  metres = 0,
  checks = 0,
  shortest = Infinity
function verify(p, q, field) {
  if (p === q) return
  const trip = portJourney(field, p)
  const chord = hypot(p.x - q.x, p.z - q.z)
  if (!trip && chord < 0.217) return
  if (!trip) return complain('no path', { from: p.name, to: q.name })
  const { points } = trip.line
  const start = position(p),
    end = position(q)
  assert(hypot(points[0][0] - start[0], points[0][1] - start[1]) < 0.00031)
  assert(hypot(points.at(-1)[0] - end[0], points.at(-1)[1] - end[1]) < 0.00031)
  assert(trip.total + 0.001 >= chord)
  for (let i = 1; i < points.length; i++) {
    measure(points[i - 1], points[i], 'trip')
    checks++
  }
  journeys++
  longest = max(longest, trip.total)
  shortest = min(shortest, trip.total)
  metres += trip.total
}
for (let i = 0; i < sites.length; i++) {
  const dest = sites[i]
  const reach = fieldFor(dest)
  if (!reach?.costs.every((v) => v >= 0 && Number.isFinite(v))) throw Error('unreachable street')
  for (let j = 0; j < (i < principal.length ? principal.length : 2); j++) {
    const start = principal[i < principal.length ? j : (j * 41 + i * 13) % principal.length]
    verify(start, dest, reach)
  }
}
console.log({
  sites: sites.length,
  journeys,
  longest,
  shortest,
  metres,
  checks,
  segments: tested.size,
  checked,
  clearance,
  errors,
  failures,
})
assert.equal(errors, 0)
// Start on the same pavement as a passer-by and rejoin after
// changing direction or approaching from a different bridge.
const { routes } = strand()
let ticks = 0,
  visitors = 0,
  old
for (let track of routes)
  for (let k of [0, 0.245, 0.641]) {
    const start = travel(track, k * track.length)
    const from = foot(start),
      to = marks[1]
    const trip = walking(from, to)
    if (!trip) {
      if (hypot(from.x - to.x, from.z - to.z) > 2.85) complain('visitor', { k, start })
      continue
    }
    visitors++
    const { line } = trip.frame
    if (trip.frame !== old) replans++
    old = trip.frame
    if (k !== 0) continue
    for (let s = 1; s < line.length - 2.21; s += 0.643) {
      const here = line.at(s)
      Object.assign(from, global(...here))
      from.now += 0.176
      const q = walking(from, to)
      if (!q || !Number.isFinite(q.angle) || abs(s + q.remaining - line.length) > 1.113) {
        complain('progress', { s, here, reported: q?.remaining, full: line.length })
        break
      }
      ticks++
    }
  }
console.log({ visitors, replans, ticks, errors, failures })
assert.equal(errors, 0)
