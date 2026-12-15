// Real time and line time separate while somebody learns to brake.
// Keep the other six cars running. Let them make up the interval at
// their next platform, before the step is lowered. Time already spent
// stopped does not have to be made up a second time.
import { phaseTime, fleet, headway, schedule, tramAt, modulo } from '../line.js'

const { abs, floor, min, max } = Math
const margin = new Float64Array(fleet)
const hold = new Float64Array(fleet)
const slots = new Map()
const rates = new Float64Array(fleet)
let scaledAt = -Infinity
let validUntil = -Infinity
let revision = 0
export const timetableRevision = () => revision
export function regularIntervals() {
  validUntil = -Infinity
  margin.fill(0)
  hold.fill(-Infinity)
  slots.clear()
  scaledAt = -Infinity
  revision++
}
const ahead = (now, id) => min(margin[id], max(0, hold[id] - now))
export function runningTime(now, id) {
  return now >= validUntil ? now : now + ahead(now, id)
}
export function serviceEvent(now, id) {
  return tramAt(runningTime(now, id), id)
}
const handoff = (x) => (x < 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
// A road vehicle already committed to a gap must be able to clear
// the far side at the agreed speed even if the driver stops immediately
// beyond the crossing. Keep the actual time of that single pass.
// Once a car has reached the next stop its interval drains away.
// Vehicles still leaving a junction use the full lead it had then.
const roadLead = (now, phase, id) =>
  phase < hold[id] && now >= hold[id] - margin[id] ? margin[id] : ahead(now, id)
function reserve(t, now, pass) {
  const k = floor((now - pass) / headway)
  for (let n = k; n <= k + 1; n++) {
    const dt = now - pass - headway * n + roadLead(now, pass + headway * n, modulo(n, fleet))
    if (dt < 0 || dt > 19) continue
    const past = slots.get(pass)
    if (!past || past.n !== n) slots.set(pass, { n, when: t - dt })
  }
}
export function followInterval(t, now, elapsed, advance, leader, parts) {
  const delta = elapsed - advance
  scaledAt = -Infinity
  if (abs(delta) < 0.00000001) return
  scaledAt = t + elapsed
  rates.fill(advance / elapsed)
  revision++
  for (const part of parts) reserve(t, now, part.pass)
  for (let id = 0; id < fleet; id++) {
    if (id === leader) continue
    const credit = ahead(now, id)
    const phase = phaseTime(now + credit, id)
    const leg = schedule.legs.find((l) => phase < l.finish) ?? schedule.legs.at(-1)
    if (phase <= leg.leave) {
      // Keep boarding on the platform clock. This also prevents a
      // second car from claiming the same set of waiting travellers.
      margin[id] = min(credit, max(0, hold[id] - now - advance))
      continue
    }
    // A prolonged stop need not send a following car into its leader.
    // Ease the whole platoon down over eighteen seconds, except
    // through the two junctions shared with regional traffic.
    let run = 1 - handoff((credit - 3.3) / 14.4)
    for (const part of parts) {
      const x = phase - part.pass
      if (x > -14.27 && x < 6.23)
        run = max(run, min(handoff((x + 14.27) / 5.151), handoff((6.23 - x) / 3.46)))
    }
    hold[id] = now + credit + leg.finish - phase
    margin[id] = max(0, min(credit + run * delta, hold[id] - now - advance))
    rates[id] = (advance + margin[id] - credit) / elapsed
    if (margin[id] > 0) validUntil = max(validUntil, hold[id])
  }
}
// Compare the preceding and following runs at a crossing. The shift
// can be the time from a stop line, or the travel time of a free car.
export function relativePass(now, pass, shift = 0, roadTime, rate) {
  if (rate) rate.delta = 0
  const s = now - pass + shift
  if (
    now >= validUntil &&
    (roadTime == null || (now >= validUntil + 19 && !slots.size && roadTime > scaledAt))
  )
    return s - headway * floor(s / headway + 0.5)
  const n = floor(s / headway),
    d = s - headway * n,
    id = modulo(n, fleet)
  let a = d + ahead(now, id)
  let b = d - headway + ahead(now, (id + 1) % fleet)
  if (roadTime != null) {
    const past = slots.get(pass)
    const k = (id + 1) % fleet
    if (pass + n * headway < hold[id]) a = d + margin[id]
    if (pass + (n + 1) * headway < hold[k]) b = d - headway + margin[k]
    if (past?.n === n) a = roadTime - past.when + shift
    if (past?.n === n + 1) b = roadTime - past.when + shift
    if (rate && abs(roadTime - scaledAt) < 0.0000001) {
      const which = a < -b ? n : n + 1
      if (which !== past?.n) rate.delta = rates[modulo(which, fleet)] - 1
    }
  }
  return a < -b ? a : b
}
