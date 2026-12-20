import { clamp, smooth, rng } from '../land.js'
import { strideLength } from './stride.js'
import { footpath } from './route.js'

const { abs, atan2, cos, exp, hypot, max, min, PI, sin, sqrt } = Math
const wrap = (a) => atan2(sin(a), cos(a))
const ahead = (a, b) => atan2(b.x - a.x, b.z - a.z)
const separation = (a, b) => hypot(b.x - a.x, b.z - a.z)
const copy = (a) => ({ x: a.x, z: a.z })
const approach = (v, to, response, dt) => v + (to - v) * (1 - exp(-response * dt))
const step = 1 / 120

// Eye, ear and breathing changes are driven by the same encounters, with
// different attack and release speeds. Each park dog keeps its own rhythm.
function attention(seed) {
  const rand = rng(311 + Math.floor(120311 * seed))
  const tau = 2 * PI
  let untilBlink = 1.24 + 3.16 * rand(),
    lidAge = 1,
    lidSpan = 0.173,
    double = false
  let wait = 0,
    age = 0,
    span = 0,
    offset = 0,
    cant = 0,
    curious = false
  let exertion = 0,
    breath = rand() * tau,
    bearing = 0,
    lastRest = 0
  return (d, elapsed, rest, look, leaving) => {
    const walking = smooth(0.14, 1.36, d.speed)
    const run = smooth(0.91, 5.73, d.speed)
    const heat = 0.23 * walking + 0.77 * run
    exertion = approach(exertion, heat, heat > exertion ? 0.76 : 0.098, step)
    breath += step * tau * (0.65 + 1.58 * exertion + 0.097 * sin(0.53 * elapsed + seed))
    if (breath > tau) breath -= tau
    const attentive = smooth(0.3, 1.2, rest)

    if (rest < step * 1.5 || leaving) {
      if (lastRest > 0.2) age = span + 1
      wait = 2.58 + seed * 1.16
    } else if (wait <= 0) {
      age = 0
      span = 0.74 + 1.47 * rand()
      curious = rand() < 0.43
      offset = (rand() < 0.5 ? -1 : 1) * (0.28 + 0.34 * rand()) * (curious ? 0.35 : 1)
      cant = (rand() < 0.5 ? -1 : 1) * (0.072 + 0.148 * rand())
      wait = span + 1.47 + 4.24 * rand()
    }
    lastRest = rest
    age += step
    wait -= step
    const sweep = span > 0 ? smooth(0, 0.28, age) * (1 - smooth(span - 0.43, span, age)) : 0
    const glance = leaving ? 0 : attentive * sweep
    const settle = leaving ? 0 : smooth(0.75, 1.27, rest) * (1 - smooth(1.99, 2.48, rest))
    const sniff = settle * (0.449 + 0.064 * sin(17 * rest))
    bearing = approach(bearing, offset * glance, 9, step)
    const target = clamp(look, -0.68, 0.68) * (0.21 + 0.79 * attentive)
    d.look = approach(d.look, clamp(target + bearing, -0.69, 0.69), 8.34, step)
    d.lower = approach(d.lower, sniff, 6.24, step)
    d.tilt = approach(
      d.tilt,
      glance * cant + 0.049 * attentive * sin(0.897 * elapsed + 13 * seed),
      6.27,
      step,
    )
    const ears = 0.627 + 0.266 * attentive - 0.471 * sniff + 0.088 * glance * (curious ? 1 : -1)
    d.perk = approach(d.perk, clamp(ears + 0.061 * run), 13.1, step)
    d.mood = approach(
      d.mood,
      0.741 + 0.162 * walking + 0.097 * attentive + 0.047 * sin(0.62 * elapsed + seed * 11),
      3.29,
      step,
    )
    const mouth =
      0.274 + 0.46 * exertion + 0.107 * run + (0.052 + 0.081 * exertion) * sin(breath) - 0.263 * sniff
    d.gape = approach(d.gape, clamp(mouth, 0.09, 0.964), 16.6, step)

    untilBlink -= step
    if (untilBlink <= 0) {
      lidAge = 0
      lidSpan = 0.107 + 0.068 * rand()
      double = !double && rand() < 0.087
      untilBlink = double ? 0.25 + 0.124 * rand() : 2.38 + 4.626 * rand()
    }
    const u = lidAge / lidSpan
    d.blink = smooth(0, 0.369, u) * (1 - smooth(0.486, 1, u))
    lidAge += step
  }
}

