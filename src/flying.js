import { airway as channelFlight } from './cays/lots.js'
import { common, wheel } from './peach/bearings.js'
import { grainSite } from './mill/plots.js'
import { villageOf } from './mill/plan.js'
import { waterContact } from './contactTrail.js'
import { support } from './swell.js'
import { R, X, Z, urban, shift, wrap, smooth, clamp, mix, ground } from './land.js'
import { ports, sampleAirway, advanceCourse, apparentGravity, eyeHeight } from './airroute.js'
import { rings, supportX } from './viaduct.js'
const { abs, max, min, cos, sin, sqrt, exp, hypot, atan2, tan, PI } = Math
const turn = (x) => atan2(sin(x), cos(x))
export const idlePitch = -0.074,
  followPitch = -0.169
const waterline = 0.029
export function saveFlight(p) {
  const { port, h, pitch, vertical, bank, outside, power, trim, course } = p.plane
  return {
    port,
    h,
    pitch,
    vertical,
    bank,
    outside,
    power,
    trim,
    course,
    heading: p.heading,
    v: p.v,
    hold: !!p.cruise?.trim,
    rpm: p.plane.rpm,
    shaft: p.plane.shaft,
  }
}
export function boardFloat(p, port, saved) {
  const ready = saved && Number.isFinite(saved.h)
  const q = (p.plane = {
    port: port.index,
    h: 0,
    vertical: 0,
    bank: 0,
    pitch: 0,
    power: 0,
    outside: false,
    rpm: 0,
    shaft: 0,
    trim: 0,
    course: null,
    slip: 0,
    started: 0,
    lastLook: -10,
    guard: 0,
    surface: 0,
    air: false,
    pull: 0,
    aileron: 0,
    padding: 0,
    targetBank: 0,
    previous: 0,
    spray: 0,
  })
  if (ready) {
    q.h = clamp(saved.h, 0, 962)
    q.vertical = clamp(saved.vertical || 0, -21, 41)
    q.bank = clamp(saved.bank || 0, -1.08, 1.08)
    q.pitch = clamp(saved.pitch || 0, -0.569, 0.593)
    q.trim = clamp(saved.trim || 0, 0, 946)
    q.outside = !!saved.outside
    q.power = clamp(saved.power || 0)
    q.air = q.h > 0.016
    q.rpm = clamp(saved.rpm || 0, 0, 3100)
    q.shaft = clamp(saved.shaft || 0, 0, 2 * PI)
  }
  Object.assign(p, {
    mode: 'plane',
    x: ready ? p.x : port.x,
    z: ready ? p.z : port.z,
    y: q.h + eyeHeight,
    roll: q.bank,
    v: ready ? clamp(saved.v || 0, 0, 96) : 0,
    zoom: 1,
    yaw: ready ? p.yaw : port.yaw,
    pitch: ready ? p.pitch : idlePitch,
    heading: ready ? saved.heading : port.yaw,
    vx: 0,
    vz: 0,
    vy: q.vertical,
    bob: 0,
    wet: false,
    cafeSeat: null,
    hiker: null,
    walkRig: null,
    cruise: null,
    belt: 0,
    landing: false,
    rail: null,
    tram: null,
    boat: null,
    climb: null,
    dive: null,
    pod: null,
    bike: null,
    derby: null,
    match: null,
    lift: null,
    deck: null,
    scope: null,
    spill: null,
    splash: null,
  })
  if (ready && Number.isFinite(saved.course)) {
    q.course = saved.course
    p.cruise = { circuit: true }
  } else if (ready && saved.hold) p.cruise = { trim: true }
}
export function airView(p) {
  const plane = p.plane
  plane.outside = !plane.outside
  plane.lastLook = p.now
  p.pitch = plane.outside ? followPitch : idlePitch
  p.yaw = p.heading
  p.zoom = 1
  return plane.outside
}
export function trimFlight(p) {
  const q = p.plane
  if (p.cruise) {
    p.cruise = null
    q.course = null
    q.trim = q.air ? q.h : 0
    return
  }
  const d = ports[q.port]
  if (hypot(wrap(p.x - d.x), p.z - d.z) < 2.3 && p.v < 1.3 && !q.air) {
    p.cruise = { circuit: true }
    q.course = 0
    q.protect = null
    p.heading = p.yaw = d.yaw
    p.pitch = q.outside ? followPitch : idlePitch
    return
  }
  q.trim = max(q.h, 96)
  p.cruise = { trim: true }
}
// Approximate upper envelope of terrain, canopy and high buildings. The
// floatplane has automatic clearance assistance, including over bridges.
// A taxiing aircraft can idle or pivot at the water's edge.
import { aerodrome } from './fairground.js'
const harbourX = -15 * X + shift(19 * Z) + 469,
  solsticeX = 26 * X + shift(3 * Z)
