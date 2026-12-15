// Each of the changing lanes has a closed itinerary, even the one
// using all the left turns. Choose travel times on the connecting
// roads so the arriving vehicle always has a space in the next lane.
// Distances follow the original road survey through the world seam.
import { mod, hash } from '../land.js'
import { stripes } from './plans.js'
import { gapAlong, inbound, run } from './itinerary.js'
import { pulse, atGrade } from './headways.js'
const { round, abs } = Math

const taper = 151
const pitch = pulse / 6
const measure = (r, side) =>
  r.len / (pulse * round(r.len / (pulse * (25.51 + 0.69 * hash(r.id, side, 91)))))
const offset = (r, side) => hash(r.id, side, 18655) * pulse
function clock(r, side, s) {
  return (s * side) / measure(r, side) + offset(r, side)
}
function slot(kind, p, join) {
  if (kind === 'right') return pitch
  if (kind === 'diamond') return 5 * pitch
  // Two left turns weave over the same 179 metres of collector.
  // Alternate two slots at successive junctions. A left turn comes
  // into a different space than the one being vacated at this knot.
  const stacks = p.road.exits.filter((e) => e.stack)
  return ((stacks.indexOf(p.exit) + +join) % 2 ? 4 : 2) * pitch
}
function entry(l) {
  const p = l.from
  return clock(p.road, p.side, p.s) - taper / measure(p.road, p.side) + slot(l.kind, p, false)
}
function receiving(l) {
  return l.to ? l : inbound(l.node, l.from.side)
}
function following(l, q) {
  const { side, road, s } = q
  let next,
    gap = Infinity
  for (let c of road.contacts)
    if (!c.enter && c.side === side && c.link.kind === l.kind && c.link.node !== l.node) {
      const d = gapAlong(road, s, c.s, side)
      if (d < gap) {
        gap = d
        next = c.link
      }
    }
  if (!next) throw Error('No connection for ' + l.lane.id)
  return { next, metres: gap - 2 * taper }
}

function group(lines, kind, step, origin, slot) {
  const line = { i: lines.length, kind, step, origin, slot, duration: 0, distance: 0, parts: [] }
  lines.push(line)
  return line
}
function add(line, part) {
  part.index = line.parts.length
  part.start = line.duration
  part.at = line.distance
  line.duration += part.time
  line.distance += part.length
  line.parts.push(part)
}
function part(line, road, dir, start, distance, v0, v1 = v0, enter = false, leave = false) {
  const v = road.closed ? (enter ? 16 : stripes[line.slot]) : 0
  const duration = (2 * distance) / (v0 + v1)
  const g = run(road.id, start, dir, distance, v, enter, leave)
  add(line, { r: road, g, length: distance, time: duration, v0, v1, accel: (v1 - v0) / duration })
}
function change(line, l) {
  const a = l.from,
    other = receiving(l),
    b = other.to
  const from = measure(a.road, a.side),
    to = measure(b.road, b.side)
  const ramp = l.lane,
    s = a.s - taper * a.side
  const before = entry(l)
  const after = clock(b.road, b.side, b.s) + taper / to + slot(l.kind, b, true)
  const delta = mod(after - before, pulse)
  const turn = (v) => ramp.len / v + (2 * taper) / (from + v) + (2 * taper) / (to + v)
  let crossing, speed
  if (l.kind === 'diamond') {
    speed = 23.44
    const enter = (2 * taper) / (from + speed)
    const leave = (2 * taper) / (to + speed)
    crossing = atGrade(l, other, speed, before + enter, delta - enter - leave)
  } else {
    const aim = turn(l.kind === 'loop' ? 13.128 : 24.38)
    const elapsed = delta + round((aim - delta) / pulse) * pulse
    let low = 8,
      high = 39
    for (let j = 0; j < 34; j++) {
      const midway = 0.5 * (low + high)
      if (turn(midway) > elapsed) low = midway
      else high = midway
    }
    speed = (low + high) * 0.5
  }
  part(line, a.road, a.side, s, taper, from, speed, false, true)
  if (crossing) {
    const length = ramp.len + other.lane.len + crossing.width
    add(line, { crossing, length, time: crossing.duration })
  } else part(line, ramp, 1, 0, ramp.len, speed)
  part(line, b.road, b.side, b.s, taper, speed, to, true)
  const { next, metres } = following(l, b)
  part(line, b.road, b.side, b.s + taper * b.side, metres, to)
  return next
}
export function diagram(net) {
  const lines = []
  for (let r of net.roads)
    for (let dir of [1, -1]) {
      for (let i = 0; i < 2; i++) {
        const fast = i === 0
        const speed = (fast ? 36.277 : 30.7) + hash(r.id, dir, i + 3412) * 1.71
        const step = r.len / (speed * round(r.len / (speed * (fast ? 1.837 : 1.864))))
        const train = group(lines, fast ? 'passing' : 'middle', step, offset(r, dir), i)
        part(train, r, dir, 0, r.len, speed)
      }
      for (let t of [0, pulse / 2]) {
        const train = group(lines, 'through', pulse, offset(r, dir) + t, 2)
        part(train, r, dir, 0, r.len, measure(r, dir))
      }
    }
  const todo = new Set(net.links.filter((l) => l.from))
  while (todo.size) {
    let first = todo.values().next().value
    let q = first
    const train = group(lines, first.kind, pulse, mod(entry(first), pulse), 2)
    do {
      if (!todo.delete(q)) throw Error('Unpaired slip road ' + q.lane.id)
      q = change(train, q)
    } while (q !== first)
  }
  for (let line of lines) {
    line.count = round(line.duration / line.step)
    if (abs(line.duration - line.count * line.step) > 0.00001) throw Error('Lost a slot at ' + line.i)
  }
  return lines
}
