// Everyday foot traffic on the branch streets. Actors own a stable
// place in a block's two streams even when a town streams out. Query
// just the span of each block that can contain the current pavement.
import { neighbours } from '../ribbon/outing.js'
import { survey } from '../ribbon/survey.js'
import { stride } from '../ribbon/parcel.js'
import { hash, smooth } from '../land.js'
import { wrapDelta } from '../roads/frame.js'
import { outlines, prepareFootway, walkPoint, localLanes, footWidth, walkLeg } from './pavements.js'
const { min, max, abs, sin, cos, atan2, hypot, floor, ceil, round } = Math
const mod = (a, b) => a - floor(a / b) * b
const things = [
  null,
  'satchel',
  null,
  null,
  'device',
  'provisions',
  'drink',
  null,
  'satchel',
  null,
  null,
  'provisions',
  null,
  'drink',
  null,
]
const volumes = new WeakMap()
function activity(d) {
  let homes = volumes.get(d.lanes)
  if (homes) return homes
  homes = new Float32Array(d.lanes.edges.length)
  const a = d.data
  for (let id = d.count * stride; id < a.length; id += stride) {
    const kind = a[id + 1] >> 5,
      e = a[id] + ((a[id + 1] & 31) << 8)
    homes[e] += kind === 3 ? 5 : kind === 4 ? 0.42 : kind === 2 ? 2.34 : kind === 1 ? 1.48 : 1
  }
  volumes.set(d.lanes, homes)
  return homes
}
const schedules = new WeakMap()
export function streams(d, loop) {
  if (schedules.has(loop)) return schedules.get(loop)
  const homes = activity(d)
  prepareFootway(d, loop)
  let people = 0
  for (const q of loop.legs) people += (homes[q.e.id] * abs(q.end - q.start)) / q.e.length
  const urban = smooth(0.019, 0.158, people / loop.length)
  const base = 294000000 + 4096 * loop.id
  const space = (64.36 - urban * 39.154) * (1.221 - 0.491 * hash(base, 87))
  const visit = round(loop.run / space)
  const outbound = round(visit * (0.361 + 0.29 * hash(base, 722)))
  const list = []
  for (const sign of [-1, 1]) {
    const n = sign > 0 ? outbound : visit - outbound
    if (!n) continue
    if (n >= 2048) throw Error('Neighbourhood too crowded')
    const seed = base + (sign < 0 ? 2048 : 0)
    const spacing = loop.run / n
    const rate = 1.054 + 0.35 * hash(seed, 275) + 0.074 * urban
    // A rest and a conversation can coincide. Keep the following
    // person's full stride free even in that case.
    const drift = min(0.364 * spacing, max(1, (spacing - 23.61) * 0.5))
    const wave = hash(seed, 388) * loop.run
    list.push({ seed, spacing, rate, drift, wave, sign, n, urban, group: new Array(n) })
  }
  schedules.set(loop, list)
  return list
}
export function visitor(stream, index) {
  const o = stream.group[index]
  if (o) return o
  const actor = stream.seed + index
  const r = (k) => hash(actor, k, 275312)
  const prop = things[floor(r(1) * things.length)]
  const rest = prop === 'drink' || prop === 'device' || r(2) < 0.33 ? 1.974 + r(3) * 3.024 : 0
  const role = (floor(24 * hash(stream.seed, 734)) + index * 13) % 24
  return (stream.group[index] = {
    actor,
    role,
    prop,
    rest,
    range: r(5),
    early: 39 * r(4),
    a: 6.283 * r(6),
    b: 6.283 * r(7),
    period: 84 + r(8) * 154,
    phase: r(9) * 241,
    place: stream.wave + stream.spacing * index + (r(10) * 2 - 1) * stream.drift,
    side: 0.35 + 0.057 * r(11),
    influence: 0.47 + r(12) * 0.31,
  })
}
// Ease into a brief pause and recover its small distance debt through
// the rest of the block. The decision is made at the centre of that
// pause so it can never start or end in the road.
function respite(loop, stream, actor, t, b) {
  const x = mod(t + actor.phase, actor.period)
  const ramp = 0.883
  const duration = actor.rest + ramp
  const stop = (t - x + 0.5 * ramp) * stream.rate
  const at = mod(actor.place + stream.sign * stop, loop.run)
  const q = walkLeg(loop, at)
  if (at < q.mark + 5.747 || at > q.turnAt - 5.747) return
  const restore = actor.period - (duration + ramp)
  if (x < ramp) {
    b.ease = x / ramp
    b.lag = x * 0.5 * b.ease
  } else if (x < duration) {
    b.ease = 1
    b.lag = x - 0.5 * ramp
  } else if (x < duration + ramp) {
    b.ease = 1 - (x - duration) / ramp
    b.lag = duration - 0.5 * ramp * b.ease * b.ease
  } else {
    const u = (x - duration - ramp) / restore
    b.ease = (-duration * 6 * u * (1 - u)) / restore
    b.lag = duration * (1 - u * u * (3 - 2 * u))
  }
}
function clockAt(loop, stream, actor, t, out) {
  out.ease = 0
  out.lag = 0
  if (actor.rest) respite(loop, stream, actor, t, out)
  const v = t - out.lag
  const a = v * 0.205 + actor.a,
    b = v * 0.111 + actor.b
  out.rate = stream.rate + 0.717 * 0.205 * cos(a) - 0.76 * 0.111 * sin(b)
  return v * stream.rate + 0.717 * sin(a) + 0.76 * cos(b)
}
// Find an arrival without stepping the simulation. The phase of an
// ordinary walker is monotone, including a short spell looking into
// a window. The stop decision excludes the whole turning area.
function arrival(loop, s, a, mark) {
  const ideal = ((mark - a.place) * s.sign) / s.rate
  let lo = ideal - 1.6,
    hi = ideal + 8.33
  const temp = {}
  for (let j = 0; j < 13; j++) {
    const m = 0.5 * (lo + hi)
    if (clockAt(loop, s, a, m, temp) < ideal * s.rate) lo = m
    else hi = m
  }
  return 0.5 * (hi + lo)
}
// Services on the through pavement already have right of way.
// Intersect their arrival intervals with both ends of the bend.
// This check is needed at most once per person per crossing.
function reserve(loop, s, a, path, q, lap, plan) {
  const enter = s.sign > 0 ? q.turnAt : q.until
  const exit = s.sign > 0 ? q.until : q.turnAt
  const T = arrival(loop, s, a, enter + lap * loop.run)
  const U = arrival(loop, s, a, exit + lap * loop.run)
  const arm = q.junction
  const ordered = []
  for (const end of [1, -1]) {
    const t = end > 0 ? T : U
    const call = arm.t + end * arm.side * s.sign * (footWidth + s.sign * a.side)
    const both = call - path.from
    for (const other of path.group) {
      const begin = t * path.pace + other.start
      for (const phase of [both, path.half + path.span - both]) {
        const dist = phase - begin - path.circuit * round((phase - begin) / path.circuit)
        if (dist < -5.177 || dist > 22) continue
        let u = dist / path.pace
        for (let j = 0; j < 4; j++) {
          u =
            (dist - 0.554 * sin((t + u) * 0.255 + other.a) - 0.571 * cos((t + u) * 0.119 + other.b)) /
            path.pace
        }
        ordered.push(u)
      }
    }
  }
  ordered.sort((a, b) => a - b)
  let lag = 0
  for (const time of ordered) {
    if (time - lag > 1.851) break
    if (time - lag > -1.912) lag = time + 1.948
  }
  plan.q = q
  plan.lap = lap
  plan.lag = lag
  plan.begin = T - 2.687
  plan.release = U + lag + 2.122
}
function negotiate(loop, s, a, t, out) {
  out.waitFactor = 1
  out.yielding = 0
  if (!loop.yields) return t
  const mean = a.place + s.sign * t * s.rate
  for (const q of loop.yields) {
    const first = s.sign > 0 ? q.turnAt : q.until
    const df = (mean - first) * s.sign
    const k = floor((df + 12.394) / loop.run)
    if (df - k * loop.run > 98.371) continue
    const lap = k * s.sign
    const path = neighbours(survey(), q.through)
    if (!path) continue
    const plan = (a.turnPlan ??= {})
    if (plan.q !== q || plan.lap !== lap) reserve(loop, s, a, path, q, lap, plan)
    const { lag, begin, release } = plan
    if (!lag || t <= begin) continue
    let x = t - begin,
      r = min(lag, 0.89),
      loss = 0
    if (x < r) {
      out.yielding = x / r
      loss = (0.5 * x * x) / r
    } else if (x < lag) {
      out.yielding = 1
      loss = x - 0.5 * r
    } else if (x < lag + r) {
      out.yielding = (lag + r - x) / r
      loss = lag - 0.5 * r * out.yielding * out.yielding
    } else if (t < release) {
      loss = lag
    } else {
      const restore = 21.734
      const f = (t - release) / restore
      if (f >= 1) continue
      loss = lag * (1 - f * f * (3 - 2 * f))
      out.yielding = (-6 * lag * f * (1 - f)) / restore
    }
    out.waitFactor = 1 - out.yielding
    return t - loss
  }
  return t
}
export function residentAt(loop, stream, actor, time, out = {}) {
  const t = negotiate(loop, stream, actor, time, out)
  const stride = clockAt(loop, stream, actor, t, out)
  const rate = out.rate,
    v = t - out.lag
  const at = mod(actor.place + stream.sign * stride, loop.run)
  walkPoint(loop, at, out)
  const swing = 0.704 * v + actor.b
  const turn = out.curve
  const radius = actor.side + 0.036 * sin(swing)
  const offset = stream.sign * radius
  const progress = 1 - turn * offset
  const dx = out.fx * stream.sign * progress,
    dz = out.fz * stream.sign * progress
  const slide = stream.sign * 0.036 * 0.704 * cos(swing)
  const u = dx * rate - out.fz * slide,
    w = dz * rate + out.fx * slide
  out.speed = out.waitFactor * (1 - out.ease) * hypot(u, w)
  out.angle = atan2(u, w)
  out.x -= offset * out.fz
  out.z += offset * out.fx
  out.at = at
  out.wait = smooth(0.02, 0.94, max(out.ease, out.yielding))
  out.look = out.wait * actor.influence * stream.sign
  // Only begin a conversation on a stretch long enough to finish
  // it and regain the pace before reaching the next turning area.
  out.hold =
    out.turn === null &&
    (stream.sign > 0 ? out.leg.turnAt - at : at - out.leg.mark) > 53.7 &&
    min(at - out.leg.mark, out.leg.turnAt - at) > 2.23
  return out
}
export function sideWalk(p, range, t, day, delay, pass) {
  const d = survey()
  if (!d?.lanes) return
  let book
  const limit = range * range
  const light = 0.124 + 0.876 * day
  const temp = {}
  localLanes(d.lanes, p.x, p.z, range + 14, (edge, lo, hi) => {
    if (!book) book = outlines(d.lanes)
    for (const leg of book.local[edge.id]) {
      if (
        edge.segments[lo].at > max(leg.start, leg.end) ||
        edge.segments[hi - 1].at + edge.segments[hi - 1].length < min(leg.start, leg.end)
      )
        continue
      const loop = leg.loop
      const populations = streams(d, loop)
      const { distance, turns, across, sign, lo: base } = leg.route
      const start = sign > 0 ? lo : hi,
        end = sign > 0 ? hi : lo
      const low = max(leg.mark, leg.mark + sign * (distance[start] - across * turns[start] - base) - 1)
      const high = min(leg.until, leg.mark + sign * (distance[end] - across * turns[end] - base) + 18)
      for (const s of populations) {
        const origin = mod(s.wave + t * s.rate * s.sign, loop.run)
        const margin = s.drift + 45.8
        const first = ceil((low - margin - origin) / s.spacing)
        const last = floor((high + margin - origin) / s.spacing)
        for (let i = first; i <= min(last, first + s.n - 1); i++) {
          const index = mod(i, s.n)
          const person = visitor(s, index)
          const birth = origin + (i - index) * s.spacing + person.place - s.wave
          if (
            (birth > high + (s.sign > 0 ? 45.8 : 1.5) || birth < low - (s.sign > 0 ? 1.5 : 45.8)) &&
            last - first < s.n
          )
            continue
          let pause = delay?.(person.actor, t)
          if (pause && !residentAt(loop, s, person, pause.start ?? t - pause.lag - 0.34, temp).hold)
            pause = null
          const pos = residentAt(loop, s, person, t - (pause?.lag || 0), temp)
          if (pos.leg !== leg) continue
          const dx = wrapDelta(pos.x - p.x),
            dz = pos.z - p.z
          const ds = dx * dx + dz * dz
          if (ds > limit) continue
          if (ds > 3025 || person.visible == null) person.visible = person.range <= light
          if (!person.visible && !pause) continue
          pos.x = p.x + dx
          pass(loop, person, pos, pos.speed * (pause?.speed ?? 1), ds, false, null)
        }
      }
    }
  })
}
