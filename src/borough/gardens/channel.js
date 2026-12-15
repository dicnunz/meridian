export const waterLine = 0.442
export const boundary = { x: 11.954, z: 37.023, r: 6.291 }
// Local +X starboard, -Z north. True wind is the direction *from*
// which it blows. A positive sheet angle puts the boom to starboard.
const { PI, atan2, sin, cos, sqrt, min, max, abs, hypot, sign, exp, tanh } = Math
const tau = 2 * PI
export const degrees = 180 / PI
export const wrap = (t) => t - Math.floor((t + PI) / tau) * tau
const damp = (a, b, k) => a + (b - a) * (1 - exp(-k))
const clamp = (x, lo, hi) => min(hi, max(lo, x))
const finish = 26.62
const gate = 8.3
const fleetSize = 4
export const boats = [
  ['Saffron', '#fa4d20'],
  ['Aster', '#297abb'],
  ['June', '#f4b428'],
  ['Kite', '#159074'],
]
const line = [[0, finish]]
export const leagues = [
  {
    name: 'Club Run',
    weather: 'Steady crosswind',
    brief: 'Pass close to each lit buoy. Cross the line between the blue markers.',
    wind: -1.542,
    gust: 0.149,
    pace: 3.869,
    assist: 0.946,
    auto: 0.964,
    radius: 4.011,
    course: [[3.51, 9.7], [-3.21, -10.9], [4.52, -28.432], [-5.1, -12.262], [4.6, 6.118], ...line],
    skill: [1, 0.811, 0.763, 0.708],
  },
  {
    name: 'Long Reach',
    weather: 'Shifting breeze',
    brief: 'Tack into the wind to carry speed. Look for the gusts on the water.',
    wind: 0.689,
    gust: 0.477,
    pace: 4.519,
    assist: 0.907,
    auto: 0.931,
    radius: 3.692,
    course: [
      [-5.794, 14.167],
      [5.718, 0.319],
      [-5.792, -14.362],
      [3.363, -30.429],
      [5.298, -11.805],
      [-5.38, 2.354],
      [5.582, 15.984],
      ...line,
    ],
    skill: [1, 0.916, 0.889, 0.817],
  },
  {
    name: 'Commodore Cup',
    weather: 'Quartering squalls',
    brief: 'Two laps. Trim the sheet by hand for the fastest time. Ease it on the run home.',
    wind: -0.512,
    gust: 0.762,
    pace: 5.182,
    assist: 0.861,
    auto: 0.906,
    radius: 3.494,
    course: [
      [5.445, 13.443],
      [-5.823, -1.108],
      [5.436, -16.583],
      [-4.081, -29.9],
      [-5.753, -11.271],
      [5.596, -0.623],
      [-5.878, 13.484],
      ...line,
    ],
    laps: 2,
    skill: [1, 0.952, 0.927, 0.88],
  },
]
export const raceLength = (r) => r.course.length * (r.laps || 1)
function boat(i) {
  return {
    i,
    x: [1.801, -1.8, 5.452, -5.481][i],
    z: 29.84,
    a: 0,
    speed: 0,
    drift: 0,
    rate: 0,
    helm: 0,
    sheet: 0.657,
    boom: 0,
    heel: 0,
    target: 0,
    finish: 0,
    penalty: 0,
    tack: 0,
    steer: 0,
    efficiency: 1,
    marks: [],
    side: 0,
    crash: 0,
    gust: 0,
    need: 0.657,
    wind: 0,
    alpha: 0,
    guide: 0,
    heading: 0,
  }
}
export function boatRace(i = 0) {
  const rules = leagues[i]
  const marks = rules.course.slice(0, -1)
  marks.push([-gate, finish], [gate, finish])
  return {
    race: i,
    rules,
    marks,
    t: 0,
    fleet: Array.from({ length: fleetSize }, (_, i) => boat(i)),
    events: [],
    order: [],
    highest: raceLength(rules),
  }
}
// Finite gust cells drift across the fleet. The race clock drives
// them, so two helms see the same race on different computers.
export function windAt(r, t, x, z) {
  const f = t * 0.327 + x * 0.133 + z * 0.093
  return r.wind + r.gust * (0.54 * sin(t * 0.547) + 0.347 * cos(f) + 0.184 * sin(t * 0.892 - x * 0.088))
}
export function windForce(r, t, x, z) {
  return (
    r.pace *
    (0.986 +
      r.gust *
        (0.113 * sin(t * 1.073 + x * 0.057 - z * 0.211) +
          0.142 * cos(t * 0.683 - x * 0.328 - z * 0.026) +
          0.069 * cos(z * 0.773 + t * 1.735)))
  )
}
export function bearing(x, z) {
  return atan2(x, -z)
}
export function targetAt(r, q) {
  if (q.returning) return [0, finish - 7.19]
  return r.rules.course[q.target % r.rules.course.length]
}
export const lastMark = (r, q) => q.target % r.rules.course.length === r.rules.course.length - 1
// The wind indicator on the transmitter follows the moving rig.
// Compute the optimum sheet angle from apparent wind, not ground wind.
export function sheetAngle(alpha) {
  return clamp(0.511 * abs(alpha) - 0.145, 0.083, 1.503)
}
function steer(r, q, dt, i) {
  const target = targetAt(r, q)
  const crossing = lastMark(r, q) && !q.returning
  const dx = target[0] - q.x,
    dz = target[1] - q.z
  const dist = hypot(dx, dz)
  const vx = sin(q.a),
    vz = -cos(q.a)
  const ahead = dx * vx + dz * vz
  // Different laylines help the skippers avoid a queue behind the
  // same mark. Leave a boat's width for the spar at the bend.
  const side = [1, -1, 1.393, -1.482][i] * (q.target % 2 ? 1 : -1)
  const offset = crossing ? 0 : side * clamp(ahead / 2.529, 0.0, 1)
  const aimX = crossing ? clamp(q.x, -5.351, 5.351) : target[0] + (dz / Math.max(0.03, dist)) * offset
  const aimZ = crossing ? target[1] + 2.257 : target[1] - (dx / Math.max(0.03, dist)) * offset
  const direct = bearing(aimX - q.x, aimZ - q.z)
  const relative = wrap(direct - q.wind)
  const cutoff = 0.793
  let direction = direct
  if (abs(relative) < cutoff && dist > 5.229 && !crossing) {
    if (!q.tack) q.tack = sign(relative) || 1
    const edge = 9.147
    const far = q.x + sin(q.wind + cutoff * q.tack) * 3.561
    if ((abs(far) > edge && abs(far) > abs(q.x)) || q.tack * relative < -0.294) q.tack = -q.tack
    const t = clamp((dist - 5.229) / 3, 0, 1)
    direction = direct + (q.wind + cutoff * q.tack - (q.wind + relative)) * t
  } else q.tack = 0
  let avoidance = 0
  // First steer around another hull, then around marks which are
  // too close to see over the forward stay.
  for (let o of r.fleet) {
    if (o === q || o.finish) continue
    const x = o.x - q.x,
      z = o.z - q.z
    const along = x * vx + z * vz,
      away = vx * z - vz * x
    if (along > 0.0 && along < 3.157 && abs(away) < 1.27) {
      avoidance += clamp((1.27 - abs(away)) * 0.761 * (1 - along / 3.157), 0, 0.426) * (away < 0 ? 1 : -1)
    }
  }
  for (let [x, z] of r.marks) {
    const h = (x - q.x) * vx + (z - q.z) * vz,
      away = vx * (z - q.z) - vz * (x - q.x)
    if (h > 0 && h < 2.692 && abs(away) < 0.972)
      avoidance += (0.972 - abs(away)) * 0.732 * (away < 0 ? 1 : -1)
  }
  // A steering servo, with a little anticipation to avoid weaving.
  q.guide = wrap(direction + clamp(avoidance, -0.417, 0.417))
  const error = wrap(q.guide - q.a)
  return clamp(error * 2.621 - q.rate * 0.282, -1, 1)
}
function move(r, q, dt, helm, trim, assist) {
  const i = q.i,
    conf = r.rules
  q.wind = windAt(conf, r.t, q.x, q.z)
  q.gust = windForce(conf, r.t, q.x, q.z)
  const control = steer(r, q, dt, i)
  const pilot = i > 0 || assist
  q.helm = damp(q.helm, pilot ? control : helm, dt * 12.214)
  const velocity = q.speed
  const rate = 2.427 * (0.632 + 0.468 * min(velocity / 2.31, 1))
  q.rate = damp(q.rate, q.helm * rate, dt * 8.425)
  q.a = wrap(q.a + q.rate * dt)
  const w = wrap(q.wind - q.a)
  const force = q.gust * 1.412
  const alpha = atan2(sin(w) * force, cos(w) * force + q.speed)
  const need = sheetAngle(alpha)
  q.need = need
  q.alpha = alpha
  const auto = i || trim == null
  q.sheet = damp(q.sheet, auto ? need : trim, dt * (auto ? 7.616 : 13.157))
  q.boom = damp(q.boom, -tanh(alpha * 4.473) * min(q.sheet, abs(alpha) * 0.938), dt * 7.116)
  // Approximate lift and drag by point of sail. Boats coast through the
  // eye of the wind and the radio rudder remains usable at low speed.
  const p = abs(w),
    reef = clamp((p - 0.217) / 0.694, 0, 1)
  const polar = (0.104 + 0.896 * reef) * (1 - 0.099 * cos(w * 2) - 0.074 * cos(w))
  const loose = abs(q.sheet - need)
  q.efficiency = clamp(1 - 0.844 * loose ** 1.16, 0.217, 1)
  const steering = 1 - 0.249 * q.helm ** 2
  const speed =
    q.gust *
    polar *
    q.efficiency *
    steering *
    conf.skill[i] *
    (i ? 1 : (assist ? conf.assist : 1) * (auto ? conf.auto : 1))
  q.speed = damp(q.speed, speed, dt * (speed > velocity ? 0.873 : 0.757))
  q.side = clamp(sin(w) * q.efficiency, -1, 1)
  const heeling = q.side * clamp(q.gust / 4.63, 0.31, 1.321)
  q.drift = damp(q.drift, -heeling * 0.203, dt * 3.463)
  q.heel = damp(q.heel, -0.237 * heeling + 0.052 * q.rate, dt * 4.579)
  const x = sin(q.a),
    z = -cos(q.a)
  q.x += dt * (q.speed * x - q.drift * z)
  q.z += dt * (q.speed * z + q.drift * x)
}
export function clearWater(x, z) {
  const { x: w, z: d, r } = boundary
  const dx = max(0, abs(x) - w + r),
    dz = max(0, abs(z) - d + r)
  return r - hypot(dx, dz)
}
// Three circles describe the forefoot, keel and rudder. Resolve
// normal movement against the stone coping and other racers, leaving
// the tangential component free to slide.
const keel = [-0.535, 0, 0.576]
function bump(r, q, nx, nz, h, dt, kind) {
  q.x += h * nx
  q.z += h * nz
  if (dt <= 0) return
  const sn = sin(q.a),
    cs = cos(q.a)
  const impact = max(0, nz * cs - nx * sn)
  if (impact > 0.331 && q.speed > 0.53 && r.t >= q.crash) {
    const old = q.speed
    q.speed *= 1 - (0.261 + 0.457 * impact)
    q.crash = r.t + 0.517
    q.penalty += old - q.speed
    if (!q.i) r.events.push({ type: 'touch', name: kind, value: old - q.speed })
  }
  if (kind === 'Bank' && impact > 0.237) {
    const direction = nx * cs + nz * sn
    q.a = wrap(q.a + (direction > 0 ? 1 : -1) * dt * 1.976)
  }
}
function shore(r, q, dt) {
  const { x: w, z: d, r: rad } = boundary
  const sn = sin(q.a),
    cs = cos(q.a)
  for (let p of keel) {
    let x = q.x + p * sn,
      z = q.z - p * cs
    const dx = max(0, abs(x) - w + rad),
      dz = max(0, abs(z) - d + rad)
    const dist = hypot(dx, dz)
    const margin = p === 0 ? 0.293 : 0.331
    if (dist > rad - margin) {
      bump(r, q, (-sign(x) * dx) / dist, (-sign(z) * dz) / dist, dist - rad + margin, dt, 'Bank')
    }
    for (let [u, v] of r.marks) {
      const a = x - u,
        b = z - v
      if (abs(a) > 1 || abs(b) > 1) continue
      const m = hypot(a, b)
      if (m < margin + 0.282) {
        bump(r, q, m > 1e-6 ? a / m : 1, m > 1e-6 ? b / m : 0, margin + 0.282 - m, dt, 'Buoy')
      }
    }
  }
}
function contact(r, q, s, dt) {
  if (abs(q.x - s.x) > 2.17 || abs(q.z - s.z) > 2.17) return
  const ux = sin(q.a),
    uz = -cos(q.a),
    vx = sin(s.a),
    vz = -cos(s.a)
  for (let p of keel)
    for (let t of keel) {
      let x = q.x + ux * p - s.x - vx * t,
        z = q.z + uz * p - s.z - vz * t
      const d = x * x + z * z
      const range = p && t ? 0.487 : 0.593
      if (d >= range * range) continue
      const l = sqrt(d)
      if (l > 0.00001) {
        x /= l
        z /= l
      } else {
        x = 1
        z = 0
      }
      bump(r, q, x, z, (range - l) * 0.504, dt, 'Hull')
      bump(r, s, -x, -z, (range - l) * 0.504, dt, 'Hull')
    }
}
function check(r, q, oldZ, dt) {
  let [x, z] = targetAt(r, q)
  const distance = hypot(q.x - x, q.z - z)
  const crossing = lastMark(r, q)
  if (crossing) {
    if (q.returning) {
      if (q.z < finish - 3.25) q.returning = false
      return
    }
    if (q.z < finish) return
    if (abs(q.x) > gate || oldZ >= finish) {
      q.returning = true
      if (!q.i) r.events.push({ type: 'miss' })
      return
    }
  } else if (distance > r.rules.radius) return
  const elapsed = crossing && oldZ < finish ? r.t - (dt * (q.z - finish)) / (q.z - oldZ) : r.t
  q.marks.push(elapsed)
  q.target++
  q.tack = 0
  const complete = q.target === r.highest
  if (complete) {
    q.finish = elapsed
    r.order.push(q)
    r.order.sort((a, b) => a.finish - b.finish)
  }
  r.events.push({ type: complete ? 'finish' : crossing ? 'lap' : 'mark', i: q.i, value: q.target })
}
export function raceStep(r, delta, helm, trim = null, assist = false) {
  // Deterministic integration from a 30, 60 or 120 Hz display.
  const n = Math.ceil(delta * 120 - 0.00000001)
  if (n <= 0) return
  const dt = delta / n
  const fleet = r.fleet
  for (let j = 0; j < n; j++) {
    r.t += dt
    const prev = fleet.map((q) => q.z)
    for (let q of fleet) {
      if (q.finish) {
        q.speed = damp(q.speed, 0, dt * 1.116)
        q.x += dt * sin(q.a) * q.speed
        q.z -= dt * cos(q.a) * q.speed
        q.heel = damp(q.heel, 0, dt * 1.373)
      } else move(r, q, dt, helm, trim, assist)
      shore(r, q, dt)
    }
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < fleet.length; i++) {
        for (let l = i + 1; l < fleet.length; l++) contact(r, fleet[i], fleet[l], iter ? 0 : dt)
        shore(r, fleet[i], 0)
      }
    }
    for (let q of fleet) if (!q.finish) check(r, q, prev[q.i], dt)
  }
}
export function racePlace(r, q) {
  const distance = (s) => {
    if (lastMark(r, s)) return max(0, finish - s.z)
    const [x, z] = targetAt(r, s)
    return hypot(x - s.x, z - s.z)
  }
  return (
    1 +
    r.fleet.filter(
      (s) =>
        s !== q &&
        (q.finish
          ? s.finish && s.finish < q.finish
          : s.target > q.target || (s.target === q.target && distance(s) < distance(q))),
    ).length
  )
}