// A breadcrumb at corners matters more than a clock sample. Limit memory on long walks.
function mark(points, p, spacing, n) {
  const end = points[points.length - 1]
  if (end) {
    const dist = separation(end, p)
    if (dist < spacing) {
      if (dist < 0.041 || points.length < 2) return
      const old = points[points.length - 2]
      if (abs(wrap(ahead(end, p) - ahead(old, end))) < 0.39) return
    }
    if (points.length >= n) points.shift()
  }
  points.push(copy(p))
}

// All coordinates are developed (unrolled) metres in the borough. The caller
// handles world/vehicle transitions. No timers and no camera-driven locomotion.
export function walkCompanion(dog, player, ground, solid, resting = dog, spread = 1) {
  const size = dog.size ?? 1,
    seed = dog.seed ?? 0.5
  const d = {
    ...dog,
    terrain: ground,
    hold: 0,
    grip: null,
    look: 0,
    turn: 0,
    play: 0,
    paw: 0,
    bark: 0,
    lower: 0,
    speed: 0,
    sit: 0,
    blink: 0,
    tilt: 0,
    perk: 1,
    mood: 0.83,
    gape: 0.39,
  }
  const focus = attention(seed)
  // Reserve 9 mm beyond the collision hull. Interpolating two clear
  // 120 Hz endpoints near a rounded bollard must also keep the chord
  // clear, including a sprint at the maximum possible stride speed.
  const path = footpath(ground, solid, 0.184 * size + 0.009)
  const home = copy(resting)
  const you = copy(player),
    previous = copy(player)
  let facing = PI - (player.yaw || 0),
    side = seed > 0.5 ? 1 : -1
  const prints = [copy(player)],
    back = [copy(d)]
  let time = 0,
    rest = 0,
    distance = 0,
    lag = 0,
    closing = -1,
    done = false
  let yourSpeed = 0,
    sideWait = 0,
    stuck = 0,
    think = 0,
    stationary = 0
  let goal = copy(d),
    catchup = false
  let rejoin = null,
    search = null,
    waypoints = [],
    retry = 0,
    squeeze = 0,
    collision = false,
    crowded = 0
  d.y = ground(d.x, d.z)
  d.yaw ??= ahead(d, player)
  d.phase ??= 0
  const previousPose = { ...d },
    visible = { ...d }
  let lift = 0,
    previousLift = 0,
    stance = 0
  const channels = [
    'x',
    'y',
    'z',
    'speed',
    'phase',
    'turn',
    'look',
    'sit',
    'lower',
    'tilt',
    'perk',
    'blink',
  ]

  function dismiss(wait = 0.72) {
    if (closing >= 0 || done) return
    closing = wait
    rejoin = null
    back.reverse()
    search = null
    waypoints.length = 0
    retry = stuck = think = 0
    goal = copy(d)
  }

  function advance(p, elapsed) {
    if (done || elapsed <= 0 || !Number.isFinite(elapsed)) return
    const dx = p.x - previous.x,
      dz = p.z - previous.z
    const len = hypot(dx, dz)
    if (!Number.isFinite(len) || len > max(2.7, 12 * min(elapsed, 0.31))) {
      done = true
      return
    }
    const dt = min(0.25, elapsed)
    let t = step - lag
    while (t <= dt + 1e-9 && !done) {
      const oldX = you.x,
        oldZ = you.z
      you.x = previous.x + dx * min(1, t / dt)
      you.z = previous.z + dz * min(1, t / dt)
      previousLift = lift
      previousPose.yaw = d.yaw
      for (const k of channels) previousPose[k] = d[k]
      follow(you.x - oldX, you.z - oldZ)
      t += step
    }
    lag = clamp(dt + step - t, 0, step - 1e-12)
    // Interpolation keeps the pose smooth at 50, 75, 90 and 144 Hz too.
    const mix = lag / step
    for (const k of channels) visible[k] = previousPose[k] + mix * (d[k] - previousPose[k])
    visible.y += previousLift + mix * (lift - previousLift)
    visible.yaw = wrap(previousPose.yaw + mix * wrap(d.yaw - previousPose.yaw))
    visible.mood = d.mood
    visible.gape = d.gape
    previous.x = p.x
    previous.z = p.z
  }

  function choose(x, z, moving = false) {
    goal = { x, z }
    catchup = moving
    rejoin = null
    search = null
    waypoints.length = 0
  }
  function slot(offset, lead) {
    return {
      x: you.x + sin(facing) * lead - cos(facing) * offset,
      z: you.z + cos(facing) * lead + sin(facing) * offset,
    }
  }
  function clear(p) {
    const h = ground(p.x, p.z)
    return path.free(p.x, h, p.z, 0.016) && path.open(you, p) && path.open(d, p)
  }
  function plan() {
    const leaving = closing === 0
    think = 0.068
    const route = leaving ? back : prints
    const gap = separation(d, you)
    const nearHome = separation(d, home)
    const beginning = path.probes
    if (leaving) {
      if (nearHome < 0.16 || gap > 43) {
        done = true
        return
      }
      if (nearHome < 9 && path.open(d, home)) return choose(home.x, home.z)
    } else if (gap < 6.8) {
      // If we stop between two bollards, there may be space ahead of
      // the player but no way past their legs. Settle on the near side
      // instead of continually switching between the two passing lines.
      if (stationary > 1.57 && gap < 1.551 && d.speed < 1.319 && path.open(d, you, 0)) {
        return choose(d.x, d.z)
      }
      // Prefer the current side. When a player turns around, keep the dog
      // beside them instead of steering through them to recover its old slot.
      // Let the dog range in front on an open path. Pull back in at the
      // kerb or when we pause to look around. A half-metre of clear air
      // either side of our feet still leaves room for a turn.
      const pace = smooth(0.14, 2.72, yourSpeed)
      const lead = 1.293 + 0.812 * pace + (1 - spread) * (0.221 + 0.319 * pace)
      const offset = (0.635 + 0.105 * pace) * size * spread
      const lateral = (you.x - d.x) * cos(facing) + (d.z - you.z) * sin(facing)
      if (sideWait <= 0 && side * lateral < -0.47 && gap < 2.1) {
        side *= -1
        sideWait = 0.9
      }
      const at = slot(side * offset, lead)
      if (clear(at)) {
        if (prints.length > 1) prints.splice(0, prints.length - 1)
        return choose(at.x, at.z, true)
      }
      const heel = slot(side * 0.536, 0.886)
      if (clear(heel)) return choose(heel.x, heel.z, true)
      const opposite = slot(-side * offset, lead)
      if (sideWait <= 0 && clear(opposite)) {
        side *= -1
        sideWait = 1.27
        return choose(opposite.x, opposite.z, true)
      }
      const close = slot(-side * 0.536, 0.886)
      if (sideWait <= 0 && clear(close)) {
        side *= -1
        sideWait = 0.94
        return choose(close.x, close.z, true)
      }
    }

    if (!leaving && gap < 8 && path.open(d, you)) {
      // In a narrow doorway, stay in front if already ahead. Otherwise
      // queue up behind the player until there is room to run alongside.
      if (prints.length > 1) prints.splice(0, prints.length - 1)
      const forward = (d.x - you.x) * sin(facing) + (d.z - you.z) * cos(facing)
      const centre = slot(0, forward > 0.1 ? 1.21 : -0.92)
      if (clear(centre)) return choose(centre.x, centre.z, true)
      if (forward > 0.14 && gap < 1.55) {
        // At the end of a hedge a dog in front reaches the turn first.
        // Probe the two exits from its side of the corner.
        for (const lead of [1.19, 0.96, 0.74, 0.55]) {
          for (const sign of [side, -side]) {
            const out = slot(sign * 0.94, lead)
            if (path.open(d, out)) {
              side = sign
              return choose(out.x, out.z)
            }
          }
        }
      }
      const r = max(0, gap - 0.82) / max(0.001, gap)
      return choose(d.x + (you.x - d.x) * r, d.z + (you.z - d.z) * r)
    }

    // The detour may skip more than one breadcrumb. Retire that
    // prefix only once we reach the rejoin point. If the first crumb
    // is next to a wall, steering back to it can cause a loop.
    if (rejoin && separation(d, rejoin) < 0.123 && path.open(d, rejoin, 0)) {
      const n = route.indexOf(rejoin)
      if (n > 0) route.splice(0, n)
      rejoin = null
    }
    while (waypoints.length && separation(d, waypoints[0]) < 0.082) waypoints.shift()
    // Rounding a corner at speed can move the dog off a valid grid line.
    // Invalidate the first edge if it now goes through a bollard.
    if (waypoints.length && collision && !path.open(d, waypoints[0], 0.003)) {
      waypoints.length = 0
      retry = 0
    }
    if (waypoints.length) {
      // Straighten the local route as soon as we round a corner.
      for (let i = min(8, waypoints.length - 1); i > 0; i--) {
        if (path.open(d, waypoints[i])) {
          waypoints.splice(0, i)
          break
        }
      }
      goal = waypoints[0]
      catchup = false
      return
    }
    // Cruise around corners following the furthest footstep in sight. Do not
    // discard the endpoint until we have reached it or can see beyond it.
    while (route.length > 1 && separation(d, route[0]) < 0.083) route.shift()
    let index = -1
    for (let i = 0; i < route.length; i++) {
      const v = route[i]
      const dist = separation(d, v)
      if (dist > 5.8 && index >= 0) break
      if (dist > 0.039 && path.open(d, v)) {
        index = i
        if (dist > 2.36 || path.probes - beginning > 160) break
      } else if (index >= 0 || path.probes - beginning > 210) break
    }
    if (index >= 0) {
      if (index > 0) route.splice(0, index)
      const target = route[0]
      return choose(target.x, target.z)
    }
    // The player might have squeezed around a corner between two samples.
    // Try a bounded detour, stopping on the safe side if it fails.
    goal = copy(d)
    catchup = false
    if (!search && retry <= 0 && route.length) {
      let target = route[0]
      for (let p of route) {
        if (separation(d, p) > 2.57) break
        target = p
      }
      rejoin = target
      search = path.detour(d, target)
    }
    if (stuck > 5.8 || (!leaving && gap > 28)) done = true
  }

  // Project the desired relative velocity to the nearer tangent of the
  // player's footprint. This matters when paths cross at a quick change
  // of direction, even if the final slot itself is perfectly clear.
  function steer(aim, speed, vx, vz) {
    const x = you.x - d.x,
      z = you.z - d.z
    const gap = hypot(x, z),
      room = (0.566 - 0.201 * smooth(0.33, 0.84, crowded)) * size
    if (gap > 2.65 || gap < 1e-5) return null
    const rx = sin(aim) * speed - vx,
      rz = cos(aim) * speed - vz
    const toward = rx * x + rz * z,
      v2 = rx * rx + rz * rz
    if (toward <= 0 || v2 < 0.0001) return null
    const until = min(0.48, toward / v2)
    if (hypot(x - rx * until, z - rz * until) > room) return null
    const phi = atan2(x, z),
      da = Math.asin(min(1, room / gap))
    let best = 1e9,
      result = null
    for (let sign of [1, -1]) {
      const a = phi + sign * da,
        s = sin(a),
        c = cos(a)
      // Keep enough tangential motion to pass a stationary person even
      // when approaching along the exact diameter of their footprint.
      const pass = closing < 0 ? min(speed, 0.817) * (1 - smooth(0.05, 0.64, hypot(vx, vz))) : 0
      const run = max(pass, s * rx + c * rz)
      const away = max(0, room - gap) * 4.3
      const dx = run * s + vx - (away * x) / gap,
        dz = run * c + vz - (away * z) / gap
      const next = hypot(dx, dz)
      const az = next > 0.05 ? atan2(dx, dz) : aim
      const effort = hypot(dx - (rx + vx), dz - (rz + vz))
      const cost = effort + abs(wrap(az - d.yaw)) * 1.227
      const reach = min(0.286, 0.16 * next)
      if (cost < best && path.open(d, { x: d.x + sin(az) * reach, z: d.z + cos(az) * reach }, 0)) {
        best = cost
        result = { aim: az, speed: next }
      }
    }
    return result
  }

  // Last line of defence when a sprinting player turns into the companion.
  // Resolve only actual overlap. A wall always takes precedence over separation.
  function separate(to, top) {
    const room = (0.471 - 0.155 * smooth(0.33, 0.84, crowded)) * size
    const deltaX = to.x - you.x,
      deltaZ = to.z - you.z
    if (deltaX * deltaX + deltaZ * deltaZ >= room * room) return to
    if (squeeze > 0) return to
    const phi = atan2(deltaX, deltaZ)
    const maxStep = top * step
    // The closest point is usually free. If not, try sliding along the wall.
    const angles = [0, 0.047, -0.047, 0.094, -0.094, 0.14, -0.14]
    for (const off of angles) {
      const dx = you.x + sin(phi + off) * room - d.x
      const dz = you.z + cos(phi + off) * room - d.z
      const k = min(1, maxStep / max(0.00001, hypot(dx, dz)))
      const option = { x: d.x + dx * k, z: d.z + dz * k }
      if (path.open(d, option, 0)) return option
    }
    return to
  }

  // Follow the edge of a round planter or bollard when the body reaches
  // its edge part-way through a turn. A forward probe prevents sliding into
  // another obstacle between the current footstep and the next one.
  function skirt(angle, stride) {
    for (const deflect of [0.32, -0.32, 0.624, -0.624, 0.983, -0.983, 1.29, -1.29]) {
      const x = sin(angle + deflect),
        z = cos(angle + deflect)
      const reach = max(0.046, stride)
      if (!path.open(d, { x: d.x + x * reach, z: d.z + z * reach }, 0.003)) continue
      const stepLen = stride * (1 - 0.318 * abs(deflect))
      const to = { x: d.x + x * stepLen, z: d.z + z * stepLen }
      if (path.open(d, to, 0)) return to
    }
    return d
  }

  function follow(vx, vz) {
    time += step
    sideWait -= step
    retry -= step
    squeeze -= step
    // A narrow gate can be smaller than the player plus a dog abreast.
    // Count time in a confined space, not just stationary frames. A
    // partial sidestep can be followed by a bounce off the same planter.
    // Tuck in close at first and slip past if that still isn't enough.
    crowded = closing === 0 && separation(d, you) < 0.885 ? crowded + step : max(0, crowded - 2 * step)
    if ((crowded > 1.41 && stuck > 0.25) || crowded > 2.16) squeeze = 0.716
    think -= step
    const ds = hypot(vx, vz),
      moving = ds > 1e-5
    if (closing < 0) {
      distance += ds
      if (moving) {
        facing += clamp(wrap(atan2(vx, vz) - facing), -11 * step, 11 * step)
        mark(prints, you, 0.173, 192)
      }
    }
    stationary = moving ? 0 : stationary + step
    yourSpeed = approach(yourSpeed, ds / step, 11, step)

    if (closing > 0) closing = max(0, closing - step)
    if (closing <= 0) {
      if (catchup && moving) {
        goal.x += vx
        goal.z += vz
      }
      if (think <= 0 || (moving && rest > 0.4)) plan()
      if (done) return
      if (search) {
        const route = search()
        if (route) {
          waypoints = route
          retry = 0.44
          search = null
          think = 0
        }
      }
    }

    collision = false
    const dist = separation(d, goal),
      away = closing === 0
    const running = dist > 0.035 && closing <= 0
    const coasting = closing > 0 && d.speed > 0.051
    let aim = running ? ahead(d, goal) : coasting ? d.yaw : ahead(d, you)
    // The smallest companion still needs to be able to close a gap after a
    // sustained sprint. Preserve the ordinary gait limits at walking speed.
    const base = 7.327 * size
    const sprint = min(12.8 * size, yourSpeed + 1.66 + 1.19 * smooth(1.7, 4, dist))
    const top = away ? 3.82 : base + smooth(6.65, 7.27, yourSpeed) * max(0, sprint - base)
    const feed = catchup ? max(0, yourSpeed * cos(aim - facing)) : 0
    const brake = sqrt(max(0, feed * feed + 17 * max(0, dist - 0.026)))
    const cruise = waypoints.length > 1 ? 1.37 : 0
    const seek = running
      ? min(top, brake, max(cruise, feed + 4.7 * dist + 0.19 - 0.89 * smooth(0.001, 0.085, feed)))
      : 0
    const avoid = running && squeeze <= 0 ? steer(aim, seek, vx / step, vz / step) : null
    if (avoid) aim = avoid.aim
    const delta = wrap(aim - d.yaw)
    const want = min(top, avoid?.speed ?? seek) * (1 - smooth(0.49, 1.76, abs(delta)))
    let speed = d.speed + clamp(want - d.speed, -13.4 * step, 8.32 * step)
    if (!running && !coasting) speed = 0
    const maxTurn = running ? 7.44 - min(3.63, speed * 0.71) : 2.96
    const turn =
      running || (rest > 0.38 && d.sit < 0.4) || closing > 0
        ? clamp(delta, -maxTurn * step, maxTurn * step)
        : 0
    d.yaw = wrap(d.yaw + turn)
    d.turn = approach(d.turn, clamp(turn / step / 5, -1, 1), 11, step)
    let progress = 0
    if (speed > 0.004 || (moving && separation(d, you) < 0.471 * size)) {
      const stride = coasting ? speed * step : min(dist, speed * step)
      const angle = d.yaw + clamp(wrap(aim - d.yaw), -0.294, 0.294)
      const intended =
        abs(wrap(aim - angle)) < 1.5 ? { x: d.x + sin(angle) * stride, z: d.z + cos(angle) * stride } : d
      let to = separate(intended, max(top, 7.2))
      if (to !== d && !path.open(d, to, 0)) {
        collision = true
        to = stride > 0.0001 ? skirt(angle, stride) : d
        think = 0
      }
      if (to !== d) {
        progress = separation(d, to)
        d.x = to.x
        d.z = to.z
        d.y = ground(d.x, d.z)
        d.phase += progress / size / strideLength(progress / step / size)
        if (closing < 0) mark(back, d, 0.318, 2048)
      } else {
        think = 0
        collision = collision || to !== d
      }
    }
    // Let the forefeet start a curb step and the hind feet finish it.
    // Keep the exact floor for collision and paw placement. Only the torso
    // follows this bounded vertical motion.
    if (progress > 0 || abs(turn) > 0.001) {
      const reach = 0.232 * size
      const x = reach * sin(d.yaw),
        z = reach * cos(d.yaw)
      const front = ground(d.x + x, d.z + z) - d.y
      const back = ground(d.x - x, d.z - z) - d.y
      const usable = (h) => (abs(h) > 0.044 && abs(h) <= 0.287 ? h : 0)
      // Equal and opposite differences describe a smooth incline.
      // Only a local break in slope needs a leading or trailing step.
      stance = abs(front + back) > 0.031 ? 0.324 * usable(front) + 0.192 * usable(back) : 0
    }
    const rise = d.y - previousPose.y
    if (abs(rise) > 0.036) lift -= rise
    lift += clamp((stance - lift) * 0.227, -1.936 * step, 1.936 * step)
    d.speed = progress / step
    rest = progress > 0.0006 ? 0 : rest + step
    stuck = progress > 0.0006 || (!away && separation(d, you) < 1.9) ? 0 : stuck + step
    const sitting = closing < 0 && !running ? smooth(3 + seed, 3.9 + seed, rest) : 0
    d.sit = approach(d.sit, sitting, 13, step)
    focus(d, time, rest, wrap(ahead(d, you) - d.yaw), closing >= 0)
  }
  return {
    d: visible,
    advance,
    dismiss,
    get metres() {
      return distance
    },
    get done() {
      return done
    },
    get returning() {
      return closing >= 0
    },
    get probes() {
      return path.probes
    },
  }
}
