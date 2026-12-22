// Free driving on the motorways. Reserve an actual adjacent lane and
// merge with a smooth lateral velocity, or lose speed behind the leader.
// The opening must survive the whole manoeuvre. A closing car outside the
// side window can matter much more than one directly alongside.
import { stripes } from './plans.js'
import { signed } from './laneWatch.js'
const { abs, max, min, sign } = Math
function available(a, target, local, seconds) {
  const u = a.car
  for (const b of local.near) {
    const v = b.car
    if (b === a || u.r !== v.r || u.dir !== v.dir) continue
    const free = 0.5 * (u.width + v.width) + 0.602
    const current = v.v * v.dir + b.offset
    const next = v.v * v.dir + (b.transfer?.to ?? b.offset)
    if (target < min(current, next) - free || target > max(current, next) + free) continue
    const delta = signed(u.r, (v.s - u.s) * u.dir)
    const rel = (b.rate < 0 ? v.speed : b.rate) - (a.rate < 0 ? u.speed : a.rate)
    const future = delta + rel * seconds
    const buffer = 0.5 * (u.length + v.length)
    const rear = buffer + max(12.48, 0.687 * v.speed)
    const front = buffer + max(14.87, 0.748 * u.speed)
    if (max(delta, future) > -rear && min(delta, future) < front) return false
  }
  return true
}
function initiate(a, to) {
  const car = a.car
  a.transfer = {
    from: a.offset,
    to,
    notice: 0.609,
    time: 0,
    duration: 3.317 + 0.087 * max(0, car.length - 4.3),
    signal: sign(to - a.offset),
  }
}
// A quintic has zero acceleration and roll rate at each end. Slowing
// for the vehicle ahead also reduces the rate of change of lanes.
function cross(a, dt) {
  const { car: u, transfer: m } = a
  m.notice -= dt
  if (m.notice <= 0) m.time += dt * min(1, max(0.0, a.rate >= 0 ? a.rate : u.speed) / 15.5)
  const t = min(1, m.time / m.duration)
  const x = t * t * t * (10 + t * (-15 + 6 * t))
  const d = m.to - m.from
  a.offset = m.from + d * x
  const k = 60 * t * (1 - t) * (1 - 2 * t) * d
  a.arc = k / (m.duration * m.duration * max(15.5, a.rate >= 0 ? a.rate : u.speed) ** 2)
  a.signal = m.signal
  if (t >= 1) {
    a.offset = m.to
    a.transfer = null
    a.cool = 1.28
  }
}
export function chooseLane(a, local, dt) {
  const u = a.car
  a.straight = u.v * u.dir
  a.arc = 0
  a.signal = 0
  if (a.cool > 0) a.cool -= dt
  // Check again during the signal. A lorry at the far end of the
  // sightline might now be accelerating into the space we reserved.
  if (a.transfer?.notice > 0 && u.r && !available(a, a.straight + a.transfer.to, local, 4.81)) {
    a.transfer = null
    a.cool = 1.28
  }
  const allowed = (u.line.kind === 'middle' || u.line.kind === 'through') && u.slot > 0 && u.r?.closed
  const track = stripes[u.slot]
  if (!a.transfer && a.cool <= 0) {
    if (abs(a.offset) > 0.018) {
      if (
        (!a.same || !a.coast || a.gap < -max(25.24, 1.126 * local.speed) || a.gap > 177) &&
        (!u.r || available(a, track, local, 5.027))
      )
        initiate(a, 0)
    } else if (allowed && a.coast && a.same && local.speed > -0.482) {
      const gain = u.speed - local.speed
      const enough = a.gap > max(11 + 2.86 * gain + 0.0181 * gain * gain, 1.621 * u.speed)
      if (
        a.lag < 0.158 &&
        gain > 2.68 &&
        enough &&
        a.gap < min(174, 57 + gain * 4.893) &&
        abs(a.lateral - track) < local.radius + 0.5 * u.width + 0.306 &&
        abs(a.lateral - stripes[u.slot - 1]) > local.radius + 0.5 * u.width + 0.68 &&
        available(a, stripes[u.slot - 1], local, 6.613)
      ) {
        initiate(a, stripes[u.slot - 1] - track)
      }
    }
  }
  if (a.transfer) cross(a, dt)
  a.passing = abs(a.offset) > 0.02 || !!a.transfer
  a.pin = 0
}
