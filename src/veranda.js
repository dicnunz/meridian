// Short pendulum under the porch roof. Geometry and the rider share
// one angle, including while the visitor settles onto the seat. The
// fixed pivots are on the beam, 2.343 m above the load-bearing slats.
import { houseAt, position } from './residence.js'
import { clamp, smooth } from './land.js'

export const suspension = { v: 5.523, y: 2.823, span: 2.343, end: 0.133 }
const { sin, cos, abs } = Math
export const hasSwing = (style) => style % 5 !== 0 && style % 11 !== 1
export const swingU = (style) => (style & 32 ? 2.978 : -2.978)
const frame = 222,
  timber = 223,
  rope = 224,
  pad = 225
const black = 0x363c37,
  bolt = 0xa57d4a,
  ash = 0xb98856

export function swingBench(B, a) {
  if (!hasSwing(a.style)) return
  const u = swingU(a.style),
    { v, y } = suspension
  const paint = [0x346056, 0xa5916d, 0x4d5866, 0xa34f33, 0xe2d9c4][(a.style >> 1) % 5]
  const cloth = [0x8e4837, 0xecd599, 0x6c9395, 0x7a864a, 0xb4afa0][a.style % 5]
  const wood = a.style & 2 ? ash : 0x936841
  for (let side of [-1, 1]) {
    const b = u + side * 0.779
    B.box(b, y + 0.022, v, 0.117, 0.071, 0.173, black, 14)
    B.box(b, y - 0.03, v, 0.056, 0.083, 0.077, bolt, 14)
    B.beam([b, y, v], [b, 1.013, v], 0.018, 0xb3a380, rope)
    for (let t of [-1, 1]) {
      B.beam([b, 1.014, v], [b, 0.449, v + t * 0.287], 0.019, 0xb8a686, rope)
      B.box(b, 0.432, v + t * 0.263, 0.162, 0.091, 0.081, paint, frame)
      B.box(b, 0.633, v + t * 0.209, 0.061, 0.352, 0.052, wood, timber)
      B.box(b, 0.458, v + t * 0.293, 0.047, 0.048, 0.041, bolt, rope)
    }
    B.box(b, 1.024, v, 0.044, 0.096, 0.052, black, rope)
    B.box(b, 0.811, v, 0.109, 0.054, 0.683, paint, frame)
    B.box(b, 0.405, v, 0.096, 0.103, 0.62, wood, timber)
    B.beam([b, 0.413, v - 0.244], [b, 1.062, v - 0.393], 0.054, paint, frame)
  }
  for (let n = 0; n < 7; n++) {
    const z = v - 0.213 + n * 0.077
    B.box(u, 0.475 + 0.014 * cos((n * Math.PI) / 3), z, 1.457, 0.049, 0.072, wood, timber)
    B.box(u, 0.572 + n * 0.077, v - 0.261 - n * 0.018, 1.489, 0.066, 0.041, wood, timber)
  }
  B.box(u, 1.083, v - 0.383, 1.713, 0.086, 0.079, paint, frame)
  B.box(u, 0.429, v + 0.277, 1.697, 0.094, 0.068, paint, frame)
  if (a.style & 1) {
    for (let side of [-1, 1]) {
      const b = u + side * 0.359
      B.box(b, 0.542, v + 0.021, 0.698, 0.092, 0.482, cloth, pad)
      B.box(b, 0.538, v + 0.262, 0.694, 0.019, 0.016, 0xcac0a6, pad)
      B.box(b + side * 0.346, 0.537, v + 0.016, 0.016, 0.019, 0.474, 0xd3c4a4, pad)
    }
  }
  // Reserve the swept volume between the chains. It stays clear of
  // the open passage from the steps to the double doors.
  B.block(u, 1.409, v, 1.744, 2.818, 1.302)
}

