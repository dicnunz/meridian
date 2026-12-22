// Public streets feed smaller streets through their surveyed tee
// junctions. Keep each directed arm unique. If a row reaches the
// arterial, take the next turn on its own side. The other side of
// the road and the opposite carriageway are separate movements.
import { outlines, walkLeg } from './pavements.js'
import { trace, follow, connect, cornerAt } from './offset.js'
import { service } from '../roads/pulse.js'
import { beside, atLane, laneKey, trackWidth } from '../roads/movements.js'
import { station } from '../roads/chain.js'

import { rails, rollAt } from './steering.js'
const saved = new WeakMap()
export const pathWidth = 1.77
function bendSize(u, v) {
  return u.main || v.main ? 6.36 : 5.983
}

function routes(d) {
  const { rows } = outlines(d.lanes)
  const joins = new Map(),
    exit = []
  for (const q of rows) {
    if (!q.cross) continue
    const arm = q.sign > 0 ? q.e.b : q.e.a
    const key = 2 * arm.edge + Number(arm.side < 0)
    let line = joins.get(key)
    if (!line) joins.set(key, (line = []))
    line.push({ q, t: arm.t })
  }
  for (const [key, line] of joins) {
    const sign = key % 2 ? -1 : 1
    const e = d.net.edges[key >> 1]
    line.sort((a, b) => sign * (a.t - b.t))
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      exit[a.q.id] = { e, sign, start: a.t, end: b.t, main: true, next: b.q.next }
    }
  }
  const local = [],
    publicRoad = [],
    loops = [],
    used = new Set()
  let orders = 0
  for (const first of rows) {
    if (used.has(first)) continue
    const path = []
    let q = first
    do {
      used.add(q)
      path.push(q)
      q = q.cross ? exit[q.id] : q.next
    } while (q && !used.has(q))
    // An unmatched chain ends at an arterial junction. Never
    // fabricate a U-turn or cut through the pavement there.
    if (q !== first) continue
    const firstMain = path.findIndex((q) => q.main)
    const loop = { id: loops.length, legs: [], main: firstMain >= 0, length: 0, run: 0 }
    const legs = loop.legs
    for (let i = 0; i < path.length; i++) {
      const r = path[(i + Math.max(0, firstMain)) % path.length]
      const { e, sign, start, end } = r
      const m = !!r.main
      const leg = {
        e,
        sign,
        start,
        end,
        main: m,
        loop,
        index: i,
        width: m ? trackWidth : pathWidth,
        arm: m ? null : r,
      }
      if (m) leg.slot = orders++
      loop.length += Math.abs(end - start)
      legs.push(leg)
      const table = m ? publicRoad : local
      ;(table[e.id] ??= []).push(leg)
    }
    for (const q of legs) {
      q.prev = legs[(q.index + legs.length - 1) % legs.length]
      q.next = legs[(q.index + 1) % legs.length]
    }
    loops.push(loop)
  }
  return { loops, local, publicRoad }
}
export function blocks(d) {
  let b = saved.get(d)
  if (!b) saved.set(d, (b = routes(d)))
  return b
}
function arterial(d, q, start, end) {
  const lane = service(d.net).lanes[laneKey(q.e, q.sign)]
  const lo = beside(lane, station(q.e, start)) - lane.offset
  const hi = beside(lane, station(q.e, end)) - lane.offset
  if (lo < lane.start || hi > lane.finish) throw Error('Overlapping main road turns')
  return { lane, lo, hi, start, end, length: hi - lo }
}
export function runAt(leg, s, out = {}) {
  if (!leg.main) return follow(leg.route, s, out)
  const { lane, lo } = leg.route
  out.station = lo + s
  return atLane(lane, lo + s, out)
}
export function prepareCircuit(d, loop) {
  if (loop.run) return loop
  for (const q of loop.legs) {
    const { prev, next } = q
    const a = bendSize(prev, q) + prev.width,
      b = bendSize(q, next) + next.width
    const start = q.start + q.sign * a,
      end = q.end - q.sign * b
    q.route = q.main ? arterial(d, q, start, end) : trace(q.e, q.sign, start, end, q.width)
    if (q.route.length < 9) throw Error('Short street at ' + q.e.id)
  }
  let travel = 0
  for (const q of loop.legs) {
    const a = runAt(q, q.route.length),
      b = runAt(q.next, 0)
    q.bend = connect(a, b)
    // Keep the long-wheelbase models on turns with room for the
    // complete front corner even when a pickup is approaching.
    if (
      !q.main &&
      !q.next.main &&
      (q.bend.maxCurve > 0.179 || (!q.arm.child && Math.abs(q.bend.delta - Math.PI * 0.5) > 0.002))
    )
      loop.short = true
    q.from = travel
    q.into = travel += q.route.length
    q.stop = travel += q.bend.length
  }
  loop.guide = travel
  rails(loop, sample)
  return loop
}
function sample(leg, v, out) {
  if (v < leg.into) return runAt(leg, v - leg.from, out)
  return cornerAt(leg.bend, v - leg.into, out)
}
// Sample the rear axle. A long bonnet swings further around a corner
// than the tail does. Keeping the heading tangent to this particular
// curve prevents a sideways slide at the rear contact patch.
export function rearAt(loop, v, out = {}) {
  const leg = (out.leg = walkLeg(loop, v))
  out.turn = v < leg.turnAt ? null : leg.bend
  return rollAt(rails(loop, sample), v, out)
}
