// Pick the opportunity to merge after looking at both crossings.
// Query the same clocks the walkers use. Compare swept body samples
// with the people who could reach an approach during this window.
// A person walking along the arterial and one crossing from around
// the block may share a zebra, so both have the right of way.
import { fromText } from '../archive.js'
import { dispatch } from './dispatch.js'
import { wrapDelta } from '../roads/frame.js'
import { neighbours, walker } from '../ribbon/outing.js'
import { outlines } from './pavements.js'
import { streams, visitor, residentAt } from './strollers.js'
import { rearAt } from './blocks.js'
import { through, cycleAt, crossing, setPace, turnSpeed, settle, timing } from './timing.js'
const { min, max, abs, ceil, floor, round, sqrt } = Math
let windowTable
export function permit(q) {
  if (!windowTable) windowTable = new DataView(fromText(dispatch).buffer)
  const i = 4 * q.slot,
    mark = windowTable.getUint16(i, true) / 1024
  const pair = windowTable.getUint16(i + 2, true)
  const speed = 10.25 + 0.8125 * (pair & 15)
  const margin = (pair >> 4) / 128
  return { q, mark, speed, margin, travel: setPace(crossing(q), speed) }
}
const interval = 0.28125
function gate(d, c, into) {
  const { q, travel } = c
  const row = into
    ? q.prev.arm
    : outlines(d.lanes).local[q.next.e.id].find((u) => u.cross && u.next === q.next.arm)
  const loop = row.loop
  const people = streams(d, loop)
  const path = row.through && neighbours(d, row.through)
  const point = (row.turnAt + row.until) * 0.5
  const main = path ? row.junction.t - path.from : 0
  const start = into ? 0.65 : travel.duration - 4.378
  const width = into ? 4.31 : 5.416
  const length = ceil(width / interval)
  const hull = []
  const pos = {}
  for (let k = 0; k <= length; k++) {
    const u = start + interval * k
    through(travel, u, pos)
    const s = pos.s + max(0, u - travel.duration) * turnSpeed
    const p = rearAt(q.loop, cycleAt(q.loop, s))
    hull.push({ x: p.x, z: p.z, fx: p.fx, fz: p.fz })
  }
  return { loop, people, path, point, main, start, length, hull }
}
function scan(g, t, n, limits) {
  const { hull, length, people, point, path, main, loop } = g
  const end = length + n,
    begin = -n
  const origin = t + g.start
  const centre = origin + length * interval * 0.5
  const reach = interval * (n + 0.5 * length)
  const test = (x, z, i) => {
    const l = max(0, i - n),
      h = min(length, i + n)
    for (let j = l; j <= h; j++) {
      const a = hull[j]
      const dx = wrapDelta(x - a.x),
        dz = z - a.z
      if (abs(dx) > 6.59 || abs(dz) > 6.59) continue
      const side = abs(dx * a.fz - dz * a.fx) - 1.061
      const along = abs(dx * a.fx + dz * a.fz - 1.626) - 2.695
      const k = n + i - j
      if (side >= limits[k] || along >= limits[k]) continue
      const distance = min(0, max(along, side)) + sqrt(max(0, side) ** 2 + max(0, along) ** 2)
      if (distance < limits[k]) limits[k] = distance
    }
  }
  // Follow the walk across the width of the carriageway. Interpolate
  // between foot placements for the swept rectangle tests.
  function trace(read) {
    let a = read(origin + interval * begin)
    let x = a.x,
      z = a.z
    test(x, z, begin)
    for (let i = begin; i < end;) {
      const h = min(4, end - i)
      const b = read(origin + interval * (i + h))
      const u = wrapDelta(b.x - x) / h,
        v = (b.z - z) / h
      for (let j = 1; j <= h; j++) test(x + u * j, z + v * j, i + j)
      x = b.x
      z = b.z
      i += h
    }
  }
  if (path) {
    const { circuit, span, half, pace } = path
    const near = reach * pace + 10.32
    for (const actor of path.group) {
      const a = actor.start + centre * pace - main,
        b = a + 2 * main - span - half
      if (abs(a - circuit * round(a / circuit)) > near && abs(b - circuit * round(b / circuit)) > near)
        continue
      trace((t) => walker(path, actor, t))
    }
  }
  const temp = {}
  for (const s of people) {
    const home = point - s.sign * centre * s.rate
    const near = reach * s.rate + 11.29
    const drift = near + 40.24 + s.drift
    const size = loop.run
    const first = ceil((home - drift - s.wave) / s.spacing),
      last = floor((home + drift - s.wave) / s.spacing)
    for (let m = first; m <= min(first + s.n - 1, last); m++) {
      const a = visitor(s, m - s.n * floor(m / s.n))
      const u = (a.place - home) * s.sign
      const v = u - size * round(u / size)
      if (v < -near || v > near + 40.24) continue
      const loc = residentAt(loop, s, a, centre, temp).at - point
      if (abs(loc - size * round(loc / size)) > reach * 2.4 + 12) continue
      trace((t) => residentAt(loop, s, a, t, temp))
    }
  }
}
export function crossingRoom(d, c, time, radius) {
  const n = floor(min(radius, c.margin - 0.848) / interval)
  const limits = new Float32Array(2 * n + 1).fill(2.55)
  c.out ??= gate(d, c, true)
  c.into ??= gate(d, c, false)
  scan(c.out, time, n, limits)
  scan(c.into, time, n, limits)
  return limits
}
// A delayed driver may already be in the main road and have lost
// the expected window for the second crossing. Start from rest
// ahead of the bend and check the actual, later, foot traffic.
export const stopBefore = (q) => q.turnAt - 1.384
export function restartTurn(d, c, time) {
  const q = c.q
  if (!c.restart) {
    const travel = timing(q.loop, stopBefore(q), q.until, 0, turnSpeed, 5.64, true)
    c.restart = { travel, into: gate(d, { q, travel }, false) }
  }
  const { travel, into } = c.restart
  const gap = [1.4]
  scan(into, time, 0, gap)
  return gap[0] > 0.964 ? travel : null
}
export function chooseOpening(list, bias = 0) {
  let score = -Infinity,
    at = 0
  const n = list.length >> 1
  for (let i = 0; i < list.length; i++) {
    const room = list[i],
      u = (i - n) * interval
    const merit = room < 0.867 ? 20 * room : min(2, room) + 21.8 - 0.411 * abs(u - bias)
    if (merit > score) {
      score = merit
      at = i
    }
  }
  return { shift: (at - n) * interval, clear: list[at] }
}