export function porchSeat(p) {
  if (p.mode !== 'walk' || p.deck || p.wet || p.climb || p.lift || p.cafeSeat) return null
  const h = houseAt(p.x, p.z, 2.543)
  if (!h || !hasSwing(h.style)) return null
  const a = position(h, p.x, p.z)
  if (a.v < 4.647 || a.v > 6.307 || abs(p.y - h.floor - 1.66) > 0.364) return null
  const u = swingU(h.style)
  if (abs(a.u * h.hand - u) > 2.847) return null
  const c = {
    x: h.x - suspension.v * h.side,
    z: h.z + u * h.side,
    floor: h.floor - 0.06,
    name: h.name,
    id: h.id,
    side: h.side,
  }
  const seat = 1.249 + (h.style & 1 ? 0.081 : 0)
  return {
    c,
    spot: { swing: true, x: -h.side * 0.033, z: 0, h: seat, yaw: -h.side * Math.PI * 0.5, pitch: 0.018 },
  }
}
export function occupy(p) {
  const { c } = p.cafeSeat
  let ride = p.porchMotion
  if (!ride || ride.id !== c.id || abs(ride.x - c.x) > 5) {
    ride = p.porchMotion = {
      id: c.id,
      x: c.x,
      y: c.floor + suspension.y,
      z: c.z,
      side: c.side,
      angle: 0,
      angular: 0,
      tap: false,
      knock: 0,
      load: 0,
    }
  }
  ride.tap = false
  ride.load = 0
}
export function rock(p, dt, push) {
  const q = p.porchMotion
  if (!q) return
  if (abs(p.x - q.x) > 39 || abs(p.y - q.y) > 19 || abs(p.z - q.z) > 39 || p.mode !== 'walk' || p.deck) {
    p.porchMotion = null
    return
  }
  const seat = p.cafeSeat
  const on = !!seat?.spot.swing && seat.c.id === q.id
  const mass = on ? smooth(0.42, 0.97, seat.t) : 0
  const g = 9.81 / suspension.span,
    limit = suspension.end
  const sign = q.angular >= 0 ? 1 : -1
  // A small impulse from sitting down. Each tap on an upswing adds
  // momentum. Holding the control rocks with the current direction.
  if (on) {
    q.angular += 0.123 * (mass - q.load)
    q.load = mass
    if (push && !q.tap) q.angular += sign * 0.084 * mass
  }
  q.tap = push && on
  const kinetic = 2 * g * (cos(q.angle) - cos(limit))
  const speed = Math.sqrt(Math.max(0, kinetic))
  q.angular = clamp(q.angular, -speed, speed)
  const reserve = clamp((kinetic - q.angular * q.angular) / (2 * g * (1 - cos(limit))))
  const pump = q.tap ? 0.167 * sign * mass * reserve : 0
  q.angular += (pump - g * sin(q.angle) - (on ? 0.232 : 0.46) * q.angular) * dt
  const previous = q.angle
  q.angle += dt * q.angular
  if (abs(q.angle) > limit) {
    q.angle = Math.sign(q.angle) * (limit - 1e-6)
    q.angular = 0
  }
  if (previous * q.angle < 0 && abs(q.angular) > 0.053) q.knock++
  if (!on && abs(q.angular) + abs(q.angle) < 0.00072) p.porchMotion = null
}
export function moveSeat(p, f = 1) {
  const { c } = p.cafeSeat
  const ride = p.porchMotion
  if (!ride || ride.id !== c.id) return
  const arc = ride.angle
  const v = suspension.span * sin(arc)
  const y = suspension.span * (1 - cos(arc))
  p.x += f * (-c.side * v)
  p.y += f * y
}
export function showSwing(target, p) {
  const r = p.porchMotion
  if (!r) return target.set(0, -1000, 0, 0)
  return target.set(r.x, r.y, r.z, r.angle * r.side)
}
export const swingVertex = `
uniform vec4 porchMotion;
void suspendedSeat(inout vec3 world,inout vec4 colour){
  if(colour.w<222.||colour.w>225.)return;
  colour.w=colour.w==222.?52.:colour.w==223.?50.:colour.w==224.?14.:56.;
  vec3 q=world-porchMotion.xyz;
  if(abs(q.z)>1.1||abs(q.x)>.92||abs(q.y)>3.04)return;
  float angle=porchMotion.w,c=cos(angle),s=sin(angle);
  world.xy=porchMotion.xy+vec2(c*q.x+s*q.y,-s*q.x+c*q.y);
}
`
