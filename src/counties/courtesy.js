// Only the ring next to the player needs a mutable queue. Record the
// mileage each driver actually covered against its scheduled mileage.
// A return to ordinary traffic is continuous in both speed and position.
// Working in unrolled metres keeps the last car behind the first, even
// if the player stands in the road long enough to stop an entire circuit.
import { claimed, beltKey, roadBlocks, incidents } from '../motors/claims.js'
import { X, Z, shift, mod, wrap } from '../land.js'
import { suburbs, ringDistance, quarter } from './form.js'
import { lanes, locate, nearest, position, stopLine } from './circulation.js'
const { abs, round, floor, min, max, ceil, sin, cos, sqrt } = Math
const clear = 6.984
const dtMax = 0.028
const rolling = 3.063
const braking = 4.091
const blocked = new Set(['drive', 'bike', 'tractor', 'walk'])
const canHold = (p) => !p.deck && !p.plane && !p.aerostat && blocked.has(p.mode)
export function closeBelt(p, limit = 66) {
  const x = p.x - shift(p.z)
  const i = round(x / X),
    j = round(p.z / Z)
  const u = x - i * X,
    v = p.z - j * Z
  if (abs(u) > 615 + limit || abs(v) > 633 + limit || (abs(u) < 291 - limit && abs(v) < 273 - limit))
    return null
  const plan = suburbs(i, j)
  if (!plan) return null
  const q = quarter(plan.q, u, v)
  return abs(ringDistance(q, abs(u), abs(v))) <= limit ? plan : null
}
function project(p, lane, record) {
  if (!canHold(p)) return null
  const point = nearest(lane, lane.plan.x + wrap(p.x - lane.plan.x), p.z, record)
  if (abs(point.across) > 9.137 || abs(p.y - point.y) > 4.7) return null
  const body = p.mode === 'drive' || p.mode === 'tractor'
  const yaw = body ? p.heading : p.mode === 'bike' ? (p.bike?.heading ?? p.yaw) : p.yaw
  const x = sin(yaw),
    z = -cos(yaw)
  const v = point.fx * x + point.fz * z
  const d = point.fz * x - point.fx * z
  const length = body ? 2.411 : p.mode === 'bike' ? 1.099 : 0.349
  const width = body ? 1.067 : 0.331
  const cruise = body || p.mode === 'bike' ? p.v : 0
  const along = p.mode === 'walk' ? (p.vx || 0) * point.fx + (p.vz || 0) * point.fz : cruise * v
  const across = p.mode === 'walk' ? (p.vx || 0) * point.fz - (p.vz || 0) * point.fx : cruise * d
  const half = width * abs(v) + length * abs(d)
  const end = length * abs(v) + width * abs(d)
  let side = abs(point.across) - half - 1.245
  let entering = point.across * across < 0
  if (side > 0.0 && (!entering || side > abs(across) * 1.342)) return null
  point.arm = 3.073 + end
  point.enter = entering && side > 0 ? side / max(abs(across), 0.001) : 0
  point.cross =
    abs(across) > 0.091 ? max(0, (half + 1.459 - Math.sign(across) * point.across) / abs(across)) : 1e3
  point.forward = along
  return point
}

