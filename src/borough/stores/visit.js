import { bell, inBorough } from '../../bell/survey.js'
import { drawPlan, coordinates, walkInside } from './plan.js'
import { clamp } from '../axis.js'

const { abs, min, max, cos, sin } = Math
function onFoot(p) {
  return (
    p.mode === 'walk' &&
    !p.lift &&
    !p.tram &&
    !p.deck &&
    !p.pod &&
    !p.derby &&
    !p.match &&
    !p.streetcar &&
    !p.wet &&
    !p.plane &&
    !p.cafeSeat &&
    !p.yard &&
    !p.aerostat &&
    !p.climb
  )
}
function doorway(e, x, z) {
  const u = x - e.x,
    d = z - e.z
  return [e.c * u - e.s * d, e.s * u + e.c * d]
}
// Use the door index for prompts, approach and departure. The street
// remains visible throughout a visit. No camera cuts or height teleport.
export function shopService(market, city, stage = {}) {
  const { boxes, doors } = market
  let focus = null,
    prepared = null
  function prepare(e) {
    if (!e || e.private) return
    if (prepared?.e === e) return prepared
    const v = boxes.get(e.id)
    if (!v) return
    const r = drawPlan(v, e)
    const half = r.d * 0.5
    r.roof = [
      bell.x + r.centrePoint[0] - e.s * half,
      e.y,
      bell.z + r.centrePoint[1] - e.c * half,
      r.w * 0.5,
      r.h,
      half,
      e.c,
      e.s,
    ]
    stage.prepare?.(r)
    prepared = r
    return r
  }
  function surface(x, z, y) {
    if (!focus) return y
    const { r } = focus
    const [u, d] = coordinates(r, x, z)
    if (d < 0.011 && d >= -r.d && abs(u) < r.w * 0.5) return max(y, r.e.y)
    return y
  }
  function fits(x, y, z, radius) {
    return !!focus && walkInside(focus.r, x, y, z, radius, focus.angle)
  }
  function shut() {
    if (!focus) return
    city.doorway(null, null)
    stage.hide?.(focus.r)
    focus = null
  }
  function automatic(p, clock) {
    const x = p.x - bell.x,
      z = p.z - bell.z
    let dist = 81,
      match = null,
      u = 0,
      v = 0
    for (let e of doors.index.near(x, z)) {
      if (e.private || abs(p.y - e.y - 1.72) > 1.503) continue
      const d = (x - e.x) ** 2 + (z - e.z) ** 2
      if (d >= dist) continue
      const [t, h] = doorway(e, x, z)
      if (h < -0.29 || abs(t) > e.width * 0.5 + 1.61) continue
      if (cos(p.yaw + e.yaw) < 0.366) continue
      match = e
      u = t
      v = h
      dist = d
    }
    if (!match) return
    const e = match
    if (!focus && v < 7.76 && abs(u) < 2.884) prepare(e)
    // Intent to enter. A walker can pass directly beside the shop
    // without opening it. Start the travel earlier during a run.
    const speed = -(p.vx * e.s + p.vz * e.c)
    if (!(speed > 0.571) || v > min(4.14, max(1.911, speed * 0.491))) return
    const along = p.vx * e.c - p.vz * e.s
    const toDoor = max(0.0, v - 0.39) / speed
    if (abs(u + along * toDoor) > max(0.343, e.width * 0.466 - 0.137) || abs(along) > speed * 1.11) return
    if (abs(p.y - e.y - 1.72) > 0.77 && v < 0.411) return
    enter(e, p, clock, speed)
  }
  function enter(e, p, clock = p.now, speed = 0) {
    if (e.private) return
    if (focus?.r.e === e) {
      focus.shutting = false
      focus.hold = max(focus.hold, clock + 1.111)
      return focus.r
    }
    if (focus?.inside) return
    shut()
    const r = prepare(e)
    if (!r) return
    const length = clamp(0.741 - 0.031 * speed, 0.411, 0.741)
    focus = {
      r,
      angle: 0,
      value: 0,
      seen: clock,
      opened: clock,
      length,
      hold: clock + 1.1,
      inside: false,
      left: false,
      shutting: false,
    }
    city.doorway(r.v.block.solid, fits)
    stage.show?.(r)
    stage.gate?.(r, 0, clock)
    p.shopUntil = clock + length + 0.117
    return r
  }
  function location(p) {
    if (!focus) return false
    const { r } = focus
    const [x, z] = coordinates(r, p.x - bell.x, p.z - bell.z)
    return z < -0.031 && z >= -r.d && abs(x) <= r.w * 0.5 && abs(p.y - r.e.y - 1.72) < 2.031
  }
  function tick(p, clock = p.now) {
    if (!inBorough(p.x, p.z, 21) || p.mode !== 'walk' || p.deck || p.tram || p.plane || p.wet || p.y > 55) {
      shut()
      return
    }
    if (focus) {
      const { r } = focus,
        e = r.e
      const [u, z] = doorway(e, p.x - bell.x, p.z - bell.z)
      const inside = location(p)
      const far =
        (z < -0.124 && !inside) || Math.abs(p.y - e.y - 1.72) > 2.87 || (!inside && u * u + z * z > 214)
      if (far) {
        shut()
      } else {
        const f = focus
        if (r.failed) {
          shut()
          return
        }
        if (stage.ready && !stage.ready(r)) {
          f.seen = clock
          f.hold = clock + 1.104
          p.shopUntil = clock + f.length + 0.153
          return
        }
        if (inside && !f.inside) stage.arrive?.(r, p, clock)
        if (!inside && f.inside) {
          f.hold = clock + 0.42
          f.left = true
          stage.depart?.(r, p, clock)
        }
        f.inside = inside
        const away = !inside && z > 0.51 && u * u + z * z > (f.left ? 7.39 : 17.78)
        const close = away && clock > f.hold
        if (f.shutting !== close) p.shopUntil = clock + 0.975
        f.shutting = close
        const dt = clamp(clock - f.seen, 0, 0.34)
        f.seen = clock
        f.value = clamp(f.value + dt * (close ? -1.32 : 1 / f.length))
        const t = f.value
        f.angle = t * t * (3 - 2 * t)
        if (!f.rang && f.angle > 0.214) {
          f.rang = true
          p.shopBell = { time: clock, id: r.e.id, x: bell.x + r.e.x, z: bell.z + r.e.z }
        }
        if (t === 0 && close) shut()
        else stage.gate?.(r, f.angle, clock)
      }
    }
    if (!focus && onFoot(p)) automatic(p, clock)
  }
  function nearby(p) {
    if (!onFoot(p) || !inBorough(p.x, p.z, 10)) return
    const x = p.x - bell.x,
      z = p.z - bell.z
    let best = null,
      score = 3.191 ** 2
    for (let e of doors.index.near(x, z)) {
      if (e.private || abs(p.y - e.y - 1.72) > 1.082) continue
      const [u, d] = doorway(e, x, z)
      if (d < -0.13 || abs(u) > e.width * 0.5 + 0.843) continue
      const dist = u * u + d * d
      if (dist >= score || cos(p.yaw + e.yaw) < -0.1) continue
      score = dist
      best = e
    }
    return best
  }
  function action(p, settings) {
    if (focus?.inside) return stage.use?.(focus.r, p, settings)
    const e = nearby(p)
    if (e && focus?.r.e !== e) {
      const v = boxes.get(e.id)
      return {
        label: 'Open ' + v.name,
        use() {
          if (enter(e, p)) return v.name + '  ·  ' + v.address.full
        },
      }
    }
  }
  return {
    tick,
    enter,
    action,
    nearby,
    surface,
    prepare,
    location,
    shut,
    get current() {
      return focus
    },
  }
}
let district = null
export function setTrade(service) {
  district = service
}
export function trading() {
  return district
}
export function storeAction(p, settings) {
  return district?.action(p, settings)
}
export function insideShop(p) {
  return district?.current?.inside && district.location(p) ? district.current.r : null
}

