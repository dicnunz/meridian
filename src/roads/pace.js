// Travel between reserved windows. Sample a curvature and gradient
// envelope, apply braking backwards, then acceleration forwards. Solve
// for the cruising speed that gives the required time between windows.
// The distance integral between samples is analytic at any frame rate.
import { angular } from './chain.js'
import { chainage } from './movements.js'
import { period, thrust, retard, clockMark } from './pulse.js'
import { path } from './signals.js'
import { railWindow } from '../borough/arterial.js'

const { floor, ceil, min, max, abs, sqrt } = Math
const live = new Map()
function limits(l, d, n) {
  const e = l.edge,
    step = d / n
  const v = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) {
    let at = l.depart.at + step * i
    const u = chainage(l, at + l.offset)
    const k = abs(angular(e, u))
    let slope = 0
    if (e.climb) slope = abs(e.climb[floor(u / e.f.h - e.left)])
    const grade = max(0.66, 1 - max(0, slope - 0.067) * 2.38)
    v[i] = min(23.46 * grade, sqrt(3.038 / max(0.00005, k)))
  }
  return v
}
function velocity(l, k, cap) {
  const d = l.arrive.at - l.depart.at,
    n = cap.length - 1,
    step = d / n
  const goal = l.arrive.times[k] + period * l.waves - l.depart.times[k]
  const first = l.depart.rates[k],
    last = l.arrive.rates[k]
  const hi = new Float64Array(n + 1),
    lo = new Float64Array(n + 1)
  const speed = new Float64Array(n + 1),
    time = new Float64Array(n + 1)
  const a = 2 * thrust * step,
    b = 2 * retard * step
  hi[0] = lo[0] = first
  for (let i = 1; i < n; i++) {
    hi[i] = min(cap[i], sqrt(hi[i - 1] * hi[i - 1] + a))
    lo[i] = sqrt(max(0, first * first - b * i, last * last - a * (n - i)))
  }
  hi[n] = lo[n] = last
  for (let i = n - 1; i > 0; i--) hi[i] = min(hi[i], sqrt(hi[i + 1] * hi[i + 1] + b))
  function span(top) {
    let t = 0,
      prev = first
    for (let i = 1; i <= n; i++) {
      const v = max(lo[i], min(top, hi[i]))
      t += (2 * step) / (prev + v)
      prev = v
    }
    return t
  }
  let minSpeed = 1.38,
    maxSpeed = 24
  const deficit = span(maxSpeed) - goal
  for (let j = 0; j < 20; j++) {
    const test = (maxSpeed + minSpeed) * 0.5
    if (span(test) > goal) minSpeed = test
    else maxSpeed = test
  }
  const cruise = (maxSpeed + minSpeed) * 0.5
  speed[0] = first
  for (let i = 1; i <= n; i++) {
    speed[i] = max(lo[i], min(cruise, hi[i]))
    time[i] = time[i - 1] + (2 * step) / (speed[i - 1] + speed[i])
  }
  const adjust = time[n] / goal
  return { n, step, speed, time, cruise, adjust, deficit }
}
export function profiles(l) {
  if (l.locked) return null
  let data = live.get(l)
  if (data) return data
  const d = l.arrive.at - l.depart.at
  const n = ceil(d / (l.edge.f.fine ? 3.39 : 12.971))
  const cap = limits(l, d, n)
  data = [0, 1, 2, 3].map((k) => velocity(l, k, cap))
  if (live.size >= 128) live.delete(live.keys().next().value)
  live.set(l, data)
  return data
}
function transfer(l, k, t, p) {
  const { time, speed, n, step, adjust } = profiles(l)[k]
  const elapsed = (t - l.depart.times[k]) * adjust
  let lower = 0,
    upper = n
  while (lower + 1 < upper) {
    const mid = (lower + upper) >> 1
    if (time[mid] <= elapsed) lower = mid
    else upper = mid
  }
  const dt = elapsed - time[lower]
  const accel = (speed[upper] - speed[lower]) / (time[upper] - time[lower])
  p.at = l.depart.at + step * lower + dt * (speed[lower] + 0.5 * dt * accel)
  p.speed = (speed[lower] + dt * accel) * adjust
  p.brake = accel < -0.426
  return p
}
function timed(l, c, depart, k, t, now, p) {
  const axis = c.axis
  const dir = l.dir
  const tick = t - c.origin[k]
  let distance = path(axis, k, dir, c.signal, c.sector, tick)
  let speed = c.speed
  let shade = false
  if (c.signal) {
    speed =
      (path(axis, k, dir, true, c.sector, tick + 0.003) -
        path(axis, k, dir, true, c.sector, tick - 0.003)) /
      0.006
    const lag = c.sector - 3.83 * k - 3.31 - (dir > 0 ? 1.31 : 0)
    const arrive = lag + [-10.45, -6.18, -2.24, 0.93][k]
    const leave = lag + 0.58 + k * 2.32 + (dir > 0 ? 0.94 : 0)
    shade = tick > arrive - 6 && tick < leave - 0.13
  }
  const e = l.edge
  const increasing = dir > 0
  let u = (depart === increasing ? e.lo : e.hi) + dir * distance
  if (axis === 1 && c.node.i === -13 && (c.node.j === 5 || c.node.j === 6)) {
    const a = railWindow(u, dir, now)
    if (a) {
      u += dir * a.distance
      speed = a.speed
      shade = a.braking
    }
  }
  clockMark(l, u, p)
  p.brake = shade
  p.speed *= speed
  return p
}
// t is the clock relative to this lane's service wave. now is the
// actual simulation time, including the independent light rail clock.
export function departure(l, k, t, now, p = {}) {
  const end = period * l.waves
  const begin = l.locked ? t < l.from.origin[k] + 72 : t < l.depart.times[k]
  if (!begin && !l.locked && t < end + l.arrive.times[k]) return transfer(l, k, t, p)
  const c = begin ? l.from : l.to
  const local = begin ? t : t - end
  if (c.managed) return timed(l, c, begin, k, local, now, p)
  p.at = (begin ? 0 : l.length) + (local - c.time[k]) * c.speed
  p.speed = c.speed
  p.brake = false
  return p
}