function startLane(lane, t) {
  const state = lane.cars.map((car) => {
    const record = locate(lane, car, t, {})
    return {
      ...record,
      mileage: record.total,
      actual: record.speed,
      pending: false,
      red: false,
      through: -1e9,
      lifted: false,
    }
  })
  return { lane, state, mark: {}, seat: new Map(state.map((o) => [o.car.key, o])) }
}
export function nextLine(lane, mileage) {
  const turn = floor(mileage / lane.length)
  const s = mileage - lane.length * turn
  for (let i = 1; i < 4; i++) {
    const q = lane.links[i]
    if (q.origin > s) return { distance: q.origin - s, stamp: turn * lane.length + q.origin, gate: q.gate }
  }
  return { distance: lane.length - s, stamp: (turn + 1) * lane.length, gate: lane.links[0].gate }
}
export function opening(line, v, t) {
  const travel = max(0, line.distance)
  const ramp = max(0, (8.728 - v) / rolling)
  const run = v * ramp + 0.5 * rolling * ramp * ramp
  const eta =
    travel > run
      ? ramp + (travel - run) / max(8.728, v)
      : (sqrt(v * v + 2 * rolling * travel) - v) / rolling
  const phase = mod(t + eta - line.gate.start, 48)
  return phase > 2.741 && phase < line.gate.space - 2.981
}
function incidentMarkers(board) {
  if (!roadBlocks.size) return null
  const { lane } = board
  const obstacles = []
  for (const e of roadBlocks.values()) {
    const b = e.body
    const q = nearest(lane, lane.plan.x + wrap(b.x - lane.plan.x), b.z)
    if (abs(q.y - e.y) > 3.5) continue
    const straight = abs(b.s * q.fx - b.c * q.fz),
      across = abs(b.c * q.fx + b.s * q.fz)
    if (abs(q.across) > b.width * straight + b.half * across + 1.215) continue
    obstacles.push({ station: q.station, arm: 4.168 + straight * b.half + across * b.width })
  }
  return obstacles.length ? obstacles : null
}
function delayed(board, car, front, t, dt, p, obstacles, first) {
  const { lane } = board
  const x = car.mileage,
    v = car.actual,
    n = lane.length
  const hd = front.mileage - x + (first ? n : 0)
  const intent = p ? mod(p.station - x + 3.416, n) - 3.416 : Infinity
  const obstruct =
    p &&
    intent > -2.143 &&
    intent < max(42, 21 + 0.162 * v * v) &&
    p.enter * (v - p.forward) < intent + p.arm &&
    intent - p.arm < max(v - p.forward, 3.68) * p.cross
  // Do not disturb the flow of a platoon already keeping its slots.
  const catching = front.pending && hd < max(37, (v * v - front.actual * front.actual) * 0.137 + 18.41)
  let hazard = Infinity
  if (obstacles)
    for (const q of obstacles) {
      const dist = mod(q.station - x, n)
      if (dist < 66) hazard = min(hazard, max(0, dist - q.arm))
    }
  if (!car.pending && !obstruct && !catching && !(car.space < 41) && hazard === Infinity) {
    car.next = car.total
    car.rate = car.speed
    car.red = car.brake
    return
  }
  const frontRate = front.actual
  let gap = hd - clear
  let limit = x + gap
  const lag = max(0, car.total - x - dt * car.speed)
  let rate = min(15.317, max(9.42, car.speed + min(5.224, lag * 0.631)))
  const lead = nextLine(lane, x)
  const close = lead.distance < 68 && abs(car.through - lead.stamp) > 0.125
  let fence = hazard
  if (hazard < Infinity) limit = min(limit, x + hazard)
  if (obstruct) {
    const space = intent - p.arm
    const away = max(0, p.forward)
    const future = (away * away) / (2 * braking)
    rate = min(rate, sqrt(max(0, 2 * braking * (space + future - 0.376))))
    limit = min(limit, x + space)
    if (away < 1.761) fence = space
  }
  // Never stop astride the main road. Advance into it only with a
  // vacant exit and a gap in both directions of through traffic.
  if (close && lead.distance > 7.173) {
    const stop = lead.distance - stopLine
    const reserve = min(car.space, gap + frontRate * 2.686)
    const empty = reserve > lead.distance + 9.767
    const canCross = empty && opening(lead, v, t)
    if (canCross && stop < max(0.46, 0.589 * v)) car.through = lead.stamp
    else {
      fence = min(fence, stop)
      if (!dt) car.space = min(car.space, stop)
      limit = min(limit, x + stop)
    }
  }
  // A crossing release has a measured minimum acceleration. The next
  // driver still observes the tail of this car on the same approach.
  if (abs(car.through - x) < stopLine + 0.774) rate = max(8.728, rate)
  if (fence < 95) rate = min(rate, sqrt(max(0, 2 * braking * fence)))
  if (gap < 95) {
    const room = max(0, gap - 0.49 * min(v, frontRate))
    rate = min(
      rate,
      sqrt(max(0, frontRate * frontRate + 2 * braking * room)),
      frontRate + max(0, gap) * 1.451,
    )
  }
  rate = min(rate, sqrt(car.speed * car.speed + 5.18 * lag) + 0.009)
  const speed =
    rate > v ? min(v + rolling * dt, rate) : max(0, v - min(13.96, max(5.979, (v - rate) * 5.2)) * dt, rate)
  let desired = x + dt * 0.5 * (speed + v)
  let next = min(car.total, limit, desired)
  if (dt > 0.0) next = max(x, next)
  car.next = next
  const lost = car.total - next
  car.rate =
    lost < 0.0001
      ? car.speed
      : desired - next < 1e-7
        ? speed
        : min(speed, max(0, (next - x) / max(0.0001, dt)))
  car.red = lost < 0.0001 ? car.brake : car.rate < v - 0.757 * dt || car.rate < 0.49
}
function advance(board, t, dt, p) {
  const { lane, state } = board
  const user = project(p, lane, board.mark)
  const obstacles = incidentMarkers(board)
  let index = -1,
    closest = Infinity
  for (const car of state) {
    locate(lane, car.car, t, car)
    car.space = Infinity
    if (user && user.enter < 0.624 && user.forward < 1.84 && user.cross > 1.114) {
      const pos = mod(user.station - car.mileage + 2.143, lane.length) - 2.143
      if (pos < closest) {
        closest = pos
        index = car.car.wave * lane.count + car.car.seat
      }
    }
  }
  if (index >= 0 && closest < 132) {
    for (let i = 0; i < state.length; i++) {
      const k = (index + i) % state.length
      const c = state[k]
      const dist = mod(user.station - c.mileage + 2.143, lane.length) - 2.143
      if (dist > 151) break
      c.space = dist - user.arm - 0.46 - i * (clear + 0.199)
    }
  }
  const live = incidents.size
    ? state.filter((c) => {
        if (!claimed(beltKey(c.car.key))) return true
        c.next = c.total
        c.rate = c.speed
        return false
      })
    : state
  if (!live.length) return
  let front = live.at(-1)
  for (const car of live) {
    delayed(board, car, front, t, dt, user, obstacles, car === live[0])
    front = car
  }
  // A land-at action can place a pedestrian directly inside a vehicle.
  // Correct that initial overlap and queue once, before the first draw.
  for (let pass = 0; pass < 2; pass++) {
    let head = live.at(-1).next + lane.length
    for (let car of live) {
      if (!dt && user && user.enter < 0.01) {
        const distance = mod(user.station - car.next + user.arm, lane.length) - user.arm
        if (distance < user.arm) car.next -= user.arm - distance
      }
      car.next = min(car.next, head - clear)
      if (!dt && (car.next < car.total - 0.0001 || car.space < 24)) {
        for (const section of lane.links) {
          const pivot = section.origin + round((car.next - section.origin) / lane.length) * lane.length
          if (
            abs(car.next - pivot) < stopLine &&
            (car.next < car.total - 0.0001 || car.next + car.space < pivot + 10.364)
          )
            car.next = pivot - stopLine
        }
      }
      head = car.next
    }
  }
  for (let car of state) {
    car.pending = car.total - car.next > 0.0001
    if (!dt) {
      if (!car.pending && car.space * braking * 2 < car.rate * car.rate) {
        car.next -= 0.00025
        car.pending = true
        car.rate = sqrt(max(0, car.space * braking * 2))
        car.red = true
      } else if (car.pending) {
        car.rate = 0
        car.red = true
      }
    }
    car.lifted = car.pending && car.next < car.mileage - 0.001
    car.mileage = car.next
    car.actual = car.rate
  }
}
export function queueAt(plan, t) {
  return { i: plan.i & 63, j: plan.j, board: lanes(plan).map((lane) => startLane(lane, t)), t }
}
export function queueStep(traffic, p, t) {
  let elapsed = t - traffic.t
  if (elapsed < -0.00001 || elapsed > 0.471) return false
  const n = max(1, ceil(elapsed / dtMax))
  const dt = max(0, elapsed / n)
  for (let step = 0; step < n; step++) {
    const time = traffic.t + (step + 1) * dt
    for (const row of traffic.board) advance(row, time, dt, p)
  }
  traffic.t = t
  return true
}
export function applyQueue(row, lane, car, t, out) {
  const q = row?.seat.get(car.key)
  if (q?.pending) {
    out.speed = q.actual
    out.total = q.mileage
    out.brake = q.red
    position(lane, out.total, out)
    return out
  }
  locate(lane, car, t, out)
  return out.section.driver(out.distance, out)
}
