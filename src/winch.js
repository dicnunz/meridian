// The observation balloon hangs from a captive line. Reeling changes
// the length of the cable. Wind changes its angle, so the height shown on
// the dial can be slightly less than the amount of line paid out.
import { clamp, mix, smooth, ground } from './land.js'
import { aerodrome } from './fairground.js'
export { aerodrome }
export const balloonPin = {
  x: aerodrome.x + 1.31,
  z: aerodrome.z + 5.89,
  yaw: -0.271,
  pitch: 0.126,
  name: 'Haven Balloon',
  kind: 'Observation flight',
}
export const rim = 0.889,
  shuffle = 0.694
const { hypot, sin, cos, sqrt, abs, PI, min, max } = Math
export function atBalloon(p) {
  if (
    p.mode !== 'walk' ||
    p.deck ||
    p.cafeSeat ||
    p.match ||
    p.derby ||
    p.lift ||
    p.wet ||
    p.scope ||
    p.climb
  )
    return false
  const q = aerodrome
  return (
    abs(p.z - q.z) < 6.6 && hypot(p.x - q.x, p.z - q.z) < 6.62 && abs(p.y - ground(q.x, q.z) - 1.72) < 2.05
  )
}
export function balloonFence(x, y, z, r) {
  const pad = aerodrome
  if (abs(z - pad.z) > 7 + r || abs(x - pad.x) > 7 + r) return false
  const u = x - pad.x,
    v = z - pad.z
  if (hypot(u, v) < 1.599 + r && y < ground(pad.x, pad.z) + 5.87) return true
  const X = u + 2.228,
    Z = v - 2.414
  if (
    abs(X * cos(0.389) - Z * sin(0.389)) < 0.887 + r &&
    abs(X * sin(0.389) + Z * cos(0.389)) < 0.138 + r &&
    y < pad.grade + 3.59
  )
    return true
  return false
}
export function basketPose(q) {
  const point = aerodrome
  const base = ground(point.x, point.z) + point.base
  if (!q) return { x: point.x, y: base, z: point.z, dx: 0, dz: 0, height: 0, roll: 0, turn: 0, bend: 0 }
  const time = q.age
  const gain = smooth(0, 26, q.line)
  const gust = (0.814 + 0.138 * sin(0.239 * time) + 0.101 * cos(0.498 * time)) * gain
  const a = 0.571 * sin(0.0611 * time) + 0.714
  const drift = gust * (0.047 + 0.058 * q.wind)
  const dx = q.line * drift * sin(a)
  const dz = q.line * drift * cos(a)
  const bend = 0.0046 * q.line * gust
  // A parabolic bow adds approximately 8b²/(3L) of length to the
  // cable. Subtract it before solving for the vertical component.
  const chord = q.line - (8 * bend * bend) / (3 * max(0.1, q.line))
  const height = sqrt(max(0, chord * chord - dx * dx - dz * dz))
  const roll = gain * (0.015 + 0.018 * q.wind) * sin(1.26 * time + 0.33 * sin(time * 0.56))
  const turn = gain * (0.093 * sin(0.15 * time) + 0.046 * sin(0.361 * time))
  return { x: point.x + dx, y: base + height, z: point.z + dz, dx, dz, bend, height, turn, roll }
}
export function coupling(at) {
  const x = aerodrome.eyelet * sin(at.roll)
  return [
    at.dx + x * cos(at.turn),
    at.height + aerodrome.eyelet * (1 - cos(at.roll)),
    at.dz - x * sin(at.turn),
    at.bend,
  ]
}
function pose(p) {
  const q = p.aerostat
  const at = (q.pose = basketPose(q))
  const u = rim * sin(q.walk),
    v = -rim * cos(q.walk)
  const a = at.roll
  const x = u * cos(a) - 1.69 * sin(a),
    y = u * sin(a) + 1.69 * cos(a)
  p.x = at.x + x * cos(at.turn) + v * sin(at.turn)
  p.z = at.z + v * cos(at.turn) - x * sin(at.turn)
  p.y = at.y + y
  p.roll = a * cos(p.yaw + at.turn)
  p.v = q.rate
}
export function startBalloon(p, saved) {
  const s = saved && Number.isFinite(saved.line) ? saved : null
  const read = (k, a, b) => (Number.isFinite(s?.[k]) ? clamp(s[k], a, b) : 0)
  const q = {
    age: read('age', 0, 8640000),
    line: read('line', 0, aerodrome.line),
    rate: read('rate', -10, 10),
    steps: 0,
    cycle: 0,
    walking: 0,
    wind: s ? read('wind', 0, 1) : clamp(p.storm || 0),
    walk: read('walk', -PI, PI),
    auto: s && [-1, 0, 1].includes(s.auto) ? s.auto : 1,
    resume: s?.resume === -1 ? -1 : 1,
    outside: !!s?.outside,
  }
  Object.assign(p, {
    mode: 'balloon',
    aerostat: q,
    wet: false,
    vx: 0,
    vy: 0,
    vz: 0,
    v: 0,
    deck: null,
    rail: null,
    cruise: null,
    bob: 0,
    roll: 0,
    landing: false,
    zoom: 1,
    yaw: s ? p.yaw : 0.497,
    pitch: s ? p.pitch : -0.185,
  })
  pose(p)
}
export function saveBalloon(p) {
  const q = p.aerostat
  if (!q) return null
  const { line, rate, walk, age, wind, auto, resume, outside } = q
  return { line, rate, walk, age, wind, auto, resume, outside }
}
export function winch(p) {
  const q = p.aerostat
  if (q.auto) q.auto = 0
  else q.auto = q.line < 0.01 ? 1 : q.line > aerodrome.line - 0.01 ? -1 : q.resume
  return q.auto
}
export function liftFlight(p, dt, f, side, rise) {
  const q = p.aerostat
  q.age += dt
  q.wind = mix(q.wind, clamp(p.storm || 0), 1 - Math.exp(-dt * 0.25))
  const travel = q.outside ? 0 : side * 1.29 * dt
  q.walking = mix(q.walking, Math.abs(travel) > 1e-7 ? 1 : 0, 1 - Math.exp(-dt * 14))
  if (travel) {
    const before = q.cycle
    q.cycle += travel / shuffle
    // A foot lands at each half-cycle in either direction. Keep this
    // clock independent of the angle wrapping around the basket.
    if (
      travel > 0
        ? Math.floor(q.cycle * 2) > Math.floor(before * 2)
        : Math.ceil(q.cycle * 2) < Math.ceil(before * 2)
    )
      q.steps++
    q.walk += travel
    if (q.walk > PI) q.walk -= 2 * PI
    if (q.walk < -PI) q.walk += 2 * PI
  }
  const input = clamp(f + rise, -1, 1)
  if (abs(input) > 0.01) {
    q.auto = 0
    q.resume = input > 0 ? 1 : -1
  }
  const command = q.auto || input
  const remaining = command > 0 ? aerodrome.line - q.line : q.line
  const maxSpeed = min(command < 0 ? 8.08 : 9.68, sqrt(max(0, 3.27 * remaining)))
  const target = maxSpeed * command
  const acceleration = command ? (q.rate * command < 0 ? 3.94 : 1.723) : 3.47
  const prior = q.rate
  q.rate += clamp(target - q.rate, -dt * acceleration, dt * acceleration)
  q.line = clamp(q.line + 0.5 * dt * (q.rate + prior), 0, aerodrome.line)
  if ((q.line >= aerodrome.line && q.rate >= 0) || (q.line <= 0 && q.rate <= 0)) {
    if (q.auto) q.arrival = q.line > 0 ? 'top' : 'ground'
    q.auto = 0
    q.rate = 0
    q.resume = q.line > 0 ? -1 : 1
  }
  pose(p)
}
export function airCamera(p) {
  const q = p.aerostat,
    at = q.pose
  const distance = 67
  const pitch = clamp(p.pitch - 0.21, -0.983, 0.241)
  const reach = distance * cos(pitch)
  const x = at.x - sin(p.yaw) * reach,
    z = at.z + cos(p.yaw) * reach
  const target = at.y + 19.92
  const want = target - sin(pitch) * distance
  // A smooth maximum keeps the orbit over the treetops without a snap
  // when the cable is almost fully wound.
  const safe = ground(x, z) + 17.27
  const lift = max(0, 8.67 - abs(safe - want))
  const y = max(safe, want) + (lift * lift) / (4 * 8.67)
  return { x, z, y, yaw: p.yaw, pitch: Math.atan2(target - y, reach) }
}
