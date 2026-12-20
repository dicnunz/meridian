import { Vector3, Quaternion } from 'three'
import { clamp, mix, smooth } from '../land.js'
import { lawn, ballAt } from './toss.js'
const { abs, cos, sin, min, max, atan2, atan, hypot, PI } = Math
const cam = new Vector3(),
  inv = new Quaternion()
export function project(eye, c, p) {
  const v = cam.set(p.x - eye.x, p.y - eye.y, p.z - eye.z).applyQuaternion(inv.copy(c.quaternion).invert())
  if (v.z > -0.04) return
  v.applyMatrix4(c.projectionMatrix)
  return [(1 + v.x) * innerWidth * 0.5, (1 - v.y) * innerHeight * 0.5]
}
export function aimDots(line, m, eye, c) {
  line.hidden = m.phase !== 'aim'
  if (line.hidden) return
  const r = m.preview()
  const pts = []
  const dot = (p) => project(eye, c, p)
  const segment = r.segments[0].span
  for (let i = 1; i <= 41; i++) {
    const t = i < 27 ? (segment * i) / 27 : segment + ((r.end - segment) * (i - 27)) / 14
    pts.push(dot(ballAt(m.s, r, t)))
  }
  const fit = Math.min(2, devicePixelRatio)
  const w = Math.floor(fit * innerWidth),
    h = Math.floor(fit * innerHeight)
  if (line.width !== w || line.height !== h) {
    line.width = w
    line.height = h
  }
  const ctx = line.getContext('2d')
  ctx.setTransform(fit, 0, 0, fit, 0, 0)
  ctx.clearRect(0, 0, innerWidth, innerHeight)
  ctx.shadowColor = '#0e271fba'
  ctx.shadowBlur = 5
  ctx.fillStyle = '#fffccff3'
  for (let [i, p] of pts.entries()) {
    if (!p) continue
    ctx.beginPath()
    ctx.arc(p[0], p[1], max(1.6, 3.461 - i * 0.064), 0, PI * 2)
    ctx.fill()
  }
  const point = r.stop
  const mark = dot({ ...point, y: m.s.field(point.x, point.z) + 0.015 })
  if (mark) {
    const [x, y] = mark
    ctx.beginPath()
    ctx.ellipse(x, y, 17, 7.8, 0, 0, PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = '#e7ff86'
    ctx.stroke()
    ctx.fillStyle = '#d2ee7483'
    ctx.fill()
  }
}
// Stay eye-to-eye on greeting. The tracking shot runs parallel
// to the throw, then drifts back to the original handoff point.
export function view(m, eye, c, reduced = false) {
  const { s, d, up, close = 0, shot: q, reach } = m
  const narrow = 1 - smooth(0.634, 1.616, c.aspect)
  const high = narrow * (1 - smooth(0.54, 1.23, c.aspect))
  const tiny = innerHeight < 489
  const still = m.still || reduced
  const chase = still ? 0 : m.chase || 0
  const angle = m.phase === 'home' ? 0 : (q?.angle ?? m.aim)
  const sweep = angle * up
  const gate = lawn(s, 0, s.gate)
  const y = s.field(gate.x, gate.z)
  let height = 0.893 + 0.17 * narrow - 0.041 * high
  let dx = 0.077 * d.size - 0.041 - 0.047 * close
  let back = 0.033 + 0.118 * narrow - 0.089 * close
  const base = lawn(s, dx, s.gate + back)
  const forward = s.a - sweep
  const u = -sin(forward),
    v = -cos(forward)
  let x = base.x - up * 0.616 * u,
    z = base.z - up * 0.616 * v,
    h = y + d.size * height
  let focus = 0.557
  if (m.phase === 'paw') focus -= 0.048 * reach
  if (m.phase === 'pet') focus += 0.112 * reach
  if (m.phase === 'treat') focus += 0.045 * reach
  let eyeLine = mix(0.653, 0.443, close)
  let tx = d.x + s.s * eyeLine * 0.472,
    tz = d.z + s.c * eyeLine * 0.472,
    th = d.y + focus * d.size
  h += up * 1.061 + close * 0.018
  if (q || m.phase === 'aim') {
    const forced = m.phase === 'aim' || m.phase === 'wind'
    const launch = forced ? 1 : m.phase === 'run' ? 1 - smooth(0.07, 0.794, m.age) : 0
    const arc = launch * up
    tx = mix(tx, gate.x + u * 5.034, arc)
    tz = mix(tz, gate.z + v * 5.034, arc)
    th = mix(th, y + 1.25, arc)
    if (!forced && q) {
      const b = m.ball
      const reach = clamp((m.flight + 0.03) * 2.63) * m.free
      const hold = reach * (1 - m.stick)
      const diff = hold * hypot(b.x - d.x, b.z - d.z)
      const num = hold * (0.142 + 0.234 * smooth(0.72, 2.541, diff))
      tx += ((b.x || d.x) - d.x) * num
      tz += ((b.z || d.z) - d.z) * num
      if (b.y) th += clamp(b.y - d.y - 0.531, -0.13, 2.921) * hold * 0.283
      // The same side of the action line is used on both legs.
      const sign = q.angle < 0 ? -1 : 1
      const r = 2.407 + 1.03 * narrow + diff * 0.204
      const side = r * sign
      const front = 1.69 + 1.19 * narrow
      const cx = d.x - q.dx * front - q.dz * side
      const cz = d.z - q.dz * front + q.dx * side
      x = mix(x, cx, chase)
      z = mix(z, cz, chase)
      h = mix(h, d.y + 1.039 + 0.223 * narrow + hold * 0.466, chase)
    }
  }
  const dist = hypot(tx - x, tz - z)
  const aspect = atan2(tx - x, z - tz)
  const crop = 57.528 + 7.317 * high + 3.57 * Number(tiny)
  const aim = still ? 59.47 : 52.72
  const fov = mix(crop + close * 5.17, aim + 11.47 * narrow, up) + chase * 4.37
  const pad = (tiny ? 0.087 : 0.058) * (1 - 0.73 * up)
  m.listener = aspect
  eye.set(x, h, z)
  c.rotation.set(atan2(th - h, dist) - pad, -aspect, 0, 'YXZ')
  c.fov = fov
  c.updateProjectionMatrix()
}
