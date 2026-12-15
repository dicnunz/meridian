// Each carriageway follows the actual kerb inside the road markings.
// Measure the roll of the meridian, too. Before that shear, a quadrant
// is two tangent straights and a circular arc. After it the arc is not
// quite round and a kilometre on the chart is rarely one on the clock.
import { shift, ground, hash, mod } from '../land.js'
import { path, startAt } from '../traffic.js'
const { abs, max, min, floor, round, ceil, sin, cos, atan2, hypot, sqrt, PI } = Math

const plans = new WeakMap()
const every = 48
export const wheelTrack = 2.073
export const stopLine = 12.827
const pitch = 8.571
const traverse = 8.728
const slowdown = (2 * stopLine) / traverse
const recovery = traverse / slowdown
const green = 15.36
const side = [-1, 1]
const axes = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

// All groups on the existing arterial are repetitions of the same
// 48-second pattern. Solve each trajectory at the crossing itself.
// Passing through the largest common gap prevents a second, unrelated
// green cycle from sending a van through the side of a through car.
function windowAt(plan, axis, spot) {
  const times = [],
    offset = startAt(plan.i, plan.j)
  for (let dir of side)
    for (let k = 0; k < 4; k++) {
      let lo = -72,
        hi = 72
      const x = spot + (axis ? 0 : shift(plan.z + 2.04 * dir) - shift(plan.z))
      const s = dir * x
      for (let n = 0; n < 24; n++) {
        const t = (lo + hi) * 0.5
        if (path(axis, k, dir, true, offset, t) < s) lo = t
        else hi = t
      }
      const depart = axis * 24 + 3.31 + 3.83 * k + (dir > 0 ? 1.31 : 0)
      times.push(mod(lo + depart, every))
    }
  times.sort((a, b) => a - b)
  let start = 0,
    space = -1
  for (let k = 0; k < times.length; k++) {
    const size = (times[k + 1] ?? times[0] + every) - times[k]
    if (size > space) {
      start = times[k]
      space = size
    }
  }
  return { start, space, axis, spot }
}

function curve(plan, start, dir) {
  const end = mod(start + dir, 4)
  const [ax, az] = axes[start],
    [bx, bz] = axes[end]
  const q = plan.q[(ax + bx > 0 ? 1 : 0) + (az + bz > 0 ? 2 : 0)]
  const radius = q.bend - dir * wheelTrack
  const w = (ax ? q.w : q.h) - dir * wheelTrack
  const h = (ax ? q.h : q.w) - dir * wheelTrack
  const straight = h - radius
  const arc = PI * 0.5 * radius
  const long = w - radius
  const chart = straight + arc + long
  const spot = w * (ax + az)
  const gate = windowAt(plan, start % 2, spot)
  const count = ceil(chart / 3.717)
  const stride = chart / count
  const meters = new Float64Array(count + 1)
  function locate(d, out, bias = 0) {
    const s = d - straight
    let a = w,
      b = d,
      dx = 0,
      dy = 1,
      bend = 0
    if (s > 0) {
      if (s < arc) {
        const t = s / radius
        const u = cos(t),
          v = sin(t)
        a = long + radius * u
        b = straight + radius * v
        dx = -v
        dy = u
        bend = -dir / radius
      } else {
        a = chart - d
        b = h
        dx = -1
        dy = 0
      }
    }
    const x = a * ax + b * bx
    const y = a * az + b * bz
    const du = ax * dx + bx * dy
    const dv = az * dx + bz * dy
    const z = plan.z + y + du * bias
    out.x = plan.x + x - dv * bias + shift(z)
    out.z = z
    out.u = x - dv * bias
    out.v = y + du * bias
    out.du = du
    out.dv = dv
    out.bend = bend
    out.chart = d
    return out
  }
  let a = {},
    b = {}
  locate(0, a)
  for (let i = 1; i <= count; i++) {
    locate(i * stride, b)
    const dx = b.x - a.x,
      dz = b.z - a.z
    meters[i] = meters[i - 1] + sqrt(dx * dx + dz * dz)
    const t = a
    a = b
    b = t
  }
  const length = meters[count]
  function driver(distance, out, bias = 0) {
    let lo = 0,
      hi = count
    while (hi - lo > 1) {
      const m = (lo + hi) >>> 1
      if (distance >= meters[m]) lo = m
      else hi = m
    }
    const f = (distance - meters[lo]) / (meters[hi] - meters[lo])
    return locate((lo + f) * stride, out, bias)
  }
  function nearest(u, v) {
    const a = ax * u + az * v,
      b = bx * u + bz * v
    if (a < 0 || b < 0) return -1
    const s = b < straight ? b : a < long ? chart - a : straight + radius * atan2(b - straight, a - long)
    const t = s / stride
    const i = min(count - 1, floor(t))
    return meters[i] + (meters[i + 1] - meters[i]) * (t - i)
  }
  return {
    plan,
    gate,
    dir,
    start,
    end,
    straight,
    long,
    arc,
    radius,
    length,
    chart,
    driver,
    locate,
    nearest,
  }
}

