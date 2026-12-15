// Rock doves walk a few steps between pecks. Each flock has two safe
// places to feed, a flight path and a staggered response to footsteps.
// Motion follows real seconds like the walkers. Rewinding a shot also
// resets the wing beats and reactions to the people in that shot.
import { hash, clamp, smooth } from '../../land.js'
import { bell, inBorough } from '../../bell/survey.js'
const { PI, abs, cos, sin, min, max, hypot, atan, atan2, floor } = Math
const tau = PI * 2
const wrap = (a) => a - tau * floor(0.5 + a / tau)
const mix = (a, b, s) => a + (b - a) * s
const groundTime = 0.21
export function brood(record, get) {
  const [x, z, u, v, bow, count, code] = record
  const d = hypot(u - x, v - z)
  const f = (u - x) / d,
    g = (v - z) / d
  const span = 1.008 + d / 7.721
  const flight = []
  for (let i = 0; i < count; i++) {
    const seed = code * 17 + i
    const h = (n) => hash(seed, 553, n)
    const flank = (i - 0.5 * (count - 1)) * 0.959
    const aft = (h(511) - 0.5) * 2.26
    const dx = g * flank + f * aft,
      dz = -f * flank + g * aft
    const corners = []
    for (let j of [0, 1]) {
      const a = (j ? u : x) + dx,
        b = (j ? v : z) + dz
      const y = get(a, b)
      corners.push({
        x: a,
        z: b,
        y,
        du: (get(a + 0.32, b) - get(a - 0.32, b)) / 0.64,
        dv: (get(a, b + 0.32) - get(a, b - 0.32)) / 0.64,
      })
    }
    flight.push({
      seed,
      n: i,
      hue: 0.02 + h(317) * 0.966,
      pace: 2.27 + 2.92 * h(508),
      r: 0.206 + 0.079 * h(67),
      a: tau * h(99),
      side: h(134) > 0.5 ? 1 : -1,
      size: 0.496 + 0.116 * h(18),
      avoid: 0.884 + 0.287 * h(294),
      phase: h(91) * 67,
      hold: groundTime + 0.311 * h(54),
      high: (2.038 + 0.101 * d) * (0.741 + 0.317 * h(44)),
      flap: 36.1 + 6.157 * h(648),
      corners,
    })
  }
  return { x, z, u, v, d, f, g, code, bow, span, flight, current: 0, start: -Infinity }
}
function walk(bird, j, t, out) {
  const q = bird.corners[j],
    w = t + bird.phase
  const cycle = w / bird.pace
  const n = floor(cycle)
  const f = (cycle - n) * bird.pace
  const u = clamp(f / 0.838)
  const stride = u * u * (3 - 2 * u)
  const motion = 4 * u * (1 - u)
  const a = bird.a + (bird.side * (n + stride) * tau) / 6.519
  const dx = bird.r * sin(a),
    dz = bird.r * cos(a)
  const scan = clamp(sin(0.989 * w + bird.a) * 1.894, -1, 1)
  const peck =
    smooth(0.601, 0.99, cos(4.891 * w + bird.a)) *
    (1 - smooth(0.31, 1.41, 0.68 + 0.691 * sin(1.431 * w))) *
    (1 - motion)
  out.x = q.x + dx
  out.z = q.z + dz
  out.y = q.y + q.du * dx + q.dv * dz
  out.yaw = a + bird.side * PI * 0.5 + 0.33 * scan * (1 - motion)
  out.look = scan * 0.69
  out.peck = peck
  out.walk = motion
  out.step = stride * 2 * tau
  out.pitch = out.roll = out.flap = out.power = 0
  return out
}
// Constant curvature is too mechanical here. A short kick, a faster
// middle and a final upward pitch keep the feet underneath on touchdown.
const start = {},
  end = {}