export function minimumHeight(x, z) {
  x = wrap(x)
  return max(channelFlight(x, z), openLevel(x, z))
}
function openLevel(x, z) {
  const b = Math.round(z / Z),
    delta = z - b * Z
  const offset = shift(z),
    a = Math.round((x - offset) / X)
  const dx = x - offset - a * X
  const height = ground(x, z)
  if (hypot(x - aerodrome.x, z - aerodrome.z) < 34) return height + 56
  if (abs(z - 19 * Z + 91) < 91 && abs(x - harbourX) < 81) return 318
  if (abs(z - 3 * Z - 426) < 63 && abs(x - solsticeX) < 109) return 199
  if (abs(z - common.z) < 177 && abs(x - common.x) < 197) {
    const radius = hypot(x - common.x - wheel.x, z - common.z - wheel.z)
    if (radius < 145) return height + 34 + 69 * (1 - smooth(56, 145, radius))
  }
  if (abs(delta) < 397 && abs(dx) < 457 && urban(a, b)) {
    const t = max(abs(dx) / 432, abs(delta) / 398)
    return max(17, height + 31 + 204 * (1 - smooth(0.23, 1.084, t)))
  }
  if (abs(z + 20312.5) < 52 && abs(x - 4 * X - shift(-20312.5) - 333) < 367) return 103
  if (height > -0.72) {
    if (abs(delta) < 159) {
      const village = villageOf(x, z, 126)
      const lift = village && grainSite(village)
      if (lift) {
        const blend = 1 - smooth(58, 131, hypot(x - lift.x, z - lift.z))
        return max(0, height) + 32 + blend * max(0, lift.y + lift.h + 25 - height - 32)
      }
    }
    const radio = abs(x + 35180) < 270 && abs(z - 9140) < 286
    const crest = abs(x - 40) < 45 && abs(z + 25243) < 48
    return max(0, height) + (radio ? 83 : crest ? 49 : 32)
  }
  if (abs(delta) < 16.8 || abs(dx) < 16.8) return 19
  return 0
}
export function safeCorridor(x, z, heading, v, h) {
  const vx = (sin(heading) * R) / (R - h),
    vz = -cos(heading)
  const cover = max(96, 10.79 * v)
  let target = 0,
    immediate = 0,
    nearest = Infinity
  for (let n = 0; n <= 34; n++) {
    const d = cover * (n / 34) ** 1.189
    const a = x + vx * d,
      b = z + vz * d
    const summit = minimumHeight(a, b)
    if (summit <= 0) continue
    if (d < nearest) nearest = d
    target = max(target, summit - 0.117 * max(0, d - 1.331 * v))
    if (d <= 13) immediate = max(immediate, summit - 14.6)
  }
  return { target, immediate, nearest }
}
function attitude(p, q, angle, dt) {
  const change = turn(angle - p.heading)
  p.yaw += change
  p.heading += change
  if (!q.outside) {
    p.yaw = p.heading + clamp(turn(p.yaw - p.heading), -1.653, 1.653)
    p.pitch = clamp(p.pitch, -1.039, 0.881)
    return
  }
  p.pitch = clamp(p.pitch, -1.287, 0.407)
  const k = 1 - exp(-dt * 2.34 * smooth(2.1, 4.1, p.now - q.lastLook) * smooth(3, 18, p.v))
  p.yaw += turn(p.heading - p.yaw) * k
  p.pitch += k * (followPitch - p.pitch) * 0.643
}

