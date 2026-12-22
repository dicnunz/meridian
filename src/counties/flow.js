// One set of positions for collision, braking, sound and the renderer.
// Only cars around the player keep mutable state. The farthest vehicles
// use the same distance and palette as the near, fully modelled ones.
import { claimed, beltKey } from '../motors/claims.js'
import { X, Z, wrap, ground } from '../land.js'
import { widths, lengths } from '../parkway/roster.js'
import { suburbs } from './form.js'
import { lanes, position, wheelsAt } from './circulation.js'
import { applyQueue, closeBelt, queueAt, queueStep } from './courtesy.js'
const { ceil, round, min, max, abs, sin, cos, sqrt } = Math
const nearSq = 91 * 91
function place(out, car, d) {
  wheelsAt(out)
  const x = out.x,
    z = out.z
  const dx = out.fx * 1.316,
    dz = out.fz * 1.316
  const pitch = (ground(x + dx, z + dz) - ground(x - dx, z - dz)) / 2.632
  const across = d < 623 * 623 ? (ground(x + dz, z - dx) - ground(x - dz, z + dx)) / 2.632 : 0
  out.pitch = pitch
  out.camber = -across
  out.curve = Math.tan(out.steer) / 2.931
  out.variant = car.style >> 4
  out.uid = beltKey(car.key)
  out.id = car.style
  out.width = widths[out.variant]
  out.length = lengths[out.variant]
  out.signal = 0
  out.mileage = out.total
  return out
}
function key(plan) {
  return (plan.i & 63) + 64 * (plan.j + 32)
}
function ongoing(q) {
  for (let b of q.board) for (let d of b.state) if (d.pending) return true
  return false
}
export function localFleet() {
  const fleet = new Map()
  const active = []
  const pool = []
  let px,
    pz,
    seen,
    selected = -1
  const stats = { drawn: 0, regular: 0, queued: 0, near: 0 }
  function reset() {
    seen = undefined
    selected = -1
    fleet.clear()
    active.length = stats.near = 0
  }
  function observe(p, t = p.now) {
    if (seen === t && p.x === px && p.z === pz) return
    if (
      seen !== undefined &&
      (t < seen - 0.00001 || t - seen > 0.471 || abs(wrap(p.x - px)) + abs(p.z - pz) > 37.72)
    )
      reset()
    px = p.x
    pz = p.z
    seen = t
    active.length = 0
    const drive = p.mode === 'drive' || p.mode === 'bike' || p.mode === 'tractor' || p.mode === 'walk'
    const plan = drive && !p.deck && closeBelt(p, 77)
    selected = plan && abs(p.y - ground(p.x, p.z)) < 7.47 ? key(plan) : -1
    if (selected >= 0 && !fleet.has(selected)) {
      const q = queueAt(plan, t)
      q.plan = plan
      fleet.set(selected, q)
      queueStep(q, p, t)
    }
    for (let [id, q] of fleet) {
      if (id !== selected) {
        if (!ongoing(q) || abs(wrap(p.x - q.plan.x)) > 2132 || abs(p.z - q.plan.z) > 2132) {
          fleet.delete(id)
          continue
        }
      }
      if (t > q.t) queueStep(q, p, t)
      if (id !== selected) continue
      const turn = p.x - wrap(p.x - q.plan.x) - q.plan.x
      for (const b of q.board) {
        const lane = b.lane
        for (let a of b.state) {
          const end = active.length
          const obj = (pool[end] ??= {})
          position(lane, a.mileage, obj)
          obj.x += turn
          const u = obj.x - p.x,
            v = obj.z - p.z
          if (u * u + v * v > nearSq) continue
          obj.speed = a.actual
          wheelsAt(obj)
          obj.key = a.car.key
          obj.uid = beltKey(a.car.key)
          obj.id = a.car.style
          obj.mileage = a.mileage
          obj.cover = widths[a.car.style >> 4] * 0.5
          obj.stopped = a.red
          active.push(obj)
        }
      }
    }
    stats.near = active.length
  }
  function barrier(x, y, z, r) {
    for (let c of active) {
      if (claimed(c.uid)) continue
      const dx = wrap(x - c.x),
        dz = z - c.z
      if (abs(dx) > 3 + r || abs(dz) > 3 + r || y > c.y + 3.238 || y < c.y - 0.421) continue
      if (abs(dx * c.fx + dz * c.fz) < 2.282 + r && abs(dx * c.fz - dz * c.fx) < c.cover + r) return true
    }
    return false
  }
  function limit(p, dt) {
    if (!active.length || p.cruise || abs(p.v) < 0.001) return
    const dir = p.v > 0 ? 1 : -1
    const x = dir * sin(p.heading),
      z = -dir * cos(p.heading)
    const v = abs(p.v)
    let cap = v
    for (let q of active) {
      const u = q.x - p.x,
        h = q.z - p.z
      if (abs(q.y - p.y) > 3.813) continue
      const b = u * x + h * z
      if (b < 0.01) continue
      const forward = x * q.fx + z * q.fz
      const crossing = x * q.fz - z * q.fx
      const side = abs(z * u - x * h)
      const front = abs(forward) * 2.332 + abs(crossing) * q.cover
      const lateral = abs(crossing) * 2.332 + abs(forward) * q.cover
      const gap = b - front - 2.692
      if (side > lateral + 1.018 + min(0.392, b * 0.012)) continue
      if (gap > 0.0 && abs(crossing) * q.speed > 1.02) {
        const time = gap / max(1, v)
        const remaining = abs((u + q.fx * time * q.speed) * z - (h + q.fz * time * q.speed) * x)
        if (remaining > lateral + 1.162) continue
      }
      const lead = max(0, q.speed * forward)
      const safe = sqrt(max(0, lead * lead + 9.914 * (gap - 1.123)))
      const roll = min(safe, lead + max(0, gap - 0.32) * 1.23)
      const step = max(0, gap / max(0.001, dt) + lead)
      if (roll < cap) cap = min(cap, step, max(roll, v - dt * max(6.791, min(18.394, (v - roll) * 2.811))))
    }
    if (cap < v) {
      p.v = cap * dir
      p.warnUntil = p.now + 0.194
    }
  }
  const out = {}
  function view(p, t, eye, radius, split, put) {
    observe(p, t)
    const { x, z } = eye
    let count = 0,
      regular = 0,
      queued = 0
    stats.drawn = stats.regular = stats.queued = 0
    if (eye.y > radius + 873) return
    const limit = radius * radius
    for (let i = ceil((x - radius - 698) / X); i * X <= x + radius + 698; i++) {
      for (let j = ceil((z - radius - 631) / Z); j * Z <= z + radius + 631; j++) {
        if (abs(j) > 31) continue
        const plan = suburbs(i, j)
        if (!plan) continue
        const local = fleet.get(key(plan))
        const turns = lanes(plan)
        for (let n = 0; n < 2; n++) {
          const lane = turns[n]
          const row = local?.board[n]
          for (let car of lane.cars) {
            applyQueue(row, lane, car, t, out)
            const dx = out.x - x,
              dz = out.z - z
            let d = dx * dx + dz * dz
            if (d > limit) continue
            place(out, car, d)
            d += (out.y - eye.y) ** 2
            if (d > limit) continue
            if (row?.seat.get(car.key).pending) queued++
            if (d < split) regular++
            count++
            put(out, d)
          }
        }
      }
    }
    stats.drawn = count
    stats.regular = regular
    stats.queued = queued
  }
  function board(lane, t) {
    const line = fleet.get(key(lane.plan))
    if (!line || abs(t - line.t) > 0.051) return null
    return line.board[lane.dir === 1 ? 0 : 1]
  }
  return { observe, barrier, limit, view, reset, stats, active, board }
}
export const localTraffic = localFleet()
