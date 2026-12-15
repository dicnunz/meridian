// Highway directions, on the ground and in the road book. Always
// sign the turn the driver can actually take. On a cloverleaf the
// same intersecting road has a near (A) and a far (B) exit.
import { pose, loopS } from './tape.js'
import { gapAlong } from './itinerary.js'

const { abs, round } = Math
export const direction = (p, dir = 1) =>
  abs(p.dx) > abs(p.dz) ? (p.dx * dir > 0 ? 'East' : 'West') : p.dz * dir > 0 ? 'South' : 'North'
export const compass = (r, s, dir) => direction(pose(r, s), dir)
export const exitId = (l) =>
  '' + l.from.exit.number + (l.kind === 'diamond' ? '' : l.kind === 'loop' ? 'B' : 'A')
export const departure = (l) => (l.from && !l.to ? 'exit' : l.to && !l.from ? 'entrance' : 'change')
export const segment = (r, s, dir) => r.course.code + ' ' + compass(r, s, dir)
export const measureKm = (metres) => Math.max(1, round(metres * 0.001))
export function townAfter(r, s, dir, skip = 0) {
  let first = null,
    nearest = Infinity
  for (let e of r.exits) {
    if (e.stack) continue
    const d = gapAlong(r, s, e.s, dir)
    if (d < nearest && d > skip) {
      first = e
      nearest = d
    }
  }
  return first
}
export function mileage(r, s, dir, count = 3) {
  const towns = []
  for (let e of r.exits) {
    if (e.stack) continue
    const m = gapAlong(r, s, e.s, dir)
    towns.push({ name: e.k.name, number: e.number, id: e.k.i, m })
  }
  towns.sort((a, b) => a.m - b.m)
  towns.length = Math.min(count, towns.length)
  return towns
}
export function enterToward(l) {
  const { road, side, s } = l.to
  return {
    course: road.course,
    dir: compass(road, s, side),
    via: townAfter(road, s, side).k.name,
  }
}
export function branch(l) {
  const { road, s, side } = l.from
  const label = exitId(l)
  const onward = townAfter(road, l.from.exit.s, side, 1)
  return {
    label,
    name: l.node.name,
    onward: onward.k.name,
    course: road.course,
    dir: compass(road, s, side),
    turn: l.to ? enterToward(l) : null,
  }
}
export function closestFork(r, s, dir, out = {}) {
  let l = null,
    d = Infinity
  for (let contact of r.contacts) {
    const v = contact.link
    if (v.from?.road !== r || dir !== v.from.side) continue
    const m = gapAlong(r, s, v.from.s, dir)
    if (m < d) {
      l = v
      d = m
    }
  }
  out.link = l
  out.gap = d
  return out
}
export function allBranches(r) {
  const placed = []
  for (let e of r.exits)
    for (let l of e.links) {
      const q = l.from
      if (q && q.road === r) placed.push({ link: l, exit: e, s: loopS(r, q.s), dir: q.side, id: exitId(l) })
    }
  return placed.sort((a, b) => a.s - b.s)
}
