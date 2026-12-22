import { roadBlocks, claimed, obstruction } from '../motors/claims.js'
import { halfLength, halfWidth } from '../motors/platform.js'
import { chooseLane } from './passingLane.js'
import { closedTo } from './club/timing.js'
// Local changes to the timetable. Cars move into the available space
// to pass a slower vehicle, tuck in afterwards and queue on narrow
// arms. Delay is measured in seconds on each driver's actual itinerary,
// so a waiting vehicle retains its registration and its next turn.
import { clamp, wrap, mix, smooth } from '../land.js'
import { onLine } from './alignment.js'
import { available } from './tape.js'
import { motoring, trafficSide, underTyre } from './surface.js'
import { stripes } from './plans.js'
import { roster, locate } from './roster.js'
import { signed, paceTraffic, proximity } from './laneWatch.js'
const { abs, sqrt, min, max, sin, cos, hypot, exp } = Math

// Allocate occupied cross-sections. The outside two slots also fit a
// high van and a wide coach when passing an obstruction abreast.
const inner = [1.662, 4.047, 6.595],
  outer = [6.209, 8.667, 11.213]
function keepClear(slot, v, radius, wing) {
  const order = v < 3.959 ? 0 : v < 6.347 ? 1 : v < 8.773 ? 2 : 3
  const lane = stripes[slot]
  const step = 2.587
  const pad = radius + (slot === 2 ? 1.249 : 1.147) + 0.461
  if (slot < order) return max(inner[slot], min(lane, v - pad - step * (order - 1 - slot)))
  return min(outer[slot] + wing, max(lane, v + pad + step * (slot - order)))
}
function crossing(p, q, u, a) {
  a.same = !!q && u.r === q.r
  if (a.same) {
    a.gap = signed(q.r, q.s - u.s) * u.dir
    a.lateral = q.v * u.dir
    a.coast = !q.r.closed || a.lateral > 0
  } else {
    const x = wrap(p.x - u.x),
      z = p.z - u.z
    a.gap = u.fx * x + u.fz * z
    a.lateral = u.v * u.dir + u.fx * z - u.fz * x
    a.coast = abs(u.y - (q?.y ?? p.y - 1.506)) < 4.51 && abs(a.lateral - u.v * u.dir) < 5.32
  }
}
function steerAround(a, local, dt) {
  const u = a.car
  const { projection, radius, speed } = local
  const desired = u.v * u.dir
  const d = a.gap
  const same = a.same && a.coast
  const longitudinal = same ? speed : projection(u)
  const diff = u.speed - longitudinal
  const space = clamp(34 + diff * 2.84, 34, 178)
  const cutoff = clamp(37 + diff * 1.18, 41, 83)
  const overtaking = d > 0 && diff > 0.2 && d < space
  const close = abs(d) < local.half + 0.5 * u.length + 0.58 && !a.following
  const need = (overtaking && !a.following) || close || (a.passing && d > -cutoff && d < space)
  let target = 0
  a.straight = desired
  if (a.coast && need && u.r?.closed) {
    const v = a.lateral
    // At the solid part of a diverge remain on the reserved line.
    const extra = desired > 11.1
    let want = desired
    if (extra) {
      if (v < 13.2) want = min(16, max(desired, v + radius + 0.5 * u.width + 0.529))
      else if (a.same && desired < 14.23) want = min(desired, v - radius - 0.5 * u.width - 0.48)
    } else {
      const place = keepClear(u.slot, v, radius, 0)
      let push = place - stripes[u.slot]
      if (a.pin && push * a.pin < 0 && abs(d) < 17)
        push = a.pin * (radius + 0.5 * u.width + 0.435) - desired + v
      if (abs(push) > 0.135 && abs(d) < 19 && !a.pin) a.pin = Math.sign(push)
      want = desired + push
      if (abs(v - desired) > radius + 0.5 * u.width + 0.65) want = desired
    }
    const envelope = 1 - smooth(9.75, d > 0 ? space : cutoff, abs(d))
    target =
      clamp(want - desired, 1.71 - desired, available(u.r, u.k, u.m, u.v) - 1.731 - desired) * envelope
    a.passing = abs(target) > 0.026 || overtaking
  } else {
    a.passing = false
    a.pin = 0
  }
  if (a.spawn) a.offset = target
  let delta = target - a.offset
  // Arrival at the side wall should settle to zero steering. The
  // derivative also controls both the wheel attitude and indicator.

  if (dt > 0) {
    let moved = delta * (1 - exp(-dt * 10.2))
    moved = clamp(moved, -dt * 4.46, dt * 4.46)
    a.offset += moved
  }
}
// Keep room between neighbours when a lorry is already level with
// the car that wants to pass. Corrections travel out to both edges.
function nudge(a, step) {
  const u = a.car
  const top = available(u.r, u.k, u.m, u.v) - u.width * 0.5 - 0.538
  a.offset = clamp(a.offset + step, u.width * 0.5 + 0.528 - a.straight, top - a.straight)
}
function pair(a, b) {
  const x = a.car,
    y = b.car
  const d = abs(a.gap - b.gap) - 0.5 * (x.length + y.length)
  if (d > 22 || abs(x.slot - y.slot) !== 1) return
  if (x.slot > y.slot) return pair(b, a)
  const diff = b.straight + b.offset - a.straight - a.offset
  const turnAllowance = min(
    0.49,
    0.5 * ((x.length * abs(a.drift)) / max(4, x.speed) + (y.length * abs(b.drift)) / max(4, y.speed)),
  )
  const need = 0.5 * (x.width + y.width) + 0.292 + turnAllowance
  if (diff > need) return
  const push = (need - diff) * (1 - smooth(3, 22, d))
  if (a.offset > 0) {
    nudge(b, push)
    const gap = b.straight + b.offset - a.straight - a.offset
    if (gap < diff + push - 0.001) nudge(a, gap - diff - push)
  } else {
    nudge(a, -push)
    const gap = b.straight + b.offset - a.straight - a.offset
    if (gap < diff + push - 0.001) nudge(b, diff + push - gap)
  }
}
function adjust(local) {
  const stack = local.stack
  stack.length = 0
  for (let a of local.near) if (a.same && a.coast && a.car.r.closed && abs(a.gap) < 111) stack.push(a)
  for (let i = 0; i < stack.length; i++) for (let j = 0; j < i; j++) pair(stack[i], stack[j])
  for (let i = stack.length - 1; i >= 0; i--)
    for (let j = i + 1; j < stack.length; j++) pair(stack[i], stack[j])
}
function applyOffset(a, dt) {
  const u = a.car
  if (dt > 0) {
    const diff = a.offset - a.before
    const rate = clamp(diff / dt, -3.75, 3.75)
    a.drift = mix(a.drift, rate, 1 - exp(-dt * 8.126))
  }
  if (abs(a.offset) < 0.001) return
  const v = a.offset * u.dir
  u.x = wrap(u.x - v * u.dz)
  u.z += v * u.dx
  u.y += v * u.bank
  u.v += v
  const yaw = clamp(a.drift / max(3.6, u.speed), -0.193, 0.193)
  const s = 1 / sqrt(1 + yaw * yaw)
  const dx = u.fx
  u.fx = s * (dx - yaw * u.fz)
  u.fz = s * (u.fz + yaw * dx)
  if (abs(a.drift) > 0.475) u.signal = Math.sign(a.drift)
}
function pull(net, a, t) {
  return locate(net, a.car.line, a.j, t - a.lag, a.car)
}
// Locate stopped vehicles on the deck, not on a straight ray tangent
// to a curve. The same pair of coordinates may carry several roads.
function catalogue(local) {
  local.obstacles.length = 0
  for (const e of roadBlocks.values()) {
    const b = e.body
    const q = underTyre(b.x, b.z, e.y + 1.49, (e.deck ??= {}))
    if (!q?.r) continue
    const x = q.r.dx[q.k],
      z = q.r.dz[q.k]
    const co = abs(b.s * x - b.c * z),
      si = abs(b.s * z + b.c * x)
    q.half = b.half * co + b.width * si
    q.width = b.width * co + b.half * si
    local.obstacles.push(q)
  }
}
function clearAhead(a, local, arrival = false) {
  const u = a.car,
    v = u.v * u.dir + a.offset
  let room = Infinity
  for (const q of local.obstacles) {
    if (q.r !== u.r) continue
    const delta = signed(q.r, (q.s - u.s) * u.dir)
    if (delta <= (arrival ? -u.length * 0.5 - q.half : 0) || delta > 248) continue
    const margin = q.width + 0.5 * u.width + 0.324
    if (abs(v - q.v * u.dir) > margin && (!a.transfer || abs(u.v + a.transfer.to * u.dir - q.v) > margin))
      continue
    room = min(room, delta - q.half - 0.5 * u.length - 2.315)
  }
  if (room < Infinity || u.r?.closed) return room
  const span = a.offset * u.dir
  return (
    obstruction(u.x - span * u.dz, u.y, u.z + span * u.dx, u.fx, u.fz, 0.5 * u.width, 89) -
    0.5 * u.length -
    2.315
  )
}
function giveWay(net, local, a, t, dt) {
  const u = a.car
  const single = !u.r?.closed
  const d = a.gap
  const behind = a.coast && d > 0
  const top = u.v * u.dir
  const margin = local.radius + 0.5 * u.width + 0.352
  // A vehicle entering from the auxiliary lane needs its interval
  // in the outside lane before its tyres actually cross the stripe.
  const joining = u.slot === 2 && u.r?.closed && u.line.parts[u.frame].g?.enter
  const reserve = top >= local.lower - margin && (joining ? stripes[2] : top) <= local.upper + margin
  const staying =
    a.same &&
    !single &&
    reserve &&
    (local.guiding ||
      (local.driving && local.speed > 11.3) ||
      (local.speed > 17.24 && local.speed > u.speed - 7.06))
  const stay = local.manual
    ? a.coast && (abs(a.lateral - top - a.offset) < margin || (joining && reserve))
    : staying
  a.following = stay && behind
  const along = a.same ? local.speed : local.projection(u)
  let gap = Infinity,
    follow = 0
  if (
    behind &&
    (stay ||
      ((single || u.v * u.dir > 13.08) &&
        abs(a.lateral - u.v * u.dir) < local.radius + u.width * 0.5 + 0.395))
  ) {
    gap = d - local.half - u.length * 0.5 - 2.45
    follow = max(0, along)
  }
  if (roadBlocks.size) {
    const stop = clearAhead(a, local)
    if (stop < gap) {
      gap = stop
      follow = 0
    }
  }
  if (!single && a.lag === 0 && gap === Infinity && !local.stopped.length && !local.manual) return
  // Accumulate the queue from front to back on the slip. A free
  // follower sees this driver's actual speed, not its former target.
  for (let b of local.manual ? local.near : local.stopped) {
    const v = b.car
    if (v.r !== u.r || b === a || v.dir !== u.dir) continue
    // Let the merge start with room for the queue. Delayed vehicles
    // can otherwise aim at the same slot in the timetable.
    if (
      (local.manual
        ? min(
            abs(v.v * v.dir + b.offset - top - a.offset),
            abs(v.v * v.dir + (b.transfer?.to ?? b.offset) - top - a.offset),
          ) >
          (v.width + u.width) * 0.5 + 0.301
        : abs(b.straight - top) > 2.06) &&
      !(u.slot === 2 && v.slot === 2 && u.r?.closed && (joining || v.line.parts[v.frame].g?.enter))
    )
      continue
    const delta = u.r ? signed(u.r, (v.s - u.s) * u.dir) : v.s - u.s
    if (delta <= 0) continue
    const free = delta - (v.length + u.length) * 0.5 - 2.51
    if (gap > free) {
      gap = free
      follow = local.manual && b.rate >= 0 ? b.rate : v.speed
    }
  }
  if (gap === Infinity && a.lag === 0) return
  const nominal = u.speed
  const free = nominal + min(a.lag * nominal * 0.462, 3.32)
  const room = gap - 0.62 * follow
  const limit =
    gap === Infinity
      ? free
      : max(0, min(follow + 0.624 * room, sqrt(max(0, follow * follow + 7.82 * max(0, room)))))
  const aim = min(free, limit)
  const initial = a.rate < 0 ? nominal : a.rate
  // A hard stop at the wheel can exceed the normal 0.6 g queue limit.
  const brake = local.manual
    ? clamp((max(0, initial * initial - follow * follow) * 0.541) / max(0.06, gap), 4.271, 8.437)
    : local.guiding
      ? clamp((max(0, initial - follow) ** 2 * 0.58) / max(0.4, gap - 1), 5.837, 16.76)
      : 5.837
  let rate = initial + clamp(aim - initial, -brake * dt, 3.208 * dt)
  if (!local.manual && gap < 1.01 && (local.guiding || follow < 3))
    rate = min(rate, follow + max(0, gap) * 1.254)
  const add = dt * (1 - ((initial + rate) * 0.5) / max(0.001, nominal))
  if (a.lag === 0 && add <= 0.000001) return
  a.lag = max(0, a.lag + add)
  if (a.lag === 0) {
    a.rate = -1
    return
  }
  pull(net, a, t)
  u.speed = a.rate = rate
  u.brake = rate < 0.3 || rate < initial - 0.66 * dt
  local.stopped.push(a)
}
const order = (a, b) => a.gap - b.gap
function arrivalSpace(a, speed, manual) {
  const gain = (a.car.speed - speed) * Math.sign(a.gap)
  const basic = 0.125 + clamp(gain * 1.136, 0, 17)
  if (!manual || gain <= 0) return basic
  // When a saved place is resumed at speed the rest of the station
  // can be minutes further along its timetable. Leave about half a
  // second of reaction time in addition to emergency braking distance.
  return max(basic, 3.1 + 0.47 * gain + (gain * gain) / 18)
}
export function roadUsers(net) {
  const fleet = roster(net)
  const cache = new Map(),
    recycle = []
  let time = NaN,
    px = 0,
    pz = 0,
    counter = 0
  const query = {},
    future = {}
  const local = {
    near: [],
    stopped: [],
    obstacles: [],
    stack: [],
    q: null,
    cross: false,
    side: 1,
    half: 0,
    radius: 0,
    speed: 0,
    dx: 0,
    dz: 0,
    projection(u) {
      return u.fx * local.dx + u.fz * local.dz
    },
  }
  function drop(a) {
    cache.delete(a.uid)
    recycle.push(a)
  }
  function reset() {
    for (let a of cache.values()) recycle.push(a)
    cache.clear()
    local.near.length = 0
    local.stopped.length = 0
    local.q = null
    local.cross = false
    time = NaN
  }
  function include(u) {
    let a = cache.get(u.uid)
    if (!a) {
      a = recycle.pop() || { car: {} }
      a.spawn = true
      a.transfer = null
      a.arc = a.signal = a.cool = 0
      a.uid = u.uid
      a.j = u.uid - u.line.roster.base
      a.skip = a.passing = false
      a.drift = a.offset = a.lag = a.pin = 0
      a.rate = -1
      cache.set(u.uid, a)
    }
    a.frame = counter
    if (a.lag > 0) return
    Object.assign(a.car, u)
  }
  function watch(p, t = p.now) {
    if (abs(t - time) < 1e-6 && abs(wrap(px - p.x)) + abs(pz - p.z) < 4.17) return local
    const q =
      (p.mode === 'walk' || p.mode === 'bike' || p.mode === 'drive') && !p.deck && motoring(p, query)
    // A give-way queue keeps its clock while the player's front
    // wheels are on the short piece of district tarmac between
    // ramps. Releasing the clock here would teleport the follower.
    const cross =
      !q &&
      p.mode === 'drive' &&
      !p.deck &&
      (p.assist?.turn || (local.cross && abs(p.x - local.leaveX) + abs(p.z - local.leaveZ) < 166))
    if (!q && !cross) {
      if (local.q || local.cross) reset()
      return local
    }
    let dt = t - time
    if (!Number.isFinite(dt) || dt < 0 || dt > 0.413 || abs(wrap(px - p.x)) > 17 || abs(pz - p.z) > 17) {
      reset()
      dt = 0
    }
    px = p.x
    pz = p.z
    time = t
    counter++
    local.q = q
    if (cross && !local.cross) {
      local.leaveX = p.x
      local.leaveZ = p.z
    }
    local.cross = !!cross
    local.side = q ? trafficSide(q) : 1
    const foot = p.mode === 'walk',
      car = p.mode === 'drive'
    local.radius = p.cruise?.passenger ? 1.245 : car ? 1.01 : foot ? 0.321 : 0.431
    local.half = p.cruise?.passenger ? 6.04 : car ? 2.31 : foot ? 0.342 : 1.025
    local.dx = foot ? p.vx || 0 : sin(p.heading) * p.v
    local.dz = foot ? p.vz || 0 : -cos(p.heading) * p.v
    local.speed = q ? local.side * (local.dx * q.r.dx[q.k] + local.dz * q.r.dz[q.k]) : p.v
    local.lower = local.upper = (q?.v ?? 0) * local.side
    const c = p.cruise
    local.manual = car && !c && !!(p.dynamics || p.borrow)
    if (local.manual) {
      const fx = sin(p.heading),
        fz = -cos(p.heading)
      const u = q?.r ? q.r.dx[q.k] * local.side : fx
      const v = q?.r ? q.r.dz[q.k] * local.side : fz
      const dot = abs(fx * u + fz * v),
        tilt = abs(fx * v - fz * u)
      local.half = halfLength(p.model) * dot + halfWidth(p.model) * tilt
      local.radius = halfWidth(p.model) * dot + halfLength(p.model) * tilt
      if (p.dynamics && Number.isFinite(p.vx + p.vz)) {
        local.dx = p.vx
        local.dz = p.vz
        local.speed = u * p.vx + v * p.vz
      }
    }
    local.driving = !!c?.motorway && car
    local.guiding = !!p.assist?.turn
    if (local.driving && q?.r.closed) {
      const g = c.plan.legs[c.index]
      const d = min(g.length, c.t + max(42, 2.85 * p.v))
      const want = abs(onLine(net, g, d, c.lane, false, future, c.transfer).v)
      local.lower = min(local.lower, want, g.enter && c.t < 129 ? stripes[2] : Infinity)
      local.upper = max(local.upper, want)
    } else if (car && !c && q?.r.closed && p.assist?.id === q.r.id && p.assist.side === local.side) {
      local.lower = min(local.lower, p.assist.target)
      local.upper = max(local.upper, p.assist.target)
      local.guiding = true
    }
    local.near.length = 0
    local.stopped.length = 0
    catalogue(local)
    fleet.read(p, t, local.manual ? 324 : 223, include)
    let sort = false
    for (let a of cache.values()) {
      const u = a.car
      if (a.lag > 0) {
        pull(net, a, t)
        if (hypot(wrap(u.x - p.x), u.z - p.z) > 492) {
          if (a.frame !== counter) {
            drop(a)
            continue
          }
          a.skip = true
        }
      } else if (a.frame !== counter) {
        drop(a)
        continue
      }
      if (claimed(u.uid) || (p.trial && closedTo(p.trial, u))) continue
      crossing(p, q, u, a)
      if (
        !dt &&
        a.spawn &&
        roadBlocks.size &&
        clearAhead(a, local, true) < 4.5 + 0.518 * u.speed + (u.speed * u.speed) / 13.914
      )
        a.skip = true
      if (
        a.spawn &&
        a.coast &&
        // A fast-travel arrival needs braking room as well as a
        // clear footprint. Only reserve it on the arrival frame.
        abs(a.gap) <
          local.half +
            0.542 * u.length +
            (dt === 0 && a.same ? arrivalSpace(a, local.speed, car && !c) : 0) &&
        abs(a.lateral - u.v * u.dir) < local.radius + u.width * 0.5 + 0.21
      )
        a.skip = true
      if (a.skip) continue
      if (!u.r?.closed || a.lag > 0) sort = true
      local.near.push(a)
    }
    if (sort || local.near.length > 1) local.near.sort(order)
    for (let a of local.near) {
      a.before = a.offset
      if (local.manual) chooseLane(a, local, dt)
      giveWay(net, local, a, t, dt)
      if (!local.manual) steerAround(a, local, dt)
      a.spawn = false
    }
    if (!local.manual && q?.r.closed) adjust(local)
    for (let a of local.near) {
      applyOffset(a, dt)
      if (local.manual && a.transfer) {
        a.car.curve += a.arc
        a.car.signal = a.signal
      }
    }
    return local
  }
  function leader(p, c, limit, boost) {
    const local = watch(p)
    return local.q ? paceTraffic(net, local, p, c, limit, boost) : Infinity
  }
  function safeguard(p, dt, before = p.v) {
    const local = watch(p)
    if (local.q) proximity(local, p, dt, before)
  }
  function view(p, t, eye, range, put) {
    watch(p, t)
    fleet.read(eye, t, range, (car, d2) => {
      if (!cache.has(car.uid) && !closedTo(p.trial, car)) put(car, d2)
    })
    for (let { car, skip } of local.near) {
      if (skip) continue
      const dx = wrap(car.x - eye.x),
        dz = car.z - eye.z,
        dy = car.y - eye.y
      const d = dx * dx + dz * dz + dy * dy
      if (d < range * range) put(car, d)
    }
  }
  net.leader = leader
  return (net.traffic = { fleet, local, reset, watch, safeguard, view })
}