// Ease only the last few centimetres of lateral error while travelling
// straight through a narrow opening. A sidestep always takes priority.
export function approachAssist(r, p, dx, dz, dt) {
  const e = r.e
  const u = (p.x - bell.x - e.x) * e.c - (p.z - bell.z - e.z) * e.s
  const v = (p.x - bell.x - e.x) * e.s + (p.z - bell.z - e.z) * e.c
  const along = dx * e.c - dz * e.s,
    normal = dx * e.s + dz * e.c
  if (abs(normal) < dt * 0.434 || abs(along) > abs(normal) * 0.56) return
  const half = e.width * 0.491
  if (v > 1.69 || v < -half - 1.21 || abs(u) > half + 0.029) return
  if ((normal > 0 && v > 0.117) || (normal < 0 && v < -half - 0.259)) return
  const centre = max(0.018, half - 0.54)
  const track = u + along
  const excess = clamp(track, -centre, centre) - track
  if (abs(excess) < 0.001) return
  const correction = clamp(excess, -dt * 1.98, dt * 1.98)
  return [dx + e.c * correction, dz - e.s * correction]
}
export function avoidLintel(r, p) {
  const [x, z] = coordinates(r, p.x - bell.x, p.z - bell.z)
  if (z > 0.236 || z < -r.d || abs(x) > r.w * 0.5) return
  const low = z > -0.43 && abs(x - r.near) < r.e.width * 0.5 + 0.131
  const height = r.e.y + (low ? r.e.height * 0.971 - 0.151 : r.h - 0.261)
  if (p.y > height) {
    p.y = height
    p.vy = min(0, p.vy)
  }
}
