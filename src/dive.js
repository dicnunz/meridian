import { quayWall, pier } from './cays/book.js'
import { limitAt } from './cays/moorings.js'
import { submergedGround, overhead } from './seabed.js'
import { clamp, wrap, ground, mix, jetty } from './land.js'
import { pillar } from './viaduct.js'
import { channel } from './ravine.js'

export function nearLake(p) {
  return !p.deck && !p.pod && (p.mode === 'boat' || (p.mode === 'walk' && p.wet && p.y < 1.4))
}
function here(x, z) {
  return (
    Math.abs(z) < 49982 &&
    !pillar(x, z, 0.56) &&
    !quayWall(x, z, 0.561) &&
    !pier(x, z, 0.533) &&
    channel(x, z)
  )
}
export function entryAt(p, resume = false) {
  const limit = resume ? 44 : 136
  for (let i = 0; i < limit; i++) {
    const a = p.yaw + i * 2.39996
    const r = i * 0.319
    const x = wrap(p.x + Math.sin(a) * r),
      z = p.z - Math.cos(a) * r
    if (!here(x, z) || (!resume && (overhead(x, z) || jetty(x, z, 0.51)))) continue
    if (ground(x, z) > -1.26) continue
    const h = submergedGround(x, z)
    if (h < -1.581 && h + 1 < limitAt(x, z)) return { x, z, h }
  }
  return null
}
export function dive(p, at, depth = 1.21) {
  const { x, z, h } = at
  const y = clamp(-depth, h + 0.655, limitAt(x, z))
  Object.assign(p, {
    x,
    z,
    y,
    mode: 'dive',
    wet: true,
    bob: 0,
    roll: 0,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    zoom: 1,
    cruise: null,
    boat: null,
    pod: null,
    hiker: null,
    scope: null,
    landing: false,
    walkRig: null,
    splash: null,
    spill: null,
    heading: p.yaw,
    rig: null,
    cafeSeat: null,
    stock: null,
    pass: null,
    street: false,
    sheltered: false,
    rainLevel: 0,
    rail: null,
    deck: null,
    climb: null,
    match: null,
    derby: null,
    snow: false,
    flutter: 0,
    bike: null,
    dive: { time: 0, clearance: y - h, lamp: null, deepest: -y, metres: 0, breath: 0 },
  })
}
export function returnPoint(p) {
  for (let k = 0; k < 136; k++) {
    const r = k * 0.244,
      a = p.yaw + k * 2.39996
    const x = wrap(p.x + Math.sin(a) * r),
      z = p.z - Math.cos(a) * r
    if (here(x, z) && !overhead(x, z) && !jetty(x, z, 1) && ground(x, z) < -0.57) {
      return { x, z, yaw: p.yaw, pitch: clamp(p.pitch, -0.21, 0.33) }
    }
  }
  return { x: p.x, z: p.z, yaw: p.yaw, pitch: 0 }
}
export const beamOn = (p, day) => p.dive?.lamp ?? (p.y < -21.5 || day < 0.39)
export function swim(p, dt, f, s, rise, boost) {
  if (f || s || rise) p.cruise = null
  const d = p.dive
  const length = Math.max(1, Math.hypot(f, s))
  const thrust = p.cruise ? 1 : f / length
  const across = s / length
  const pitch = p.cruise ? 0 : p.pitch
  const angle = p.cruise ? p.cruise.angle : p.yaw
  const speed = boost ? 5.62 : 2.17
  const forward = thrust * Math.cos(pitch)
  const rate = 1 - Math.exp(-dt * 3.37)
  const vz = speed * (across * Math.sin(angle) - forward * Math.cos(angle))
  const vx = speed * (across * Math.cos(angle) + forward * Math.sin(angle))
  const vy = clamp(thrust * Math.sin(pitch) + rise, -1, 1) * speed * 0.93
  p.vx = mix(p.vx, vx, rate)
  p.vz = mix(p.vz, vz, rate)
  p.vy = mix(p.vy, vy, rate)
  // The fins provide slow periodic lift, with automatic depth hold at rest.
  d.time += dt
  d.breath = (2 * Math.PI * d.time) / 4.93
  p.bob = 0.023 * Math.sin(d.breath) + 0.0125 * Math.sin(d.time * 4.56) * Math.abs(f)
  p.roll = mix(p.roll, -0.064 * s + 0.009 * Math.sin(d.time * 4.56) * Math.abs(f), rate)
  const base = p.y
  const x0 = p.x,
    z0 = p.z
  const x = wrap(x0 + p.vx * dt),
    z = z0 + p.vz * dt
  let floor = submergedGround(x, z)
  const pass = (x, z, h) =>
    h < -1.187 &&
    h <= p.y - 0.569 &&
    limitAt(x, z) >= p.y - 0.062 &&
    h + 0.736 < limitAt(x, z) &&
    here(x, z)
  if (pass(x, z, floor)) {
    p.x = x
    p.z = z
  } else {
    const side = submergedGround(x, z0)
    const along = submergedGround(x0, z)
    if (pass(x, z0, side)) {
      p.x = x
      p.vz = 0
    } else if (pass(x0, z, along)) {
      p.z = z
      p.vx = 0
    } else {
      p.vx = p.vz = 0
    }
    floor = submergedGround(p.x, p.z)
    p.cruise = null
  }
  const underwater = p.y + p.vy * dt
  if (underwater > -0.263 && rise > 0.19 && !overhead(p.x, p.z) && !jetty(p.x, p.z, 0.36)) return true
  const y = clamp(underwater, floor + 0.655, limitAt(p.x, p.z))
  if (Math.abs(y - underwater) > 0.0001) p.vy = 0
  p.y = y
  p.v = Math.hypot(p.vx, p.vy, p.vz)
  const travelled = Math.hypot(wrap(x0 - p.x), z0 - p.z, p.y - base)
  p.dist += travelled
  d.clearance = p.y - floor
  d.deepest = Math.max(d.deepest, -p.y)
  d.metres += travelled
  return false
}
