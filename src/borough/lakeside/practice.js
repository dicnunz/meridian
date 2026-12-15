// A supervised driving turn. Work in metres along the same surveyed
// guideway that carries the regular service. Only after the power,
// gradient, drag, valve and limits have acted do we consult the clock.
import { clamp } from '../axis.js'
import { schedule, tramAt, modulo } from '../line.js'
import { crossings } from '../arterial.js'
import { workService } from '../timing.js'
import { lineTime } from './conductor.js'

const { abs, min, max, sqrt, sin, exp, floor, round } = Math
export const rosterKey = 'meridian.lakeside.tour.1'
const clean = () => ({ best: Array(8).fill(0), count: 0, distance: 0 })
export function depotBook(p) {
  if (p.cabBook) return p.cabBook
  let book = clean()
  try {
    const v = JSON.parse(localStorage.getItem(rosterKey))
    if (v?.best?.length === 8 && v.best.every(Number.isInteger))
      book.best = v.best.map((x) => clamp(x, 0, 100))
    for (let k of ['count', 'distance', 'car']) if (Number.isSafeInteger(v?.[k]) && v[k] > 0) book[k] = v[k]
  } catch {}
  p.cabBook = book
  return book
}
export const qualified = (book) => book.best.filter((k) => k >= 80).length
export function profile(leg, s) {
  const { count, speed, time, ds } = leg
  const x = clamp(s, 0, leg.span)
  const k = min(count - 1, floor(x / ds)),
    v = speed[k],
    u = speed[k + 1]
  const d = x - ds * k
  const cap = sqrt(max(0, v * v + ((u * u - v * v) * d) / ds))
  // Rationalised inverse of s = vt + at²/2. This is also defined
  // in the very first and the very last interval of a journey.
  const t = time[k] + (d > 0 ? (2 * d) / max(v + cap, 1e-8) : 0)
  return { t, cap, brake: (v * v - u * u) / (2 * ds) }
}
let through
export function sections() {
  if (through) return through
  // There are two pre-booked gaps through long-distance traffic.
  // Between the boards the regulator takes the train through the
  // crossing at line speed. Release as soon as the back is clear.
  return (through = crossings().map((c) => {
    const first = c.pass - 9.037
    const e = tramAt(first)
    const begin = e.s - (0.5 * e.velocity ** 2) / 1.525
    return { pass: c.pass, at: tramAt(c.pass).s, first, begin, enter: e.s, exit: tramAt(c.pass + 2.416).s }
  }))
}
function prepare(e) {
  const leg = schedule.legs[e.here.index]
  const position = modulo(e.s - e.here.s)
  const end = leg.span - position
  return {
    leg,
    s: position,
    remaining: end,
    velocity: e.velocity,
    braking: e.braking,
    power: clamp(-e.braking / 1.162),
    valve: clamp(e.braking / 1.53),
    active: true,
    complete: e.dwell || position < 1.75,
    target: e.next,
    from: e.here,
    late: 0,
    brakeWork: 0,
    assist: 0,
    shock: 0,
    bellTime: null,
    limit: e.velocity,
    t: e.t,
    protected: false,
    hold: false,
    approach: false,
    advice: '',
    control: 0,
    command: 0,
  }
}
export function startTurn(p) {
  const q = p.streetcar
  if (!q || q.training?.active || q.sit || q.transfer) return false
  q.ticket = null
  q.request = 0
  q.training = prepare(q.event)
  q.vx = q.vz = q.pace = 0
  depotBook(p)
  return true
}
// A saved photograph or a bookmark may be opened halfway through a
// turn. Save only the controls and accumulated work. The physical rail
// position, limit and destination are derived from the surveyed route.
const fields = ['velocity', 'braking', 'power', 'valve', 'brakeWork', 'assist', 'late', 'shock']
export function turnSnapshot(q) {
  const u = q.training
  if (!u?.active) return
  return { meters: fields.map((k) => u[k]), bell: u.bellTime, whole: u.complete, align: !!u.align }
}
export function recoverTurn(p, record) {
  const q = p.streetcar
  if (
    !q?.view ||
    !Array.isArray(record?.meters) ||
    record.meters.length !== fields.length ||
    !record.meters.every(Number.isFinite)
  )
    return
  if (!startTurn(p)) return
  const u = q.training,
    e = q.event
  fields.forEach((k, i) => {
    u[k] = clamp(record.meters[i], 0, 1e6)
  })
  u.velocity = min(u.velocity, e.velocity)
  u.braking = clamp(record.meters[1], -1.691, 1.971)
  u.power = min(1, u.power)
  u.valve = min(1, u.valve)
  u.complete = record.whole === true
  u.align = record.align === true && u.remaining < 1.05
  u.approach = u.remaining <= callDistance(u.leg)
  if (
    Number.isFinite(record.bell) &&
    record.bell <= callDistance(u.leg) &&
    record.bell >= max(lastSignal, u.remaining - 1e-5)
  )
    u.bellTime = record.bell
  q.event = practice(p, 0, 0)
}
export function endTurn(p) {
  const q = p.streetcar
  if (!q?.training) return
  q.training.active = false
  q.training.command = 0
  q.training.report = null
  if (q.event.dwell) q.training = null
}
export const lastSignal = 14.3
export const callDistance = (leg) => min(leg.span * 0.73, 107)
export const stopLine = (v) => stoppingDistance(v) + max(1.89, v * 0.59)
export function gong(p) {
  const q = p.streetcar,
    u = q?.training
  if (!u?.active) return ''
  if (p.now - (u.lastBell ?? -100) < 0.29) return ''
  u.lastBell = p.now
  p.lineChime = { at: p.now, id: q.id, kind: 'ring' }
  const d = u.remaining
  if (!q.event.dwell && d <= callDistance(u.leg) && d >= lastSignal) {
    if (u.bellTime == null) u.bellTime = d
    return 'Approach sounded · ' + round(d) + ' m'
  }
  return ''
}

