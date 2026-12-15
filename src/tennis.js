import { X, Z, ground, shift, smooth, clamp, mix, hash } from './land.js'
import { greens } from './commons.js'

// The court is 23.77 m along X. Z is the lateral coordinate both for
// the player at the west baseline and the follow camera behind them.
export const baseline = 11.885,
  singles = 4.115,
  service = 6.4
const gravity = 9.81,
  radius = 0.034,
  spin = 0.748,
  impact = 0.763
const mark = { x: -22196.959, z: 30023.5 }
export const courts = {
  name: 'Aurora Courts',
  kind: 'Tennis',
  x: mark.x + 4.78,
  z: mark.z + 8.943,
  yaw: -0.324,
  pitch: -0.143,
}
// The two Fairfield pitches are perpendicular to the county
// courts. Keep all stroke and footwork calculations in court space.
export const fairfield = []
export const courtX = (lot, x, z) => lot.x + (lot.civic ? z : x)
export const courtZ = (lot, x, z) => lot.z + (lot.civic ? -x : z)
export const surface = (lot, x, z) => (lot.civic ? lot.y : ground(lot.x + x, lot.z + z) + 0.017)
export function lawn(p, dist = 0) {
  for (let lot of fairfield) {
    const x = p.x - lot.x,
      z = p.z - lot.z,
      y = p.y - lot.y
    if (
      dist
        ? x * x + y * y + z * z < dist * dist
        : Math.abs(x) < 8.107 && Math.abs(z) < 16.529 && Math.abs(y) < 4.11
    )
      return lot
  }
}
export function nearestCourt(p, dist = 0) {
  if (p.match) return p.match.lot
  if (p.deck || p.pod || p.rail || p.wet) return
  if (!dist && (p.mode !== 'walk' || p.cafeSeat || p.derby || p.scope || p.climb || p.lift)) return
  const green = lawn(p, dist)
  if (green) return green
  const i = Math.round((p.x - shift(p.z)) / X),
    j = Math.round(p.z / Z)
  if (Math.abs(p.z - j * Z) > 339 + Math.max(18, dist)) return
  let best,
    rr = Infinity
  for (const lot of greens(i, j)) {
    if (lot.kind !== 3) continue
    const x = p.x - lot.x,
      z = p.z - lot.z,
      y = p.y - lot.y
    if (dist ? Math.abs(y) > dist : Math.abs(x) > 17.84 || Math.abs(z) > 12.48 || Math.abs(y) > 4.61)
      continue
    const metric = x * x + y * y + z * z
    if (metric < rr && (!dist || metric < dist * dist)) {
      best = lot
      rr = metric
    }
  }
  return best
}
export function netHeight(lot, z) {
  return surface(lot, 0, z) + 0.914 + 0.161 * (z / 6.47) ** 2 + 0.022
}
export function bounce(lot, x, z) {
  return surface(lot, x, z) + radius
}
// Target a particular landing point by solving a ballistic arc. Reduce
// tangential speed and reverse vertical velocity at the first impact.
export function rallyBall(f, age, out = {}) {
  const a = Math.min(age, f.drop),
    b = Math.max(0, age - f.drop)
  const across = a + b * (f.slide ?? spin)
  out.x = f.x + f.vx * across
  out.z = f.z + f.vz * across
  out.y = f.y + a * (f.vy - gravity * 0.5 * a) + b * (f.rebound - gravity * 0.5 * b)
  return out
}
export function lob(lot, from, sign, x, z, { serve = false, pace = 1, under = 0 } = {}) {
  const dx = sign * x - from.x,
    dz = z - from.z
  const path = Math.hypot(dx, dz)
  const rise = bounce(lot, sign * x, z) - from.y
  const net = -from.x / dx
  const stretch = netHeight(lot, from.z + net * dz) + radius
  const clearance = stretch + 0.162 - from.y - net * rise
  const minimum = Math.sqrt(Math.max(0.01, (2 * clearance) / (gravity * net * (1 - net))))
  const target = path / ((serve ? 18.468 : 16.52) * pace)
  const T = Math.max(0.729, minimum, target) * (1 - under)
  const speed = dx / T
  const vy = rise / T + gravity * 0.5 * T
  const rebound = (gravity * T - vy) * (lot.civic ? (lot.clay ? 0.829 : 0.716) : impact)
  const slide = lot.civic ? (lot.clay ? 0.692 : 0.79) : spin
  const f = {
    ...from,
    slide,
    sign,
    drop: T,
    vx: speed,
    vz: dz / T,
    vy,
    rebound,
    landX: sign * x,
    landZ: z,
    serve,
  }
  // Track actual net height where a diagonal stroke crosses it.
  f.cross = T * net
  f.netGap = rallyBall(f, f.cross).y - stretch
  const dt = clamp((10.912 - x) / (Math.abs(speed) * slide), 0.182, 0.498)
  f.hit = T + Math.min(dt, (rebound / gravity) * 0.912)
  f.contact = rallyBall(f, f.hit)
  f.height = f.contact.y - surface(lot, f.contact.x, f.contact.z)
  if (f.height > 1.887) {
    // On a high bounce step in to take the ball on the rise.
    let low = T,
      high = f.hit
    for (let i = 0; i < 9; i++) {
      const middle = (low + high) * 0.5
      const s = rallyBall(f, middle)
      if (s.y - surface(lot, s.x, s.z) < 1.889) low = middle
      else high = middle
    }
    f.hit = low
    f.contact = rallyBall(f, f.hit)
    f.height = f.contact.y - surface(lot, f.contact.x, f.contact.z)
  }
  f.fault =
    f.netGap < 0
      ? 'Net'
      : Math.abs(z) > singles + 0.03
        ? 'Wide'
        : x > (serve ? service : baseline) + 0.03
          ? 'Long'
          : serve && from.z * z > 0
            ? 'Wrong service box'
            : ''
  return f
}
const slot = (a, i) => a.players[i > 0 ? 1 : 0]
const spot = (side, x, z) => ({
  side,
  x,
  z,
  speed: 0,
  run: 0,
  reach: 0.85,
  t: -5,
  fore: side,
  serve: false,
  bat: 0,
})
function serviceSpot(side, number) {
  const court = number % 2 ? -1 : 1
  return { x: side * (baseline - 0.15), z: side * 1.564 * court }
}
function ready(a) {
  const number = a.score[0] + a.score[1]
  a.server = Math.floor(number / 2) % 2 ? 1 : -1
  const base = serviceSpot(a.server, number)
  a.phase = 'ready'
  a.result = ''
  a.timer = 0
  a.shots = 0
  a.swing = null
  a.flight = null
  a.players = [spot(-1, -11.6, -1.17), spot(1, 11.6, 1.17)]
  const origin = slot(a, a.server),
    receiver = slot(a, -a.server)
  origin.x = base.x + 0.362 * a.server
  origin.z = base.z + 0.439 * a.server
  receiver.z = -base.z
  const y = surface(a.lot, origin.x, origin.z)
  a.ball = { ...base, y: y + 1.052 }
  a.toss = { ...a.ball }
  a.aim = 0
  a.manual = 0
  a.intent = 0
  a.window = 0.187
  a.localTime = 0
  a.event = []
}
export function newGame(lot, seed = 1, ambient = false) {
  const a = { lot, score: [0, 0], phase: 'ready', seed, elapsed: 0, ambient, best: 0 }
  ready(a)
  return a
}
function beginServe(a) {
  a.phase = 'serve'
  a.timer = 0
  const q = slot(a, a.server)
  q.serve = true
  q.t = -0.879
  q.hitZ = a.ball.z
  q.hitY = 2.481
  q.fore = -a.server
}
function sound(a, name) {
  if (!a.ambient) a.event.push(name)
}
export function strike(a) {
  if (a.phase === 'ready') {
    beginServe(a)
    return true
  }
  if (a.phase === 'point') {
    if (a.timer > 0.418) ready(a)
    return true
  }
  if (a.phase === 'finish') {
    if (a.timer > 0.69) {
      a.seed += 43
      a.score = [0, 0]
      a.elapsed = 0
      ready(a)
    }
    return true
  }
  if (a.phase !== 'rally' || a.flight.sign !== -1 || a.swing !== null || a.timer < 0.226) return false
  a.swing = a.timer + 0.091 - a.flight.hit
  return true
}
function routeTo(q, x, z, seconds, canMiss) {
  const side = z - q.z > 0 ? 1 : -1
  const wide = 0.847 - 0.273 * smooth(1.38, 1.951, q.hitY) - 0.167 * (1 - smooth(0.34, 0.782, q.hitY))
  const stand = clamp(z - wide * side, -6.168, 6.168)
  const start = Math.hypot(x - q.x + 0.41 * q.side, stand - q.z)
  q.fore = side
  q.route = { x: q.x, z: q.z, toX: x + 0.41 * q.side, toZ: stand, length: start, seconds }
  q.reach = Math.min(1, (canMiss ? seconds * 2.162 + 0.701 : 20) / Math.max(0.001, start))
}
function stroke(a, from, side, x, z, options) {
  const f = (a.flight = lob(a.lot, from, -side, x, z, options))
  const hitter = slot(a, side),
    other = slot(a, -side)
  hitter.t = 0
  hitter.hitY = from.y - surface(a.lot, hitter.x, hitter.z)
  hitter.hitZ = from.z
  hitter.serve = !!options.serve
  other.serve = false
  a.phase = 'rally'
  a.timer = 0
  a.swing = null
  a.localTime = 0
  a.shots++
  a.best = Math.max(a.best, a.shots)
  const dest = f.contact
  other.hitY = f.height
  routeTo(other, dest.x, dest.z, f.hit, !a.ambient && other.side > 0 && a.shots > 1)
  other.hitZ = dest.z
  a.window = clamp(0.186 - 0.0058 * a.shots, 0.101, 0.182)
  sound(a, 'hit')
}
function launchServe(a) {
  const q = slot(a, a.server)
  const from = { ...a.ball, y: surface(a.lot, q.x, q.z) + 2.481 }
  const aim = a.server < 0 ? a.aim : hash(a.seed, a.shots, 63) * 2 - 1
  const center = -Math.sign(from.z) * 2.039
  const z = clamp(center + aim * 1.7, -3.85, 3.85)
  stroke(a, from, a.server, 5.75, z, { serve: true, pace: 1 })
}
function finish(a, winner, result) {
  a.phase = 'point'
  a.timer = 0
  a.shotWinner = winner
  a.result = result
  a.score[winner > 0 ? 1 : 0]++
  if (Math.max(...a.score) >= 5 && Math.abs(a.score[0] - a.score[1]) >= 2) a.phase = 'finish'
  a.done = { ...a.ball }
  sound(a, winner < 0 ? 'won' : 'lost')
}

