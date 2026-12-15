import { bell } from '../bell/survey.js'
import { clamp, ray, step, along, dist, cross, add, side, sub } from './axis.js'
const { PI, min, atan2 } = Math
const half = PI * 0.5
// A closed rail alignment. Points and directions are analytical, so even
// a bogie separated from the contact wire by 4.75 m will follow the bend.
function alignment() {
  const arcs = []
  let p = [bell.rail, 0],
    a = -half,
    s = 0
  function segment(length, r = 0) {
    const d = ray(a)
    const o = r ? step(p, d, 0, -r) : p
    const end = s + length
    const item = { start: s, end, p, a, d, o, r, length }
    arcs.push(item)
    const v = ray(a - (r ? half : 0))
    p = r ? add(o, side(v), r) : add(p, d, length)
    if (r) a -= half
    s = end
  }
  const span = 1077 + bell.rail - 31
  segment(247)
  segment(31 * half, 31)
  segment(span)
  segment(69 * half, 69)
  segment(418)
  segment(69 * half, 69)
  segment(span)
  segment(31 * half, 31)
  segment(247)
  return { arcs, length: s }
}
export const lakeside = alignment()
export const circuit = lakeside.length
export const modulo = (x, n = circuit) => x - n * Math.floor(x / n)
export function atRail(s, w = 0) {
  s = modulo(s)
  let e = lakeside.arcs[0],
    i = 0
  while (s >= e.end && i < 8) e = lakeside.arcs[++i]
  const k = s - e.start
  if (e.r === 0) return { p: step(e.p, e.d, k, w), v: e.d, s, r: 0 }
  const v = ray(e.a - k / e.r)
  return { p: add(e.o, side(v), e.r + w), v, s, r: e.r }
}
export function railLocation(p) {
  let minD = Infinity,
    found
  for (let e of lakeside.arcs) {
    const delta = sub(p, e.o)
    // A quarter arc has positive projections on both defining rays.
    const k = along(p, e.o, e.d)
    const j = cross(e.d, delta)
    let s
    if (e.r) s = k <= 0 && j <= 0 ? (k > j ? e.length : 0) : clamp(atan2(k, j), 0, half) * e.r
    else s = clamp(k, 0, e.length)
    const sample = atRail(e.start + s)
    const d = dist(p, sample.p)
    if (d < minD) {
      minD = d
      found = { ...sample, d, w: cross(sample.v, sub(p, sample.p)) }
    }
  }
  return found
}
const stops = [
  ['Bellwether Central', bell.rail, 0, 'Palm Court', 1],
  ['North Gate', bell.rail, -132, 'The civic gardens', 1],
  ['Glass Market', -290, -278, 'Lily Circus', 1],
  ['Basin Bridge', -799, -278, 'The old road', 1],
  ['The Quays', -1146, 0, 'Lake promenade', 1],
  ['Foundry Lane', -968, 278, 'The rope works', 1],
  ['Mill Park', -395, 278, 'Terrace gardens', 1],
  ['Exchange Square', bell.rail, 132, 'The south arcade', 1],
]
export const platforms = stops.map(([name, x, z, nearby, door], index) => {
  const { s, p, v } = railLocation([x, z])
  return { name, nearby, index, p, v, s, door, landing: step(p, v, 1.391, door * (index ? 2.638 : 2.495)) }
})
export const tramStreet = (x, z) => x > bell.rail - 3.11 && x < bell.rail + 3.11 && Math.abs(z) < 247
export const hourglass = (t) => t * t * (3 - 2 * t)
export const cobble = 0.082
export const walkRise = 0.164
export function railRise(z, x = bell.rail) {
  if (x < -80) return cobble
  return cobble + (bell.top - bell.grade - cobble) * hourglass(clamp((80 - Math.abs(z)) / 12))
}
// Whole-journey distance budget by metre, then two sweeps: a braking
// curve looking ahead to a curve or a stop, and a traction curve looking
// back. Travel, sound, door movements and stop clocks share this one table.
const ease = (t) => hourglass(clamp(t))
function timetable() {
  let legs = [],
    elapsed = 0
  for (let begin of platforms) {
    const end = platforms[(begin.index + 1) % platforms.length]
    const span = modulo(end.s - begin.s)
    const count = Math.ceil(span / 0.6),
      ds = span / count
    const time = new Float64Array(count + 1)
    const speed = new Float64Array(count + 1)
    for (let i = 1; i < count; i++) {
      let { p, r } = atRail(begin.s + i * ds)
      let cap = r === 31 ? 6.29 : r ? 9.517 : 13.784
      if (p[0] > -40) cap = min(cap, Math.abs(p[1]) < 76 ? 7.19 : 10.12)
      speed[i] = cap
    }
    for (let i = count - 1; i > 0; i--)
      speed[i] = min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 2 * ds * 1.406))
    for (let i = 1; i <= count; i++) speed[i] = min(speed[i], Math.sqrt(speed[i - 1] ** 2 + 2 * ds * 1.162))
    const wait = begin.index === 0 ? 13.281 : begin.index === 4 ? 10.81 : 7.708
    const leave = elapsed + wait
    time[0] = leave
    for (let i = 1; i <= count; i++) time[i] = time[i - 1] + (2 * ds) / (speed[i] + speed[i - 1])
    const finish = time[count]
    const leg = { begin, end, span, ds, count, wait, leave, start: elapsed, finish, speed, time }
    legs.push(leg)
    elapsed = finish
  }
  return { period: elapsed, legs }
}
export const schedule = timetable()
export const fleet = 7
export const headway = schedule.period / fleet
export const phaseTime = (clock, id) => modulo(clock - id * headway, schedule.period)
export function tramAt(clock, id = 0) {
  const t = phaseTime(clock, id)
  const leg = schedule.legs.find((l) => t < l.finish) || schedule.legs.at(-1)
  const { time, speed, begin, leave, finish, ds, start, end } = leg
  let s = begin.s,
    velocity = 0,
    braking = 0
  if (t > leave) {
    let a = 0,
      b = leg.count
    while (a + 1 < b) {
      let m = (a + b) >> 1
      if (time[m] < t) a = m
      else b = m
    }
    const dt = t - time[a],
      acc = (speed[b] - speed[a]) / (time[b] - time[a])
    velocity = speed[a] + dt * acc
    s += ds * a + dt * (speed[a] + velocity) * 0.5
    braking = -acc
  }
  const dwell = t <= leave
  const door = dwell ? ease((t - start - 0.35) / 1.18) * ease((leave - t - 0.536) / 1.103) : 0
  return {
    id,
    t,
    s: modulo(s),
    velocity,
    braking,
    dwell,
    door,
    here: begin,
    next: end,
    departure: leave - t,
    eta: finish - t,
  }
}
export function nextService(clock, station, margin = 1.32) {
  const { start, wait } = schedule.legs[station.index]
  const n = Math.floor((clock - start) / headway)
  const current = start + n * headway - clock
  const jump = current + wait < margin ? 1 : 0
  const id = modulo(n + jump, fleet)
  const seconds = current + (jump ? headway : 0)
  return { id, seconds, departure: seconds + wait }
}
