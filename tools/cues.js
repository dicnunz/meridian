// Print a timing sheet for all the picture-locked passages of The Hours
// Between. Use the set pieces' own scores, clocks and running gear.
import assert from 'node:assert/strict'
import { compose, scenes, span, duration } from '../src/hours.js'
import { headAt, rings } from '../src/transit.js'
import { bell } from '../src/bell/survey.js'
import { book, concert } from '../src/bell/song/score.js'
import { displayRun } from '../src/bell/yard/exhibition.js'
import { pitch, half, radius } from '../src/bell/yard/track.js'
import { chart, performanceTime } from '../src/borough/gardens/standards.js'
import { instruments, decay } from '../src/borough/suites/records.js'
import { atRail, tramAt } from '../src/borough/line.js'
import { ringSheet } from '../src/borough/lakeside/strikes.js'
import { serviceClock } from '../src/borough/timing.js'
import { rate, piece } from '../src/hounds/foley.js'
import { paperRoll, stops } from '../src/peach/waltz.js'
import { trapeze } from '../src/peach/trapeze.js'
import { music } from '../src/nocturne/music.js'

const { min, max, hypot, abs, sin, cos, round } = Math
assert.equal(span, 5)
assert.equal(duration, 125)
const motion = (i, t = 0) => {
  const p = { model: 5 }
  assert.equal(compose(i * span + t, {}, p, 16 / 9), i)
  return p
}
const find = (i, test) => {
  let lo = 0,
    hi = span - 1e-6
  assert(!test(motion(i, lo)) && test(motion(i, hi)))
  for (let n = 0; n < 40; n++) {
    const mid = (lo + hi) / 2
    if (test(motion(i, mid))) hi = mid
    else lo = mid
  }
  return hi
}
function ear(p, x, y, z) {
  const dx = x - p.x,
    dz = z - p.z
  const d = hypot(dx, y - p.y, dz)
  return [d, (cos(p.yaw) * dx + sin(p.yaw) * dz) / d]
}
function highRail() {
  const curves = []
  for (let i = 0; i < 150; i++) {
    const p = motion(3, i / 30)
    const lead = headAt(p.x, 1, p.takeTime)
    curves.push(Array.from({ length: 9 }, (_, k) => ear(p, lead - 39 * k, 1053, rings[3] + 23)))
  }
  return curves
}
function streetcar() {
  const time = serviceClock(motion(6).takeTime)
  const run = tramAt(time)
  assert.equal(run.next.name, 'Glass Market')
  const events = ringSheet()
    .filter((e) => e.t >= run.t && e.t < run.t + span)
    .map((e) => ({ ...e, t: e.t - run.t }))
  const curves = []
  for (let i = 0; i < 150; i++) {
    const p = motion(6, i / 30)
    const v = tramAt(serviceClock(p.takeTime))
    const [x, z] = atRail(v.s + 4.3).p
    curves.push([...ear(p, bell.x + x, bell.top + 1.4, bell.z + z), v.velocity, v.door])
  }
  return { events, curves, stop: run.eta }
}
function oneBell() {
  const f = (t) => concert(motion(8, t).takeTime).position
  const x = f(0),
    y = x + (f(1) - x) * span
  assert(abs(x - book[0].bars[2]) < 1e-8)
  assert(abs(y - book[0].bars[4]) < 1e-8)
  const scale = span / (y - x)
  const section = (a, b, off) =>
    book[0].events
      .filter((n) => n.t >= a && n.t < b)
      .map((n) => ({ ...n, t: off + (n.t - a) * scale, span: n.span * scale }))
  return section(x, y, 0)
}
function railway() {
  const u = displayRun(motion(9, 0).takeTime)
  const d0 = u.distance
  const speed = displayRun(motion(9, 1).takeTime).distance - d0
  const s = displayRun(motion(9, 4.98).takeTime).distance
  assert(abs(s - d0 - 4.98 * speed) < 1e-7)
  let d = 0.412
  const events = []
  for (const cell of u.test.path) {
    for (let axle of [-0.084, 0, 0.084, 0.192, 0.294]) {
      const t = (d + axle - 0.213 - d0) / speed
      if (t >= 0 && t < span) events.push({ t, axle, cell: cell.i })
    }
    d += (cell.from + 2) % 4 === cell.to ? pitch : half * radius
  }
  return { speed, events }
}
function comet() {
  const act = (p) => trapeze(p.takeTime)
  const release = find(17, (p) => act(p).flight || p.takeTime > motion(17, 2.5).takeTime)
  const caught = find(17, (p) => !act(p).flight && p.takeTime > motion(17, 2.5).takeTime)
  assert(abs(release + caught - 5) < 1e-6)
  return { release, caught }
}
function basin() {
  const band = chart(0)
  const at = (t) => performanceTime(0, motion(19, t).takeTime)
  const start = at(0),
    speed = at(1) - start
  const beat = 60 / 106
  assert(abs(start / beat - 48) < 1e-8)
  assert(abs((speed * 5) / beat - 8) < 1e-8)
  // The first mallet anticipates the cut by three milliseconds.
  const events = band.events
    .filter((e) => e.beat >= 47.9 && e.beat < 55.9)
    .map((e) => ({ ...e, t: (e.t - start) / speed, hold: e.hold / speed }))
  return { events, instruments, decay }
}
function paper() {
  const w = paperRoll()
  const end = w.events.find((e) => e.stop === 2 && e.key === 38).t
  // Four measures of the paper roll, transposed up a whole step.
  assert(end > 4.8 && end < 5.4)
  const events = w.events
    .filter((e) => e.t < end)
    .map((e) => ({ ...e, t: (e.t * 5) / end, held: (e.held * 5) / end, key: e.key + 2 }))
  return { events, stops }
}
function kite() {
  const fx = { rate }
  for (const k of ['jingle', 'pant', 'bark']) fx[k] = Array.from(piece(k, 1), (v) => round(v * 32767))
  return fx
}
console.log(
  JSON.stringify({
    duration,
    span,
    scenes,
    highRail: highRail(),
    streetcar: streetcar(),
    oneBell: oneBell(),
    railway: railway(),
    kite: kite(),
    comet: comet(),
    paper: paper(),
    basin: basin(),
    sky: music(0),
  }),
)
