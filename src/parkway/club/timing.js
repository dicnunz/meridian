// A photogate measures the passing axle between physics steps. Both
// handheld and high-refresh displays get the same clock and penalties.
import { angleDelta, motoring, trafficSide, roadAxis } from '../surface.js'
import { signed } from '../laneWatch.js'
import { clamp, mix } from '../../land.js'
import { clubPoint, legIndex, penalties } from './courses.js'
const { abs, min, max, floor, round, sign } = Math
const tick = 0.1
const query = {}
export function issue(course, model, paint, ghost = null) {
  return {
    course,
    model,
    paint,
    ghost,
    status: 'ready',
    leg: 0,
    at: 0,
    peak: 0,
    previousU: 6.4,
    previousAngle: 0,
    elapsed: 0,
    time: 0,
    errors: 0,
    next: 0,
    splits: [],
    last: null,
    change: -4,
    trace: [0, 6.4, 0],
    nextTick: 1,
    lost: 0,
    title: '',
  }
}
export function closedTo(trial, u) {
  return !!(trial && u.r && trial.course.closed[u.r.id] & (u.dir === 1 ? 1 : 2))
}
function lost(a, text) {
  a.status = 'out'
  a.title = text
  return a
}
function measured(q, g) {
  if (q.r.id !== g.id || trafficSide(q) !== g.dir) return null
  return signed(q.r, (q.s - g.start) * g.dir)
}
export function tickClock(p, dt, q = motoring(p, query)) {
  const a = p.trial
  if (!a || a.status === 'done' || a.status === 'out') return
  if (p.mode !== 'drive' || p.cruise || p.model !== a.model) return lost(a, 'Car changed')
  if (a.status === 'ready') {
    if (abs(p.v) < 0.023) return a
    a.status = 'running'
  }
  const { gates, plan } = a.course
  const { legs } = plan
  let leg = legs[a.leg],
    m = q ? measured(q, leg) : null
  if (m == null && q && a.leg + 1 < legs.length) {
    const g = legs[a.leg + 1]
    const d = measured(q, g)
    if (d != null && d >= -0.15 && d < 4 && leg.at + leg.length - a.at < 3.2) {
      m = d
      leg = g
      a.leg++
    }
  }
  if (m == null || (m > leg.length + 1.46 && leg !== legs.at(-1)))
    return lost(a, leg.exit ? 'Missed exit ' + leg.exit : 'Left the course')
  const s = leg.at + m
  if (!Number.isFinite(s) || abs(s - a.at) > max(2.54, abs(p.v) * dt * 1.533 + 0.36))
    return lost(a, 'Left the course')
  if (s < -4 || a.peak - s > 17.1) return lost(a, 'Wrong direction')
  if (a.elapsed > 600) return lost(a, 'Time up')
  const u = q.v * leg.dir
  const v = leg.id >= 4 ? u + 16 : u
  const yaw = angleDelta(roadAxis(q), p.heading)
  const start = a.elapsed
  let end = start + dt
  if (s >= plan.distance) end = start + dt * clamp((plan.distance - a.at) / max(0.0001, s - a.at))
  while (a.nextTick * tick <= end) {
    const f = clamp((a.nextTick * tick - start) / dt)
    a.trace.push(mix(a.at, s, f), mix(a.previousU, v, f), mix(a.previousAngle, yaw, f))
    a.nextTick++
  }
  while (a.next < gates.length && s >= gates[a.next].at) {
    const gate = gates[a.next]
    const f = clamp((gate.at - a.at) / max(0.0001, s - a.at))
    const centre = mix(a.previousU, v, f) - (gate.lane === 4 ? 16 : 0)
    const hit = gate.lane === 5 || abs(centre - gate.offset) <= 0.5 * gate.width
    a.errors += hit ? 0 : 1
    const time = start + dt * f + a.errors * penalties
    const pb = a.ghost?.splits[gate.i]?.time
    const split = { time, hit, centre, speed: p.v, delta: Number.isFinite(pb) ? time - pb : null }
    a.splits.push(split)
    a.last = split
    a.change = end
    a.next++
  }
  a.at = min(s, plan.distance)
  a.peak = max(a.peak, a.at)
  a.previousU = v
  a.previousAngle = yaw
  a.elapsed = end
  a.time = end + a.errors * penalties
  if (a.next === gates.length) {
    a.status = 'done'
    a.trace.push(plan.distance, v, yaw)
  }
  return a
}

export function paceCar(net, course, ghost, elapsed, out = {}) {
  if (!ghost || elapsed < 0 || elapsed > ghost.elapsed + 0.84 || !ghost.trace) return null
  const tape = ghost.trace
  const final = tape.length / 3 - 1
  const i = min(final - 1, floor(elapsed / tick))
  const base = i * 3
  const f = clamp((elapsed - i * tick) / (i === final - 1 ? max(0.0001, ghost.elapsed - tick * i) : tick))
  const d = mix(tape[base], tape[base + 3], f)
  const u = mix(tape[base + 1], tape[base + 4], f)
  const yaw = mix(tape[base + 2], tape[base + 5], f)
  const section = legIndex(course.plan.legs, d)
  const offset = course.plan.legs[section].id >= 4 ? u - 16 : u
  clubPoint(net, course, d, offset, out, section)
  out.heading += yaw
  out.at = d
  out.offset = offset
  out.speed = (tape[base + 3] - tape[base]) / tick
  out.fade = clamp(1 - (elapsed - ghost.elapsed) / 0.84)
  return out
}
export function markCourse(p) {
  const a = p.trial
  if (!a) return
  const { gates, plan } = a.course
  const leg = plan.legs[a.leg]
  const gate = gates[a.next]
  const next = plan.legs[a.leg + 1]
  const exit = leg.exit && leg.at + leg.length - a.at
  const turn = leg.id >= 4
  const countdown = gate ? gate.at - a.at : 0
  const ready = a.status === 'ready'
  const armed = p.assist?.lane === 3 && p.assist?.request === leg.branch
  // The two ramps of a stack are close. Tell the driver to wait when
  // their marked exit is the far one, then to commit at the right fork.
  const here = gate?.lane === 3 && countdown < 522
  const watch = gate?.lane === 3 && !here
  const approaching = turn && leg.at + leg.length - a.at < 93
  return { gate, ready, countdown, exit, turn, next, armed, here, watch, approaching, leg }
}
