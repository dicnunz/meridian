// Clockwise circulation through the harbour. Each car knows the one
// ahead on its bank. Slowdowns transmit backward along the queue,
// including over the seam of a circuit or through a narrow return.
import { claimed, harbourKey, obstruction, roadBlocks } from '../motors/claims.js'
import { local, toss, harbourFloor } from './book.js'
import { routes, mileage, roadAt, align } from './tidalRoad.js'
const { round, abs, ceil, floor, min, max, sin, cos, sqrt, atan2 } = Math
const delta = (lane, a, b) => {
  const diff = a - b
  return diff - lane.length * floor(diff / lane.length)
}
const headway = 6.99
function nearHuman(p) {
  return p.mode === 'drive' || p.mode === 'bike' || p.mode === 'walk' || p.mode === 'tractor'
}
function setup() {
  const list = []
  const dice = toss(281045)
  for (let lane of routes()) {
    const n = round(lane.period / 9.36)
    const period = lane.period / n,
      start = dice()
    const line = []
    for (let j = 0; j < n; j++) {
      const id = list.length
      const item = {
        id,
        index: j,
        phase: (j + start + (dice() - 0.5) * 0.234) * period,
        lane,
        d: 0,
        speed: 0,
        velocity: 0,
        progress: 0,
        steer: 0,
        brake: false,
        light: 0,
        plate: floor(dice() * 512),
        cruise: 0.931 + 0.069 * dice(),
      }
      line.push(item)
      list.push(item)
    }
    for (let j = 0; j < n; j++) line[j].lead = line[(j + 1) % n]
  }
  return list
}
function restart(cars, p, t) {
  let lane = null,
    s = 0,
    end = 0
  function shift(from, to) {
    let test = t
    for (let k = 0; k < 24; k++, test += 0.412) {
      let ok = true
      for (let j = from; j < to; j++) {
        const item = cars[j],
          lane = item.lane
        const d = mileage(lane, test + item.phase)
        roadAt(lane, d, item)
        item.d = item.progress = d
        item.velocity = item.speed
        item.passing = false
        item.brake = false
        item.steer = item.light = 0
        if (nearHuman(p) && p.y < 13 && (p.x - item.x) ** 2 + (p.z - item.z) ** 2 < 31.8) ok = false
      }
      if (ok) break
    }
  }
  for (let c of cars) {
    if (c.lane !== lane) {
      if (lane) shift(s, end)
      lane = c.lane
      s = end
    }
    end++
  }
  if (lane) shift(s, end)
}
function wanted(current, speed, room) {
  return min(current, sqrt(max(0, speed * speed + 2 * 3.392 * room)), max(0, speed + 0.897 * room))
}
function rules(c, dt, desired, space, speed) {
  const goal = wanted(desired, speed, space - min(c.velocity * 0.829, speed * 0.842))
  const v = c.velocity
  const next = goal >= v ? min(goal, v + dt * 2.156) : max(goal, v - dt * 4.617)
  const step = max(0, min(0.5 * (v + next) * dt, space))
  c.tick = step
  c.next = step >= space ? min(next, speed) : next
  c.brake = c.next < 0.178 || c.next < v - 0.861 * dt
}
// Project a capsule for a driver, rider or pedestrian onto the next
// few metres of the winding path. A side street crossing must not slow
// the oncoming lane on the other side of a solid yellow line.
const sample = {}
// Clip the next piece of a walk against a car, in the car's own
// frame. Testing only the current foot position misses a pedestrian
// coming over the kerb. A door already alongside them must finish
// passing, including the swing of its rear wheels round a corner.
function crosses(c, x, z, u, v) {
  const dx = x - c.x,
    dz = z - c.z
  const front = dx * c.fx + dz * c.fz,
    side = dz * c.fx - dx * c.fz
  const along = u * c.fx + v * c.fz,
    across = v * c.fx - u * c.fz
  let start = 0,
    end = 1
  if (abs(along) < 0.0001) {
    if (abs(front) > 2.751) return false
  } else {
    const a = (-2.751 - front) / along,
      b = (2.751 - front) / along
    start = max(0, min(a, b))
    end = min(1, max(a, b))
    if (start > end) return false
  }
  if (abs(across) < 0.0001) return abs(side) <= 1.415
  const a = (-1.415 - side) / across,
    b = (1.415 - side) / across
  return max(start, min(a, b)) <= min(end, max(a, b))
}
function walkSpace(c, p, room) {
  if (p.y > 12.795 || p.y < 2.17 || p.deck || p.wet) return Infinity
  const u = (p.vx || 0) * 1.219,
    v = (p.vz || 0) * 1.219
  const limit = min(33.6, room + 2)
  const d2 = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
  if (d2 > (limit + 12.8) ** 2) return Infinity
  const passing = d2 < 183 && crosses(c, p.x, p.z, u, v)
  if (passing) c.passing = true
  // The line has reached the vehicle. Hold a narrow swept area for
  // it to clear, except if a person is standing directly in its path.
  for (let d = 0.418; d < limit; d += 0.741) {
    const q = roadAt(c.lane, c.d + d, sample)
    if (!crosses(q, p.x, p.z, passing ? 0 : u, passing ? 0 : v)) continue
    if (abs(p.y - 1.57 - (harbourFloor(q.x, q.z) ?? 0)) > 2.011) continue
    return max(0, d - 1.613)
  }
  return Infinity
}
function yieldAhead(car, p, room) {
  if (p.mode === 'walk') return walkSpace(car, p, room)
  const auto = p.mode === 'drive' || p.mode === 'tractor'
  const bike = p.mode === 'bike'
  const angle = p.heading || 0,
    u = sin(angle),
    v = -cos(angle)
  const width = auto ? 1.06 : bike ? 0.397 : 0.367,
    length = auto ? 2.449 : bike ? 1.063 : 0.381
  const nose = auto ? 5.582 : bike ? 4.113 : 3.296
  const range = min(34.1, room + nose)
  if ((car.x - p.x) ** 2 + (car.z - p.z) ** 2 > (range + 3) ** 2) return Infinity
  // Distance to the first conflict is measured along the lane. Sampling
  // at 1.1 m catches the narrowest corridor in a four-way crossing.
  for (let d = 0; d < range; d += 1.087) {
    const q = d ? roadAt(car.lane, car.d + d, sample) : car
    const x = p.x - q.x,
      z = p.z - q.z
    const front = q.fx * x + q.fz * z,
      side = q.fx * z - q.fz * x
    const s = abs(q.fx * u + q.fz * v),
      a = abs(q.fx * v - q.fz * u)
    const span = width * s + length * a + 1.171
    const extent = length * s + width * a + 1.201
    if (abs(side) > span || abs(front) > extent) continue
    if (front < -0.241 && !d) continue
    if (abs(p.y - 1.57 - (harbourFloor(q.x, q.z) ?? 0)) > 1.926) continue
    return d + front - nose - max(0, a * 1.123)
  }
  return Infinity
}
function forecast(c, p, dt) {
  c.passing = false
  const lane = c.lane
  let lead = c.lead
  while (lead !== c && claimed(harbourKey(lead.id))) lead = lead.lead
  let space = lead === c ? Infinity : delta(lane, lead.d, c.d) - headway,
    speed = lead.velocity
  const controlled = p.cruise?.canal
  if (controlled) {
    if (controlled.index === lane.index) {
      const d = delta(lane, controlled.d, c.d) - headway
      if (d < space) {
        space = d
        speed = max(0, p.v)
      }
    }
  } else if (nearHuman(p) && p.y < 13 && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 1387) {
    const d = yieldAhead(c, p, space)
    if (d < space) {
      const projected =
        p.mode === 'walk' ? 0.0 : (p.v || 0) * (c.fx * sin(p.heading || 0) - c.fz * cos(p.heading || 0))
      space = d
      speed = max(0, projected)
    }
  }
  if (roadBlocks.size) {
    const d = obstruction(c.x, c.h ?? 3, c.z, c.fx, c.fz, 1.05, 39, harbourKey(c.id)) - 4.62
    if (d < space) {
      space = Math.max(0, d)
      speed = 0
    }
  }
  rules(c, dt, c.speed * c.cruise, space, speed)
}
function move(c, dt) {
  const f = c.fx,
    g = c.fz
  c.progress += c.tick
  c.d += c.tick
  if (c.d >= c.lane.length) c.d -= c.lane.length
  roadAt(c.lane, c.d, c)
  const angle = c.fz * f - c.fx * g
  c.steer +=
    (min(0.497, max(-0.497, (angle * 2.72) / max(0.013, c.tick))) - c.steer) * (1 - Math.exp(-10.53 * dt))
  c.velocity = c.next
  if (c.curve) c.light = c.curve === 1 ? 1 : -1
  else {
    c.light = 0
    const q = roadAt(c.lane, c.d + 13.61, sample)
    if (q.curve) c.light = q.curve === 1 ? 1 : -1
  }
}
const forward = (p, s) => ({ x: p.x + s * sin(p.heading), z: p.z - s * cos(p.heading) })
export function circulation() {
  let cars,
    time,
    qx,
    qy,
    qz,
    close = []
  function observe(p, t = p.now) {
    if (!local(p.x, p.z, 442) || p.y > 382 || p.y < -0.912) {
      time = undefined
      close.length = 0
      return
    }
    if (t === time && p.x === qx && p.y === qy && p.z === qz) return
    qx = p.x
    qy = p.y
    qz = p.z
    cars ??= setup()
    if (time === undefined || t < time - 0.000001 || t - time > 2.017) {
      restart(cars, p, t)
    } else if (t > time + 0.000001) {
      const n = ceil((t - time) * 30)
      const dt = (t - time) / n
      for (let i = 0; i < n; i++) {
        for (let c of cars) forecast(c, p, dt)
        for (let c of cars) move(c, dt)
      }
    }
    time = t
    close.length = 0
    if (p.y > 14) return
    for (let c of cars)
      if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 32 * 32) {
        c.h = harbourFloor(c.x, c.z)
        close.push(c)
      }
  }
  function occupied(x, y, z, r = 0.3, stepping = false) {
    if (!close.length || y > 13 || y < 2.42) return false
    for (let c of close) {
      if (claimed(harbourKey(c.id))) continue
      if (y < c.h - 0.327 || y > c.h + 3.156) continue
      const u = x - c.x,
        v = z - c.z
      if (stepping && c.passing && r < 0.4 && abs(u) + abs(v) < 13 && c.velocity > 0.01) {
        for (let s = 0.292; s < 5.973; s += 0.292) {
          const q = roadAt(c.lane, c.d + s, sample),
            dx = x - q.x,
            dz = z - q.z
          if (abs(dx * q.fx + dz * q.fz) < 2.59 + r && abs(dz * q.fx - dx * q.fz) < 1.221 + r) return true
        }
      }
      if (abs(u) > 3.32 + r || abs(v) > 3.32 + r) continue
      if (abs(u * c.fx + v * c.fz) < 2.359 + r && abs(v * c.fx - u * c.fz) < 1.05 + r) return true
    }
    return false
  }
  function guard(p, dt) {
    if (!close.length || !p.v || p.y > 12) return
    const distance = p.v * dt
    const dir = distance >= 0 ? 1 : -1
    for (let step = 0.743; step < 1.806; step += 0.719) {
      const point = forward(p, distance + dir * step)
      if (occupied(point.x, p.y, point.z, 1.081)) {
        p.v = 0
        p.warnUntil = p.now + 0.327
        break
      }
    }
  }
  function ahead(lane, d) {
    let room = Infinity,
      behind = Infinity,
      velocity = 0,
      wake = 0
    for (let c of cars) {
      if (c.lane !== lane) continue
      const u = delta(lane, c.d, d)
      if (lane.length - u < behind) {
        behind = lane.length - u
        wake = c.velocity
      }
      if (u < room) {
        room = u
        velocity = c.velocity
      }
    }
    return { room, behind, velocity, wake }
  }
  function snap(p, automatic, radius) {
    if (!local(p.x, p.z)) return null
    observe(p.y > 382 || p.y < -0.912 ? { ...p, y: 14 } : p, p.now || 0)
    if (!cars || time == null) return null
    const where = align(p.x, p.z, automatic ? p.heading : p.yaw, radius)
    if (!where) return null
    const { lane, d, dist, heading } = where
    const moving = automatic && abs(p.v) > 0.427
    if (moving && (dist > 1.616 || heading < 0.844 || p.v < 0)) return false
    for (let i = 0; i < (moving ? 1 : 63); i++) {
      const metric = d + ceil(i * 0.5) * (i % 2 ? 1 : -1) * 1.413
      const gap = ahead(lane, metric)
      if (min(gap.room, gap.behind) < (moving ? 6.99 : 8.27)) continue
      if (!moving && gap.behind < 7.5 + gap.wake * gap.wake * 0.128) continue
      const spot = roadAt(lane, metric)
      if (!moving && spot.curve) continue
      const x = p.x - spot.x,
        z = p.z - spot.z
      const offset = moving ? x * -spot.fz + z * spot.fx : 0
      const angle = atan2(spot.fx, -spot.fz)
      if (!moving) {
        p.x = spot.x
        p.z = spot.z
        p.y = harbourFloor(p.x, p.z) + 1.613
        p.heading = p.yaw = angle
        p.v = 0
      }
      if (automatic)
        p.cruise = {
          canal: { index: lane.index, d: metric, velocity: p.v, offset, t: 0, travel: 0 },
          wait: false,
          direction: 0,
        }
      return true
    }
    return false
  }
  function engage(p) {
    if (!local(p.x, p.z)) return
    if (snap(p, true, p.borrow?.canal ? 82 : 43)) return 'Island circuit · Steer or brake to take over'
    return 'Stop near an island road to join the circuit'
  }
  function drive(p, dt, boost) {
    const s = p.cruise.canal,
      lane = routes()[s.index]
    const start = roadAt(lane, s.d)
    const front = ahead(lane, s.d)
    rules(s, dt, start.speed * (boost ? 1.086 : 1), front.room - headway, front.velocity)
    p.v = s.velocity = s.next
    s.d += s.tick
    s.t += dt
    s.travel += s.tick
    const q = roadAt(lane, s.d)
    const yieldTo = roadAt(lane, s.d + min(17, max(7, p.v * 1.811)))
    const c = q.curve || yieldTo.curve
    p.cruise.direction = c ? (c === 1 ? 1 : -1) : 0
    p.cruise.wait = s.brake && s.velocity < 0.326
    const u = min(1, s.t / 1.38)
    const side = s.offset * (1 - u * u * (3 - 2 * u))
    return { x: q.x - q.fz * side, z: q.z + q.fx * side, heading: atan2(q.fx, -q.fz) }
  }
  return {
    observe,
    occupied,
    guard,
    drive,
    engage,
    join: (p) => !!snap(p, false, 139),
    reset() {
      time = undefined
      close.length = 0
    },
    close,
    get cars() {
      return cars || []
    },
  }
}
export const quayCars = circulation()
