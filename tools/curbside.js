import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, floor } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { treeWalk } from '../src/borough/planting.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { streetKit, atFront } from '../src/borough/easement.js'
import { clearance } from '../src/borough/space.js'
import { signals } from '../src/borough/semaphore.js'
import { roadworks } from '../src/borough/works.js'
import { ridge } from '../src/borough/grade.js'
import { districts, tiles, registerGround } from '../src/borough/feet.js'
import { sidewalks, footGuide } from '../src/borough/pavement.js'
import { publicPlaces, nearStop, publicSeat, streetAction } from '../src/borough/cornershop.js'
import { startRental } from '../src/borough/wheels.js'
import { seating, takeSeat, sitting } from '../src/roastery.js'
import { pedal, leaveCycle } from '../src/cycle.js'
import { carBlocks, pickupSpot } from '../src/carshare.js'
import { curbFleet } from '../src/borough/parking.js'
import { deliveryGuide, dispatch, packageStop, assignment, record } from '../src/bell/dispatch.js'
import { publicCrossings, crossingAction } from '../src/borough/walkCall.js'
import { dist } from '../src/borough/axis.js'
const { abs, hypot, max, min } = Math
setHeightMap(readFileSync(process.argv[2]))
for (let [g] of roadworks(ridge())) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const solid = clearance(),
  get = (x, z, h) => districts(x + bell.x, z + bell.z, h)
const plan = streetPlan(get, solid, signals()),
  trees = treeWalk(get, solid, plan)
publicCrossings(plan)
const kit = streetKit(get, solid, null, trees)
const index = publicPlaces(kit)
let counts = {},
  failed = 0,
  results = []
function issue(name, ...args) {
  if (!counts[name]) counts[name] = 0
  if (counts[name]++ < 3) results.push([name, ...args])
  failed++
}
function blocked(x, y, z, r) {
  return !!(solid.hit(x - bell.x, y, z - bell.z, r) || carBlocks(x, y, z, r))
}
function position(p, x, z, yaw) {
  const y = floor(x + bell.x, z + bell.z) + 1.72
  return Object.assign(p, { mode: 'walk', yaw, pitch: -0.1, heading: yaw, x: x + bell.x, z: z + bell.z, y })
}
const graph = sidewalks()
const siteInfo = (s) => [s.type, s.e.index, s.p]
let walkSamples = 0,
  stretch = 0,
  roads = 0
for (let span of graph.spans) {
  const n = Math.ceil(span.length / 0.37)
  for (let i = 0; i <= n; i++) {
    const [x, z] = span.line.at((i / n) * span.length)
    const y = floor(x + bell.x, z + bell.z) + 1.72
    let b = solid.hit(x, y, z, 0.368)
    if (b)
      issue('sidewalk', span.id, span.e?.index, span.corner?.a.edge.index, span.arm?.edge.index, [x, z], b)
    walkSamples++
  }
  if (span.street) stretch += span.length
  if (span.cross) roads++
}
console.log(graph.components, { walkSamples, stretch, roads })
let seats = 0,
  docks = 0,
  papers = 0,
  boxes = 0,
  minTrip = Infinity
for (let site of kit.fronts) {
  let p = position({ now: 2, dist: 0 }, ...site.entry, -site.a)
  if (blocked(p.x, p.y, p.z, 0.366)) issue('front', siteInfo(site))
  if (nearStop(p) !== site || crossingAction(p)) issue('conflict', siteInfo(site))
  if (site.type === 'rack') {
    const a = streetAction(p)
    assert.equal(a?.cycle?.id, site.id)
    if (!startRental(p, site, blocked)) {
      issue('could not rent', siteInfo(site))
      continue
    }
    assert.equal(p.bike.dock, site.id)
    for (let i = 0; i < 144; i++) {
      p.now += 1 / 72
      pedal(p, 1 / 72, 1, 0, false, false, blocked)
    }
    let distance = hypot(p.x - site.entry[0] - bell.x, p.z - site.entry[1] - bell.z)
    minTrip = min(minTrip, distance)
    if (distance < 3.1) issue('short ride', siteInfo(site), distance)
    leaveCycle(p)
    if (blocked(p.x, p.y, p.z, 0.286)) issue('exit bike', siteInfo(site))
    docks++
  } else if (site.type === 'bench') {
    for (let n of [-0.552, 0.552]) {
      position(p, ...atFront(site, n, 1.217), -site.a)
      if (seating(p)?.spot.street !== site.id || !takeSeat(p)) {
        issue('chair', siteInfo(site))
        continue
      }
      sitting(p, 1)
      if (
        hypot(p.x - bell.x - site.p[0], p.z - bell.z - site.p[1]) > 0.71 ||
        abs(p.y - site.h - 1.275) > 0.07
      )
        issue('bad seat', siteInfo(site))
      takeSeat(p)
      if (blocked(p.x, p.y, p.z, 0.366)) issue('exit seat', siteInfo(site))
      seats++
    }
  } else if (site.type === 'press') {
    assert.equal(streetAction(p).page, 'paper')
    papers++
  } else boxes++
}
for (let d of curbFleet()) {
  const q = pickupSpot(d)
  let p = { ...q, now: 1, y: floor(q.x, q.z) + 1.72, mode: 'walk' }
  if (nearStop(p) || crossingAction(p)) issue('car collision', q.vehicle)
}
console.log({ seats, docks, minTrip, papers, boxes, regulars: index.locals.length, counts })
let paths = 0,
  routes = 0,
  longest = 0,
  shortest = Infinity,
  total = 0
for (let site of kit.post)
  for (let i = 0; i < 3; i++) {
    const p = position({ now: 11.6, dist: 0 }, ...site.entry, -site.a)
    record(p).runs = i
    const begin = dispatch(p)
    assert(begin?.label.endsWith('3 stops'))
    begin.use()
    const trip = assignment(p)
    assert.equal(trip.stops.length, 3)
    let at = graph.along(site),
      length = 0
    for (let j = 0; j < 3; j++) {
      const objective = packageStop(p)
      const end = kit.post.find((v) => v.id === objective.id)
      assert(end && end !== site)
      const q = deliveryGuide(p)
      assert(q.d > 25 && q.sender === trip.name)
      const goal = graph.along(end)
      const road = footGuide(goal, graph).path(at)
      assert(road?.length)
      let prev = at.p
      for (let leg of road) {
        assert(dist(prev, leg.span.line.at(leg.from)) < 0.01)
        prev = leg.span.line.at(leg.to)
        length += abs(leg.to - leg.from)
      }
      assert(dist(prev, goal.p) < 0.01)
      paths++
      p.now += q.d / 3
      position(p, ...end.entry, -end.a)
      const send = dispatch(p)
      if (!send?.label.startsWith('Post ')) issue('dispatch', siteInfo(end), j, send?.label)
      else send.use()
      at = goal
    }
    assert.equal(record(p).runs, i + 1)
    assert(!p.courier && p.delivery.finished)
    longest = max(longest, length)
    shortest = min(shortest, length)
    total += length
    routes++
  }
console.log({ routes, paths, shortest, longest, average: total / routes, failed, counts })
for (let v of results) console.log(JSON.stringify(v))
assert.equal(failed, 0)
