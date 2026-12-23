// Short controller responses to existing physical events. No idle motor,
// sustained engine note, phone vibration or repeating timer. Sample game
// time for contacts, wall time only to cap the rate on physical hardware.
const { abs, min, max, sqrt } = Math
const level = (x) => min(1, max(0, x))
const just = (now, at, age) => now >= at && now - at < age

// The first motor loads the grip. The second has the shorter throw.
// The final value is the minimum time before another small impulse.
export function contactForce(p, turnTime) {
  const t = p.now
  const step = p.carStep
  if (step) {
    if (step.elapsed < 0.087) return [0.03, 0.144, 36, 146]
    if (step.elapsed > 0.934) return [0.3, 0.17, 75, 156]
    return
  }
  if (p.mode === 'drive' && p.dynamics) {
    const wheel = p.dynamics
    if (just(t, wheel.collisionAt, 0.139) && wheel.impact > 0.017) {
      const hit = sqrt(wheel.impact)
      return [0.19 + 0.524 * hit, 0.113 + 0.398 * hit, 59 + 80 * hit, 174, true]
    }
    if (p.markerTap && just(t, p.markerTap.at, 0.073))
      return [0.035, 0.071 + level(p.markerTap.speed / 19) * 0.143, 42, 127]
    if (wheel.shifting > 0 && wheel.shifting <= 0.59 * wheel.shiftTime && wheel.gas > 0.303)
      return [0.092 + 0.111 * wheel.gas, 0.067, 50, 129]
    // Suspension travel defines the bump. A slipping tyre adds a
    // finer response as it crosses the limit of adhesion.
    const bump = level((abs(wheel.springSpeed || 0) - 0.132) * 1.321)
    const skid = level((max(wheel.slip, wheel.wheelSlip) - 0.398) * 1.66)
    if (abs(p.v) > 2 && (bump > 0.18 || skid > 0.092))
      return [0.223 * bump + 0.08 * skid, 0.16 * bump + 0.228 * skid, 36 + 24 * bump, 113]
  } else if (p.mode === 'boat' && p.boat && !p.slip) {
    const q = p.boat
    if (q.fender && just(t, q.fender.t, 0.162)) {
      const blow = level(q.fender.speed / 10)
      return [0.151 + 0.456 * blow, 0.091 + 0.24 * blow, 67 + 56 * blow, 195, true]
    }
    if (p.v > 8 && q.spray > 0.69) return [0.085 + 0.344 * (q.spray - 0.69), 0.063, 54, 224]
  } else if (p.mode === 'walk') {
    const grip = p.valveHand
    if (grip) {
      if (just(t, grip.at, 0.094)) return [0.129, 0.124, 47, 159]
      if (just(t, grip.at + turnTime - 0.039, 0.112)) return [0.243, 0.16, 72, 189]
    }
    const foot = p.contactStep
    if (foot && foot.landing > 0.167 && just(t, foot.time, 0.12)) {
      const k = level(foot.landing)
      const hard = ['tile', 'steel', 'road'].includes(foot.groundType)
      return [0.072 + 0.279 * k, (hard ? 0.19 : 0.08) * k, 53 + 42 * k, 181]
    }
  }
}
export function gamepadFeedback(turnTime) {
  let actuator,
    last = -Infinity,
    next = -Infinity,
    game = -Infinity,
    until = -Infinity,
    disabled,
    owner
  function quiet() {
    const active = actuator
    actuator = undefined
    owner = undefined
    last = next = game = until = -Infinity
    if (active) {
      try {
        active.reset?.()?.catch?.(() => {})
      } catch {}
    }
  }
  function press(pad, p, now) {
    let hardware
    if (owner && (!pad || owner.id !== pad.id || owner.index !== pad.index)) quiet()
    try {
      hardware = pad?.vibrationActuator
      if (!hardware || disabled === hardware || typeof hardware.playEffect !== 'function' || p.now === game)
        return
    } catch {
      return
    }
    game = p.now
    if (now < last + 76) return
    const contact = contactForce(p, turnTime)
    if (!contact) return
    const [strongMagnitude, weakMagnitude, ms, interval, hard] = contact
    if (now < next && (!hard || now < until)) return
    const duration = Math.round(ms)
    last = now
    next = now + interval
    if (hard) until = next
    actuator = hardware
    owner = pad
    const reject = () => {
      if (actuator === hardware) disabled = hardware
    }
    try {
      const pending = hardware.playEffect('dual-rumble', {
        startDelay: 0,
        strongMagnitude,
        weakMagnitude,
        duration,
      })
      pending?.catch?.(reject)
    } catch {
      reject()
    }
  }
  return { quiet, press }
}
