import { smooth } from '../land.js'
import { routes, knots, calls, fork, loop, apron, branch } from './plans.js'
import { arm, exitStart, turnAt, approach } from './slips.js'
import { profiles } from './grade.js'
import { mark, tape } from './tape.js'

const { abs, max, ceil } = Math
const routeNames = [
  [
    'Lupin Downs',
    'Southmere',
    'Merrow',
    'Dairy Road',
    'Haven Ridge',
    'Larch Avenue',
    'Marigold',
    'Fallow Heath',
    'Gannet Bay',
    'Silver Lake',
  ],
  ['Greenwater', 'Bellwether', 'Lake Heath', 'West Light', 'Easton', 'Dawson'],
  [
    'Stone Point',
    'Lagoon',
    'Rampart',
    'Port Aurora',
    'Hollis',
    'Violet Ridge',
    'Hampton',
    'Kingsbeech',
    'Fenway',
    'Ruskin Heath',
    'Bronze Hill',
    'Delphi',
  ],
  [
    'North Wood',
    'Seafield',
    'Rosebank',
    'Linden',
    'Cairn',
    'White Pier',
    'Pinehaven',
    'Birch Island',
    'Bridleway',
    'Amber Lake',
    'Sierra Downs',
    'Gold Hill',
  ],
]
// An interval on the right or left side of the long axis. A fan
// opens on approach to a right exit and tapers after a right entry.
// In the central link it also collects the cars making a left turn.
function fans(spec) {
  const stations = []
  function panel(t, reach, start, where) {
    for (let side of [-1, 1]) {
      for (let dir of [-1, 1]) {
        stations.push({
          side,
          from: t + (dir < 0 ? -start : reach),
          to: t + (dir < 0 ? -reach : start),
          type: -dir,
          site: where,
        })
      }
    }
  }
  for (let k of knots) {
    if (spec.key !== k.ring && spec.key !== 3) continue
    const t = spec.key === k.ring ? k.h : k.v
    panel(t, fork, apron, k)
    for (let side of [-1, 1]) stations.push({ side, from: t - loop, to: t + loop, type: 0, site: k })
  }
  for (let c of calls) if (c.r === spec.key) panel(c.edge, arm, exitStart, c)
  return stations.sort((a, b) => a.from - b.from)
}
function main(spec, profile) {
  const slips = fans(spec)
  const dividers = Array.from(new Set([0, spec.length, ...slips.flatMap((f) => [f.from, f.to])])).sort(
    (a, b) => a - b,
  )
  const points = []
  function add(t) {
    const a = profile.plan(t)
    a.t = t
    a.y = profile.height(t)
    points.push(a)
  }
  add(0)
  for (let i = 1; i < dividers.length; i++) {
    const a = dividers[i - 1],
      b = dividers[i]
    const n = max(1, ceil((b - a) / 9.24))
    for (let k = 1; k < n; k++) add(a + (k * (b - a)) / n)
    add(b)
  }
  const road = tape(spec.key, spec, points, true)
  road.bays = slips
  road.contacts = []
  let j = 0
  for (let f of slips) {
    while (j < road.n && road.t[j] < f.from - 0.0001) j++
    const offset = f.side > 0 ? 2 : 0
    f.a = j
    const flare = f.type
    const w = (t) => {
      if (!flare) return 2 * branch
      const u = flare === 1 ? t - f.from : f.to - t
      return 2 * branch * smooth(0, (f.to - f.from) * 0.802, u)
    }
    for (let k = j; k < road.n && road.t[k] < f.to - 0.0001; k++) {
      road.wings[4 * k + offset] = w(road.t[k])
      road.wings[4 * k + offset + 1] = w(road.t[k + 1])
      f.b = k + 1
    }
    f.s0 = road.s[f.a]
    f.s1 = road.s[f.b]
  }
  return road
}
export function traceMotorways() {
  const charts = profiles()
  const roads = routes.map((spec, i) => main(spec, charts[i]))
  const links = []
  const lanes = roads.slice()
  const junctions = knots.map((k) => ({ ...k, links: [] }))
  const names = [0, 0, 0, 0]
  const interchanges = calls.map((c, i) => ({
    ...c,
    i,
    column: c.i,
    name: routeNames[c.r][names[c.r]++],
    links: [],
  }))
  function connect(raw, node) {
    const { points, ...rest } = raw
    const lane = tape(lanes.length, rest, points)
    const track = { ...rest, lane, node }
    const connectEnd = (end, enter) => {
      const r = roads[end.route]
      end.s = mark(r, end.t)
      end.road = r
      const s = end.s
      const wing = r.bays.find(
        (f) => f.side === end.side && (abs(s - f.s0) < 0.00001 || abs(s - f.s1) < 0.00001),
      )
      if (!wing) throw Error('Unsurveyed sliproad on ' + r.id)
      const slot = abs(s - wing.s0) < 0.00001 ? 'atStart' : 'atStop'
      wing[slot] = track
      end.wing = wing
      r.contacts.push({ side: end.side, link: track, enter, s })
    }
    if (rest.from) connectEnd(rest.from, false)
    if (rest.to) connectEnd(rest.to, true)
    lane.link = track
    links.push(track)
    node.links.push(track)
    lanes.push(lane)
  }
  for (let k of junctions)
    for (let q = 0; q < 4; q++)
      for (let inside of [false, true]) {
        connect(turnAt(charts, k, q, inside), k)
      }
  for (let c of interchanges)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        connect(approach(charts[c.r], c, a, b), c)
      }
  // Number exits in survey order. The tangents defining the ribbon
  // use drawing coordinates. All road signs use distance as driven.
  for (let r of roads) {
    r.contacts.sort((a, b) => a.s - b.s)
    const id = r.id
    const exits = []
    for (let k of junctions)
      if (k.ring === id || id === 3) {
        exits.push({
          s: mark(r, k.ring === id ? k.h : k.v),
          k,
          connecting: k.ring === id ? 3 : k.ring,
          stack: true,
        })
      }
    for (let c of interchanges) if (c.r === id) exits.push({ s: mark(r, c.edge), k: c, stack: false })
    exits.sort((a, b) => a.s - b.s)
    for (let [i, outside] of exits.entries()) {
      outside.number = i + 1
      outside.id = r.course.code + ' / ' + (i + 1)
      outside.road = r
      outside.links = outside.k.links.filter((l) => l.from?.route === id || l.to?.route === id)
      for (let l of outside.links) {
        if (l.from?.route === id) l.from.exit = outside
        if (l.to?.route === id) l.to.exit = outside
      }
    }
    r.exits = exits
  }
  return { roads, junctions, interchanges, links, lanes }
}
