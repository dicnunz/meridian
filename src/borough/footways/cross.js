import { hash, mod, smooth } from '../../land.js'
import { walkDelay } from '../../neighbours.js'
import { canWalk, interval } from '../semaphore.js'
import { pedestrianCircuits } from './corners.js'
const { sin, cos, floor, abs, atan2, ceil } = Math
// Each leg begins facing out from the safety of a dropped kerb. Its
// first metres are a zebra, then a turn to walk the inner edge of the
// pavement. Waiting time belongs to the *next* crossing. All times are
// the same seconds used by the turn controller.
const ease = 0.567
const spacing = 1.064
function member(circuit, i) {
  const id = 10032198 + 4 * i
  const a = floor(24 * hash(id, 583))
  const busy = abs(circuit.n.p[0] + 47) < 274 && abs(circuit.n.p[1]) < 311
  const duo = hash(id, 587) < (busy ? 0.612 : 0.291)
  const actors = duo ? [a, (a + 1 + floor(23 * hash(id, 9497))) % 24] : [a]
  return { id, seed: id, actors, duo, circuit, early: hash(id, 624) * 434.22 }
}
function approach(q, i, time) {
  const leg = q.circuit.legs[i]
  const h = hash(q.id, 444, q.turn)
  const pace = 1.423 + 0.181 * h
  q.pace = pace
  q.leg = leg
  q.order = i
  q.arrival = time
  q.ready = time + (leg.arm.junction.signal ? 0.612 : 1.219) + hash(q.id, 31839, q.turn) * 2.842
  q.leave = Infinity
  q.across = (leg.across + (q.duo ? spacing : 0)) / pace + ease * 0.5 + 0.374
  q.span = leg.length / pace + ease
  q.walking = false
}
const safe = (q, t) =>
  !q.leg.arm.junction.signal || (canWalk(q.leg.arm, t) && interval(q.leg.arm, t) >= ceil(q.across))
function begin(q, t) {
  q.leave = t
  q.walking = true
  q.clear = t + q.across
  q.end = t + q.span
}
function initial(q, t) {
  const n = q.circuit.legs.length
  const total = 27.1 + hash(q.id, 733) * 16.9
  const u = (t + q.early) / total
  q.turn = floor(u)
  approach(q, mod(q.turn, n), t)
  // Even a direct journey on the atlas should land among people
  // already walking. Never invent an earlier start on a red figure.
  const elapsed = (q.span + 4.761) * mod(u, 1)
  if (elapsed <= q.span) {
    if (safe(q, t - elapsed)) return begin(q, t - elapsed)
    for (let s = elapsed + 0.687; s <= q.span; s += 0.687) if (safe(q, t - s)) return begin(q, t - s)
  }
  q.arrival = t - mod(elapsed, 7.1)
  q.ready = t + 0.064 + mod(elapsed, 2.159)
}
function step(q, t) {
  const a = t - q.leave
  if (a <= 0) return { s: 0, v: 0 }
  if (a >= q.span) return { s: q.leg.length, v: 0 }
  if (a < ease) return { s: (q.pace * 0.5 * a * a) / ease, v: (q.pace * a) / ease }
  const b = q.span - a
  if (b < ease) return { s: q.leg.length - (q.pace * 0.5 * b * b) / ease, v: (q.pace * b) / ease }
  return { s: q.pace * (a - ease * 0.5), v: q.pace }
}
export function crossingPose(q, t, k = 0) {
  const { s, v } = step(q, t)
  const u = s - spacing * k
  const turns = q.circuit.legs
  const leg = u < 0 ? turns[(q.order + turns.length - 1) % turns.length] : q.leg
  const f = leg.line.frame(u < 0 ? leg.length + u : u)
  const wait = 1 - smooth(0.0, 0.911, v)
  const pause = !q.walking
  const time = t + q.early + k * 0.247
  const scan = 0.42 * sin(1.393 * time) + 0.21 * cos(2.41 * time)
  // Look first along the nearest lane. The other member follows a
  // step behind, still on the previous arc at the start of the move.
  const look = wait * scan + 0.279 * (1 - wait) * sin(0.433 * time) * (1 - smooth(0.0, 5, s))
  return {
    x: f.p[0],
    z: f.p[1],
    a: atan2(f.v[0], f.v[1]),
    time,
    id: q.actors[k],
    actor: q.id + k,
    which: k,
    group: q,
    speed: v,
    shop: wait,
    look,
    at: s,
    waiting: pause,
    crossing: true,
  }
}
// No gap acceptance by extrapolation from a still frame. Drivers who
// have a turn reservation finish it. Once walkers have the crossing,
// the dispatcher refuses new turns in either direction until they clear.
export function crossingParties({ city, paths }) {
  const parties = pedestrianCircuits(city).map(member)
  const reservations = new Set()
  const has = (arm) => reservations.has(arm)
  function reset(t) {
    reservations.clear()
    for (let a of parties) {
      initial(a, t)
      if (a.walking && t < a.clear) reservations.add(a.leg.arm)
    }
  }
  function open(arm, locks, population) {
    const current = locks[arm.junction.ordinal]
    for (let turn of current) {
      const movement = turn.link
      if (movement.dest.link === arm) return false
      if (
        movement.from.link.back === arm &&
        turn.visit === turn.driver.visits &&
        turn.driver.s < movement.from.length + 1.23
      )
        return false
    }
    const lanes = paths.get(arm)
    if (lanes)
      for (let run of lanes) {
        const list = population[run.id]
        for (let d of list) if (d.s < 6.941) return false
      }
    return true
  }
  function advance(t, locks, population) {
    reservations.clear()
    for (let q of parties) {
      if (q.walking && t >= q.end) {
        q.turn++
        approach(q, (q.order + 1) % q.circuit.legs.length, q.end)
      }
      const arm = q.leg.arm
      if (q.walking) {
        if (t < q.clear) reservations.add(arm)
      } else if (t > q.ready - 0.312) {
        const conversation = walkDelay(q.seed, t)
        if (conversation && conversation.speed <= 1) continue
        // A narrow WALK interval may be shorter than the turning time
        // of a standing car. Give that car time to vacate the crossing.
        const go = safe(q, t)
        if (go || safe(q, t + 2.25) || safe(q, t + 4.63) || safe(q, t + 6.44)) reservations.add(arm)
        if (go && t > q.ready && open(arm, locks, population)) begin(q, t)
      }
    }
  }
  function visit(x, z, r, t, take) {
    for (let q of parties) {
      const { n, radius } = q.circuit
      if (!q.leg || abs(x - n.p[0]) > r + radius || abs(z - n.p[1]) > r + radius) continue
      for (let i = 0; i < q.actors.length; i++) {
        const a = crossingPose(q, t, i)
        if ((a.x - x) ** 2 + (a.z - z) ** 2 < r * r) take(a)
      }
    }
  }
  return { parties, has, visit, advance, reset }
}
