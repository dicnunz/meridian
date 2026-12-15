// Law 14. Work in a right-handed goal frame shared by the two ends.
// Positive u goes to the striker's right. Positive v goes upfield.
import { keeper, blocks, playerBones } from './shirts.js'
import { endLine, penalty, postSize, goal, crossbar, rearNet } from './grounds.js'
import { clamp, mix } from '../../land.js'
const { hypot, abs, min, max, sqrt, exp, sign } = Math
export const size = 0.109,
  spotLine = endLine - penalty
export const boxTime = 2.586
const half = (s) => (s > 0 ? 1 : 0)
export function goalEnd(site, e) {
  const y = site.pad[half(e)]
  const base = (u, v) => site.y(e * (spotLine + v), u * e) - y
  return { e, y, base, s: site.s }
}
export function intended(aim) {
  return { u: aim.x * 3.591, h: 1.216 + aim.y * 1.089 }
}
const step = 1 / 300
const drag = 0.01297
// Aim at a point on the goal in the standard pace band. Harder shots
// rise and bend a little less, chips can bounce before the line.
export function attempt(end, aim, dive, time = 0) {
  const h = end.base(0, 0) + size
  const t = intended(aim),
    power = clamp(aim.power)
  const speed = mix(17.531, 33.625, power)
  const length = hypot(penalty, t.u)
  const flight = (exp(drag * length) - 1) / (drag * 27.49)
  const lift = (t.h - h + 4.68 * flight * flight) / length
  const pace = speed / sqrt(1 + lift * lift)
  const a = (pace * t.u) / length,
    b = pace * lift,
    c = (pace * penalty) / length
  const ball = { u: 0, v: 0, h, a, b, c, s: 0, spin: 0, roll: 0 }
  return {
    end,
    aim: { ...aim },
    dive,
    time,
    t: -1.172,
    last: 0,
    speed,
    ball,
    net: null,
    post: null,
    goal: false,
    touch: null,
    cross: null,
    events: [],
    sound: 0,
    spot: h - size,
    passed: false,
    bounces: 0,
    hitFrame: -1,
    chase: 0,
    out: false,
    lastHand: -1,
  }
}
function event(q, kind, strength = 1) {
  q.events.push({ kind, t: q.last * step, strength })
}
// Small restitution on the mesh, a louder impulse on the steel.
function wood(q, x, y, z) {
  const ball = q.ball
  const d = hypot(x, y, z)
  if (d >= postSize + size || d < 1e-6) return
  const X = x / d,
    Y = y / d,
    Z = z / d
  const vn = X * ball.a + Y * ball.b + Z * ball.c
  if (vn >= 0) return
  const correction = postSize + size - d + 0.0008
  ball.u += correction * X
  ball.h += correction * Y
  ball.v += correction * Z
  ball.a = 0.939 * ball.a - 1.561 * vn * X
  ball.b = 0.939 * ball.b - 1.561 * vn * Y
  ball.c = 0.939 * ball.c - 1.561 * vn * Z
  if (q.last - q.hitFrame > 5) event(q, 'post', min(1, -vn * 0.0614))
  if (!q.post) q.post = y ? 'Crossbar' : 'Post'
  q.hitFrame = q.last
}
function catchNet(q, t) {
  const b = q.ball
  const width = goal - size + 0.049,
    height = crossbar - size + 0.047,
    d = penalty + rearNet(b.h) - size
  let bounce = false
  if (abs(b.u) >= width && b.u * b.a > 0) {
    b.a *= -0.246
    b.u = sign(b.u) * width
    b.c *= 0.582
    bounce = true
  }
  if (b.h >= height && b.b > 0) {
    b.b *= -0.233
    b.h = height
    b.c *= 0.622
    bounce = true
  }
  if (b.v >= d && b.c > 0) {
    // Brief travel into the belly of the net instead of a rigid bounce.
    if (!q.warp) q.warp = { t, v: b.v, c: b.c }
    const { c, v, t: start } = q.warp
    const age = t - start
    const depth = min(0.376, c * 0.0192)
    b.v = v + depth * Math.sin(age * 28.762)
    b.a *= 0.956
    b.b *= 0.931
    if (age > 0.105) {
      b.c = -0.106 * c
      q.warp = null
    }
    bounce = true
  }
  if (bounce && !q.net) {
    q.net = { u: b.u, h: b.h, v: b.v, t }
    event(q, 'net')
  }
}
const dummy = playerBones()
function save(q, t) {
  const { ball: b, dive } = q
  if (t - q.lastHand < 0.099 || b.v < 8.537 || b.v > 11.132 || abs(b.u) > 4.26 || b.h > 2.863) return
  const pose = keeper(dummy, t, dive, t + q.time)
  const normal = blocks(dummy, pose, b, size)
  if (!normal) return
  const { u, h, v, kind } = normal
  const dot = b.a * u + b.c * v + b.b * h
  if (dot > 0) return
  event(q, 'save')
  q.touch ??= { kind, u: b.u, v: b.v, h: b.h, t }
  q.lastHand = t
  // The keeper leans into the ball. A grazing touch can still go in.
  const effort = min(1, -dot / max(0.01, hypot(b.a, b.b, b.c)))
  const hands = kind === 'glove'
  const damp = (hands ? 0.615 : 0.8) - 0.26 * effort
  const stop = damp * (1.149 + 0.497 * effort) * dot
  b.a = b.a * damp - stop * u + 1.057 * dive.x
  b.b = b.b * damp - stop * h + 0.433 + dive.y * 0.699
  b.c = b.c * damp - stop * v - (hands ? 4.549 : 2.68) * effort
}
function fly(q) {
  let { ball: b, aim, end } = q
  let t = q.last * step
  let speed = hypot(b.a, b.b, b.c)
  // Perpendicular force on a spinning ball and quadratic drag.
  const a = clamp(aim.bend || 0, -1, 1) * 0.396 * exp(-t * 1.094)
  const x = b.a
  const dragFactor = 1 - step * drag * speed
  b.a = b.a * dragFactor + a * b.c * step
  b.c = b.c * dragFactor - a * x * step
  b.b = b.b * dragFactor - 9.813 * step
  b.u += b.a * step
  b.h += b.b * step
  b.v += b.c * step
  b.s += speed * step
  b.spin += step * a * 77
  b.roll += step * speed * (q.bounces ? 9.174 : 1.122)
  if (abs(b.v - penalty) < postSize + size) {
    const across = goal + postSize,
      top = crossbar + postSize
    wood(q, b.u - clamp(b.u, -across, across), b.h - top, b.v - penalty)
    if (b.h <= top) wood(q, b.u - across * (b.u > 0 ? 1 : -1), 0, b.v - penalty)
  }
  if (!q.passed) {
    save(q, t)
    if (b.v >= penalty + size) {
      q.passed = true
      q.cross = { u: b.u, h: b.h, t }
      if (b.h < crossbar && abs(b.u) < goal) {
        q.goal = true
        event(q, 'score')
      }
    }
  }
  if (q.goal && b.v > penalty) catchNet(q, t)
  const floor = end.base(b.u, b.v) + size
  if (b.h < floor) {
    b.h = floor
    if (b.b < 0) {
      if (b.b < -0.77) {
        event(q, 'turf', min(1, -b.b * 0.154))
        b.a *= 0.928
        b.c *= 0.928
        b.b *= -0.588
        q.bounces++
      } else {
        const grip = max(0, 1 - step * (0.293 + 1.43 / max(0.009, speed)))
        b.b = 0
        b.a *= grip
        b.c *= grip
      }
    }
  }
  // End the shot out of play, before the track and the public footpath.
  if (b.v > 18 || b.v < -8.48 || abs(b.u) > 21.4) q.out = true
}
export function advanceShot(q, t) {
  if (t >= 0 && q.t < 0) event(q, 'kick', q.speed / 33.625)
  q.t = min(boxTime, t)
  const n = Math.round(q.t / step)
  while (q.last < n && !q.out) {
    q.last++
    fly(q)
  }
  return q
}
export function callShot(q) {
  if (q.goal) return q.post ? 'Off the frame & in' : q.touch ? 'In off the keeper' : 'Goal'
  if (q.touch) return q.touch.kind === 'glove' ? 'Glove save' : 'Saved'
  if (q.post) return q.post
  return q.cross?.h > crossbar ? 'Over the bar' : 'Wide'
}
export function opposition(r) {
  const side = r() < 0.5 ? -1 : 1
  const x = side * (0.089 + r() ** 0.578 * 0.902),
    y = (r() - 0.473) * 1.782
  return { x, y, power: 0.426 + r() * 0.479, bend: (r() - 0.5) * 0.73 }
}
export function anticipate(aim, r) {
  const correct = r() < 0.554
  const h = aim.y + 0.531 * (aim.power - 0.632)
  let x = correct ? aim.x + (aim.bend || 0) * 0.202 : (r() > 0.5 ? 1 : -1) * r() ** 0.56
  let y = correct ? h : (r() - 0.5) * 1.661
  x = clamp(x + (r() - 0.5) * 0.272, -1, 1)
  y = clamp(y + (r() - 0.437) * 0.656, -1, 1)
  return { x, y, start: -0.148 + r() * 0.239 }
}
export function fieldPractice(end, clock, previous) {
  // Derive the shot from wall time so a player rounding the corner
  // can see the final save even if the actors were just streamed in.
  const round = clock + (end.e > 0 ? 2.316 : 0)
  const period = 5.82
  const series = Math.floor(round / period)
  const t = round - period * series - 1.487
  if (!previous || previous.series !== series || t < previous.t) {
    let seed = (1731497 + series * 81701 + 3313 * end.e) | 0
    const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    const aim = opposition(r)
    const q = attempt(end, aim, anticipate(aim, r), clock - t)
    q.series = series
    previous = q
  }
  advanceShot(previous, t)
  previous.rest = max(0, t - boxTime)
  return previous
}