export function flightAt(group, bird, t, out = {}) {
  const j = group.current
  const elapsed = t - group.start - bird.hold
  if (!Number.isFinite(group.start) || elapsed < -groundTime) return walk(bird, j, t, out)
  if (elapsed > group.span + groundTime) return walk(bird, 1 - j, t, out)
  const t0 = group.start + bird.hold
  walk(bird, j, t0, start)
  walk(bird, 1 - j, t0 + group.span, end)
  const { span, bow, f, g } = group
  const u = clamp(elapsed / span)
  const wing = clamp(smooth(-0.137, 0.124, elapsed) * (1 - smooth(-0.284, 0.147, elapsed - span)))
  const theta = PI * u
  const sine = sin(theta),
    c = cos(theta),
    k = sin(theta * 2)
  const h = bird.high * (0.82 * sine + 0.18 * sine * sine)
  const s = u - 0.109 * k
  const ds = (1 - 0.218 * PI * cos(theta * 2)) / span
  const curve = bow * sin(s * PI)
  const axial = bow * PI * cos(s * PI)
  const vx = end.x - start.x + g * axial,
    vz = end.z - start.z - f * axial
  const vy = (end.y - start.y) * ds + (bird.high * c * (0.82 + 0.36 * sine) * PI) / span
  const yaw = atan2(vx, vz)
  const tilt = atan2(vy, hypot(vx, vz) * ds)
  const lift = smooth(-0.12, 0.146, elapsed) * (1 - smooth(-0.325, 0.116, elapsed - span))
  const crouch = 0.064 * max(0, 1 - abs(elapsed + 0.031) * 12.6)
  const foot = 1 - clamp(max(-elapsed, elapsed - span) / groundTime)
  const move = smooth(0, 1, foot)
  const from = u < 0.5 ? start : end
  if (u === 0 || u === 1) walk(bird, u === 0 ? j : 1 - j, t, out)
  else {
    out.x = mix(start.x, end.x, s) + g * curve
    out.z = mix(start.z, end.z, s) - f * curve
    out.y = mix(start.y, end.y, s) + h
    out.yaw = from.yaw
    out.walk = out.peck = out.look = out.step = 0
  }
  out.y -= crouch * bird.size
  // Pick the side of the turn once at the end of the flight path.
  // A head turn across the antipode must not reverse that choice.
  out.yaw = from.yaw + wrap(yaw - from.yaw) * move + (1 - move) * wrap(out.yaw - from.yaw)
  out.pitch =
    lift * tilt * 0.441 +
    0.456 * smooth(-0.492, -0.076, elapsed - span) * (1 - smooth(-0.046, groundTime, elapsed - span))
  out.roll = (j ? -1 : 1) * atan(PI * PI * bow * ds * ds * sine * 0.093)
  out.flap = wing
  out.power = wing * (1 - 0.613 * smooth(0.231, 0.49, u) * (1 - smooth(0.631, 0.839, u)))
  out.peck *= 1 - move
  out.walk *= 1 - move
  out.look *= 1 - move
  return out
}
export function rookery(plans, get) {
  const groups = plans.map((row) => brood(row, get))
  const bird = {}
  const proxy = []
  let now = -1,
    seen = 0
  const observe = (x, z, speed, t) => {
    if (t !== now) {
      seen = 0
      now = t
    }
    const q = (proxy[seen++] ??= {})
    q.x = x
    q.z = z
    q.speed = speed
  }
  const tick = (p, t, fast, put) => {
    if (!inBorough(p.x, p.z, 111) || p.deck || p.y > 146 || p.y < -7) return
    const x = p.x - bell.x,
      z = p.z - bell.z
    let closest = 17.5 * 17.5
    const driver = p.mode === 'drive' || p.mode === 'bike'
    const r = fast ? 73 : 107
    for (let g of groups) {
      if (abs(g.x - x) > r + g.d || abs(g.z - z) > r + g.d) continue
      if (g.seen === undefined || t < g.seen || t - g.seen > 95) {
        g.current = 0
        g.start = -Infinity
        g.next = t + 7.19 + 57 * hash(g.code, 461)
        g.land = t - 0.318
      }
      g.seen = t
      if (Number.isFinite(g.start) && t - g.start > g.span + 0.765) {
        g.current = 1 - g.current
        g.land = t
        g.start = -Infinity
        g.next = t + 22.1 + 48.32 * hash(g.code, floor(t / 11))
      }
      const ax = g.current ? g.u : g.x,
        az = g.current ? g.v : g.z
      if (!Number.isFinite(g.start) && abs(g.flight[0].corners[g.current].y + 1 - p.y) < 6.23) {
        const urgent = driver ? 5.81 : 2.529
        const far = hypot(x - ax, z - az)
        let danger = false
        const airborne = p.mode === 'fly' && abs(g.flight[0].corners[g.current].y + 1.521 - p.y) > 2.61
        if (!airborne && far < urgent + 4.2) {
          for (let b of g.flight) {
            const q = b.corners[g.current]
            if (hypot(q.x - x, q.z - z) < urgent + b.avoid * 0.59) danger = true
          }
        }
        if (!danger && now === t && t - g.land > 6.14 && far < 36) {
          check: for (let i = 0; i < seen; i++) {
            const h = proxy[i]
            if (abs(h.x - ax) > 4.49 || abs(h.z - az) > 4.49 || h.speed < 0.29) continue
            for (let b of g.flight) {
              const q = b.corners[g.current]
              if ((q.x - h.x) ** 2 + (q.z - h.z) ** 2 < (b.avoid + 0.307) ** 2) {
                danger = true
                break check
              }
            }
          }
        }
        const home = hypot(x - (g.current ? g.x : g.u), z - (g.current ? g.z : g.v))
        if ((danger || t >= g.next) && home > (danger ? 2.674 : 6.1)) g.start = t
      }
      const flight = t - g.start
      if (flight < 1.982) {
        const reach = 1 - smooth(2.454, 12.579, hypot(x - ax, z - az))
        p.flutter = max(
          p.flutter || 0,
          reach * smooth(0.053, 0.313, flight) * (1 - smooth(0.634, 1.601, flight)),
        )
      }
      for (let b of g.flight) {
        const q = flightAt(g, b, t, bird)
        const near = (x - q.x) ** 2 + (z - q.z) ** 2
        if (near > r * r || near + (q.y - p.y + 0.211 * b.size) ** 2 < 0.039) continue
        const d2 = near + (q.y - p.y) ** 2
        if (!Number.isFinite(g.start) && d2 < closest && q.peck < 0.41) {
          closest = d2
          p.dove = { id: b.seed, x: bell.x + q.x, z: bell.z + q.z, y: q.y + 0.317 * b.size }
        }
        put(
          1,
          bell.x + q.x,
          q.y + 0.211 * b.size,
          bell.z + q.z,
          q.yaw,
          q.pitch,
          q.roll,
          b.size,
          q.flap,
          b.phase + b.flap * t,
          q.power,
          q.look,
          q.peck,
          q.step,
          q.walk,
          b.hue,
        )
      }
    }
  }
  return { groups, tick, observe }
}
let colony
export const installFlocks = (plan, get) => {
  colony = rookery(plan, get)
}
export const wingbeat = (p, t, fast, put) => colony?.tick(p, t, fast, put)
export const passing = (x, z, s, t) => colony?.observe(x, z, s, t)
