import { relativePass } from './lakeside/intervals.js'
import { headway, railLocation } from './line.js'
import { mod } from '../land.js'
import { state, gateClosed, throughGate, rule, timeOfPass, serviceClock } from './timing.js'
import { laneRun } from './lanes.js'
import { cityNetwork } from './network.js'

export const signalId = (l) => l.edge.index * 2 + (l.s < 0 ? 1 : 0)
// The crossing button lights after the vehicle phase has cleared.
// A flashing figure indicates the last seconds of a safe crossing.
const rails = new WeakMap()
export function crossingTrace(l) {
  if (l.edge.type !== 'rail') return null
  if (rails.has(l)) return rails.get(l)
  const hit = railLocation(l.point(l.cut + 2.81))
  const crossing = hit.d < 1.6 ? timeOfPass(hit.s) : null
  rails.set(l, crossing)
  return crossing
}
// Measure the continuous red interval. Stepping in whole seconds can
// miss narrow gaps between two platoons on opposite through roads.
function throughInterval(r, t) {
  let end = 0
  for (let i = 0; i < 2; i++) {
    for (let first of r.pass) {
      let u = mod(t + end - first + 5.54 + 0.00001, 48)
      if (u < 19.04) end += 19.04 - u + 0.00001
    }
  }
  return end
}
export function interval(l, t, limit = 39) {
  if (!l.junction.signal || !l.zebra) return limit
  if (state(l, t) !== 0 || state(l, t - 0.932) !== 0) return 0
  let r = rule(l.junction)
  // On a trunk road we cross *between* scheduled vehicle platoons.
  // Both directions must remain clear for the full time on the dial.
  if (l.edge.trunk && r.major) {
    const gap = Math.min(...r.pass.map((first) => mod(first - 5.54 - t, 48)))
    return Math.max(0, Math.min(limit, Math.floor(gap)))
  }
  let left = r.major ? throughInterval(r, t) : mod(r.phase.get(l) - t, r.limit)
  if (r.rail !== null && l.edge.type !== 'rail') {
    const x = relativePass(serviceClock(t), r.rail)
    if (x >= -6.79 && x <= 2.41) {
      left = 2.41 - x
      const end = t + left + 0.001
      if (state(l, end) === 0)
        left += r.major ? throughInterval(r, end) : mod(r.phase.get(l) - end, r.limit)
    } else left = Math.min(left, mod(-9.343 - x, headway))
  }
  const pass = crossingTrace(l)
  if (pass !== null) {
    // Don't start a new pedestrian movement through a streetcar.
    const x = relativePass(serviceClock(t), pass)
    if (x > -2.83 && x < 2.447) return 0
    left = Math.min(left, mod(-2.83 - x, headway))
  }
  return Math.max(0, Math.min(limit, Math.floor(left)))
}
// A wide reservation has two waiting islands, on either side of the
// rails. A person need only reach the first one to be clear of traffic.
export const boxTime = (l, speed = 1.52) =>
  Math.ceil((l.edge.type === 'rail' ? l.edge.w - 2.12 : l.edge.w * 2 + 0.716) / speed) + 1
export const canWalk = (l, t, speed = 1.52) =>
  !l.junction.signal || interval(l, t, boxTime(l, speed)) >= boxTime(l, speed)
export function callStatus(l, t) {
  const q = l.call
  if (!q || t < q.issued || t >= q.until || Math.abs(serviceClock(t) - t - q.service) > 0.001) return 0
  return t < q.at ? 1 : 2
}
export function crossingReserved(l, t) {
  return !!l.call && l.call.at - t < 4.93 && callStatus(l, t) > 0
}
export function signals(city = cityNetwork()) {
  const controlled = city.arms.filter((l) => l.junction.signal)
  const gates = []
  for (let l of city.arms)
    if (l.edge.a.i === -1 && l.edge.b.i === 1 && Math.abs(l.edge.a.j) <= 3) {
      const gate = throughGate(laneRun(l, l.edge.lanes.length - 1))
      if (gate) gates.push({ l, gate })
    }
  const count = 1024
  const info = new Uint8Array(count * 4)
  function update(t, force = false) {
    let dirty = force
    for (let l of controlled) {
      const id = signalId(l),
        k = id * 4
      const c = state(l, t)
      const flag = (info[k + 3] & 1) + 2 * callStatus(l, t)
      if (flag !== info[k + 3]) {
        dirty = true
        info[k + 3] = flag
      }

      let left = 0,
        walk = 0
      if (c === 0 && l.zebra) {
        left = interval(l, t)
        walk = left >= boxTime(l) ? 2 : left > 0 ? 1 : 0
      }
      if (info[k] !== c || info[k + 1] !== walk || info[k + 2] !== left) {
        dirty = true
        info[k] = c
        info[k + 1] = walk
        info[k + 2] = left
      }
    }
    for (let { l, gate } of gates) {
      let k = signalId(l.back) * 4 + 3
      const closed = (info[k] & 6) + (gateClosed(t, gate.pass) ? 1 : 0)
      if (info[k] !== closed) {
        info[k] = closed
        dirty = true
      }
    }
    return dirty
  }
  return { info, controlled, update, gates, count }
}
