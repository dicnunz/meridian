// Kestrel Heights. The origin is the crossing of survey lines -24 and 6.
export const summit = { x: -35388.5957152216, z: 9375 }
export const observatory = { x: summit.x + 66, z: summit.z - 56, y: 603.788, angle: -1.003 }
const c = Math.cos(observatory.angle),
  s = Math.sin(observatory.angle)
export const dishes = Array.from({ length: 4 }, (_, i) => ({
  x: summit.x + 111 + i * 83,
  z: summit.z - 85 - i * 123,
}))
export const focus = 24
export function room(x, z) {
  const a = x - observatory.x,
    b = z - observatory.z
  return { u: a * c - b * s, v: a * s + b * c }
}
export function local(u, v) {
  return { x: observatory.x + u * c + v * s, z: observatory.z - u * s + v * c }
}
export const labDoor = { name: 'Signal room', ...local(0, 11.31), yaw: -observatory.angle, pitch: 0.093 }
export const consolePin = { name: 'Receiver', ...local(0, -0.33), yaw: -observatory.angle, pitch: -0.191 }
export function inLab(p, range = 0) {
  if (
    Math.abs(p.x - observatory.x) > 15 + range ||
    Math.abs(p.z - observatory.z) > 15 + range ||
    Math.abs(p.y - observatory.y - 2.8) > 3.1 + range
  )
    return false
  const { u, v } = room(p.x, p.z)
  return Math.abs(u) < 10.02 + range && Math.abs(v) < 6.99 + range
}
export function tuningPosition(p) {
  if (p.mode !== 'walk' || p.deck || p.cafeSeat || !inLab(p)) return false
  const { u, v } = room(p.x, p.z)
  return Math.abs(u) < 2.93 && v > -0.829 && v < 1.817
}
// The four simulations have distinct rhythmic and spectral profiles.
// The steering servos take a few seconds to settle on each new source.
export const programmes = [
  { name: 'Polar chorus', band: 'MAGNETOSPHERE', az: -0.856, tilt: 0.526, rate: 0.53, colour: '#73e3cd' },
  { name: 'Vela pulses', band: 'NEUTRON STAR', az: 0.563, tilt: 0.857, rate: 11.19, colour: '#f7bf7a' },
  { name: 'Solar wind', band: 'HELIOPHYSICS', az: 1.781, tilt: 0.373, rate: 0.27, colour: '#df9766' },
  { name: 'Ice echoes', band: 'RING TRANSIT', az: -1.94, tilt: 0.754, rate: 1.9, colour: '#88cbfb' },
]
export const radio = { index: 0, time: -100, from: [programmes[0].az, programmes[0].tilt], active: false }
function turn(t) {
  const u = Math.min(1, Math.max(0, (t - radio.time) / 4.7))
  const blend = u * u * (3 - 2 * u)
  const target = programmes[radio.index]
  const delta = target.az - radio.from[0]
  return [
    radio.from[0] + blend * Math.atan2(Math.sin(delta), Math.cos(delta)),
    radio.from[1] + blend * (target.tilt - radio.from[1]),
  ]
}
export function narrowBand(p) {
  if (!tuningPosition(p)) return null
  radio.from = turn(p.now)
  if (radio.active) radio.index = (radio.index + 1) % programmes.length
  radio.time = p.now
  radio.active = true
  return programmes[radio.index]
}
export function orientation(t, i) {
  const [base, angle] = turn(t)
  const yaw = base + 0.173 * Math.sin(t * 0.086 + 0.51 * i) + i * 0.031
  const tilt = angle + 0.17 * Math.cos(t * 0.104 + 0.285 * i)
  return [yaw, -tilt]
}
export function labClearance(x, z, pad) {
  const u = x - summit.x,
    v = z - summit.z
  if (u < 0 || u > 416 || v > 0 || v < -503) return false
  if (Math.hypot(u - 66, v + 56) < 25 + pad) return true
  if (Math.abs(u - 39) < 25 + pad && Math.abs(v + 45) < 7 + pad) return true
  for (const p of dishes) if (Math.abs(x - p.x) < 25 + pad && Math.abs(z - p.z) < 25 + pad) return true
  return Math.abs(0.829 * (u - 87) + 0.559 * (v + 91)) < 5 + pad && v < -80
}

// Survey the perimeter before leveling the four foundations. Both the
// motorised bowl and the access stairs use these station heights.
export function levelStands(ground) {
  for (const site of dishes) {
    const { x, z } = site
    let level = ground(x, z)
    for (let i = 0; i < 32; i++) {
      const t = (i * Math.PI) / 16
      level = Math.max(level, ground(x + 17.3 * Math.sin(t), z + 17.3 * Math.cos(t)) - 1.73)
    }
    const first = 16.138,
      last = 21.71,
      drop = 2.453 + level - ground(x, z + last)
    const count = Math.max(9, Math.ceil(drop / 0.214))
    Object.assign(site, {
      level,
      first,
      last,
      count,
      drop,
      tread: (last - first) / count,
      rise: drop / count,
    })
  }
}
export function standFloor(x, z, terrain) {
  for (const site of dishes) {
    const a = x - site.x,
      b = z - site.z
    if (Math.abs(a) > 16.12 || Math.abs(b) > 22) continue
    if (a * a + b * b <= 16.107 ** 2) return site.level + 2.453
    if (Math.abs(a) < 1.75 && b > 15.8 && b < site.last) {
      const step = Math.max(0, Math.floor((b - site.first) / site.tread))
      return Math.max(terrain, site.level + 2.453 - site.rise * (step + 0.5))
    }
  }
  return terrain
}