// True tangent, change in heading per metre and suspension lean. Only
// evaluated for drivers that are about to be drawn or tested.
export function wheelsAt(out) {
  const { du, dv, z } = out
  const a = shift(z - 0.733),
    b = shift(z + 0.733)
  const tangent = (b - a) / 1.466
  const dx = du + tangent * dv
  const norm = sqrt(dx * dx + dv * dv)
  const dd = (b + a - 2 * shift(z)) / (0.733 * 0.733)
  const curvature = (out.bend - dd * dv * dv * dv) / (norm * norm * norm)
  const force = curvature * out.speed * out.speed
  out.y = ground(out.x, out.z)
  out.fx = dx / norm
  out.fz = dv / norm
  out.angle = atan2(dx, dv)
  out.steer = Math.atan(curvature * 2.931)
  out.lean = min(0.073, max(-0.073, 0.0131 * force))
  return out
}
function laneOf(plan, dir) {
  const links = axes.map((_, k) => curve(plan, mod(dir * k, 4), dir))
  const free = min(...links.map((q) => q.gate.space))
  const spacing = 2.899 + 0.242 * hash(plan.i & 63, plan.j, 751 + dir)
  const seed = floor(plan.seed * 146831)
  const count = max(
    2,
    min(3 + floor(2.631 * plan.growth + 2.36 * hash(seed, dir, 428)), 1 + floor((free - 7.418) / spacing)),
  )
  const span = (count - 1) * spacing
  const table = []
  for (let q of links) {
    const w = q.gate
    const margin = (w.space - span) * 0.5
    const aperture = max(0, min(6.1, margin - 3.559))
    w.phase = mod(w.start + margin + (2 * hash(seed, q.start + 162, dir) - 1) * aperture, every)
    w.wait = 1.801 + 2.632 * hash(seed, q.start + 71, dir)
  }
  let duration = 0,
    length = 0
  const lead = links[0].gate.phase
  for (let k = 0; k < 4; k++) {
    const q = links[k],
      next = links[(k + 1) & 3]
    const first = q.gate.phase
    const target = q.length / (10.273 + 1.742 * hash(seed, 162, dir)) + 7.441
    const dwell = next.gate.wait
    const difference = next.gate.phase - first
    let durationHere = difference + every * round((target - difference) / every)
    if (durationHere < q.length / 13.282 + 12.37) durationHere += every
    q.begin = duration
    q.origin = length
    q.seconds = durationHere
    q.row = []
    for (let j = 0; j < count; j++) {
      const stop = stopLine + j * pitch
      const open = durationHere - slowdown - (j * pitch) / traverse
      const wait = dwell + 0.38 * j
      const arrive = open - wait
      const brake = arrive - slowdown
      const cruise = q.length - stop - stopLine - green
      const run = brake - green / traverse
      const ramp = min(11.38, run * 0.366)
      const peak = (cruise - traverse * ramp) / (run - ramp)
      const gain = (peak - traverse) / ramp
      q.row.push({ stop, open, wait, arrive, brake, run, ramp, peak, gain })
    }
    duration += durationHere
    length += q.length
  }
  const batches = round(duration / every)
  const id = ((plan.i & 63) + 64 * (plan.j + 32)) * 512 + (dir === 1 ? 256 : 0)
  const cars = []
  for (let wave = 0; wave < batches; wave++)
    for (let seat = 0; seat < count; seat++) {
      const key = id + wave * 12 + seat
      const style = floor(hash(key, 2817, 997) * 128)
      const first = lead + seat * spacing + every * wave
      cars.push({ key, style, first, seat, wave })
    }
  return { plan, links, cars, duration: batches * every, length, dir, count, spacing, lead, batches, id }
}
export function lanes(plan) {
  let directions = plans.get(plan)
  if (!directions) {
    directions = [laneOf(plan, 1), laneOf(plan, -1)]
    plans.set(plan, directions)
  }
  return directions
}
export function ride(q, j, t, out = {}) {
  const r = q.row[j]
  let d = 0,
    v = traverse
  if (t < green / traverse) d = t * traverse
  else if (t < r.brake) {
    const elapsed = t - green / traverse
    const left = r.brake - t
    if (elapsed < r.ramp) {
      v += r.gain * elapsed
      d = green + elapsed * (traverse + 0.5 * r.gain * elapsed)
    } else if (left < r.ramp) {
      v += r.gain * left
      d = q.length - r.stop - stopLine - left * (traverse + 0.5 * r.gain * left)
    } else {
      v = r.peak
      d = green + elapsed * r.peak - 0.5 * r.gain * r.ramp * r.ramp
    }
  } else if (t < r.arrive) {
    const remain = r.arrive - t
    v = recovery * remain
    d = q.length - r.stop - 0.5 * v * remain
  } else if (t < r.open) {
    v = 0
    d = q.length - r.stop
  } else if (t < r.open + slowdown) {
    const rise = t - r.open
    v = recovery * rise
    d = q.length - r.stop + 0.5 * v * rise
  } else {
    v = traverse
    d = q.length - traverse * (q.seconds - t)
  }
  out.distance = d
  out.speed = v
  out.brake = t > r.brake - 0.376 && t < r.open + 0.103
  out.section = q
  out.travel = q.origin + d
  return out
}
export function locate(lane, car, t, out = {}) {
  const age = t - car.first
  const laps = floor(age / lane.duration)
  const phase = age - laps * lane.duration
  const sections = lane.links
  const k =
    phase < sections[2].begin ? (phase < sections[1].begin ? 0 : 1) : phase < sections[3].begin ? 2 : 3
  const q = sections[k]
  out.turn = k
  out.local = phase - q.begin
  out.phase = phase
  out.car = car
  out.lane = lane
  out.laps = laps
  ride(q, car.seat, out.local, out)
  out.total = out.travel + laps * lane.length
  return out
}
export function position(lane, distance, out = {}, bias = 0) {
  const s = distance - lane.length * floor(distance / lane.length)
  const items = lane.links
  const k = s < items[2].origin ? (s < items[1].origin ? 0 : 1) : s < items[3].origin ? 2 : 3
  const q = items[k]
  return q.driver(s - q.origin, out, bias)
}
export function here(lane, car, t, out = {}, bias = 0) {
  locate(lane, car, t, out)
  out.section.driver(out.distance, out, bias)
  return wheelsAt(out)
}

// Nearest point to a short vehicle or pedestrian. The first projection
// is exact in the flat street chart. One perpendicular correction in
// world coordinates puts the queue marker on the actual tangent.
export function nearest(lane, x, z, out = {}) {
  const u = x - lane.plan.x - shift(z)
  const v = z - lane.plan.z
  const k = u >= 0 ? (v >= 0 ? 0 : 3) : v >= 0 ? 1 : 2
  const q = lane.links[lane.dir === 1 ? k : 3 - k]
  const d = q.nearest(u, v)
  const s = q.origin + d
  out.speed = 0
  wheelsAt(position(lane, s, out))
  const along = (x - out.x) * out.fx + (z - out.z) * out.fz
  const t = s + along
  wheelsAt(position(lane, t, out))
  out.station = t
  out.across = (x - out.x) * out.fz - (z - out.z) * out.fx
  return out
}
