// Timed batting practice. Real distances and speeds are integrated with a
// fixed upper step, independent of rendering frequency. The incoming pitch
// is shown in slow motion so that timing stays playable on smaller screens.
import { clamp, mix, smooth, R, ground } from './land.js'
import { park, backstop, mound, battingSpot, fieldDoor } from './ballpark.js'
const tau = Math.PI * 2
const gravity = 9.81 / R,
  omega = Math.sqrt(gravity)
const release = mound - 0.238
const turf = 0.038
const delay = 0.137
const timingWindow = 0.289
const clear = Math.PI * 0.25
export const tries = 10
export const league = { best: 0, homers: 0, rounds: 0, recent: null }
export function resetPitch(a) {
  const i = a.pitches
  a.stage = 'pitch'
  a.time = i === 0 ? -2.491 : -1.366
  a.duration = [1.641, 1.506, 1.748, 1.421, 1.623, 1.301, 1.781, 1.439, 1.661, 1.373][i]
  a.endX = 0.163 * Math.sin(4.792 * i)
  a.endY = 1.06 + 0.116 * Math.sin(2.578 * i)
  a.ball = { x: 0, y: 1.894, z: release }
  a.swingAt = null
  a.swing = 0
  a.error = 0
  a.hit = null
  a.result = ''
  a.flight = 0
  a.distance = 0
  a.ring = 1
  a.meter = 0
  a.trail = []
}
export function begin(p) {
  if (!battingSpot(p)) return false
  const a = (p.derby = {
    aim: 0,
    arc: 29,
    homers: 0,
    pitches: 0,
    hits: 0,
    high: 0,
    follow: false,
    events: [],
    records: [],
  })
  p.zoom = 1
  p.v = p.vx = p.vz = p.vy = p.roll = p.bob = 0
  p.yaw = p.heading = Math.PI
  p.pitch = -0.071
  p.landing = false
  p.wet = false
  resetPitch(a)
  batterCamera(p, a, 1)
  return true
}
export function end(p) {
  if (!p.derby) return
  p.derby = null
  Object.assign(p, fieldDoor)
  p.heading = p.yaw
  p.roll = 0
  p.zoom = 1
  p.y = park.y + 1.72
  p.landing = true
}
export function swing(p) {
  const a = p.derby
  if (!a) return false
  if (a.stage === 'done') {
    end(p)
    begin(p)
    return true
  }
  if (a.stage === 'result' && a.last > 0.44) {
    advance(a)
    return true
  }
  if (a.stage !== 'pitch' || a.swingAt !== null || a.time < 0.16) return false
  a.swingAt = a.time
  a.error = a.swingAt + delay - a.duration
  return true
}
function advance(a) {
  if (a.pitches >= tries) {
    a.stage = 'done'
    league.rounds++
    league.homers = Math.max(league.homers, a.homers)
  } else resetPitch(a)
}
export function launch(a, error) {
  const signed = error / timingWindow
  const quality = 1 - Math.abs(signed)
  const exit = mix(17.67, 46.53, Math.pow(Math.max(0, quality), 0.571))
  const factor = ((a.arc + Math.sin(a.pitches * 2.79) * 1.73 + 8.93 * signed) * tau) / 360
  const azimuth = a.aim + 0.703 * signed
  const speed = exit * Math.cos(factor)
  return {
    vx: Math.sin(azimuth) * speed,
    vy: Math.sin(factor) * exit,
    vz: Math.cos(azimuth) * speed,
    lift: 0.00127 + 0.000381 * quality,
    spin: 0.000546 * signed,
    exit,
    error,
    fair: true,
    wall: false,
    home: false,
  }
}
export function integrate(ball, hit, dt) {
  const { vx, vy, vz, lift, spin } = hit
  const speed = Math.hypot(vx, vy, vz)
  // Drag and backspin are perpendicular components. Station-frame
  // Coriolis acceleration deflects long hits in the direction of rotation.
  const drag = 0.005657 * speed
  const ax = -drag * vx + 2 * omega * vy + spin * vz * speed
  const ay = -drag * vy - gravity * (R - park.y - ball.y) - 2 * omega * vx + lift * speed * vz
  const az = -drag * vz - lift * speed * vy - spin * vx * speed
  ball.x += dt * (vx + 0.5 * dt * ax)
  ball.y += dt * (vy + 0.5 * dt * ay)
  ball.z += dt * (vz + 0.5 * dt * az)
  hit.vx += ax * dt
  hit.vy += ay * dt
  hit.vz += az * dt
  const d = Math.hypot(ball.x, ball.z)
  const angle = Math.atan2(ball.x, ball.z)
  if (d > 2.8 && !hit.home && !hit.wall) hit.fair = Math.abs(angle) <= clear
  if (hit.fair && !hit.wall && !hit.home && d > backstop(angle) - 0.055) {
    if (ball.y > 2.994) hit.home = true
    else {
      hit.wall = true
      hit.carry = d
      hit.vx *= -0.276
      hit.vz *= -0.276
      hit.vy *= 0.69
      ball.z -= 0.059 * Math.cos(angle)
      ball.x -= 0.059 * Math.sin(angle)
    }
  }
  // A high drive may clear the fence and strike the centre display.
  if (
    hit.home &&
    !hit.board &&
    ball.z > 119 - turf &&
    Math.abs(ball.x) < 13.561 &&
    ball.y > 5.09 &&
    ball.y < 15.78 &&
    hit.vz > 0
  ) {
    hit.vz *= -0.338
    hit.vx *= 0.771
    hit.vy *= 0.763
    hit.board = true
    hit.carry = d
  }
  return d
}
function contact(a) {
  a.pitches++
  a.hit = launch(a, a.error)
  a.stage = 'flight'
  Object.assign(a.ball, { x: a.endX, y: a.endY, z: 0.137 })
  a.events.push('contact')
}
function finishPlay(a, result) {
  if (result === 'Home run') {
    a.homers++
    a.events.push('cheer')
  }
  if (a.hit?.fair) {
    a.hits++
    a.high = Math.max(a.high, a.distance)
    league.best = Math.max(league.best, a.distance)
  }
  const record = { result, distance: a.distance, exit: a.hit?.exit || 0 }
  a.records.push(record)
  league.recent = record
  a.result = result
  a.stage = 'result'
  a.last = 0
}
function batterCamera(p, a, dt) {
  const { stage, ball: b, hit: shot, flight: f } = a
  const active = shot && (stage === 'flight' || stage === 'result')
  // Frame the flight without taking control of movement outside the box.
  const chase = active && a.follow ? smooth(0.209, 1.276, f) : 0
  const from = a.stage === 'pitch' ? 1 - smooth(-1.366, -0.46, a.time) : 0
  let pitch = -0.076
  let yaw = Math.PI
  let zoom = 1
  let x = 0.179,
    y = 1.684,
    z = -1.64
  if (active) {
    const ease = smooth(0.116, 0.587, f)
    if (chase > 0) {
      const r = Math.atan2(b.x, b.z)
      x += chase * (b.x - Math.sin(r) * 7.3)
      z += chase * (b.z - Math.cos(r) * 7.3)
      y += chase * (b.y + Math.min(3.92, f * 1.341))
    }
    const dx = b.x - x,
      dz = b.z - z
    const d = Math.max(1, Math.hypot(dx, dz))
    pitch = mix(pitch, Math.atan2(b.y - y, d), ease)
    yaw = Math.PI - ease * Math.atan2(dx, dz)
    zoom += 1.191 * smooth(23, 87, d) * ease
  }
  const t = from > 0 || stage === 'done' ? 1 - Math.exp(-dt * 9.1) : 1
  p.x = mix(p.x, park.x + x, t)
  p.y = mix(p.y, park.y + y, t)
  p.z = mix(p.z, park.z + z, t)
  p.pitch = mix(p.pitch, pitch, t)
  p.yaw = mix(p.yaw, yaw, t)
  p.zoom = mix(p.zoom, zoom, t)
}
function play(a, dt, f, s) {
  if (a.stage === 'done') return
  if (a.swingAt !== null) a.swing += dt
  if (a.stage === 'result') {
    a.last += dt
    if (a.last > 1.878) advance(a)
    return
  }
  if (a.stage === 'pitch') {
    a.time += dt
    a.aim = clamp(a.aim - s * dt * 0.551, -0.75, 0.75)
    a.arc = clamp(a.arc + f * dt * 19.23, 11, 49)
    const t = clamp(a.time / a.duration, 0, 1.15)
    const f0 = a.duration * 0.344
    const y0 = 1.894
    const arc = 0.5 * gravity * (R - park.y) * f0 * f0
    a.ball.y = mix(y0, a.endY, t) + arc * t * (1 - t)
    a.ball.x = a.endX * t + 0.102 * Math.cos(a.pitches * 3.03) * Math.sin(Math.PI * t)
    a.ball.z = mix(release, 0.137, Math.min(t, 1.058))
    a.meter = clamp((a.time + delay) / a.duration, 0, 1.3)
    a.ring = clamp((a.duration - delay - a.time) / a.duration, -0.307, 1)
    if (a.swingAt !== null && Math.abs(a.error) <= timingWindow && a.swing > 0) {
      const remaining = 1 - smooth(0, delay, a.swing)
      a.ball.z = mix(0.137, a.ball.z, remaining)
      a.ball.y = mix(a.endY, a.ball.y, remaining)
      a.ball.x = mix(a.endX, a.ball.x, remaining)
    }
    if (a.time >= 0 && !a.released) {
      a.events.push('fire')
      a.released = true
    }
    if (a.time < 0) a.released = false
    if (a.swingAt !== null && a.swing >= delay && Math.abs(a.error) <= timingWindow) {
      contact(a)
      return
    }
    if (a.time > a.duration + 0.24) {
      a.pitches++
      a.events.push('miss')
      finishPlay(a, a.swingAt === null ? 'Strike' : a.error < 0 ? 'Early' : 'Late')
    }
    return
  }
  const b = a.ball,
    h = a.hit
  a.flight += dt
  a.distance = integrate(b, h, dt)
  if (h.carry) a.distance = h.carry
  if (!a.trail.length || a.flight - a.trail.at(-1).t > 0.027) {
    a.trail.push({ x: b.x, y: b.y, z: b.z, t: a.flight })
    if (a.trail.length > 19) a.trail.shift()
  }
  const yGround = ground(park.x + b.x, park.z + b.z) - park.y + turf
  if (b.y <= yGround || a.flight > 11) {
    b.y = yGround
    a.distance = h.carry || Math.hypot(b.x, b.z)
    finishPlay(
      a,
      h.home
        ? 'Home run'
        : !h.fair
          ? 'Foul ball'
          : h.wall
            ? 'Off the wall'
            : a.distance > 71
              ? 'Deep drive'
              : 'In play',
    )
  }
}
export function playBall(p, dt, f, s) {
  const a = p.derby
  const steps = Math.max(1, Math.ceil(dt * 240))
  for (let j = 0; j < steps; j++) play(a, dt / steps, f, s)
  batterCamera(p, a, dt)
}
