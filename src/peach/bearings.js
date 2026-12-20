// All coordinates in this book are metres from the centre of Peach
// Oaks Common, except for the geodetic ordinates of the two axles.
export const common = { x: -10623.35089459151, z: -12598, w: 72, d: 48 }
export const wheel = {
  x: -14,
  z: -24,
  y: 146.937,
  radius: 32.77,
  cars: 36,
  rim: 1.997,
  period: 180,
  shoe: 2.944,
  entry: 8.152,
  width: 27.46,
  height: 36.51,
}
export const platform = wheel.y - wheel.radius - wheel.shoe - 0.036
export const roundabout = { x: 21.345, z: 3.49, y: 111.247, period: 22, span: 7.628 }
export const tent = {
  x: -44.679,
  z: 23.854,
  y: 110.411,
  radius: 12.655,
  entry: 15.989,
  wall: 5.768,
  peak: 16.856,
}
export const gate = { x: -14, z: 34 }
export const tau = 2 * Math.PI
const { cos, sin, abs, round } = Math
export const arm = tau / wheel.cars
export const pinks = [0xa1242b, 0x19716e, 0xc87a1f, 0x153d61, 0x328878, 0x712252]
export function grounds(x, z, r = 0) {
  if (abs(z - common.z) > common.d + 2.6 + r) return false
  return abs(x - common.x) < common.w + 2.6 + r
}
export function headroom(x, z) {
  const u = abs(x - common.x - wheel.x),
    v = abs(z - common.z - wheel.z)
  return u < 39 && v < 12
}
// An enclosed drive box carries cars at constant speed. Use *one*
// angle for the ring, the hanger pins and the player's view. The small
// angle equation for the cabin is g sin(beta)=a cos(beta). Centripetal
// acceleration has a horizontal component -omega² r sin(theta). Two
// much smaller modes come from a carriage spring and the riders' weight.
export function turn(t, offset = 0) {
  return tau * ((t / wheel.period) % 1) + offset
}
export function cabinAt(t, k, into = {}, axle = turn(t)) {
  const a = axle + k * arm
  const s = sin(a),
    c = cos(a)
  const omega = tau / wheel.period
  const accel = omega * omega * wheel.radius
  const spring = 0.0071 * sin(1.934 * t + 0.527 * k) + 0.0039 * sin(0.713 * t + 1.982 * k + 0.21)
  const roll = (accel * s) / (9.737 + accel * c) + spring + 0.0046 * cos(k * 4.757)
  into.x = wheel.x + wheel.radius * s
  into.y = wheel.y - wheel.radius * c
  into.z = wheel.z
  into.c = cos(roll)
  into.s = sin(roll)
  into.angle = a
  into.roll = roll
  return into
}
export function cabinPoint(o, x, y, z) {
  return { x: o.x + x * o.c - y * o.s, y: o.y + y * o.c + x * o.s, z: o.z + z }
}
export function byGate(t) {
  const n = wheel.cars
  return (n - (round(turn(t) / arm) % n)) % n
}
export function dressing(x, y, z, a = 0, ink = 0, index = 0) {
  return { x, y, z, a, ink, index, c: cos(a), s: sin(a) }
}
export function landmark() {
  return {
    x: common.x + gate.x,
    z: common.z + 46.82,
    yaw: 0,
    pitch: 0.347,
    name: 'Peach Oaks Fair',
    kind: 'Midway',
    fair: true,
    hour: 20.87,
  }
}
