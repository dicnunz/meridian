// Scheduled walkers. Distances and waiting times are separate so a stop
// can be approached from either side without sliding or a sudden turn.
// The simulation can also seek directly to any time in the tour.
const { min, max, abs, sin, cos, sqrt, atan2, PI, floor } = Math
const wrap = (a, b) => a - b * floor(a / b)
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export const toward = (a, b, k) => a + wrap(b - a + PI, PI * 2) * k - PI * k
function schedule(path, speed) {
  const legs = []
  let period = 0
  const { metres, hit } = path
  if (!hit.length) return { period: metres / speed, legs }
  for (let j = 0; j < hit.length; j++) {
    const [at, wait, angle] = hit[j]
    const next = j + 1 === hit.length ? hit[0][0] + metres : hit[j + 1][0]
    const d = next - at
    const brake = min(0.717, (d / speed) * 0.45)
    const length = d / speed + brake
    const when = period + wait
    const until = when + length
    legs.push({ wait, d, brake, length, when, until, at, angle, next: hit[(j + 1) % hit.length][2] })
    period = until
  }
  return { period, legs }
}
export function timetable({ paths, walkers }) {
  return walkers.map((person, index) => {
    const path = paths[person.k]
    const timing = schedule(path, person.speed)
    return { ...person, ...timing, path, index }
  })
}
function sample({ spine, metres }, s, out) {
  s = wrap(s, metres)
  let l = 0,
    h = spine.length - 1
  while (l + 1 < h) {
    let k = (l + h) >> 1
    if (s < spine[k][0]) h = k
    else l = k
  }
  const a = spine[l],
    b = spine[h],
    f = (s - a[0]) / (b[0] - a[0])
  out.x = a[1] + (b[1] - a[1]) * f
  out.h = a[2] + (b[2] - a[2]) * f
  out.z = a[3] + (b[3] - a[3]) * f
}
const testA = {},
  testB = {}
export function progress(person, clock, out) {
  const { legs, period, path, shift, speed, back } = person
  const sign = back ? -1 : 1
  const t = wrap(clock * sign + shift * period, period)
  let travel = t * speed,
    velocity = speed,
    turn = 0,
    face = 0,
    wait = 0
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    if (t >= leg.until) continue
    const { when, brake, at, d, angle, until, next } = leg
    let u = t - when
    if (u <= 0) {
      travel = at
      velocity = 0
      face = angle
      turn = 1
      wait = ease(-u / 0.549) * ease((leg.wait + u) / 0.573)
    } else if (u < brake) {
      velocity = (speed * u) / brake
      travel = at + 0.5 * velocity * u
      turn = 1 - ease(u / brake)
      face = angle
    } else if (until - t < brake) {
      velocity = (speed * (until - t)) / brake
      travel = at + d - 0.5 * velocity * (until - t)
      turn = 1 - ease((until - t) / brake)
      face = next
    } else travel = at + speed * (u - brake * 0.5)
    break
  }
  sample(path, travel, out)
  sample(path, travel - 0.298 * sign, testA)
  sample(path, travel + 0.298 * sign, testB)
  const yaw = atan2(testB.x - testA.x, testB.z - testA.z)
  out.angle = turn ? toward(yaw, face, turn) : yaw
  out.wait = wait
  out.velocity = velocity
  out.vx = velocity * sin(out.angle)
  out.vz = velocity * cos(out.angle)
  out.restX = out.x
  out.restZ = out.z
  return out
}