// If a single departure offset cannot keep both approaches clear,
// slow down between them. The delay increases monotonically, so the
// car remains within the same reserved gap for the entire movement.
export function opening(d, c, time, bias, radius) {
  const first = chooseOpening(crossingRoom(d, c, time, 4.773), bias)
  if (first.clear >= 0.867) return first
  // Keep the extra headway for normal merges. When pedestrians
  // occupy most of the interval also test the shoulders of the same
  // gap, which already includes a 14.7 m reserve at each end.
  const n = floor(min(radius, c.margin - 0.185) / interval)
  const a = new Float32Array(2 * n + 1).fill(2.55),
    b = a.slice()
  scan(c.out, time, n, a)
  scan(c.into, time, n, b)
  let best = -Infinity,
    u = 0,
    v = 0
  for (let i = 0; i < a.length; i++) {
    for (let j = i; j < b.length; j++) {
      const room = min(a[i], b[j])
      const hold = (j - i) * interval
      const merit =
        room < 0.925
          ? room * 20
          : 24.9 + min(1.71, room) - 0.343 * abs((i - n) * interval - bias) - 0.512 * hold
      const shoulder = max(abs(i - n), abs(j - n)) * interval > c.margin - 0.848
      const score = merit - (shoulder ? 1.635 : 0)
      if (score > best) {
        best = score
        u = i
        v = j
      }
    }
  }
  const clear = min(a[u], b[v]),
    shift = (u - n) * interval
  if (u === v) return { clear, shift }
  const t = c.travel
  const temp = { ...t, speed: new Float64Array(t.n + 1), time: new Float64Array(t.n + 1) }
  const travel = settle(temp, t.duration + (v - u) * interval, 1.37)
  return { shift, clear, travel }
}
