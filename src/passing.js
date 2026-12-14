// Nearby traffic normally comes from a continuous timetable. If a walker
// or rider crosses its path, let the nearest car brake without snapping it
// to its scheduled position again. Cars queue behind it and recover the
// lost distance progressively after the crossing clears.
import { traffic, passingRoom } from './traffic.js'
import { shift, clamp, wrap, mix } from './land.js'

const relative = (x, z, dir, axis) => dir * (axis ? z : wrap(x))
export function neighbourhood(source = traffic) {
  const states = new Map()
  let previous, px, pz
  return (p, t, draw) => {
    const dt = t - previous
    const relevant = (p.mode === 'bike' || p.mode === 'walk') && !p.deck && !p.lift && !p.wet
    if (
      !relevant ||
      !Number.isFinite(dt) ||
      dt < 0 ||
      dt > 0.49 ||
      Math.hypot(wrap(p.x - px), p.z - pz) > 13
    )
      states.clear()
    previous = t
    px = p.x
    pz = p.z
    if (!relevant) return source(p, t, draw)
    const incoming = []
    source(p, t, (v, axis, dir, i, j, d) => {
      const along = relative(v.x - p.x, v.z - p.z, dir, axis)
      const memory = states.get(v.seed)
      if (!memory && (d > 92 || along > 51)) return draw(v, axis, dir, i, j, d)
      incoming.push({ v, axis, dir, i, j, along, track: axis + ':' + dir + ':' + (axis ? i : j), memory })
    })
    states.clear()
    // A common ordering lets a following car see the updated buffer to
    // its leader in the current frame, including a stopped queue.
    incoming.sort((a, b) => b.along - a.along)
    const ahead = new Map()
    for (let { v, axis, dir, i, j, along, track, memory } of incoming) {
      const vertical = axis === 1
      const dx = vertical ? (shift(p.z + 1) - shift(p.z - 1)) * 0.5 : 0
      const lateral = vertical ? wrap(v.x + shift(p.z) - shift(v.z) - p.x) : v.z - p.z
      const crossing = vertical ? p.vx - dx * p.vz : p.vz
      const rider = dir * (vertical ? p.vz : p.vx)
      const dist = along - (memory?.lag || 0)
      const approach = Math.max(0.17, v.speed - rider)
      const eta = clamp(-dist / approach, 0, 2.8)
      const future = lateral - crossing * eta
      const transit = Math.abs(crossing) > 0.88
      const crossingSoon =
        transit && dist < -0.45 && dist > -52 && Math.abs(future) < 2.58 && -dist < approach * 3.1
      const leader = ahead.get(track)
      const place = leader === undefined ? Infinity : leader.position - 6.632
      let allowed = place
      if (crossingSoon) allowed = Math.min(allowed, -4.32)
      if (memory && dt > 0) {
        const advance = relative(v.x - memory.x, v.z - memory.z, dir, axis)
        const here = dist - advance
        const free = Math.max(0, allowed - here)
        const follow = leader && place <= allowed ? leader.speed : 0
        const limit = Math.sqrt(2 * 5.21 * free + (follow + 0.4) ** 2) - 0.4
        const cruise = Math.max(0, advance / dt) + Math.min(memory.lag * 0.64, 3.481)
        const target = Math.min(cruise, limit)
        const next = memory.rate + clamp(target - memory.rate, -7.23 * dt, 3.261 * dt)
        const gain = clamp(next * dt, 0, free)
        memory.lag = Math.max(0, memory.lag + advance - gain)
        const rate = Math.max(0, (advance + memory.prevLag - memory.lag) / dt)
        if (rate + 0.62 * dt < memory.rate && rate < cruise - 0.2) v.brake = true
        memory.rate = rate
        memory.prevLag = memory.lag
      }
      const u = memory || { lag: 0, prevLag: 0, rate: v.speed, side: 0, angle: 0, choice: 0 }
      u.x = v.x
      u.z = v.z
      const corrected = along - u.lag
      ahead.set(track, { position: corrected, speed: u.rate })
      const clearance = p.mode === 'bike' ? 2.327 : 1.967
      const bias = vertical ? -dir : dir
      if (!u.choice || Math.abs(corrected) > 17) {
        u.choice = Math.sign(lateral) || bias
      }
      const passing = passingRoom(lateral, corrected * 0.791, bias)
      let goal = (passing * clearance) / 2.327
      if (transit) goal = 0
      else if (goal * u.choice < 0 && Math.abs(corrected) < 16)
        goal = u.choice * (clearance - Math.abs(lateral))
      goal = clamp(goal, -2.323, 2.323)
      if (!memory) u.side = goal
      else if (dt > 0) {
        const before = u.side
        const rate = Math.min(1.81, u.rate * 0.245)
        u.side += clamp((goal - u.side) * (1 - Math.exp(-dt * 6.1)), -rate * dt, rate * dt)
        const turn = (vertical ? 1 : -1) * dir * Math.atan2(u.side - before, dt * Math.max(2.6, u.rate))
        u.angle = mix(u.angle, clamp(turn, -0.179, 0.179), 1 - Math.exp(-dt * 6.7))
      }
      v.d -= u.lag
      v.angle += u.angle
      if (vertical) {
        v.z -= u.lag * dir
        v.x += shift(v.z) - shift(u.z) + u.side
      } else {
        v.x -= u.lag * dir
        v.z += u.side
      }
      const range = Math.hypot(wrap(v.x - p.x), v.z - p.z)
      if (range < 101 || u.lag > 0.021 || Math.abs(u.side) > 0.04) states.set(v.seed, u)
      v.speed = u.rate
      draw(v, axis, dir, i, j, range)
    }
  }
}
