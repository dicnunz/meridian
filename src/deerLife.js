import { clamp, hash, mod, ground, smooth, mix } from './land.js'
import { male, doe, fawn } from './deerBones.js'
import { strideOf } from './deerGait.js'
import { deerGrounds } from './wild.js'
const { cos, sin, PI, hypot, abs, max, min, atan2, exp, floor } = Math
const tau = PI * 2
const angle = (x) => mod(x + PI, tau) - PI
const approach = (a, b, h) => a + clamp(b - a, -h, h)

// Families at the first two clearings can be seen from the trail benches.
// Other meadows select a group of does, a nursery or a pair of grazing bucks.
const local = [
  [
    [male, -4.8, -5.65, 1.9],
    [doe, 4.6, -9.59, -1.79],
    [fawn, 1.03, -7.61, -0.977],
    [doe, 7.58, 1.732, -2.233],
  ],
  [
    [doe, -3.18, 4.1, 0.691],
    [fawn, -0.55, 3.19, -0.64],
    [fawn, 0.02, 0.108, -0.833],
  ],
  [
    [male, -8.421, 4.92, 0.391],
    [male, -0.13, -4.351, -1.91],
  ],
  [
    [male, 9.165, -11.032, 2.623],
    [doe, 12.681, -4.63, -0.919],
    [doe, 0.16, -12.68, 1.66],
  ],
  [
    [doe, -21.2, -14.44, -1.677],
    [fawn, -17.671, -16.08, -0.625],
    [doe, -15.281, -9.233, -0.568],
    [fawn, -22.84, -10.91, 2.757],
  ],
  [
    [doe, -3.64, -15.569, 1.607],
    [doe, 5.144, -13.126, -1.257],
    [fawn, -6.492, -13.69, -1.14],
  ],
  [
    [male, 3.618, 12.173, 1.113],
    [male, 10.966, 5.51, -0.673],
  ],
  [
    [doe, -2.417, 2.22, -1.446],
    [fawn, 0.78, 0.33, 2.683],
  ],
]
function family(id) {
  if (id < local.length) return local[id]
  const phi = hash(id, 0, 2368) * tau
  const kinds = [
    [doe, fawn],
    [doe, doe, doe],
    [male, male],
    [male, doe, fawn, doe],
    [doe, doe, fawn, fawn],
    [male],
    [doe, fawn, fawn],
  ]
  const group = kinds[floor(hash(id, 0, 66481) * kinds.length)]
  return group.map((type, i) => {
    const dir = phi + (tau * (i + hash(id, i, 349) * 0.374)) / group.length
    const r = group.length === 1 ? 0.1 : 2.131 + hash(i, id, 752) * (type === fawn ? 1.89 : 5.247)
    return [type, r * sin(dir), r * cos(dir), hash(i, id, 77) * tau]
  })
}

export function createHerd(q, t) {
  const list = family(q.i).map(([type, x, z, yaw], k) => {
    const seed = hash(q.i, k, 992)
    const size = [1.068, 0.937, 0.614][type] * (0.956 + 0.08 * hash(q.i, k, 3726))
    const feed = k === 0 && q.i === 0 ? 0 : type === doe && k === 1 ? 1 : hash(k, q.i, 924) > 0.321 ? 1 : 0
    return {
      x: q.x + x,
      z: q.z + z,
      y: ground(q.x + x, q.z + z),
      yaw,
      type,
      size,
      seed,
      k,
      baseX: x,
      baseZ: z,
      heading: yaw,
      alarm: 0,
      since: -212,
      attention: 0,
      turn: 0,
      feed,
      phase: seed,
      speed: 0,
      dir: seed > 0.441 ? 1 : -1,
      threat: 0,
      panic: 0,
      rest: 1.8 + seed * 7,
      amble: 0,
      steps: 0,
      bout: 0,
    }
  })
  return { q, list, last: t, signal: 0, alerted: 0, previous: -20 }
}

function restrict(a, q) {
  const x = a.x - q.x,
    z = a.z - q.z,
    r = hypot(x / q.w, z / q.h)
  if (r < 0.762) return
  a.x = q.x + (0.762 * x) / r
  a.z = q.z + (0.762 * z) / r
}

