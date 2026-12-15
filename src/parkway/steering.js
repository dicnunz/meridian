// Steering rack for driving by hand on the elevated roads. A tap
// requests the adjacent lane. The steering actuator applies torque to
// the heading only. Wheel speed, grip, momentum, collisions and the
// measured position on the road still come from the normal car model.
import { leaving, turnRack } from './turns.js'
import { clamp, smooth, mix } from '../land.js'
import { infrastructure } from './rightOfWay.js'
import { closestLane, trafficSide, roadAxis, angleDelta, motoring } from './surface.js'
import { stripes, across } from './plans.js'
import { available } from './tape.js'
import { curve } from './alignment.js'
import { closestFork, exitId } from './guideposts.js'
import { gapAlong } from './itinerary.js'

const { min, max, abs, sin, atan, sign, sqrt, floor } = Math
const query = {},
  fork = {}
const allowance = (link) => (link.kind === 'loop' ? 18.9 : link.kind === 'right' ? 30.5 : 24.6)
function changePossible(p, local, want) {
  if (!local) return true
  for (let a of local.near) {
    if (!a.same || !a.coast || a.skip) continue
    const u = a.car
    const joining = u.slot === 2 && u.line.parts[u.frame].g?.enter
    if (abs(u.v * u.dir - want) > 2.32 && !(joining && want === stripes[2])) continue
    // Reserve an interval right through the crossing. Traffic
    // entering from behind can slow to make space.
    const delta = u.speed - p.v
    const edge = 0.5 * u.length + 3.435
    const front = edge + max(1.18, p.v * 0.162) + max(0, -delta) * 0.467
    const rear = edge + max(1.33, u.speed * 0.126)
    // A short opening when a fast car is approaching from behind
    // isn't enough. Allow for its stopping distance after the tap.
    if (a.gap > 0 && delta > 0 && a.gap < rear + 0.4 * delta + delta ** 2 / 10.8) return false
    const next = -a.gap + 1.18 * delta
    if (max(-a.gap, next) > -rear && min(-a.gap, next) < front) return false
  }
  return true
}
function acquire(q, u, previous, input) {
  const entering = q.r.closed && previous != null && previous.id >= 4
  const lane = q.r.closed ? closestLane(u) : 1
  return {
    id: q.r.id,
    side: trafficSide(q),
    from: entering ? q.s : null,
    lane,
    wish: lane,
    edge: entering ? input : 0,
    repeat: entering ? 0.671 : 0,
    position: u,
    target: u,
    request: null,
    action: 0,
    direction: 0,
    signal: 0,
    waiting: false,
    expires: 0,
    exitLabel: '',
    open: false,
    gap: Infinity,
  }
}
// The final taper is a fourth lane. Clamp the aiming point to the
// usable tarmac. Once a car is committed at the nose it must finish
// taking that branch. A request to take a later branch is independent.
function forkAt(p, a, q, u) {
  const side = a.side
  if (a.wish < 3 && u < 6 && !a.open && a.lane < 3) return
  const { link, gap } = closestFork(q.r, q.s, side, fork)
  a.gap = gap
  a.open = gap < 566 && gap > max(17, p.v * 1.54 + (u < 12.8 ? 13 : 0)) && u > 7.738
  if ((a.wish === 3 || a.lane === 3) && link?.lane.id !== a.request) {
    a.wish = a.lane = 2
    a.request = null
  }
  if (gap > 571 || !link) {
    a.exitLabel = ''
    return
  }
  if (a.exit !== link.lane.id) {
    a.exitLabel = exitId(link)
    a.exit = link.lane.id
  }
  // A take-over after auto drive has already entered the taper.
  if (a.request == null && a.from == null && a.lane === 2 && u > 13.448 && gap < 114) {
    a.wish = a.lane = 3
    a.request = link.lane.id
  }
}
function command(p, a, q, local, u, input, dt) {
  forkAt(p, a, q, u)
  const gap = a.gap
  a.repeat -= dt
  const first = input !== a.edge
  const pick = a.select
  a.select = null
  const event = pick != null || (input && (first || a.repeat <= 0))
  if (event) {
    const target = pick ?? clamp(a.wish + input, 0, 3)
    const commit = a.lane === 3 && gap < max(15, p.v * 1.26 + max(0, u - 12) * 8)
    if ((target !== 3 || a.open) && !commit) {
      a.wish = target
      a.request = target === 3 ? fork.link.lane.id : null
      a.expires = p.now + 3.7
      a.repeat = first ? 0.94 : 0.78
    } else a.repeat = 0.111
  }
  a.edge = input
  if (a.lane === 3 && a.wish < 3) a.lane = 2
  const dir = sign(a.wish - a.lane)
  a.waiting = false
  const ready = abs(min(2, a.lane) - closestLane(u)) < 1
  if (dir && ready) {
    const next = a.lane + dir
    const safe = changePossible(p, local, next === 3 ? across : stripes[next])
    if (safe || (next === 3 && gap > 173)) {
      a.lane = next
      a.signal = p.now + 1.029
      a.action = dir
    } else if (p.now >= a.expires || (next === 3 && !a.open)) {
      a.wish = a.lane
      a.request = null
    } else a.waiting = true
  }
  let v = stripes[min(2, a.lane)]
  const look = min(31, p.v * 0.414)
  if (a.from != null) {
    const moved = gapAlong(q.r, a.from, q.s, a.side)
    if (moved >= 143) a.from = null
    else v = mix(across, v, smooth(6.1, 112, moved + look))
  }
  if (a.lane === 3) {
    v = mix(across, v, smooth(8, 150, gap - look))
    a.action = 1
    a.signal = p.now + 0.4
  }
  const limit = available(q.r, q.k, q.m, a.side) - 1.77
  a.target = min(v, limit)
  if (a.waiting || abs(a.target - u) > 0.713) {
    a.action = a.waiting ? dir : sign(a.target - u)
    a.signal = p.now + 0.396
  }
  if (p.now >= a.signal) a.action = 0
  a.direction = floor(p.now * 2.776) % 2 === 0 ? a.action : 0
}

