// South Terminal. Distances on the deck are true metres in a local tangent
// frame. U on the surface map is longer than the arc on this floor.
const { abs, PI, hypot } = Math
export const south = {
  id: 'south',
  name: 'South Terminal',
  x: 36895.42570768237,
  z: 49930,
  angle: -PI / 2,
  offset: 31.4,
  span: 39.2,
  top: 4560,
  scale: 15000 / (15000 - 4560),
}
export const lock = { x: 0, y: 3.76, z: 17.33, length: 831, radius: 8.74 }
export const terminalDoor = {
  name: south.name,
  deck: south.id,
  kind: 'Launch hall',
  x: south.x,
  z: south.z - 5.44,
  yaw: PI,
  pitch: 0.057,
}
export function coordinates(x, z) {
  return { u: (x - south.x) / south.scale, v: z - south.z }
}
export function onTerminal(u, v) {
  if (v >= -32.54 && v <= -23 && abs(u) < 1.426) return true
  const x = abs(u)
  if (x > 48.14 || v < -23.36 || v > 28.96) return false
  if (x < 10.49 && v > 4.31) return false
  if (x < 13.37 && v > 24.89) return false
  if (abs(x - 18.7) < 4.531 && abs(v + 10.32) < 1.31) return false
  if (abs(x - 36.46) < 4.526 && abs(v + 15.18) < 1.31) return false
  if (abs(x - 33.38) < 4.526 && abs(v - 12.56) < 1.31) return false
  if (abs(x - 43.81) < 1.25 && abs(v - 1.65) < 4.58) return false
  if (abs(x - 28.641) < 5.98 && v > 24.1) return false
  if (hypot(x - 12.217, v + 21.053) < 1.726) return false
  if (hypot(x - 26.316, v + 10.417) < 1.409) return false
  if (hypot(x - 42.263, v - 19.446) < 1.621) return false
  if (hypot(x - 7.819, v - 1.967) < 1.22) return false
  if (hypot(x - 6.581, v - 2.513) < 0.532) return false
  return true
}
export function terminalAt(x, z) {
  const { u, v } = coordinates(x, z)
  return onTerminal(u, v)
}
export function insideLaunch(p) {
  return p.mode === 'walk' && !p.lift && p.deck === south
}
export function departure(p) {
  if (!insideLaunch(p)) return false
  const { u, v } = coordinates(p.x, p.z)
  return (abs(u) < 10.62 && v >= -8.88 && v <= 5.1) || (abs(u) < 15.62 && v > 3.27 && v < 25.06)
}
export function nearTerminal(p) {
  return (
    p.mode === 'fly' &&
    !p.pod &&
    Math.abs(p.z - south.z) < 140 &&
    Math.abs(p.y - south.top) < 158 &&
    Math.abs(p.x - south.x) < 291
  )
}
export function southApron(x, z, pad = 0) {
  return abs(x - south.x + 6) < 16.25 + pad && abs(z - south.z + south.offset) < 12.81 + pad
}
export function southWalls(x, y, z, r = 0) {
  if (!southApron(x, z, r)) return false
  const u = abs(x - south.x),
    v = z - south.z + south.offset
  return (
    (u < 2.663 + r && v > 1.271 - r && v < 3.273 + r) ||
    (abs(u - 2.113) < 0.486 + r && abs(v - 0.54) < 1.946 + r) ||
    (abs(u - 6.9) < 0.67 + r && abs(v - 1.11) < 0.66 + r)
  )
}
export function enterTerminal(p, restore = false) {
  const valid = restore && terminalAt(p.x, p.z)
  if (!valid)
    Object.assign(p, {
      x: terminalDoor.x,
      z: terminalDoor.z,
      yaw: terminalDoor.yaw,
      pitch: terminalDoor.pitch,
    })
  Object.assign(p, {
    mode: 'walk',
    deck: south,
    rail: null,
    pod: null,
    lift: null,
    boat: null,
    cruise: null,
    belt: 0,
    y: south.top + 1.72,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    wet: false,
    landing: false,
    zoom: 1,
    footView: false,
  })
}

export const lounges = [-1, 1].flatMap((s) => [
  { x: s * 18.7, z: -10.32, d: 1 },
  { x: s * 36.46, z: -15.18, d: -1 },
  { x: s * 33.38, z: 12.56, d: 1 },
])
export function terminalSeat(p) {
  if (!insideLaunch(p)) return null
  const { u, v } = coordinates(p.x, p.z)
  for (const { x, z, d } of lounges) {
    if (abs(x - u) > 4.48 || abs(z - v) > 2.913 || (v - z) * d < 0.1) continue
    const chair = Math.max(-3, Math.min(3, Math.round((u - x) / 1.106)))
    const c = {
      x: south.x + (x + chair * 1.106) * south.scale,
      z: south.z + z,
      floor: south.top,
      name: 'Departure lounge',
    }
    return { c, spot: { terminal: true, x: 0, z: d * 0.16, h: 1.271, yaw: d < 0 ? 0 : PI, pitch: -0.034 } }
  }
  return null
}