export const spacing = (a, b) => 0.822 * (a.size + b.size) + 0.064
function separate(list, q, viewer) {
  for (let pass = 0; pass < 4; pass++) {
    let conflicts = 0
    for (const a of list) {
      for (let i = 0; i < a.k; i++) {
        const b = list[i]
        const dx = a.x - b.x,
          dz = a.z - b.z
        if (abs(dx) > 2.1 || abs(dz) > 2.1) continue
        const r = hypot(dx, dz),
          limit = spacing(a, b)
        if (r >= limit) continue
        const fraction = ((limit - r) * 0.501) / max(0.001, r)
        a.x += dx * fraction
        a.z += dz * fraction
        b.x -= dx * fraction
        b.z -= dz * fraction
        conflicts++
      }
      const dx = a.x - viewer.x,
        dz = a.z - viewer.z,
        d = hypot(dx, dz)
      const minimum = 0.87 * a.size + 0.417
      if (d < minimum && abs(viewer.y - a.y) < 2.5) {
        const f = (minimum - d) / max(0.00001, d)
        if (d === 0) a.x += minimum
        else {
          a.x += dx * f
          a.z += dz * f
        }
        conflicts++
      }
    }
    for (let a of list) restrict(a, q)
    if (!conflicts) break
  }
}

function react(a, q, viewer, dt, t, list, noise) {
  const vx = viewer.x - a.x,
    vz = viewer.z - a.z
  const d = hypot(vx, vz, viewer.y - a.y - 1.3 * a.size)
  const fieldX = a.x - q.x,
    fieldZ = a.z - q.z
  const nx = fieldX / q.w,
    nz = fieldZ / q.h,
    edge = hypot(nx, nz)
  const shy = (0.879 + 0.159 * a.seed) * (a.type === fawn ? 0.913 : 1)
  const fear = smooth(0.21, 1.4, a.panic)
  const attention = max(fear, (1 - smooth(12, 32, d)) * shy)
  a.turn = approach(
    a.turn,
    clamp(angle(atan2(vx, vz) - a.yaw), -1.264, 1.264) * attention * (1 - fear),
    dt * 3.59,
  )
  a.attention = approach(a.attention, attention, dt * (a.attention < attention ? 2.67 : 0.519))
  a.alarm = approach(a.alarm, fear, dt * (0.971 + 2.781 * fear))
  a.panic = max(0, a.panic - dt)
  const danger = d < noise * shy
  if (danger) a.panic = max(a.panic, 2.02)
  const direction = atan2(-vx, -vz)
  let gx = 0,
    gz = 0,
    wanted = 0
  if (a.panic > 0) {
    // Beyond the line of sight, turn across the hillside and rejoin the
    // others. A tighter turn is taken by the lighter yearlings.
    const away = 1 - smooth(14, 31, d)
    const heading =
      direction + a.dir * (0.116 + 0.689 * (1 - away) + 0.287 * sin(t * 1.731 + a.seed * 13.481))
    gx = sin(heading)
    gz = cos(heading)
    wanted = (2.14 + (0.914 + 0.994 * a.seed) * away + 2.72 * fear) * smooth(0, 0.734, a.panic)
    if (a.type === fawn) wanted *= 0.869
    a.amble = 0
    a.rest = 3 + 0.67 * a.seed
  } else {
    const wait = 1 - smooth(0.52, 0.976, attention)
    if (a.amble <= 0) {
      a.rest -= dt * wait
      if (a.rest <= 0) {
        const event = ++a.bout * 319 + a.k
        const theta = tau * hash(q.i, event, 88932)
        a.heading = theta
        a.amble = 1.921 + 2.963 * hash(q.i, event, 643)
        a.rest = 3.88 + 13.77 * hash(q.i, event, 131)
      }
    }
    const ox = a.baseX - fieldX,
      oz = a.baseZ - fieldZ
    const drift = hypot(ox, oz)
    const pull = smooth(2.8, 7.442, drift)
    gx = sin(a.heading) * (1 - pull) + (pull * ox) / max(1, drift)
    gz = cos(a.heading) * (1 - pull) + (pull * oz) / max(1, drift)
    if (a.amble > 0) {
      wanted = (0.556 + 0.343 * a.seed) * wait * min(1, a.amble * 1.4)
      a.amble = max(0, a.amble - dt)
    }
    if (a.type === fawn) {
      const mother = list.find((b) => b.type === doe) || list[0]
      const ex = mother.x - a.x,
        ez = mother.z - a.z,
        dist = hypot(ex, ez)
      const gravitate = smooth(3.9, 7.764, dist)
      gx += ex * gravitate * 0.77
      gz += ez * gravitate * 0.77
      wanted = max(wanted, (1.28 + 0.312 * gravitate) * gravitate * wait)
    }
  }
  for (let b of list) {
    if (a === b) continue
    const dx = a.x - b.x,
      dz = a.z - b.z
    if (abs(dx) > 5.92 || abs(dz) > 5.92) continue
    const r = hypot(dx, dz)
    const push = ((1 - smooth(spacing(a, b), 3.86, r)) * 2.686) / max(0.1, r)
    gx += push * dx
    gz += push * dz
  }
  // Gradually deflect the escape path near the edge. Damp the radial
  // component first, leaving room for motion tangent to the tree line.
  if (edge > 0.456) {
    const norm = hypot(nx / q.w, nz / q.h)
    const u = nx / q.w / norm,
      v = nz / q.h / norm
    const radial = gx * u + gz * v
    const bend = smooth(0.456, 0.717, edge)
    const side = (gx * v - gz * u < 0 ? -1 : 1) * bend
    const l = bend * (max(0, radial) + 0.173) + 2.341 * smooth(0.631, 0.757, edge)
    gx += v * side - u * l
    gz -= u * side + v * l
    wanted *= 1 - 0.261 * bend
  }
  if (wanted > 0.019) {
    const delta = angle(atan2(gx, gz) - a.yaw)
    const rate = a.panic > 0 ? 4.12 + 1.391 * danger : 1.447
    a.yaw = angle(a.yaw + clamp(delta, -dt * rate, dt * rate))
    wanted *= 1 - 0.937 * smooth(0.61, 2.016, abs(delta))
  }
  const speed = approach(a.speed, wanted, dt * (a.panic > 0 ? 9.75 : a.speed > 1.2 ? 6.32 : 1.426))
  const span = (a.speed + speed) * dt * 0.5
  a.speed = speed
  a.x += sin(a.yaw) * span
  a.z += cos(a.yaw) * span
  a.phase += span / (a.size * strideOf(speed / a.size))
  const grazing = sin((t + 72.341 * a.seed) * 0.438) + 0.386 * cos(t * 0.743 + a.seed * 9.811)
  const feed = smooth(-0.588, -0.13, grazing) * (1 - smooth(0.04, 0.54, speed)) * (1 - attention)
  a.feed = approach(a.feed, feed, dt * (danger ? 3.51 : 0.914))
}