function mark(p, u) {
  const book = depotBook(p)
  const stop = u.target.index
  const best = book.best[stop]
  const signal = u.bellTime != null ? 18 : 0
  const onTime = round(23 * clamp(1 - max(0, u.late - 3.7) / 18))
  const steady = round(24 * exp(-0.34 * u.shock))
  const touch = round(35 * clamp(0.031 + (u.brakeWork / max(0.11, u.brakeWork + u.assist)) * 1.09))
  const score = signal + onTime + steady + touch
  const result = {
    score,
    onTime,
    signal,
    touch,
    steady,
    name: u.target.name,
    full: u.complete,
    newBest: u.complete && score > best,
    late: u.late,
    target: stop,
  }
  if (u.active && u.complete) {
    book.distance += round(u.leg.span)
    book.count++
    book.car = 151 + p.streetcar.id
    book.best[stop] = max(best, score)
    try {
      localStorage.setItem(rosterKey, JSON.stringify(book))
    } catch {}
  }
  return result
}
function authority(s) {
  for (let part of sections()) if (s >= part.begin && s < part.exit) return part
  return null
}
export function stoppingDistance(v) {
  return 0.24 * v + (0.5 * v * v) / 1.534
}
export function advice(e, u) {
  if (e.dwell && e.departure > 0.022) return e.door > 0.15 ? 'Boarding' : 'Stand by'
  if (u.protected) return 'Crossing control'
  if (u.hold) return 'Brake hold'
  if (u.align) return 'Ease in'
  if (u.velocity < 0.08) return 'Ready for power'
  if (u.remaining < 2.38) return u.velocity > 1.42 ? 'Brake' : 'Ease in'
  if (u.approach && u.remaining <= stopLine(u.velocity)) return 'Brake'
  if (u.approach && u.bellTime == null && u.remaining >= lastSignal) return 'Sound bell'
  if (u.limiting && u.braking > 0.21) return 'Speed check'
  if (u.velocity >= u.limit - 0.37 && u.velocity > 5.839) return 'Line speed'
  return u.valve > 0.348 ? 'Brake' : u.power > 0.24 ? 'Power' : 'Coast'
}
function drive(u, dt, f, pitch) {
  const { leg, s, velocity: v } = u
  const { cap, t, brake } = profile(leg, s)
  const end = leg.span - s
  const assisted = !u.active
  const actual = leg.begin.s + s
  const section = authority(actual)
  const governed = !!section && actual >= section.enter
  u.protected = !!section
  f = assisted || section ? 1 : clamp(f, -1, 1)
  const command = max(0, f),
    lever = max(0, -f)
  const slope = clamp(9.81 * sin(pitch), -0.657, 0.657)
  const boost = command > u.power ? 0.26 : 0.166
  const drag = 0.06 + 0.00052 * v * v
  u.power += (command - u.power) * (1 - exp(-dt / boost))
  u.valve += (lever - u.valve) * (1 - exp(-dt / 0.168))
  const retard = u.valve * 1.846
  const requested = (1.389 + 0.087 * (1 - v / 14)) * u.power - retard - drag + slope
  let a = clamp(requested, -1.97, 1.659)
  if (f < -0.1) a = min(a, -1.558 * u.valve)
  if (f <= 0 && v < 0.012) a = min(0, a)
  if (assisted || section) a = 1.61
  // A quiet final roll squares both doorways with the painted marks.
  // Let the landing gear take up the last few centimetres with the
  // visitor still holding the brake, instead of cutting to the stop.
  if (end < 1.041 && v < 0.174) u.align = true
  if (u.align) {
    a = clamp((min(0.673, sqrt(1.587 * end)) - v) / 0.081, -1.16, 0.876)
  }
  // The regulator caps speed through tighter curves and on the
  // platform approach. Use the same work integral as the timetable,
  // so a low simulation rate cannot put the car over a stop line.
  const bound = max(0, v + a * dt)
  let ideal = max(0, cap - brake * dt)
  let finalSpeed = min(ideal, bound)
  if (governed) finalSpeed = ideal
  const rest = max(0, end - 0.5 * (v + finalSpeed) * dt)
  const step = end - rest
  const next = profile(leg, s + step)
  let newSpeed = min(next.cap, finalSpeed)
  if (governed) newSpeed = next.cap
  const velocityChange = newSpeed - v
  const intervention = max(0, bound - newSpeed)
  const braking = clamp(-velocityChange / dt, -1.681, 1.971)
  if (v > 0.973 && !section && end < 135) {
    // Accumulate time spent braking hard and the rate of transfer
    // between the two handles. Integrate in seconds, not frames.
    u.shock += dt * (0.714 * max(0, braking - 1.56) + 0.124 * max(0, abs(braking - u.braking) - 0.68) ** 2)
  }
  if (u.active && !section && v > 1.14 && end < 94) {
    const work = max(0, braking - 0.08) * v * dt
    u.brakeWork += work * clamp(retard / max(0.08, braking))
    u.assist += work * (1 - clamp(retard / max(0.08, braking)))
  }
  u.velocity = newSpeed
  u.limiting = intervention > 0.001
  u.braking += (braking - u.braking) * (1 - exp(-dt / 0.169))
  u.s = s + step
  u.remaining = rest
  u.late += dt - (next.t - t)
  u.limit = next.cap
  u.approach = rest < callDistance(leg)
  u.hold = f < -0.1 && u.velocity < 0.076
  u.t = next.t
  if (rest < 1e-10) {
    u.s = leg.span
    u.velocity = 0
    u.t = leg.finish + 1e-7
    return true
  }
  return false
}
export function practice(p, dt, input) {
  const q = p.streetcar
  let u = q.training
  if (!u) return null
  const e = q.event
  const original = e.t
  let left = dt
  let time = original
  const power = abs(u.command) > 0.06 ? u.command : input
  if (e.dwell && e.departure > 0.00001 && left > 0) {
    const dock = min(e.departure, left)
    left -= dock
    time += dock
    u.t = time
    u.braking = 0
    u.power = 0
    u.valve = 0
    if (left <= 0) {
      u.advice = advice(e, u)
      return null
    }
  }
  let finished = false
  // Integrate quickly enough to resolve valve lag at a low frame rate.
  const n = max(1, Math.ceil(left * 125))
  for (let i = 0; left > 0 && i < n; i++) {
    finished = drive(u, left / n, power, q.pose.pitch)
    if (finished) break
  }
  time = u.t
  const advance = time - original
  if (dt) workService(p.now, dt, advance, q.id, sections())
  const now = lineTime(p)
  let current = tramAt(now, q.id)
  if (finished) {
    const result = mark(p, u)
    const w = prepare(current)
    w.report = result
    w.lastBell = u.lastBell
    q.training = u.active ? w : null
    return current
  }
  if (!u.active && abs(current.velocity - u.velocity) < 0.003 && current.velocity > 0.076) {
    q.training = null
    return current
  }
  u.control = power
  current.velocity = u.velocity
  current.braking = u.braking
  current.managed = true
  current.pull = u.power
  current.valve = u.valve
  u.advice = advice(current, u)
  return current
}
