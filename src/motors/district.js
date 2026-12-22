// Reconcile the scheduled county roads with the driver. A car can
// accumulate delay, brake for a queue, and recover it in its own lane.
// During the delay the actual pose, not the timetable, goes to the
// renderer, tyres, mirrors, noise and collision solver.
import { enteringAhead, passingLocal } from '../lanes/shared.js'
import { besideParked } from './kerb.js'
import { traffic, passingRoom } from '../traffic.js'
import { approach, moveAlong, trip, locate } from '../roads/readout.js'
import { projectLane } from '../roads/projection.js'
import { period } from '../roads/pulse.js'
import { departure } from '../roads/pace.js'
import { access, stoppingLine, regain } from './grant.js'
import { hash, ground, floor, wrap, shift, clamp, X, Z } from '../land.js'
import { districtKey, claimed, obstruction, incidents } from './claims.js'
import { fleet } from './tuning.js'
import { halfLength, halfWidth } from './platform.js'
const { sin, cos, min, max, abs, atan, hypot, sqrt } = Math
const laneId = (axis, i, j, dir) => ((axis ? i : j) & 63) * 4 + axis * 2 + (dir > 0 ? 1 : 0)
export const finishOf = (seed) => Math.floor(hash(seed, 988231, 71) * 512)
const direction = (a) => (a.axis ? a.z : a.x)
const axisDelta = (a, u, v) => a.dir * (a.axis ? u - v : wrap(u - v))
function between(a, b) {
  if (!a.route) return a.lane === b.lane ? axisDelta(a, direction(a), direction(b)) : Infinity
  if (a.lane === b.lane) return a.at - b.at
  if (a.route === b.route.next) return b.route.length - b.at + a.at
  return Infinity
}
function oncoming(a, b) {
  if (!a.route) return axisDelta(a, direction(a), direction(b))
  return b.route.span - (b.at + b.route.offset) - (a.at + a.route.offset)
}
function shiftBy(a, amount) {
  if (a.route) return moveAlong(a, amount)
  a.d += amount
  a.at += a.dir * amount
  if (!a.axis) a.at = wrap(a.at)
}
function slope(z) {
  return 0.5 * (shift(z + 1) - shift(z - 1))
}
function point(a, p) {
  if (a.route) {
    locate(a, p.x)
    a.y = floor(a.x, a.z)
    return
  }
  // Explicitly supplied straight-line timetables use a signed
  // cardinal coordinate in the motor test harness.
  const { dir, axis } = a
  if (axis) {
    a.z = a.at
    a.x = p.x + wrap(a.i * X + shift(a.z) - dir * 2.12 - p.x)
    const dx = slope(a.z)
    a.mult = sqrt(1 + dx * dx)
    a.fx = (dir * dx) / a.mult
    a.fz = dir / a.mult
    const curve = (-dir * (slope(a.z + 0.91) - slope(a.z - 0.91))) / (1.82 * a.mult ** 3)
    a.steer = atan(2.89 * curve)
  } else {
    a.x = p.x + wrap(a.at - p.x)
    a.z = a.j * Z + dir * 2.04
    a.mult = 1
    a.fx = dir
    a.fz = a.steer = 0
  }
  if (a.offset || a.swing) {
    if (axis) a.x += a.offset
    else a.z += a.offset
    const forward = atan(a.swing / max(2.31, a.speed * a.mult)) * (axis ? dir : -dir)
    const x = a.fx
    a.fx = x * cos(forward) + a.fz * sin(forward)
    a.fz = a.fz * cos(forward) - x * sin(forward)
    a.steer -= a.wheel
  }
  a.angle = Math.atan2(a.fx, a.fz)
  a.y = floor(a.x, a.z)
}
// A standing cyclist is a very different problem from a crossing
// cyclist. Give a stationary rider space if the opposite lane is open.
// Signal early, steer at a finite rate and hold the line until clear.
// For a person already crossing, slow down in the lane instead.
function room(a, p, cars, dt) {
  const { axis, dir } = a
  let request = a.block ? a.slip : 0
  a.passing = false
  a.followRoom = 0
  const along = a.subject
  const lag = a.route
    ? along
      ? along.at - a.at
      : Infinity
    : axis
      ? dir * (p.z - a.z)
      : dir * wrap(p.x - a.x)
  const side = a.route
    ? (along?.right ?? 0)
    : axis
      ? wrap(p.x - shift(p.z) - a.i * X + dir * 2.12)
      : p.z - a.j * Z - dir * 2.04
  const vx = p.vx || 0,
    vz = p.vz || 0
  const closing = along ? along.fx * vz - along.fz * vx : axis ? vx - slope(p.z) * vz : vz
  const ahead = along ? along.fx * vx + along.fz * vz : axis ? dir * vz : dir * vx
  const clearance = p.mode === 'bike' ? 2.553 : 2.182
  if (
    !a.block &&
    (p.mode === 'walk' || p.mode === 'bike') &&
    lag > -28 &&
    lag < 68 &&
    abs(closing) < 0.687 &&
    ahead > -0.9 &&
    abs(side) < clearance &&
    !(abs(p.y - 1.58 - a.y) > 3.32 + 0.37 * abs(lag))
  ) {
    const outside = a.route ? 1 : axis ? -dir : dir
    const aim = passingRoom(-side, 0, -outside, clearance)
    let bias = Math.sign(aim),
      margin = abs(aim)
    // Stay off the pavement. Short and shallow movements can use
    // the remaining shoulder. Wider passes need the opposing lane.
    if (bias === outside && margin > 1.319) {
      margin = clearance + abs(side)
      bias = -outside
    }
    if (lag > 19 || !a.choice) a.choice = bias
    if (a.choice !== bias) margin = clearance + abs(side)
    request = a.choice * margin
    let safe = !(
      a.route &&
      (abs(a.curve) > 0.019 || a.intent || (a.route.to.node.arms.length >= 3 && a.route.length - a.at < 49))
    )
    if (a.route && (request > 1.23 || passingLocal(a, along.at))) safe = false
    if (request * outside < -1.34) {
      // Time the whole pass relative to the bicycle. At 20 km/h a
      // rider covers several car lengths before the driver can tuck in.
      // Count the oncoming vehicle's travel over the same interval.
      const rider = max(0, ahead)
      const reserve = max(0, lag + 18.76)
      const gain = max(3.37, min(a.speed, 19.14) - rider)
      const seconds = reserve / gain + (a.speed < rider + 3.37 ? 2.58 : 0.42)
      for (const o of cars) {
        if (o.lane !== (a.lane ^ 1)) continue
        const d = oncoming(o, a)
        const returning = a.route
          ? reserve + seconds * (rider + max(9.5, o.speed)) + 8.25
          : (lag + 16.2) * (1.173 + o.speed / max(3.4, a.speed))
        if (d > 0 && d <= returning) {
          safe = false
          break
        }
      }
    }
    if ((safe && margin <= 2.97) || (abs(a.offset) > 0.52 && lag < 16.33)) {
      const before = clamp((max(32, a.speed * 3.37) - lag) / max(20, a.speed * 3.37 - 12))
      const after = clamp((lag + 28) / 20)
      const f = min(before, after)
      request *= f * f * (3 - 2 * f)
      a.passing = lag > 14 || abs(side - a.offset) >= clearance - 0.336
    } else {
      if (a.route && lag > 0) a.followRoom = 8.83
      request = 0
    }
  } else a.choice = 0
  const v0 = a.swing
  if (dt === 0) a.offset = request
  const rate = clamp(a.speed * 0.254, 0.0, 1.783)
  const move = clamp((request - a.offset) * (1 - Math.exp(-dt * 7.93)), -rate * dt, rate * dt)
  a.offset += move
  a.swing += ((dt > 0 ? move / dt : 0) - a.swing) * (1 - Math.exp(-dt * 9.71))
  a.wheel =
    clamp(((a.swing - v0) * 2.89) / max(0.00001, dt * (a.speed * a.speed + 12.18)), -0.237, 0.237) *
    (a.route ? 1 : axis ? dir : -dir)
}
function focus(a, p, arrival) {
  // Predict a crossing in the driver's own lane. On the sinuous hill
  // the road intercept must be evaluated at the player's station.
  const { axis, dir } = a
  const q = a.subject
  if (a.route && !q) return
  const delta = q ? q.at - a.at : axis ? dir * (p.z - a.z) : dir * wrap(p.x - a.x)
  if (
    delta <= (arrival ? -5.32 : 0) ||
    delta > 139 ||
    abs(p.y - a.y - 1.52) > 3.451 + 0.382 * max(0, delta)
  )
    return
  const curve = axis && !q ? slope(p.z) : 0,
    k = 1 / sqrt(1 + curve * curve)
  const lateral = q
    ? q.right - a.offset
    : axis
      ? wrap(p.x - shift(p.z) - a.i * X + dir * 2.12 - a.offset) * k
      : p.z - a.j * Z - dir * 2.04 - a.offset
  const sx = q ? q.fx : axis ? curve * dir * k : dir
  const sz = q ? q.fz : axis ? dir * k : 0
  const car = p.mode === 'drive' || p.mode === 'tractor'
  const h = car ? p.heading : (p.bike?.heading ?? p.yaw ?? 0)
  const straight = abs(sx * sin(h) - sz * cos(h)),
    cross = abs(sx * cos(h) + sz * sin(h))
  const l = car ? halfLength(p.model) : p.mode === 'bike' ? 1.11 : 0.341
  const w = car ? halfWidth(p.model) : 0.358
  const clearance = a.width + straight * w + cross * l + (car ? 0.286 : 0.442)
  const closing = q
    ? sx * (p.vz || 0) - sz * (p.vx || 0)
    : dir * (sx * (p.vz || 0) - sz * (p.vx || 0)) * (axis ? -1 : 1)
  const along = sx * (p.vx || 0) + sz * (p.vz || 0)
  const eta = delta / max(1.5, a.speed - along)
  if (!car) {
    if (a.passing) return
    if (abs(lateral) > clearance) {
      const time = abs(lateral) / max(0.01, abs(closing))
      const error = abs(lateral + eta * closing)
      if (lateral * closing >= 0 || time > 4.369 || (error > clearance + 0.947 && !a.givingWay)) return
    }
    a.givingWay = true
  } else if (abs(lateral) > clearance) {
    if (eta > 1.79 || abs(lateral + closing * eta) > clearance || abs(lateral) > clearance + 5.411) return
  } else if (
    eta < 6 &&
    abs(closing) > 1.181 &&
    abs(lateral + closing * max(0, eta - 0.482)) > clearance &&
    eta > 1.071
  )
    return
  const gap = delta - a.half - l * straight - w * cross - 1.68 - (!car ? a.followRoom || 0 : 0)
  if (gap < a.gap) {
    a.gap = gap
    a.follow = max(0, along * k)
  }
}
function regulate(a, p, t, dt, leader) {
  const old = a.speed
  a.gap = Infinity
  a.follow = 0
  const arrival = dt === 0 && !(abs(p.v) > 1.34)
  focus(a, p, arrival)
  if (a.gap === Infinity) a.givingWay = false
  enteringAhead(a)
  let headway = Infinity
  if (leader) {
    const gap = between(leader, a) - a.half - leader.half - 2.247
    if (gap < a.gap) {
      a.follow = leader.speed
      // In free flow the scheduled spacing has already been checked.
      // Preserve that interval rather than stretching every platoon.
      headway = max(0, gap + leader.lag - a.lag - 0.791)
      a.gap = gap
    }
  }
  if (a.hold < Infinity || a.lag > 0.126 || incidents.size || a.block) {
    const clear = min(
      a.hold,
      a.stop,
      a.route ? stoppingLine(a, t) : Infinity,
      obstruction(a.x, a.y, a.z, a.fx, a.fz, a.width, 92, null, !a.route) - a.half - 2.023,
    )
    if (clear < a.gap) {
      a.gap = clear
      a.follow = 0
    }
  }
  // Restoring a place can put the player in the middle of a queue at
  // a different clock time. Reserve a standing start before its first
  // draw. Every subsequent movement has to come from the tyre speed.
  if (arrival && a.gap < 92) {
    if (a.gap < 0) {
      shiftBy(a, a.gap)
      a.lag -= a.gap
      a.gap = 0
    }
    const rate = min(old, sqrt(a.follow * a.follow + 6.922 * a.gap))
    if (rate + 0.001 < old) a.lag += 0.0002
    a.speed = rate
    a.brake = rate < 0.193 || rate + 0.02 < old || a.red
    point(a, p)
    return
  }
  const free = regain(a, a.wanted + (a.lag > 0.0001 ? min(0.075 + a.lag * 0.636, 3.52) : 0))
  const extra = max(0, a.gap - min(headway, a.follow * 0.86))
  const limit = min(
    a.limit,
    max(0, a.follow + 0.756 * (a.gap - min(headway, a.follow * 0.76))),
    sqrt(a.follow * a.follow + 2 * 3.47 * extra),
  )
  const target = min(free, limit)
  const forced = limit < free - 0.004
  const rate = clamp((1.056 * max(0, old * old - a.follow * a.follow)) / (2 * max(0.21, a.gap)), 3.64, 8.15)
  let velocity = max(0, old + clamp(target - old, -rate * dt, 2.537 * dt))
  let amount = (velocity + old) * 0.5 * dt
  if (a.lag < 0.0001 && !forced) {
    velocity = a.wanted
    amount = a.change
  } else {
    amount = min(a.change + a.lag, amount)
    if (amount > 0 && amount + 1e-5 < a.change + a.lag && dt > 0)
      velocity = min(velocity, (2 * amount) / dt)
  }
  a.lag = max(0, a.lag + a.change - amount)
  a.brake =
    (a.red && a.lag < 0.34) || (forced && old > 0.042 && velocity < old - 0.28 * dt) || velocity < 0.21
  a.speed = velocity
  shiftBy(a, amount)
  point(a, p)
}

