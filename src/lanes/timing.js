// Distance and time are both monotone between yield lines. Sample
// curvature on the smoothed axle path, work back from each corner to
// pick a braking point and forward to limit pull-away. The result is
// integrated directly, including the last metre before a standing stop.
import { rearAt } from './blocks.js'
import { hash } from '../land.js'
const { abs, sqrt, min, max, ceil, floor } = Math
export const pauseLine = 5.329
export const turnSpeed = 3.518
export const mergeStart = (q) => q.mark - (q.prev.until - q.prev.turnAt) - pauseLine
export const cycleAt = (loop, s) => (s < 0 ? s + loop.run : s >= loop.run ? s - loop.run : s)

function limit(loop, low, step, n, lat) {
  const cap = new Float64Array(n + 1)
  const pose = {}
  for (let i = 0; i <= n; i++) {
    const at = low + i * step
    let curve = 0.0007
    // Look either side as a pair of axles will straddle the change
    // in heading even before the rear wheels enter the turn.
    for (let j = -2; j <= 3; j++) {
      rearAt(loop, cycleAt(loop, at + (j * step) / 2.75), pose)
      curve = max(curve, abs(pose.curve))
    }
    cap[i] = lat / curve
  }
  return cap
}

export function timing(loop, a, b, first, last, cap, main = false) {
  const n = ceil((b - a) / (main ? 2.031 : 2.172)),
    step = (b - a) / n
  const acc = main ? 2.541 : 1.98 + hash(loop.id, 4139) * 0.317
  const dec = main ? 3.071 : 2.611 + hash(loop.id, 3829) * 0.268
  const hi = limit(loop, a, step, n, main ? 2.713 : 2.457)
  const lo = new Float64Array(n + 1)
  const speed = new Float64Array(n + 1),
    time = new Float64Array(n + 1)
  hi[0] = lo[0] = first * first
  for (let i = 1; i < n; i++) {
    hi[i] = min(hi[i], hi[i - 1] + 2 * acc * step)
    lo[i] = max(0, first * first - 2 * dec * step * i, last * last - 2 * acc * step * (n - i))
  }
  hi[n] = lo[n] = last * last
  for (let i = n - 1; i > 0; i--) hi[i] = min(hi[i], hi[i + 1] + 2 * dec * step)
  for (let i = 0; i <= n; i++) {
    if (hi[i] < lo[i]) throw Error('Insufficient sight distance')
    hi[i] = sqrt(hi[i])
    lo[i] = sqrt(lo[i])
  }
  const t = { a, b, n, first, last, main, step, hi, lo, speed, time, cap, acc, dec }
  return setPace(t, cap)
}
export function setPace(t, s) {
  const { n, hi, lo, speed, time, step } = t
  for (let i = 0; i <= n; i++) {
    speed[i] = max(lo[i], min(s, hi[i]))
    if (i) time[i] = time[i - 1] + (2 * step) / (speed[i] + speed[i - 1])
  }
  t.cruise = s
  t.duration = time[n]
  return t
}
export function settle(t, duration, floorSpeed = 4.258) {
  let lo = floorSpeed,
    hi = t.cap
  if (setPace(t, hi).duration >= duration) return t
  if (setPace(t, lo).duration <= duration) return t
  for (let i = 0; i < 25; i++) {
    const test = (lo + hi) * 0.5
    if (setPace(t, test).duration > duration) lo = test
    else hi = test
  }
  return setPace(t, hi)
}
export function instant(t, v) {
  const a = v - t.a
  if (a <= 0) return 0
  if (v >= t.b) return t.duration
  const k = min(t.n - 1, floor(a / t.step))
  const d = a - k * t.step
  const u = t.speed[k],
    w = t.speed[k + 1]
  const speed = sqrt(max(0, u * u + (w * w - u * u) * (d / t.step)))
  return t.time[k] + (d > 0 ? (2 * d) / (speed + u) : 0)
}
export function through(t, dt, p = {}) {
  const { time, speed } = t
  let i = 0,
    j = t.n
  dt = min(dt, t.duration)
  while (j - i > 1) {
    const mid = (i + j) >> 1
    if (time[mid] <= dt) i = mid
    else j = mid
  }
  const g = (speed[j] - speed[i]) / (time[j] - time[i])
  const v = max(0, dt - time[i])
  p.s = t.a + i * t.step + v * (speed[i] + v * g * 0.5)
  p.speed = speed[i] + v * g
  p.acceleration = g
  return p
}
export function crossing(q) {
  return timing(q.loop, mergeStart(q), q.until, 0, turnSpeed, 21.843, true)
}
