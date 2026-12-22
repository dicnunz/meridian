// Reconcile the scheduled county roads with the driver. A car can
// accumulate delay, brake for a queue, and recover it in its own lane.
// During the delay the actual pose, not the timetable, goes to the
// renderer, tyres, mirrors, noise and collision solver.
import { traffic, signal, startAt, passingRoom } from '../traffic.js'
import { hash, ground, floor, wrap, shift, clamp, X, Z, urban } from '../land.js'
import { districtKey, claimed, obstruction, incidents } from './claims.js'
import { halfLength, halfWidth } from './platform.js'
const { sin, cos, min, max, abs, atan, hypot, sqrt, round } = Math
const laneId = (axis, i, j, dir) => ((axis ? i : j) & 63) * 4 + axis * 2 + (dir > 0 ? 1 : 0)
export const finishOf = (seed) => Math.floor(hash(seed, 988231, 71) * 512)
const direction = (a) => (a.axis ? a.z : a.x)
const axisDelta = (a, u, v) => a.dir * (a.axis ? u - v : wrap(u - v))
const between = (a, b) => axisDelta(a, direction(a), direction(b))
function slope(z) {
  return 0.5 * (shift(z + 1) - shift(z - 1))
}
function point(a, p) {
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
function stoppingLine(a, t) {
  const i = a.axis ? a.i : round((a.x - shift(a.z)) / X),
    j = a.axis ? round(a.z / Z) : a.j
  const approach = a.dir * (a.axis ? j * Z - a.z : wrap(i * X + shift(j * Z) - a.x))
  if (approach > 99 || approach < 10.3 || !urban(i, j)) return Infinity
  const phase = signal(t, a.axis, startAt(i, j))
  if (phase === 2 || (phase === 1 && approach - 11 < a.speed * 1.94)) return Infinity
  return max(0, approach - 13.29)
}
// A standing cyclist is a very different problem from a crossing
// cyclist. Give a stationary rider space if the opposite lane is open.
// Signal early, steer at a finite rate and hold the line until clear.
// For a person already crossing, slow down in the lane instead.
function room(a, p, cars, dt) {
  const { axis, dir } = a
  let request = 0
  a.passing = false
  const lag = axis ? dir * (p.z - a.z) : dir * wrap(p.x - a.x)
  const side = axis ? wrap(p.x - shift(p.z) - a.i * X + dir * 2.12) : p.z - a.j * Z - dir * 2.04
  const closing = axis ? (p.vx || 0) - slope(p.z) * (p.vz || 0) : p.vz || 0
  const ahead = axis ? dir * (p.vz || 0) : dir * (p.vx || 0)
  const clearance = p.mode === 'bike' ? 2.553 : 2.182
  if (
    (p.mode === 'walk' || p.mode === 'bike') &&
    lag > -28 &&
    lag < 68 &&
    abs(closing) < 0.687 &&
    ahead > -0.9 &&
    abs(side) < clearance &&
    !(abs(p.y - 1.58 - a.y) > 3.32 + 0.37 * abs(lag))
  ) {
    const outside = axis ? -dir : dir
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
    let safe = true
    if (request * outside < -1.34) {
      for (const o of cars) {
        if (o.lane !== (a.lane ^ 1)) continue
        const d = between(o, a)
        if (d > 0 && d <= (lag + 16.2) * (1.173 + o.speed / max(3.4, a.speed))) {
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
    } else request = 0
  } else a.choice = 0
  const v0 = a.swing
  if (dt === 0) a.offset = request
  const rate = clamp(a.speed * 0.254, 0.0, 1.783)
  const move = clamp((request - a.offset) * (1 - Math.exp(-dt * 7.93)), -rate * dt, rate * dt)
  a.offset += move
  a.swing += ((dt > 0 ? move / dt : 0) - a.swing) * (1 - Math.exp(-dt * 9.71))
  a.wheel =
    clamp(((a.swing - v0) * 2.89) / max(0.00001, dt * (a.speed * a.speed + 12.18)), -0.237, 0.237) *
    (axis ? dir : -dir)
}
function focus(a, p, arrival) {
  // Predict a crossing in the driver's own lane. On the sinuous hill
  // the road intercept must be evaluated at the player's station.
  const { axis, dir } = a
  const delta = axis ? dir * (p.z - a.z) : dir * wrap(p.x - a.x)
  if (delta <= (arrival ? -5.32 : 0) || delta > 133 || abs(p.y - a.y - 1.52) > 3.451 + 0.382 * delta) return
  const curve = axis ? slope(p.z) : 0,
    k = 1 / sqrt(1 + curve * curve)
  const lateral = axis
    ? wrap(p.x - shift(p.z) - a.i * X + dir * 2.12 - a.offset) * k
    : p.z - a.j * Z - dir * 2.04 - a.offset
  const sx = axis ? curve * dir * k : dir,
    sz = axis ? dir * k : 0
  const car = p.mode === 'drive' || p.mode === 'tractor'
  const h = car ? p.heading : (p.bike?.heading ?? p.yaw ?? 0)
  const straight = abs(sx * sin(h) - sz * cos(h)),
    cross = abs(sx * cos(h) + sz * sin(h))
  const l = car ? halfLength(p.model) : p.mode === 'bike' ? 1.11 : 0.341
  const w = car ? halfWidth(p.model) : 0.358
  const clearance = a.width + straight * w + cross * l + (car ? 0.286 : 0.442)
  const closing = dir * (sx * (p.vz || 0) - sz * (p.vx || 0)) * (axis ? -1 : 1)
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
  const gap = delta - a.half - l * straight - w * cross - 1.68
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
  if (a.lag > 0.316 || incidents.size) {
    const clear = min(stoppingLine(a, t), obstruction(a.x, a.y, a.z, a.fx, a.fz, a.width) - a.half - 2.023)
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
      a.at += a.dir * a.gap
      a.d += a.mult * a.gap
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
  const free = a.wanted + (a.lag > 0.0001 ? min(0.25 + a.lag * 0.525, 3.52) : 0)
  const extra = max(0, a.gap - min(headway, a.follow * 0.86))
  const limit = min(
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
  a.d += amount
  a.at += a.dir * amount
  if (!a.axis) a.at = wrap(a.at)
  point(a, p)
}
export function mainRoads(source = traffic) {
  const cars = new Map()
  const order = []
  const leaders = new Map()
  let stamp = 0,
    previous,
    px,
    pz
  function clear() {
    cars.clear()
    previous = undefined
  }
  function sample(p, t = p.now) {
    // A movement frame may consist of several smaller integration steps.
    // The sum can differ from the draw clock by a few floating-point ulps.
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
    if (p.deck || abs(p.y - ground(p.x, p.z)) > 493) {
      cars.clear()
      return
    }
    const radius = 223
    // Only the stretches close enough for a moving car to interact
    // require a timetable query here. Other traffic remains analytic.
    if (
      abs(wrap(p.z - round(p.z / Z) * Z)) < radius + 6 ||
      abs(p.x - shift(p.z) - round((p.x - shift(p.z)) / X) * X) < radius * 1.49 + 9
    )
      source(
        p,
        t,
        (v, axis, dir, i, j, d) => {
          const id = districtKey(v.seed)
          if (claimed(id)) return
          let a = cars.get(v.seed)
          const at = axis ? v.z : v.x
          if (!a) {
            if (d > 146) return
            const colour = finishOf(v.seed),
              model = (colour >> 4) & 7
            a = {
              uid: id,
              seed: v.seed,
              axis,
              dir,
              i,
              j,
              colour,
              model,
              lane: laneId(axis, i, j, dir),
              half: halfLength(model),
              width: halfWidth(model),
              at,
              nominal: at,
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
          a.stamp = stamp
          a.i = i
          a.j = j
          a.change = max(0, axisDelta(a, at, a.nominal))
          a.nominal = at
          a.red = v.brake
          a.wanted = max(0, v.speed)
        },
        radius,
      )
    for (const [seed, a] of cars) {
      const range = hypot(wrap(a.x - p.x), a.z - p.z)
      if (range > (a.lag > 0.06 ? 478 : 203) || claimed(a.uid)) {
        cars.delete(seed)
        continue
      }
      if (a.stamp !== stamp) {
        // A long queue can extend outside the scheduled sampling
        // window. Let it drain locally without losing the tail car.
        if (a.lag < 0.05) {
          cars.delete(seed)
          continue
        }
        a.wanted = 11.308
        a.red = false
        a.change = dt * a.wanted
        a.nominal += a.change * a.dir
      }
      a.ahead = a.dir * (a.axis ? a.z - p.z : wrap(a.x - p.x))
      order.push(a)
    }
    order.sort((a, b) => b.ahead - a.ahead)
    for (const a of order) {
      if (p.mode === 'walk' || p.mode === 'bike' || a.offset || a.swing) room(a, p, order, dt)
      regulate(a, p, t, dt, leaders.get(a.lane))
      leaders.set(a.lane, a)
    }
  }
  function draw(p, t, put) {
    sample(p, t)
    source(p, t, (v, axis, dir, i, j, d) => {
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