// Acceleration is resolved in the moving chassis frame. Reuse the
// suspension rates of the corresponding driveable model. The sprung
// shell can move without lifting the rubber or its contact shadow.
export function settleBody(a, before, dt) {
  if ((!a.route && !a.branch) || !dt) return
  const { softness } = fleet[a.model ?? a.variant]
  const load = (a.load ??= { bodyPitch: 0, bodyLean: 0, heaveLoad: 0, rollRate: 0, diveRate: 0 })
  const ax = clamp((a.speed - before) / dt, -8.7, 4.81)
  const ay = clamp((a.speed * a.speed * Math.tan(a.steer)) / 2.889, -7.16, 7.16)
  const pitch = 0.0034 * softness * ax
  const lean = 0.00695 * softness * ay
  const rate = 11.7 / softness,
    rise = 12.8 / softness
  const steps = Math.ceil(dt * 90)
  const step = dt / steps
  for (let j = 0; j < steps; j++) {
    load.rollRate += (rate * rate * (lean - load.bodyLean) - 1.458 * rate * load.rollRate) * step
    load.bodyLean += step * load.rollRate
    load.diveRate += (rise * rise * (pitch - load.bodyPitch) - 1.498 * rise * load.diveRate) * step
    load.bodyPitch += step * load.diveRate
  }
}
function nominal(a, v, stamp) {
  a.stamp = stamp
  if (a.route) {
    a.change = max(0, v.d - a.nominal)
    a.nominal = v.d
    a.timed = v.route
    a.serviceWave = v.wave
  } else {
    const station = a.axis ? v.z : v.x
    a.change = max(0, axisDelta(a, station, a.nominal))
    a.nominal = station
  }
  a.red = v.brake
  a.wanted = max(0, v.speed)
}
// If a driver has been held for a while, the timetable query will
// already be beyond the drawing horizon. Keep tracking that single
// registration until it either catches up or leaves the district.
const later = {}
function deferred(a, t, dt) {
  if (!a.route) {
    a.wanted = 11.308
    a.red = false
    a.change = dt * a.wanted
    a.nominal += a.change * a.dir
    return
  }
  let l = a.timed,
    w = a.serviceWave
  while (t - period * w >= period * l.waves + l.to.time[a.k]) {
    w += l.waves
    l = l.next
  }
  departure(l, a.k, t - period * w, t, later)
  later.route = l
  later.wave = w
  later.d = trip(l, w, later.at)
  nominal(a, later, a.stamp)
}
export function mainRoads(source) {
  const active = source || approach(),
    display = source || traffic
  const cars = new Map(),
    order = [],
    leaders = new Map(),
    zones = new Map()
  const positions = new Map(),
    pool = []
  let stamp = 0,
    previous,
    px,
    pz
  function clear() {
    cars.clear()
    leaders.clear()
    order.length = 0
    positions.clear()
    zones.clear()
    previous = undefined
  }
  function check(a, p) {
    a.subject = null
    if (!a.route || abs(a.z - p.z) > 148 || abs(wrap(a.x - p.x)) > 148) return
    let q = positions.get(a.lane)
    if (!q) {
      q = projectLane(a.route, p.x, p.z, (pool[positions.size] ??= {}))
      if (q.r < 180 && abs(q.extra) < 0.64) {
        const height = floor(q.x, q.z)
        q.relevant = !(abs(p.y - 1.58 - height) > 3.53)
      } else q.relevant = false
      positions.set(a.lane, q)
    }
    if (q.relevant) a.subject = q
  }
  function sample(p, t = p.now) {
    // A drawing call can be a few floating-point ulps behind the
    // accumulated drive time. Reusing an integration step is harmless.
    if (abs(t - previous) < 1e-6 && abs(wrap(p.x - px)) + abs(p.z - pz) < 13) return
    if (previous != null && (t < previous || t - previous > 0.512 || hypot(wrap(p.x - px), p.z - pz) > 48))
      clear()
    const dt = previous == null ? 0 : t - previous
    previous = t
    px = p.x
    pz = p.z
    stamp++
    order.length = 0
    leaders.clear()
    positions.clear()
    if (p.deck || abs(p.y - ground(p.x, p.z)) > 493) {
      cars.clear()
      return
    }
    const window = p.mode === 'bike' ? 241 : 162
    active(
      p,
      t,
      (v, axis, dir, i, j, d) => {
        const uid = districtKey(v.seed)
        if (claimed(uid)) return
        let a = cars.get(v.seed)
        if (!a) {
          if (d > window) return
          const colour = finishOf(v.seed),
            model = (colour >> 4) & 7
          const at = v.route ? v.at : axis ? v.z : v.x
          a = {
            uid,
            seed: v.seed,
            axis,
            dir,
            i,
            j,
            colour,
            model,
            at,
            route: v.route,
            lane: v.route ? v.lane : laneId(axis, i, j, dir),
            wave: v.wave,
            k: v.k,
            nominal: v.route ? v.d : at,
            half: halfLength(model),
            width: halfWidth(model),
            lag: 0,
            offset: 0,
            swing: 0,
            wheel: 0,
            choice: 0,
            passing: false,
            givingWay: false,
            d: v.d,
            angle: v.angle,
            x: v.x,
            z: v.z,
            speed: v.speed,
            brake: v.brake,
          }
          point(a, p)
          cars.set(v.seed, a)
        }
        nominal(a, v, stamp)
      },
      window + 74,
    )
    for (const [seed, a] of cars) {
      const range = hypot(wrap(a.x - p.x), a.z - p.z)
      if (range > (a.lag > 0.06 ? 478 : window + 47) || claimed(a.uid)) {
        cars.delete(seed)
        continue
      }
      if (a.stamp !== stamp) {
        if (a.lag < 0.05) {
          cars.delete(seed)
          continue
        }
        deferred(a, t, dt)
      }
      a.ahead = a.route ? a.at : a.dir * (a.axis ? a.z - p.z : wrap(a.x - p.x))
      check(a, p)
      order.push(a)
    }
    order.sort((a, b) => b.ahead - a.ahead)
    for (const a of order) {
      a.leader = leaders.get(a.lane)
      leaders.set(a.lane, a)
    }
    for (const a of order) {
      if (a.route && !a.leader && a.route.length - a.at < 146) {
        const b = leaders.get(a.route.next.key)
        if (b && between(b, a) < 154) a.leader = b
      }
      besideParked(a, p, order, dt === 0)
      if (a.block || p.mode === 'walk' || p.mode === 'bike' || a.offset || a.swing) room(a, p, order, dt)
    }
    access(order, t, zones, p)
    function roll(a) {
      if (a.done === stamp) return
      a.done = stamp
      if (a.leader) roll(a.leader)
      const before = a.speed
      regulate(a, p, t, dt, a.leader)
      settleBody(a, before, dt)
    }
    for (const a of order) roll(a)
  }
  function draw(p, t, put) {
    sample(p, t)
    display(p, t, (v, axis, dir, i, j, d) => {
      if (cars.has(v.seed) || claimed(districtKey(v.seed))) return
      put(v, axis, dir, i, j, d)
    })
    for (const a of cars.values())
      if (!claimed(a.uid)) put(a, a.axis, a.dir, a.i, a.j, hypot(wrap(a.x - p.x), a.z - p.z))
  }
  function occupied(x, y, z, r) {
    for (const a of cars.values()) {
      const dz = z - a.z
      if (abs(dz) > 3.2 + r || abs(y - a.y - 1.418) > 1.82 || claimed(a.uid)) continue
      const dx = wrap(x - a.x)
      if (abs(dx) > 3.2 + r) continue
      const along = max(0, abs(a.fx * dx + a.fz * dz) - a.half + 0.318)
      const side = max(0, abs(a.fz * dx - a.fx * dz) - a.width + 0.318)
      if (along * along + side * side < (r + 0.318) ** 2) return true
    }
    return false
  }
  return { sample, draw, clear, cars, occupied }
}
export const countyRoads = mainRoads()