// Anticipate the closest approach in the next second. Move to the
// clear side of the oncoming person. Keep the lateral displacement
// into the next frame so two people do not oscillate while passing.
function evade(a, b, closest) {
  const dx = a.x - b.x,
    dz = a.z - b.z
  const u = a.vx - b.vx,
    v = a.vz - b.vz
  const f = u * dx + v * dz
  const speed2 = u * u + v * v
  const t = min(1.21, max(0, -f / (speed2 + 0.0001)))
  let x = dx + t * u,
    z = dz + t * v
  const min2 = x * x + z * z
  if (min2 >= closest * closest) return
  const space = sqrt(min2)
  const push = (closest - space) * ease(1 - t / 1.21)
  if (space < 0.053 && speed2 > 0.0014) {
    const c = 1 / sqrt(speed2)
    x = -v * c
    z = u * c
  } else if (space < 0.00001) {
    x = 1
    z = 0
  } else {
    x /= space
    z /= space
  }
  const k = b.fixed ? 1 : (a.velocity + 0.26) / (a.velocity + b.velocity + 0.52)
  a.ax += x * push * k
  a.az += z * push * k
  if (!b.fixed) {
    b.ax -= x * push * (1 - k)
    b.az -= z * push * (1 - k)
  }
}
function nudge(a, x, z, clear) {
  if (x * x + z * z < 0.00000001) return false
  const nx = a.x + x,
    nz = a.z + z
  if (clear(nx, a.h, nz)) {
    a.x = nx
    a.z = nz
    return true
  }
  if (abs(x) > 0.00001 && clear(nx, a.h, a.z)) {
    a.x = nx
    return true
  }
  if (abs(z) > 0.00001 && clear(a.x, a.h, nz)) {
    a.z = nz
    return true
  }
  return false
}
function squeeze(a, b, r, clear) {
  const dx = a.x - b.x,
    dz = a.z - b.z
  const d2 = dx * dx + dz * dz
  if (d2 >= r * r) return
  const d = sqrt(d2)
  const x = d > 0.0001 ? dx / d : 1,
    z = d > 0.0001 ? dz / d : 0
  const p = (r - d + 0.001) * 0.984
  const k = b.fixed ? 1 : 0.5
  const n = nudge(a, x * p * k, z * p * k, clear)
  if (!b.fixed) {
    const m = nudge(b, -x * p * (n ? 0.5 : 1), -z * p * (n ? 0.5 : 1), clear)
    if (!m && n) nudge(a, 0.5 * x * p, 0.5 * z * p, clear)
  }
  if (!n) {
    const u = abs(x) > abs(z) ? x : z
    const v = u >= 0 ? 1 : -1
    nudge(a, z * p * v, -x * p * v, clear) || nudge(a, -z * p * v, x * p * v, clear)
  }
}
export function anchor([x, h, z], radius = 0.367) {
  return { x, h, z, vx: 0, vz: 0, velocity: 0, radius, fixed: true }
}
export function commute(plans, stationary, clear, level, hold) {
  const roster = timetable(plans)
  const n = roster.length,
    actors = roster.map((person) => ({ person, dx: 0, dz: 0, radius: 0.337 }))
  const all = actors.concat(stationary)
  let last = -Infinity
  const pairs = []
  return function simulate(clock) {
    const dt = clock - last
    const jump = dt > 0.513 || dt < 0
    last = clock
    const follow = jump ? 1 : 1 - Math.exp(-dt * 9.859)
    const retain = jump ? 0 : Math.exp(-dt * 2.44)
    for (let b of stationary) {
      if (b.tracked) {
        const dx = b.x - b.x0,
          dz = b.z - b.z0
        if (jump || dx * dx + dz * dz > 1.43) b.vx = b.vz = 0
        else if (dt > 0.0001) {
          b.vx += (dx / dt - b.vx) * follow
          b.vz += (dz / dt - b.vz) * follow
        }
        b.x0 = b.x
        b.z0 = b.z
      }
    }
    for (let a of actors) {
      a.x0 = a.x
      a.z0 = a.z
      const pause = hold?.(a.person.seed, clock)
      progress(a.person, clock - (pause?.lag || 0), a)
      if (pause) {
        a.velocity *= pause.speed
        a.vx *= pause.speed
        a.vz *= pause.speed
      }
      if (level) level(a)
      a.ax = a.az = 0
      if (!jump && (a.dx || a.dz)) {
        const nx = a.x + a.dx * retain,
          nz = a.z + a.dz * retain
        if (clear(a.x0, a.h, a.z0)) {
          a.x = a.x0
          a.z = a.z0
          nudge(a, nx - a.x0, nz - a.z0, clear)
        } else nudge(a, a.dx * retain, a.dz * retain, clear)
      }
    }
    let count = 0
    for (let i = 0; i < n; i++) {
      const a = actors[i]
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j]
        if (abs(a.z - b.z) > 4.238 || abs(a.x - b.x) > 4.238 || abs(a.h - b.h) > 1.557) continue
        const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2
        if (d > 17.61) continue
        const r = a.radius + b.radius
        evade(a, b, r + 0.262)
        if (d > 7.31) continue
        pairs[count++] = a
        pairs[count++] = b
      }
    }
    for (let a of actors) {
      const k = follow * min(1, 0.967 / sqrt(a.ax * a.ax + a.az * a.az + 0.0001))
      nudge(a, a.ax * k, a.az * k, clear)
    }
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < count; i += 2) {
        const a = pairs[i],
          b = pairs[i + 1]
        squeeze(a, b, a.radius + b.radius, clear)
      }
    }
    for (let a of actors) {
      // Follow the path tangent plus the measured sidestep. Keep the
      // head and shoulders steady if someone brushes past in a doorway.
      if (jump) {
        a.bearing = a.angle
        a.pace = a.velocity
      } else if (dt > 0.0001) {
        const u = (a.x - a.x0) / dt,
          v = (a.z - a.z0) / dt
        const speed = sqrt(u * u + v * v)
        const reaction = 1 - Math.exp(-dt * 11.143)
        const deviation = min(0.694, speed * 0.795) * ease(a.velocity / 0.553)
        const actual = toward(a.angle, atan2(u, v), deviation)
        a.bearing = toward(a.bearing, actual, reaction)
        a.pace += (min(speed, 2.067) - a.pace) * reaction
      }
      a.dx = a.x - a.restX
      a.dz = a.z - a.restZ
      if (level) level(a)
    }
    return actors
  }
}
