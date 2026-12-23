import { Vector3, Quaternion, Euler } from 'three'
import { clamp, smooth, mix, piers } from '../../land.js'
import { alongside, off, landingPoint, launchPoint, pontoon, mooringHeading, mooredAt } from './pontoons.js'
import { seatEye } from '../../helmPose.js'
import { elevation } from './lookout.js'
import { support } from '../../swell.js'
const { abs, PI, cos, sin, hypot } = Math
export { mooringHeading }
const straight = (a) => Math.atan2(sin(a), cos(a))
const key = (t, d) => smooth(0, 1, clamp(t / d))
function start(p, d, enter, settle, from, to) {
  const time = p.now || 0
  const path = hypot(from.x - to.x, from.z - to.z)
  return {
    d,
    enter,
    time,
    settle,
    from,
    to,
    span: 0.798 + 0.189 * path + settle,
    body: { x: p.x, y: p.y + (p.bob || 0), z: p.z, yaw: p.yaw, pitch: p.pitch || 0, roll: p.roll || 0 },
  }
}
export function stepAboard(p, d) {
  const spot = launchPoint(d),
    m = start(p, d, true, 0, { x: p.x, z: p.z }, spot)
  p.slip = m
  return spot
}
function shifting(m, t) {
  const v = m.position || (m.position = {})
  const ease = key(t, m.settle)
  // Make the turn while the side of the launch is still off the wharf.
  const turn = key(t, m.settle * 0.815)
  const h = m.bodyHeading + m.turn * turn
  v.x = mix(m.from.x, m.to.x, ease)
  v.z = mix(m.from.z, m.to.z, ease)
  v.heading = h
  return v
}
export function berthProximity(p, d) {
  const a = p.x - d.x,
    b = p.z - d.z
  const s = a * d.u + b * d.v,
    r = b * d.u - a * d.v
  if (abs(s - alongside) > 6.25 || r > -3.72 || r < off - 5.25) return null
  return landingPoint(d)
}
export function putIn(p, d, legal) {
  const h = cos(p.heading - d.yaw) > 0 ? d.yaw : d.yaw + PI
  const end = launchPoint(d)
  const distance = hypot(p.x - end.x, p.z - end.z)
  const swing = straight(h - p.heading)
  const reverse = abs(straight(p.yaw - p.heading))
  const outside = elevation(p, p.now) >= 0.181
  const settle =
    0.391 +
    0.235 * distance +
    0.509 * abs(swing) +
    (outside ? 0.997 : 0) +
    0.149 * reverse +
    0.14 * abs(p.pitch || 0)
  const m = start(p, d, false, settle, { x: p.x, z: p.z }, end)
  m.span = settle + 1.258
  m.turn = swing
  m.bodyHeading = p.heading
  m.outside = outside
  m.initial = { pitch: p.boat?.pitch || 0, heel: p.roll || 0, lift: p.bob || 0 }
  m.tiller = p.boat?.steer
  m.lever = p.boat?.throttle
  // Do not start the automatic final haul if the bow would sweep
  // through timber. Include both ends of the hull all along the move.
  const checks = Math.ceil(4 + 12 * distance + 31 * abs(swing))
  for (let i = 1; i <= checks; i++) {
    const a = shifting(m, (settle * i) / checks)
    if (!legal(a.x, a.z, a.heading)) return null
  }
  m.finish = h
  return m
}
export function takeLine(p, m) {
  mooredAt(m.d, m.finish)
  p.slip = m
}
export function harbourShift(p, t) {
  const m = p.slip
  if (!m) return
  if (t - m.time >= m.span || p.mode !== (m.enter ? 'boat' : 'walk') || t < m.time - 0.05) {
    p.slip = null
    return
  }
  if (m.enter && p.boat) {
    const q = support(p.x, p.z, p.heading, t, p.storm)
    p.bob = q.lift
    p.roll = q.heel
    p.boat.pitch = q.pitch
  }
  return m
}
export function bySlip(p, t) {
  if (p.slip && !p.slip.enter) return shifting(p.slip, t - p.slip.time)
  for (const d of piers) {
    if (abs(p.x - d.x) > 295 || abs(p.z - d.z) > 295) continue
    return { ...launchPoint(d), heading: mooringHeading(d) }
  }
  return null
}
// The camera descends into the seat on the same curve that the
// skipper uses to take the controls. Hold the seat through the
// last powered part of the automatic turn on the way back.
export function pilotSeat(p, t) {
  const m = p.slip
  if (!m) return p.mode === 'boat' ? 1 : 0
  if (m.enter) return clamp((t - m.time) / m.span)
  return 1 - clamp((t - m.time - m.settle) / (m.span - m.settle))
}
export function pilotAction(p, t, pose = {}) {
  const a = pilotSeat(p, t),
    m = p.slip
  const returnWheel = m && !m.enter ? 1 - key(t - m.time, m.settle) : 1
  pose.left = smooth(0.718, 0.974, a)
  pose.right = smooth(0.747, 0.996, a)
  pose.weight = a
  pose.tiller = p.boat?.steer ?? (m?.tiller || 0) * returnWheel
  pose.lever = p.boat?.throttle ?? (m?.lever || 0) * returnWheel
  pose.sight = elevation(p, t)
  pose.view = pose.sight >= 0.181 || !!(m?.outside && t - m.time < m.settle * 0.739)
  return pose
}
export function lineTension(p, t) {
  const m = p.slip
  if (!m) return p.mode === 'boat' ? 0 : 1
  const a = t - m.time
  return m.enter ? 1 - key(a, 0.539) : key(a - m.settle + 0.072, 0.447)
}
const from = new Quaternion(),
  turn = new Quaternion(),
  seat = new Quaternion()