// Turn clear of the end walls and train supports that rise through the
// entire flight envelope. Use the approaching horizontal tangent, even
// when looking through a side window.
function avoid(p, q, s, dt) {
  const heading = p.heading,
    co = cos(heading),
    si = sin(heading)
  const v = max(p.v, 11)
  const z = abs(p.z)
  q.urgency = 0
  q.protect = null
  if (z > 45900) {
    // Reserve the ground distance needed to roll onto the tangent, even
    // when turning against the rotation where apparent gravity is lowest.
    const end = Math.sign(p.z),
      towards = -end * co
    const slowG = apparentGravity(-max(72, v), q.h)
    const radius = max(v, 72) ** 2 / (slowG * tan(0.702))
    const reserve = radius * (1 - abs(si)) + v * 2.078 + 473
    const gap = 50000 - z
    if (!q.wall && towards > -0.07 && gap < reserve + 449)
      q.wall = si === 0 ? (s > 0 ? 1 : -1) : si > 0 ? -end : end
    if (q.wall) {
      if (towards < -0.63 || (gap > reserve + 1128 && towards < 0.05)) q.wall = 0
      else {
        const amount = 1 - smooth(reserve + 51, reserve + 449, gap)
        if (amount > 0.05) q.protect = 'End wall'
        q.arc = max(amount, (q.arc || 0) * exp(-dt * 0.266))
        return mix(
          s,
          q.wall,
          max(q.arc, smooth(-0.63, -0.01, towards) * (1 - smooth(225, 449, gap - reserve))),
        )
      }
    }
  } else q.arc = q.wall = 0
  for (const b of rings) {
    const dz = b - p.z
    if (abs(dz) > 1436) continue
    const i = Math.round((p.x / X - 0.5) / 2)
    const dx = (supportX(i) - p.x) * (1 - q.h / R)
    const along = dx * si - dz * co,
      cross = dx * co + dz * si
    const side = abs(cross)
    if (along < -179 || along > 1424 || side > 536) continue
    const width = 243 + max(0, along) * 0.11
    const distance = smooth(v * 6 + 75, v * 15 + 220, along)
    const weight = (1 - distance) * (1 - smooth(width, width + 94, side)) * smooth(-179, 26, along)
    if (weight > 0.012) {
      const dir = cross > 0 ? -1 : 1
      // A steep, speed-shedding turn is available if a manual course
      // starts very close to a support or turns back towards the column.
      const radius = (v * v) / (apparentGravity(p.vx, q.h) * tan(0.729))
      const reserve = sqrt(2 * radius * max(0, 254 - side)) + v * 0.35
      q.urgency = weight * smooth(0, 113, 254 - side) * (1 - smooth(0.57, 1.05, max(0, along) / reserve))
      if (weight > 0.12) q.protect = 'Rail support'
      return clamp(mix(s, dir, weight), -1, 1)
    }
  }
  return s
}
function pilot(p, q, dt, f, s, rise, boost) {
  const port = ports[q.port]
  const u = wrap(p.x - port.x),
    w = p.z - port.z
  const clearing = hypot(u, w)
  const trim = !!p.cruise
  const along = u * port.d.u + w * port.d.v
  // Ease the craft around in place after a reciprocal landing. Hold
  // a straight heading while the inner float passes the boarding arm.
  if (!q.air && clearing < 11.52 && along > -1.15) {
    const delta = turn(port.yaw - p.heading)
    if (abs(delta) > 0.027 && p.v < 0.482 && clearing < 2.37 && (q.turning || f > 0 || boost || trim)) {
      q.turning = true
      q.power = mix(q.power, 0.234, 1 - exp(-dt * 2.517))
      q.protect = 'Turning'
      attitude(p, q, p.heading + clamp(delta, -dt * 0.96, dt * 0.96), dt)
      p.v = p.vx = p.vz = 0
      return
    }
    if (q.turning) {
      q.turning = false
      q.protect = null
    }
    s = s * smooth(5.46, 11.52, along)
    if (abs(delta) < 0.05 && along < 5.46) attitude(p, q, port.yaw, dt)
  }
  if (trim) q.power = mix(q.power, 0.746, 1 - exp(-dt * 2.427))
  else q.power = clamp(q.power + (f > 0 ? 0.62 : 0.723) * dt * f)
  if (rise > 0 && q.air) q.power = max(q.power, 0.718 * rise)
  const v = p.v
  const gravity = apparentGravity(p.vx, q.h)
  const flying = smooth(0, 8, q.h)
  const air = clamp(0.78 * flying + 0.22 * smooth(10, 27, v))
  const protectedSteer = avoid(p, q, s, dt)
  q.targetBank = -protectedSteer * (0.729 + 0.346 * q.urgency) * air
  q.bank = mix(q.bank, q.targetBank, 1 - exp(-dt * (q.air ? 2.74 + q.urgency : 5.1)))
  const turnrate =
    (-tan(q.bank) * gravity) / max(18, v) +
    protectedSteer * (0.561 - 0.358 * smooth(0.0, 20, v)) * (1 - air)
  const direction = p.heading + turnrate * dt
  attitude(p, q, direction, dt)
  const threshold = 26.93 * sqrt(gravity / 9.81)
  q.guard -= dt
  if (q.guard <= 0 || !q.limits) {
    q.limits = safeCorridor(p.x, p.z, p.heading, v, q.h)
    q.guard = 0.078
  }
  const { target, immediate, nearest } = q.limits
  const approaching = nearest < max(12, 1.2 * v + 8)
  const moored = clearing < 6.23 && v < 13
  const taxiing = !q.air && v < 18
  const hazard = approaching && taxiing
  let power = boost ? 1.12 : q.power
  if (target > q.h + 1 && q.air) power = max(power, 0.868)
  const amphibious = 1 - smooth(0, 1.21, q.h)
  const drag =
    0.487 + 0.000528 * v * v + amphibious * (0.672 + 1.81 * smooth(0, 6, v) * (1 - smooth(5, 25, v)))
  const energy =
    ((gravity * q.vertical) / max(v, 23)) * (q.vertical > 0 && target > q.h - 39 ? smooth(27, 48, v) : 1)
  const thrust = power * (5.267 - 0.0213 * v)
  const brake = !q.air ? 3.26 * (1 - smooth(0.0, 0.31, power)) * smooth(0, 22, v) : 0
  // Trade speed for lift before the crest, particularly when ending a
  // circuit low over the edge of a town on an upslope.
  const steep = q.air ? smooth(53, 237, target - q.h) : 0
  const pullBack = min(8.41, max(0, (v - 79 + 38 * steep) * 0.312)) * steep
  const accel = thrust - drag - energy - brake - pullBack - q.urgency * (1.156 + 0.000354 * v * v)
  p.v = clamp(v + dt * accel, 0, 93)
  if (hazard) p.v *= exp(-dt * 7.35)
  if (!q.air && p.v > threshold && power > 0.311 && !hazard) {
    q.air = true
    q.trim = max(q.trim, rise < 0 ? 15 : 138)
    q.vertical = max(q.vertical, 0.362)
    q.liftOff = p.now
  }
  const recover = approaching && !q.air && !taxiing
  if (recover) {
    q.air = true
    q.trim = 58
  }
  if (q.air) {
    if (abs(rise) > 0.01) q.trim = clamp(q.h + rise * 22.07, 0, 944)
    else if (q.previous) q.trim = clamp(q.h + 0.674 * q.vertical, 0, 944)
    if (power < 0.245 && (v < threshold + 12 || q.h < 9.8) && rise <= 0) q.trim = 0
    q.previous = abs(rise) > 0.01
    // Assisted pitch holds the current level when the pilot releases
    // the stick. Reduce sink rate on the last few metres over the lake.
    const floor = max(target, immediate)
    if (!q.protect && floor > q.trim + 8 && floor > q.h - 3) q.protect = 'Clearance'
    const desired = max(q.trim, floor)
    const nearSurface = 1 - smooth(0.0, 16, q.h)
    const flexibility = smooth(threshold * 0.632, threshold * 1.247, v)
    const up = (0.7 + 12.13 * flexibility) * (0.32 + 0.76 * power)
    let climb = clamp((desired - q.h) * 0.898, -(16.5 - 15.026 * nearSurface), up)
    if (desired < 1) climb = min(climb, -0.694)
    if (v < threshold * 0.69) climb = min(climb, -0.978)
    if (floor > q.h) climb = max(climb, min(31 + 3.8 * steep, (floor - q.h) * 0.978 + 1))
    const crest = smooth(-24, 1, immediate - q.h) * smooth(0.1, 16, immediate)
    if (crest > 0) climb = max(climb, crest * 39.787)
    const load = clamp(
      (climb - q.vertical) * (1.634 + 0.49 * crest),
      -8.81,
      floor > q.h ? 18.9 + 5.67 * crest : 8.01,
    )
    q.vertical += load * dt
    q.h = clamp(q.h + q.vertical * dt, 0, 965)
    if (q.h <= waterline && q.vertical < 0 && immediate === 0) {
      q.air = false
      q.contact = p.now
      q.vertical = 0
      q.trim = q.h = 0
    }
  } else {
    q.trim = 0
    q.vertical = 0
  }
  const normal = 0.026 + 0.059 * amphibious * smooth(6, 16, v)
  const angle = clamp(atan2(q.vertical, max(25, p.v)), -0.283, 0.316 + 0.203 * smooth(9, 25, q.vertical))
  const flare = 0.105 * amphibious * smooth(15, 23, v)
  const pitch = angle + normal + flare - 0.027 * (1 - smooth(0, 8, v))
  q.pitch = mix(q.pitch, pitch, 1 - exp(-dt * 2.673))
  p.vx = sin(p.heading) * p.v
  p.vz = -cos(p.heading) * p.v
  p.x = wrap(p.x + (dt * p.vx * R) / (R - q.h))
  p.z = clamp(p.z + dt * p.vz, -49837, 49837)
  if (abs(p.z) > 49836 && p.vz * p.z > 0) attitude(p, q, Math.sign(p.z) > 0 ? 0 : PI, dt)
  if (moored && p.v < 0.112 && q.power < 0.027) p.v = 0
}