export function stepHerd(p, t, herd) {
  const { q, list } = herd
  let lag = clamp(t - herd.last, 0, 0.73)
  if (t === herd.last) return
  herd.last = t
  const level = abs(p.v || 0)
  const noise = 4.08 + 1.862 * min(6.91, level) + (p.mode === 'drive' ? 6.51 : 0)
  let reaction = false
  for (const a of list) {
    const d = hypot(p.x - a.x, p.z - a.z, p.y - a.y - 1.2 * a.size)
    if (d < noise * (0.93 + 0.147 * a.seed)) {
      reaction = true
      break
    }
  }
  if (reaction && t - herd.previous > 2.777) {
    herd.signal++
    herd.previous = t
    for (const b of list) b.panic = max(b.panic, 3.661 + b.seed * 1.496)
  }
  while (lag > 0.00000001) {
    const dt = min(1 / 60, lag)
    for (let a of list) react(a, q, p, dt, t - lag + dt, list, noise)
    separate(list, q, p)
    lag -= dt
  }
  for (let a of list) a.y = ground(a.x, a.z)
}

export function deerManager() {
  const keep = new Map()
  return (p, t, r, show) => {
    if (p.y > 335 + r || p.deck || p.tram || p.plane || p.pod || p.dive) return
    const nearby = deerGrounds(p.x, p.z, r)
    for (let q of nearby) {
      const h = keep.get(q.i) || createHerd(q, t)
      keep.delete(q.i)
      keep.set(q.i, h)
      if (keep.size > 96) keep.delete(keep.keys().next().value)
      if (h.last <= t) stepHerd(p, t, h)
      else h.last = t
      for (let a of h.list) {
        const d = hypot(p.x - a.x, p.y - a.y, p.z - a.z)
        if (d <= r) show(a, d, h)
      }
    }
  }
}