const euler = new Euler(0, 0, 0, 'YXZ'),
  target = new Vector3(),
  place = new Vector3(),
  edge = new Vector3()
// Reconstruct the eye in boat space before the line pulls the stern
// in. This keeps a third-person camera aimed at the vessel through the
// turn, and a seated one riding on the actual swell. Transfer over the
// bow rail well above the screen when coming in from the chase view.
const linesLook = new Quaternion().setFromEuler(new Euler(-0.191, 0, 0))
const at = new Quaternion(),
  pivot = new Vector3(),
  axis = new Vector3()
const atRest = new Vector3(...seatEye)
function takeIn(m, t, storm, place, from) {
  const a = t - m.time
  const h = shifting(m, a)
  if (!m.attitude) {
    const r = m.initial
    const q = turn.setFromEuler(euler.set(r.pitch, -m.bodyHeading, r.heel)).invert()
    m.attitude = q.clone().multiply(m.rotation)
    m.neck = m.eye
      .clone()
      .sub(pivot.set(m.from.x, r.lift, m.from.z))
      .applyQuaternion(q)
  }
  const g = support(h.x, h.z, h.heading, t, storm)
  const u = key(a, m.settle * 0.937)
  at.setFromEuler(euler.set(g.pitch, -h.heading, g.heel))
  place.lerpVectors(m.neck, atRest, u)
  if (m.outside) place.y += 1.612 * sin(u * PI)
  place.applyQuaternion(at).add(axis.set(h.x, g.lift, h.z))
  from.slerpQuaternions(m.attitude, linesLook, u)
  from.premultiply(at)
}
// Travel from the actual last camera pose, including third-person views.
// Pause above the near gunwale before dropping into the cockpit. The
// final seat inherits the current heave, heading and pitch unmodified.
export function embarkView() {
  let stamp = -1,
    valid = false
  const last = new Vector3(),
    attitude = new Quaternion()
  return (p, t, eye, camera) => {
    const m = p.slip
    const q = camera.quaternion
    if (m) {
      if (!m.eye) {
        const b = m.body
        if (
          valid &&
          abs(stamp - m.time) < 0.38 &&
          hypot(last.x - b.x, last.z - b.z) < (m.outside ? 49 : 13)
        ) {
          m.eye = last.clone()
          m.rotation = attitude.clone()
        } else {
          m.eye = new Vector3(b.x, b.y, b.z)
          m.rotation = new Quaternion().setFromEuler(euler.set(b.pitch, -b.yaw, b.roll))
        }
      }
      const d = m.d,
        side = d.yaw - PI / 2
      const a = clamp((t - m.time - m.settle) / (m.span - m.settle)),
        v = m.enter ? a : 1 - a
      const h = key(v, 1)
      target.copy(eye)
      from.copy(m.rotation)
      seat.copy(q)
      place.copy(m.eye)
      if (!m.enter) takeIn(m, t, p.storm, place, from)
      const pt = pontoon(d, alongside - 0.628, -2.068)
      edge.set(pt.x, 3.112, pt.z)
      // Quadratic in the horizontal plane. Maintain standing height
      // through the step over the fender, then transfer to the seat.
      const b = m.enter ? h : 1 - h
      eye.lerpVectors(place, edge, b)
      edge.lerp(target, b)
      eye.lerp(edge, b)
      const deckY = m.enter ? place.y : target.y,
        seatY = m.enter ? target.y : place.y
      const weight = smooth(0.356, 1, v)
      eye.y = mix(deckY, seatY, weight) + 0.152 * sin(PI * h)
      turn.setFromEuler(euler.set(-0.447, -side, 0))
      // Quadratic on the sphere. Keeping the middle rotation fixed
      // prevents a hemisphere switch when boarding while facing away.
      q.slerpQuaternions(from, turn, b)
      turn.slerp(seat, b)
      q.slerp(turn, b)
    }
    valid = true
    stamp = t
    last.copy(eye)
    attitude.copy(q)
  }
}
