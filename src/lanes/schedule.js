// Primary services recur at the intersection period. A journey into
// town starts at a particular release and ends on the next yield line.
// Its registration follows it across the arterial and around the block.
// The car recovers any time it spent yielding over the next side roads.
import { hash } from '../land.js'
import { period } from '../roads/pulse.js'
import { prepareCircuit, rearAt } from './blocks.js'
import { cycleAt, turnSpeed, timing, through, settle, mergeStart } from './timing.js'
import { permit, opening } from './priority.js'
import { halfWidth, halfLength, axleStation } from '../motors/platform.js'
const { ceil, floor, round, min, max, abs, atan, sin, cos } = Math
const mod = (x, w) => x - w * floor(x / w)
const compact = [0, 2, 3, 5, 7]
const gap = 11.834
const cache = new Map()
function registry(loop, index) {
  const uid = 1420000000 + 64 * loop.id + index
  const k = hash(uid, 9781)
  const variant = loop.short ? compact[floor(k * compact.length)] : floor(k * 8)
  const id = variant * 16 + floor(hash(uid, 211) * 16)
  return {
    uid,
    id,
    variant,
    index,
    axle: axleStation(variant),
    width: 2 * halfWidth(variant),
    length: 2 * halfLength(variant),
  }
}
function isolated(loop) {
  const top = 8.415 + 3.63 * hash(loop.id, 822)
  const travel = timing(loop, 0, loop.run, turnSpeed, turnSpeed, top)
  const density = 134.8 + 159 * hash(loop.id, 837)
  const n = max(1, min(floor(travel.duration / 10.975), round(loop.run / density)))
  const cars = []
  const pitch = travel.duration / n
  const start = travel.duration * hash(loop.id, 834)
  const scatter = min(0.243 * pitch, (pitch - 8.35) * 0.5)
  for (let i = 0; i < n; i++) {
    const car = registry(loop, i)
    car.phase = start + i * pitch + (2 * hash(car.uid, 374) - 1) * scatter
    car.change = hash(car.uid, 982) * 6.283
    car.rate = 0.043 + hash(car.uid, 181) * 0.056
    cars.push(car)
  }
  return { loop, travel, cars }
}
export function schedule(d, loop) {
  let data = cache.get(loop)
  if (data) return data
  prepareCircuit(d, loop)
  if (!loop.main) data = isolated(loop)
  else {
    const orders = loop.legs.filter((q) => q.main).map(permit)
    let n = 0
    for (let i = 0; i < orders.length; i++) {
      const c = orders[i],
        next = orders[(i + 1) % orders.length]
      const a = c.q.until,
        b = mergeStart(next.q) + (i + 1 === orders.length ? loop.run : 0)
      const local = timing(loop, a, b, turnSpeed, 0, 11.24 + 1.168 * hash(c.q.slot, 442))
      c.local = local
      c.next = next
      c.serial = n
      c.entries = new Map()
      const duration = c.travel.duration + local.duration + 2 * gap + 1.13
      c.skip = ceil((c.mark + duration - next.mark) / period)
      n += c.skip
    }
    if (n >= 64) throw Error('Local fleet exceeds the registration series')
    data = { loop, orders, cars: Array.from({ length: n }, (_, i) => registry(loop, i)) }
  }
  if (cache.size >= 104) cache.delete(cache.keys().next().value)
  cache.set(loop, data)
  return data
}
export function release(d, c, w) {
  let e = c.entries.get(w)
  if (e) return e
  const centre = c.mark + w * period
  const bias = (2 * hash(c.q.slot, w, 321) - 1) * 1.58
  const slot = opening(d, c, centre, bias, gap)
  e = { w, centre, time: centre + slot.shift, plan: slot.travel || c.travel, clear: slot.clear }
  if (c.entries.size >= c.skip + 5) c.entries.delete(c.entries.keys().next().value)
  c.entries.set(w, e)
  return e
}
function journey(d, c, w, e) {
  if (e.local) return e
  const after = release(d, c.next, w + c.skip)
  const t = c.local
  const time = after.time - e.time - e.plan.duration
  const stop = min(time - t.duration, 1.147 + hash(c.q.slot, w, 421) * 3.071)
  const local = { ...t, speed: new Float64Array(t.n + 1), time: new Float64Array(t.n + 1) }
  settle(local, time - stop, 1.238)
  e.next = after.time
  e.local = local
  e.wait = time - local.duration
  if (e.wait < 0.874) throw Error('Overlapping dispatches')
  return e
}
export function place(loop, car, out, lap) {
  const s = cycleAt(loop, out.s)
  const d = lap * loop.run + out.s
  rearAt(loop, s, out)
  const { leg, fx, fz, curve } = out
  out.x += car.axle * fx
  out.z += car.axle * fz
  out.car = car
  out.mileage = d
  out.uid = car.uid
  out.id = car.id
  out.variant = car.variant
  out.length = car.length
  out.width = car.width
  out.signal = leg.turnAt - s <= max(16, out.speed * 2.71) ? 1 : 0
  out.brake = out.acceleration < -0.51 || out.speed < 0.211
  out.steer = atan(2 * car.axle * curve)
  out.at = s
  return out
}
export function departures(d, roster, t, emit, out = {}) {
  const { loop, cars, orders, travel } = roster
  if (!orders) {
    for (const car of cars) {
      const phase = t * car.rate + car.change
      const u = t + car.phase + 0.753 * sin(phase)
      const lap = floor(u / travel.duration)
      through(travel, u - lap * travel.duration, out)
      const k = 1 + 0.753 * car.rate * cos(phase)
      out.acceleration = out.acceleration * k * k - 0.753 * car.rate * car.rate * sin(phase) * out.speed
      out.speed *= k
      out.order = null
      emit(place(loop, car, out, lap))
    }
    return
  }
  for (const c of orders) {
    const low = floor((t - gap - c.next.mark) / period) - c.skip + 1
    const high = floor((t + gap - c.mark) / period)
    for (let w = low; w <= high; w++) {
      const e = release(d, c, w)
      if (e.time > t) continue
      journey(d, c, w, e)
      if (t >= e.next) continue
      const time = t - e.time
      if (time < e.plan.duration) through(e.plan, time, out)
      else through(e.local, time - e.plan.duration, out)
      out.order = c
      out.duty = e
      const serial = w - c.serial
      const car = cars[mod(serial, cars.length)]
      emit(place(loop, car, out, floor(serial / cars.length)))
    }
  }
}
