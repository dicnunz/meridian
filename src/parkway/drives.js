// The road book and the heads-up display read the same plan as the
// pilot. All distances refer to the running line on the bridge deck.
import { pose, loopS } from './tape.js'
import { between, run, outbound, stopLine, gapAlong, speedOn, navigate } from './itinerary.js'
import { townAfter, enterToward, exitId, compass, closestFork } from './guideposts.js'
import { trafficSide, motoring } from './surface.js'
import { crossings } from './crossings.js'

export const lengthText = (d) =>
  !Number.isFinite(d)
    ? 'Open road'
    : d > 994
      ? (d / 1000).toFixed(1) + ' km'
      : Math.max(0, Math.round(d)) + ' m'
export const kmText = (d) => (d > 9999 ? Math.round(d / 1000) + ' km' : lengthText(d))
export const drivingTime = (seconds) => {
  const t = Math.ceil(seconds / 60)
  return t < 60 ? t + ' min' : Math.floor(t / 60) + ' h' + (t % 60 ? ' ' + (t % 60) + ' min' : '')
}
export const typeOfSpan = (c) =>
  c.style === 'hang' ? 'Suspension' : c.style === 'harp' ? 'Cable-stayed' : 'Tied arch'
export const roadAt = (net, site) => net.roads[site.r]
export const exitAt = (net, site) => roadAt(net, site).exits.find((e) => e.k === site)
export function poseOf(net, g, t, out = {}) {
  return pose(net.lanes[g.id], g.start + g.dir * t, 0, out)
}
export function playerOnRoad(p) {
  if (
    p.deck ||
    p.pod ||
    p.streetcar ||
    p.sheltered ||
    p.cafeSeat ||
    p.plane ||
    p.aerostat ||
    p.tram ||
    p.rail ||
    p.dive
  )
    return null
  if (!['walk', 'drive', 'bike'].includes(p.mode)) return null
  return motoring(p)
}

// Start in motion on a through road, pass the named span, and leave
// at a real district ramp well beyond its last anchor. Do not silently
// turn around if there is a shorter route back along the other bank.
export function slowRoad(net, id, s, dir, skip = 600, lane = 1) {
  const r = net.roads[id]
  const stop = townAfter(r, s, dir, skip + 625)
  const stopRamp = outbound(stop.k, dir)
  const leg1 = run(
    id,
    loopS(r, s),
    dir,
    gapAlong(r, s, stopRamp.from.s, dir),
    [2.67, 6.4, 10.13][lane],
    false,
    true,
  )
  const leg2 = run(stopRamp.lane.id, 0, 1, stopRamp.lane.len - stopLine, 0)
  leg1.at = 0
  leg2.at = leg1.length
  return {
    from: null,
    to: stop.k.i,
    elapsed: leg1.length / 32.5 + leg2.length / speedOn(stopRamp) + 4.6,
    distance: leg1.length + leg2.length,
    legs: [leg1, leg2],
    rolling: true,
    slot: lane,
  }
}
export function crossRoute(net, c, dir = 1) {
  const start = dir > 0 ? c.a - 338 : c.b + 338
  const plan = slowRoad(net, c.route, start, dir, c.b - c.a + 377)
  plan.bridge = c.id
  return plan
}
export function roadHeading(net, g) {
  const r = net.lanes[g.id]
  if (r.closed) return r.course.code + ' ' + compass(r, g.start, g.dir)
  return r.link.node.name
}
export function onRamps(plan, net) {
  const parts = []
  const { legs } = plan
  for (let [i, g] of legs.entries()) {
    const r = net.lanes[g.id]
    if (!r.closed) {
      const l = r.link
      const q = l.to ? enterToward(l) : null
      parts.push({
        i,
        id: r.id,
        title: l.node.name,
        road: l.from?.route ?? l.to.route,
        point: g.at,
        metres: g.length,
        tag: l.from ? 'Exit ' + exitId(l) : 'Join',
        onward: q ? q.course.code + ' ' + q.dir : l.node.name,
        via: q?.via ?? '',
        style: l.kind,
        enter: !l.from,
        leave: !l.to,
      })
    }
  }
  return parts
}

export function milestones(plan, net) {
  const marks = []
  for (let [index, g] of plan.legs.entries()) {
    if (g.id > 3) continue
    for (let c of crossings)
      if (c.route === g.id) {
        const at = gapAlong(net.roads[g.id], g.start, c.s, g.dir)
        if (at < g.length) marks.push({ index, g, c, at, metres: g.at + at, dir: g.dir })
      }
  }
  return marks.sort((a, b) => a.metres - b.metres)
}
export function estimate(plan, net) {
  if (!Number.isFinite(plan.distance)) return Infinity
  if (plan.elapsed > 0) return plan.elapsed
  let seconds = 0
  for (let g of plan.legs) {
    const r = net.lanes[g.id]
    seconds += g.length / (r.closed ? 32.5 : speedOn(r.link))
    if (g.id >= 4) seconds += 4.411
  }
  return seconds
}
export function startLabel(net, plan) {
  if (plan.from != null) return net.interchanges[plan.from].name
  if (plan.bridge != null) return crossings[plan.bridge].name
  if (plan.rolling) return net.lanes[plan.legs[0].id].course?.name ?? roadHeading(net, plan.legs[0])
  return 'Your position'
}
export const arrival = (net, plan) => net.interchanges[plan.to]?.name ?? 'Open road'
export function nearExit(net, x, z, wrap) {
  let k = 0,
    d = Infinity
  for (let t of net.interchanges) {
    const gap = Math.hypot(wrap(x - t.x), z - t.z)
    if (gap < d) {
      d = gap
      k = t.i
    }
  }
  return k
}

// Route planner. The same logic drives the dial and the itinerary
// pinned to the full atlas. Stay on the correct side of a cloverleaf.
export function planTrip(net, a, b, base) {
  if (a === -1 && base) return navigate(net, base, b)
  return between(net, a, b)
}
export function packPlan(net, plan) {
  const roads = []
  const itinerary = []
  for (let [i, g] of plan.legs.entries()) {
    const r = net.lanes[g.id]
    if (!r.closed) continue
    if (roads.at(-1) !== g.id) roads.push(g.id)
    const turn = net.lanes[plan.legs[i + 1]?.id]?.link
    const direction = compass(r, g.start, g.dir)
    const desc = {
      index: i,
      id: g.id,
      course: r.course,
      direction,
      at: g.at,
      length: g.length,
      until: turn?.node.name || r.course.name,
      label: turn ? exitId(turn) : '',
      leg: g,
    }
    itinerary.push(desc)
  }
  return {
    plan,
    roads,
    itinerary,
    seconds: estimate(plan, net),
    spans: milestones(plan, net),
    transfers: onRamps(plan, net),
  }
}
export function rejoin(net, p, q = playerOnRoad(p)) {
  const c = p.cruise
  if (c?.motorway) return c.plan
  if (q && p.highwayGoal != null) return navigate(net, q, p.highwayGoal)
  return null
}

export function nextSignal(net, q, junction = {}) {
  if (!q) return null
  const { r, s } = q
  if (!r.closed) return r.link
  closestFork(r, s, trafficSide(q), junction)
  return junction.link
}