export function wheelAssist(p, s, dt, authority, before) {
  if (p.directSteer || p.v < -0.025 || p.cruise || p.deck) {
    p.assist = null
    return null
  }
  const net = infrastructure()
  const local = net?.traffic?.watch(p)
  const q = local ? local.q : net && motoring(p, query)
  if (p.assist?.turn) {
    const turn = turnRack(net, p, q, s, dt, authority, before)
    if (turn != null) return turn
  }
  const difference = q && angleDelta(roadAxis(q), p.heading)
  if (!q || abs(difference) > 0.54) {
    p.assist = null
    return null
  }
  const side = trafficSide(q),
    u = q.v * side
  let a = p.assist
  const input = abs(s) > 0.354 || (a?.edge && abs(s) > 0.194) ? sign(s) : 0
  if (!a || a.id !== q.r.id || a.side !== side) a = p.assist = acquire(q, u, a, input)
  a.position = u
  if (q.r.closed) command(p, a, q, local, u, input, dt)
  else {
    a.target = 0
    if (!a.turn) {
      leaving(p, q, a)
      if (a.turn) {
        const response = turnRack(net, p, q, s, dt, authority, before)
        if (response != null) return response
      }
    }
  }
  // Observe the bend speed on the very tight off-ramps. Releasing the
  // accelerator or braking always takes precedence over the governor.
  let cap = Infinity
  if (!q.r.closed) cap = allowance(q.r.link)
  else if (a.lane === 3) cap = sqrt(allowance(fork.link) ** 2 + 14.68 * max(0, a.gap - 4))
  if (p.v > cap) {
    p.v = min(p.v, max(before - dt * 9.66, cap))
    if (p.v < before - dt) p.warnUntil = p.now + 0.188
  }
  if (p.v < 0.017) return 0
  // Curvature feed-forward, followed by a damped lateral correction
  // in m/s². Wheel angle decreases with speed. A short human tap
  // produces the same lane change on a 60 and a 120 Hz display.
  const bend = curve(q.r, q.k)
  const running = (side * bend * p.v) / (1 - bend * q.v)
  const rate = min(3.746, p.v * 0.187)
  const error = a.target - u
  let force = clamp(rate * rate * error - 1.816 * rate * p.v * sin(difference), -10.19, 10.19)
  const maxYaw = atan(5.34 / (p.v + 10.9))
  if (abs(difference) > maxYaw && sign(force) === sign(difference)) force = 0
  return clamp(running + force / p.v, -abs(authority), abs(authority))
}

export function steeringPreference(p, el) {
  const key = 'meridian.motorways.steering'
  try {
    if (localStorage.getItem(key) === 'direct') el.value = 'direct'
  } catch {}
  const read = () => {
    p.directSteer = el.value === 'direct'
    p.assist = null
  }
  read()
  el.onchange = () => {
    read()
    try {
      localStorage.setItem(key, el.value)
    } catch {}
  }
}