function circuit(p, q, dt) {
  q.course = advanceCourse(q.port, q.course, dt)
  const a = sampleAirway(q.port, q.course)
  p.x = a.x
  p.z = a.z
  attitude(p, q, a.yaw, dt)
  q.targetBank = a.roll
  q.bank = mix(q.bank, a.roll, 1 - exp(-dt * 2.951))
  q.pitch = a.pitch
  q.trim = q.h = a.h
  q.power = a.power
  p.v = a.v
  p.vx = sin(p.heading) * a.v
  p.vz = -cos(p.heading) * a.v
  q.vertical = a.climb
  if (q.air && q.h === 0) q.contact = p.now
  if (!q.air && q.h > 0) q.liftOff = p.now
  q.air = q.h > 0
  if (a.remain < 0.0001) {
    q.course = null
    p.cruise = null
    q.power = 0
    q.arrived = p.now
  }
}
export function flyFloat(p, dt, f, s, rise, boost) {
  const q = p.plane
  if (p.cruise && (f || s || rise || boost)) trimFlight(p)
  const n = Math.max(1, Math.ceil(dt / 0.018))
  for (let i = 0; i < n; i++) {
    if (q.course === null) pilot(p, q, dt / n, f, s, rise, boost)
    else circuit(p, q, dt / n)
  }
  const t = p.now,
    v = p.v,
    w = 1 - smooth(0.0, 3, q.h)
  q.started += dt
  q.rpm = mix(q.rpm, 647 + 1926 * q.power + 56 * q.power * sin(t * 3.12), 1 - exp(-dt * 3.612))
  q.shaft = (q.shaft + (dt * q.rpm * PI) / 30) % (2 * PI)
  q.aileron = mix(
    q.aileron,
    clamp(2.6 * (q.targetBank - q.bank) + q.bank * 0.123, -1, 1),
    1 - exp(-dt * 7.16),
  )
  q.pull = mix(q.pull, clamp(q.pitch * 2.52 + 0.18 * rise, -1, 1), 1 - exp(-dt * 5.31))
  q.spray = w * smooth(2, 26, v)
  // Water contact samples are independent of how often the scene is drawn.
  waterContact(p, q, q.spray)
  if (w > 0) {
    const supportAtFloats = support(p.x, p.z, p.heading, t, p.storm || 0)
    const trim = w * (1 - 0.76 * q.spray)
    q.waterPitch = supportAtFloats.pitch * trim
    p.roll = q.bank + supportAtFloats.heel * trim
    p.bob = w * 0.086 * q.spray + supportAtFloats.lift * trim
  } else {
    p.roll = q.bank
    p.bob = q.waterPitch = 0
  }
  p.y = eyeHeight + q.h
  p.vy = q.vertical
  p.dist += dt * v
}