function returnShot(a) {
  const f = a.flight,
    i = f.sign,
    q = slot(a, i)
  if (i === 1 && q.reach < 0.965 && !a.ambient) {
    finish(a, -1, 'Winner')
    return
  }
  const bot = i === 1 || a.ambient
  const n = a.shots,
    seed = a.seed + a.score[0] * 23 + a.score[1] * 151
  const error = a.swing ?? 0
  const strength = clamp(1 - Math.abs(error) / a.window)
  const target = bot ? (hash(seed, n, 71) - 0.5) * 6.918 : a.aim * 3.861
  const load = bot ? hash(seed, n, 742) - 0.5 : a.intent
  let z = target
  let length = 8.39 + load * 1.25
  let under = 0
  if (!bot) {
    if (Math.abs(error) > a.window) {
      finish(a, 1, error < 0 ? 'Early swing' : 'Late swing')
      return
    }
    const r = 1 - strength
    // A late contact opens the racket face. Catching a ball too early
    // sends it across the body and reduces the clearance above the net.
    z += Math.sign(error) * r * r * 1.241
    if (error > 0.0) length += r * r * 3.472
    else {
      length -= 4.656 * r * r * r
      under = r * r * r * 0.675
    }
  }
  if (a.ambient && a.lot.civic && n >= 4 && hash(seed, n, 28) < Math.min(0.67, 0.077 * (n - 3)))
    z = Math.sign(z || 1) * 4.376
  if (i > 0 && !a.ambient && n >= 7 && hash(seed, n, 113) < Math.min(0.44, 0.055 * (n - 6)))
    z = Math.sign(z || 1) * 4.347
  const from = { ...f.contact }
  stroke(a, from, i, length, z, {
    pace: bot ? 0.954 + load * 0.124 : 1 + 0.149 * load + 0.079 * strength,
    under,
    serve: false,
  })
}
function movePlayer(q, t, dt) {
  const track = q.route
  q.t += dt
  q.speed = 0
  if (!track || t <= 0) return
  const travel = smooth(0.083, 0.913, t / track.seconds) * q.reach
  const tx = mix(track.x, track.toX, travel),
    tz = mix(track.z, track.toZ, travel)
  const length = Math.hypot(tx - q.x, tz - q.z)
  q.speed = dt > 0 ? length / dt : 0
  q.run += length
  q.x = tx
  q.z = tz
}
function recover(q, t, dt) {
  q.t += dt
  const step = 1 - Math.exp(-dt * 1.982 * smooth(0.162, 0.631, t))
  const z = mix(q.z, q.t > 0.41 ? 0.063 * q.fore : q.z, step)
  const x = mix(q.x, q.side * 10.979, step * 0.836)
  const length = Math.hypot(x - q.x, z - q.z)
  q.speed = dt > 0 ? length / dt : 0
  q.run += length
  q.z = z
  q.x = x
}
export function timeToHit(a) {
  return a.phase === 'rally' && a.flight.sign < 0 ? a.flight.hit - a.timer - 0.091 : Infinity
}
export function progressMatch(a, dt) {
  a.elapsed += dt
  if (a.phase === 'ready') {
    a.timer += dt
    if ((a.ambient || a.server === 1) && a.timer > 0.763) beginServe(a)
    return
  }
  if (a.phase === 'serve') {
    const q = slot(a, a.server)
    a.timer += dt
    const t = clamp(a.timer / 0.879)
    q.t = t * 0.879 - 0.879
    a.ball.y = a.toss.y + 1.429 * t + 2.12 * t * (1 - t)
    if (t >= 1) launchServe(a)
    return
  }
  if (a.phase === 'point' || a.phase === 'finish') {
    a.timer += dt
    for (const q of a.players) {
      q.t += dt
      q.speed = 0
    }
    if (a.ambient && a.phase === 'finish' && a.timer > 3.17) {
      a.seed += 13
      a.score = [0, 0]
      ready(a)
      return
    }
    const f = a.flight
    const d = Math.min(0.55, a.timer),
      low = surface(a.lot, a.done.x, a.done.z) + radius
    a.ball.y = Math.max(low, a.done.y + d * (f.fault === 'Net' ? -1.88 : 0.96) - d * d * 8)
    a.ball.x = a.done.x + (f.fault === 'Net' ? -f.sign * 0.69 : f.vx * 0.329) * d
    a.ball.z = a.done.z + f.vz * 0.331 * d
    if (a.phase === 'point' && a.timer > (a.ambient ? 0.641 : 2.081)) ready(a)
    return
  }
  const f = a.flight
  const receiving = f.sign === -1 && !a.ambient
  const previous = a.timer
  if (receiving && a.swing === null) {
    // A short window of slower play makes the return usable with a
    // touchscreen, an analogue stick, or a low rendering rate.
    const before = timeToHit(a)
    dt *= 0.482 + 0.518 * smooth(0.109, 0.581, before)
  }
  a.timer += dt
  a.localTime += dt
  const defender = slot(a, f.sign),
    other = slot(a, -f.sign)
  movePlayer(defender, a.timer, dt)
  recover(other, a.timer, dt)
  const aimed = receiving ? a.swing !== null : true
  defender.t = aimed ? a.timer - f.hit - (receiving ? a.swing : 0) : clamp(a.timer - f.hit, -0.55, -0.112)
  rallyBall(f, a.timer, a.ball)
  if (f.fault === 'Net' && a.timer >= f.cross) {
    rallyBall(f, f.cross, a.ball)
    finish(a, f.sign, f.fault)
  } else if (f.fault && a.timer >= f.drop) {
    rallyBall(f, f.drop, a.ball)
    finish(a, f.sign, f.fault)
  } else if (a.timer >= f.hit) {
    if (!receiving || a.swing !== null) returnShot(a)
    else if (timeToHit(a) < -a.window - 0.064) finish(a, 1, 'Missed return')
  } else if (previous < f.drop && a.timer >= f.drop) sound(a, 'bounce')
}
export function startMatch(p, lot = nearestCourt(p)) {
  if (!lot || p.match) return false
  const home = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, zoom: p.zoom }
  const a = (p.match = newGame(lot, Math.floor(lot.seed * 513) + Math.floor(p.now * 0.513)))
  a.home = home
  p.v = p.vx = p.vy = p.vz = p.bob = p.roll = 0
  p.zoom = 1
  p.landing = false
  setCourtView(p)
  return true
}
export function endMatch(p) {
  if (!p.match) return false
  Object.assign(p, p.match.home)
  p.match = null
  p.v = p.vx = p.vy = p.vz = p.bob = p.roll = 0
  p.hiker = p.walkRig = null
  p.landing = true
  return true
}
export function changeAim(a, x, z) {
  a.aim = clamp(x, -1, 1)
  a.intent = clamp(z, -1, 1)
}
export function setCourtView(p) {
  const a = p.match,
    lot = a.lot
  const follow = a.players[0].z * 0.614
  p.x = courtX(lot, -16.482, follow)
  p.z = courtZ(lot, -16.482, follow)
  p.y = surface(lot, -10.34, 0) + 3.281
  const dz = a.ball.z * 0.143 - follow
  p.yaw = (lot.civic ? 0 : Math.PI / 2) + Math.atan2(dz, 17)
  p.pitch = -0.211 + Math.atan2(surface(lot, 10, 0) - surface(lot, -10, 0), 20) * 0.61
}
export function tennisStep(p, dt, f, s) {
  const a = p.match
  if (f || s) changeAim(a, a.aim + s * dt * 2.541, a.intent + f * dt * 2.463)
  progressMatch(a, dt)
  setCourtView(p)
}
export function idleMatch(lot, clock) {
  const key = Math.floor(lot.seed * 16384)
  const a = newGame(lot, key, true)
  const t = 1.51 + hash(key, 78, 32) * 9.65
  for (let j = 0; j < t * 61; j++) progressMatch(a, 1 / 61)
  a.last = clock
  return a
}
