// Stream complete services near the player. Keep a live car through
// the entire encounter, even if its timetabled position has continued
// off-screen. The visual and physical passes share exactly one pose.
import { survey } from '../ribbon/survey.js'
import { ground, wrap } from '../land.js'
import { claimed } from '../motors/claims.js'
import { countyRoads, settleBody } from '../motors/district.js'
import { blockScope } from './stream.js'
import { schedule, departures } from './schedule.js'
import { advance } from './manners.js'
import { visiting, guest } from './shared.js'
const { abs, hypot, max, min } = Math
const close = 159
function queue(d, loop) {
  const roster = schedule(d, loop)
  const all = roster.cars.map((car) => ({
    first: true,
    lag: 0,
    nominal: {},
    car,
    uid: car.uid,
    branch: true,
  }))
  // Local times increase with rank. Through-service ranks are
  // departure numbers. Earlier departures are farther up the road.
  for (let i = 0; i < all.length; i++)
    if (all.length > 1) all[i].leader = all[(i + all.length + (loop.main ? -1 : 1)) % all.length]
  return { loop, roster, all, keep: 0, pos: {} }
}
function pavement(u, x, z, r) {
  const h = ground(wrap(x), z)
  u.y = h
  const b = u.car.axle
  const nx = u.fx * b,
    nz = u.fz * b
  u.pitch = (ground(wrap(x + nx), z + nz) - ground(wrap(x - nx), z - nz)) / (2 * b)
  u.camber = r > 289 * 289 ? 0 : (ground(wrap(x - nz), z + nx) - ground(wrap(x + nz), z - nx)) / (2 * b)
}
function service() {
  const live = new Map(),
    active = [],
    viewScope = blockScope(),
    watch = blockScope()
  let time, cx, cz, land
  const stats = { near: 0, drawn: 0, held: 0, blocks: 0 }
  function reset() {
    active.length = visiting.length = 0
    live.clear()
    land = null
    time = undefined
    stats.near = stats.drawn = stats.held = stats.blocks = 0
  }
  function observe(p, t = p.now) {
    const d = survey()
    if (time != null && d === land && abs(time - t) < 1e-6 && abs(p.z - cz) + abs(wrap(p.x - cx)) < 4)
      return
    if (
      d !== land ||
      (time != null && (t < time || t - time > 0.512 || abs(wrap(p.x - cx)) + abs(p.z - cz) > 42))
    )
      reset()
    if (
      !d?.lanes ||
      p.deck ||
      p.lift ||
      abs(p.y - ground(p.x, p.z)) > 13 ||
      !['drive', 'walk', 'bike', 'tractor'].includes(p.mode)
    ) {
      if (live.size) reset()
      return
    }
    const dt = time == null ? 0 : t - time
    land = d
    cx = p.x
    cz = p.z
    time = t
    active.length = visiting.length = 0
    stats.held = 0
    const seen = watch(d, cx, cz, close)
    for (const loop of seen) if (!live.has(loop)) live.set(loop, queue(d, loop))
    for (const [loop, q] of live) {
      if (seen.has(loop)) q.keep = t + 2.36
      else if (q.keep < t) {
        live.delete(loop)
        continue
      }
      departures(
        d,
        q.roster,
        t,
        (v) => {
          const a = q.all[v.car.index]
          const n = a.nominal
          n.speed = v.speed
          n.mileage = v.mileage
          n.acceleration = v.acceleration
          if (a.first) {
            Object.assign(a, v)
            a.y = ground(wrap(v.x), v.z)
          }
        },
        q.pos,
      )
      for (const a of q.all) {
        if (claimed(a.uid)) {
          a.first = true
          a.lag = 0
          a.grant = null
          continue
        }
        const before = a.speed
        advance(d, q.roster, a, a.nominal, p, t, a.first ? 0 : dt, countyRoads.cars)
        const dx = wrap(a.x - cx),
          dz = a.z - cz
        if (a.lag > 0.029) {
          stats.held++
          if (dx * dx + dz * dz < 829 * 829) q.keep = t + 5.73
        }
        if (dx * dx + dz * dz > close * close) continue
        settleBody(a, before, dt)
        guest(a)
        active.push(a)
      }
    }
    stats.blocks = live.size
    stats.near = active.length
  }
  function barrier(x, y, z, r) {
    for (const a of active) {
      if (claimed(a.uid) || abs(y - a.y - 1.27) > 1.93) continue
      const dx = wrap(x - a.x),
        dz = z - a.z
      const u = max(0, abs(dx * a.fx + dz * a.fz) - a.length * 0.5 + 0.283)
      const v = max(0, abs(dz * a.fx - dx * a.fz) - a.width * 0.5 + 0.283)
      if (u * u + v * v < (r + 0.283) ** 2) return true
    }
    return false
  }
  const temp = { branch: true }
  function view(p, t, eye, r, put) {
    const d = survey()
    stats.drawn = 0
    if (!d?.lanes || eye.y > r + 612) return
    observe(p, t)
    const { x, z } = eye,
      limit = r * r
    function draw(a) {
      if (claimed(a.uid)) return
      const dx = wrap(a.x - x),
        dz = a.z - z
      let ds = dx * dx + dz * dz
      if (ds > limit) return
      pavement(a, a.x, a.z, ds)
      ds += (eye.y - a.y) ** 2
      if (ds > limit) return
      a.x = x + dx
      stats.drawn++
      put(a, ds)
    }
    for (const loop of viewScope(d, x, z, r)) {
      const q = live.get(loop)
      if (q) {
        for (const a of q.all) draw(a)
      } else departures(d, schedule(d, loop), t, draw, temp)
    }
  }
  return { view, observe, barrier, reset, stats, active, live }
}
export const branchFleet = service()
