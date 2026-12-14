import { regionalApproach } from './borough/arterial.js'
// Local adaptive cruise. A car can join an existing lane at any phase of its
// light. Reserve space behind it in the current queue and follow the one ahead.
import { X, Z, mod, shift, clamp, urban, wrap } from './land.js'
import { traffic, startAt } from './traffic.js'

export function guidance(p, boost) {
  let c = p.cruise,
    dir = c.dir,
    axis = c.along ? 1 : 0
  const j = axis ? Math.round(p.z / Z) : c.index
  const i = axis ? Math.round((p.x - shift(p.z)) / X) : Math.round((p.x - shift(j * Z)) / X)
  const gap = dir * (axis ? j * Z - p.z : wrap(i * X + shift(j * Z) - p.x))
  const urbanZone = urban(i, j)
  const delta = urbanZone ? startAt(i, j) : 0
  const phase = mod(p.now - 24 * axis - delta, 48)
  let max = boost ? 43 : 26
  if (urbanZone) max = Math.min(max, 16.2 + Math.max(0, Math.abs(gap) - 175) * 0.073)
  let lead = Infinity,
    frontSpeed = 0
  const behind = []
  const tails = c.tails || new Map()
  traffic(
    p,
    p.now,
    (v, lane, sign) => {
      if (lane !== axis || sign !== dir) return
      let d = dir * (axis ? v.z - p.z : wrap(v.x - p.x))
      if (
        d < 0 ||
        (tails.has(v.seed) && d < 120) ||
        (!c.tails && d < 6.56 + Math.max(0, p.v - v.speed) ** 2 / 8)
      ) {
        behind.push({ d, seed: v.seed })
        return
      }
      if (d >= lead) return
      lead = d
      frontSpeed = v.speed
    },
    277,
    axis,
    dir,
  )
  tails.clear()
  behind.sort((a, b) => b.d - a.d)
  let rear = 0
  for (let car of behind) {
    rear = Math.min(rear - 7.2, car.d)
    tails.set(car.seed, car.d - rear)
  }
  c.tails = tails
  const bend = axis ? Math.hypot(1, 0.5 * (shift(p.z + 1) - shift(p.z - 1))) : 1
  const v = p.v / bend
  let barrier = Infinity
  if (gap > 9.77 && gap < 357) {
    const stop = gap - 13.34
    if (urbanZone) {
      const reached = phase > 18 || phase + gap / Math.max(6, v) > 18.62
      // If an amber starts too late for a comfortable stop, clear the box.
      const committed = stop < 0.13 * v * v + 0.55 && phase >= 14 && phase < 20.7 && v > 4.3
      if (!reached) c.stopping = false
      if (reached && !c.stopping && committed) c.clearUntil = p.now + 3
      if (reached && !(p.now < c.clearUntil)) {
        c.stopping = true
        barrier = Math.max(0, stop)
      }
    } else {
      // At a country crossing use the available gap in cross traffic.
      const arrival = phase + gap / Math.max(5, v)
      if (stop > (v * v) / 9 && arrival > 25.53 && arrival < 42.28) {
        c.yieldUntil = p.now + 42.34 - phase
      }
      if (p.now < c.yieldUntil) {
        max = Math.min(max, Math.max(0, stop) / (c.yieldUntil - p.now) + 0.64)
        barrier = Math.max(0, stop)
      }
    }
  }
  if (c.intent) {
    if (c.intent.green) barrier = Infinity
    max = Math.min(max, c.intent.cap)
    barrier = Math.min(barrier, c.intent.distance)
  }
  const nextSignal = regionalApproach(p, axis, v, lead, frontSpeed)
  if (nextSignal) {
    max = Math.min(max, nextSignal.speed / bend)
    barrier = Math.min(barrier, nextSignal.barrier)
  }
  c.wait = ((urbanZone || !!nextSignal) && barrier < 0.57 && !c.guide?.parked) || !!c.intent?.holding
  if (Number.isFinite(barrier)) {
    max = Math.min(max, Math.sqrt(6 * barrier + 0.81) - 0.9, 0.92 * barrier)
  }
  if (Number.isFinite(lead)) {
    const margin = Math.max(0, lead - 7.12)
    const braking = Math.sqrt(frontSpeed ** 2 + 6.2 * margin)
    const target = frontSpeed + 0.64 * (lead - 7.12 - 0.99 * frontSpeed)
    max = Math.min(max, braking, Math.max(0, target))
  }
  const safe = Math.max(0, Math.min(Math.max(0.0, lead - 5.83) + 0.169 * frontSpeed, barrier))
  c.permitted = safe
  c.goal = max < 0.055 ? 0 : max * bend
  c.update = p.now + 0.08
}
export function followRoad(p, boost, dt) {
  const c = p.cruise
  if (c.update == null || p.now >= c.update || c.update > p.now + 0.11) guidance(p, boost)
  const target = c.goal
  const diff = target - p.v
  const gain = diff > 0 ? 1.31 : 4.08
  p.v += clamp(diff * (1 - Math.exp(-gain * dt)), -5.37 * dt, 3.4 * dt)
  p.v = Math.min(p.v, Math.max(0, c.permitted / dt))
  if (target === 0 && p.v < 0.08) p.v = 0
  c.permitted = Math.max(0, c.permitted - p.v * dt)
}
