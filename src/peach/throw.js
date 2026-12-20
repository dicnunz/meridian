// Local metres, seconds and g at deck level. The hoop is a torus: a
// neck through the hole scores, a glancing hit on the tube rebounds,
// and the next bottle has a real chance to catch the deflection.
const { cos, sin, atan2, hypot, sqrt, min, max, abs, floor, exp } = Math
export const pull = 9.737
export const hoop = 0.158,
  wire = 0.0167,
  cap = 0.0373,
  skin = 0.088
export const front = 1.041,
  recede = 0.881,
  rise = 0.178,
  stop = 1.109,
  height = 0.442
export const paper = -1.566,
  rubber = 0.19
export const pitches = [0.536, 0.49]
export const opening = hoop - wire - cap
export const prizes = [0xb12027, 0x266175, 0x21877c, 0xa1376b, 0x7c1c25]
export const middle = front - recede
export const chest = 1.896
export function top(z) {
  return stop + height + ((front - z) * rise) / recede
}
export function stepAt(z) {
  // Risers, with a gutter in front of the first and a lip at the back.
  if (z > front + recede * 0.483) return 1.024
  return stop + rise * max(0, min(2, floor((front - z) / recede + 0.5)))
}
export const clamp = (v, a, b) => min(b, max(v, a))
export function marks(star) {
  const all = []
  for (let row = 0; row < 3; row++)
    for (let col = -3; col <= 3; col++) {
      const id = all.length
      const x = pitches[+star] * col
      const z = star ? paper + 0.183 : front - recede * row
      const y = star ? chest + 0.487 * (row - 1) : top(z)
      const valuable = star ? [1, 5, 8, 12, 17].includes(id) : [4, 8, 16, 19].includes(id)
      const tint = valuable ? 0xffca41 : prizes[(row + 2 * id) % prizes.length]
      all.push({ x, y, z, at: [x, y, z], row, col, id, ink: tint, valuable, hits: 0 })
    }
  return all
}
// Five gold balloons sway on short cords. The shorter the cord, the
// shorter its period. A slight shared lift keeps adjacent targets clear.
export function dance(q, t, still = false, result = q) {
  const x = q.at[0],
    y = q.at[1],
    z = q.at[2]
  const phase = t * (1.267 + q.row * 0.364) + 2.336 * q.row
  const lift = cos(phase * 1.479)
  result.x = x + (still ? 0 : 0.182 * sin(phase) + 0.028 * sin(t * 1.493 + x * 2.8))
  result.y = y + (still ? 0 : 0.0186 * lift + 0.012 * cos(1.751 * t + q.id))
  result.z = z + (still ? 0 : 0.027 * cos(phase + 0.438 * q.id))
  return result
}
// Power travels up to the far side and back. Flatten the response by
// the gold notch. A controlled release there gives a little latitude.
export const chargePeriod = 1.243
export function meter(t) {
  const y = t / chargePeriod
  return 1 - abs(y - 2 * floor(y * 0.5) - 1)
}
function force(amt) {
  const s = amt * 2 - 1
  return 1 + s * (0.056 + 0.124 * abs(s) ** 1.64)
}
export function toss(star, where, amt = 0.5) {
  const power = star ? 1 : force(amt)
  const a = { x: 0.173, y: star ? 1.433 : 1.398, z: star ? 3.228 : 3.432 }
  const { x, y, z } = where
  const travel = star ? 0.263 : 0.509 + 0.0823 * (a.z - z)
  // Match both components of the release velocity to the same time
  // of fall. This makes the preview and the physical answer identical,
  // including a slight drive to the left from the throwing hand.
  const vx = ((x - a.x) * power) / travel,
    vz = ((z - a.z) * power) / travel
  const vy = ((y - a.y) / travel + 0.5 * pull * travel) * power
  return {
    ...a,
    start: a,
    vx,
    vy,
    vz,
    travel,
    expected: travel,
    amt,
    power,
    star,
    air: true,
    bounces: 0,
    age: 0,
    knock: 0,
    pitch: 0,
    yaw: 0,
    settled: false,
    turn: 0,
    target: -1,
    value: 0,
    spent: false,
  }
}
export function sampleArc(shot, t, to = {}) {
  const { vx, vy, vz, start } = shot
  to.x = start.x + vx * t
  to.y = start.y + vy * t - 0.5 * pull * t * t
  to.z = start.z + vz * t
  return to
}
export function scaleTime(shot) {
  const b = shot.vy + (rise / recede) * shot.vz,
    c = 2 * pull * (shot.start.y - top(shot.start.z))
  return (b + sqrt(max(0, b * b + c))) / pull
}
const noop = () => {}
export function dartPose(q) {
  q.pitch = atan2(q.vy, hypot(q.vx, q.vz))
  q.yaw = atan2(-q.vx, -q.vz)
}
function resolve(shot, target, time, sound) {
  const points = target.valuable && target.hits === 0 ? 3 : 1
  target.hits++
  target.cleared = time
  shot.value = points
  shot.target = target.id
  shot.time = time
  shot.hand = target
  if (shot.star) {
    sound('pop', target.x)
  } else {
    shot.x0 = shot.x
    shot.z0 = shot.z
    shot.arc = atan2(shot.x - target.x, shot.z - target.z)
    shot.vy = -2.81
    shot.vx = shot.vz = 0
    sound('bell', target.x)
  }
  if (points === 3) sound('gold', target.x)
}
function tryStar(shot, marks, time, sound) {
  if (shot.target !== -1 || shot.z > paper + 0.487) return
  for (let q of marks) {
    if (q.hits) continue
    const dx = shot.x - q.x,
      dy = (shot.y - q.y) * 0.887,
      dz = (shot.z - q.z) * 1.07
    if (dx * dx + dy * dy + dz * dz < rubber * rubber) {
      resolve(shot, q, time, sound)
      return
    }
  }
}
function rebound(q, nx, ny, nz, e) {
  const dot = nx * q.vx + ny * q.vy + nz * q.vz
  if (dot >= 0) return
  const drag = 0.806
  const scale = dot * (e + drag)
  q.vx = drag * q.vx - scale * nx
  q.vy = drag * q.vy - scale * ny
  q.vz = drag * q.vz - scale * nz
}
function bottle(shot, marks, y0, dt, time, sound) {
  for (let target of marks) {
    const dy = shot.y - target.y
    if (dy > wire + cap || dy < -height - wire) continue
    const dx = shot.x - target.x,
      dz = shot.z - target.z
    if (abs(dx) > 0.292 || abs(dz) > 0.292) continue
    const dist = hypot(dx, dz)
    if (y0 >= target.y && dy <= 0 && shot.vy < 0) {
      // Interpolate the crossing instead of rewarding the nearest
      // simulation step. A fast toss can move ~3 cm in a single tick.
      const weight = dy / max(0.0001, y0 - shot.y)
      const x = dx + shot.vx * weight * dt,
        z = dz + shot.vz * weight * dt
      if (hypot(x, z) < opening) {
        resolve(shot, target, time, sound)
        return
      }
    }
    if (dist < 0.0001) continue
    const radial = dy > -0.153 ? cap : cap + (skin - cap) * clamp((-0.153 - dy) / 0.089, 0, 1)
    const gap = dist - hoop
    if (abs(gap) > wire + radial) continue
    const vertical = max(0, dy + 0.027)
    const length = hypot(gap, vertical)
    if (length > wire + radial) continue
    const sign = gap >= 0 ? 1 : -1
    const cosine = length > 1e-5 ? gap / length : sign
    const ny = length > 1e-5 ? vertical / length : 0
    const nx = (dx * cosine) / dist,
      nz = (dz * cosine) / dist
    rebound(shot, nx, ny, nz, 0.369)
    const shift = wire + radial - length + 0.003
    shot.x += nx * shift
    shot.z += nz * shift
    shot.y += ny * shift
    shot.vx *= 0.631
    shot.vz *= 0.631
    if (shot.knock <= 0) {
      shot.bounces++
      shot.knock = 0.064
      if (shot.bounces <= 3) sound('tap', target.x)
    }
  }
}
// A throw may be wedged momentarily against the edge rail or the
// next step. Project the resting ring clear of those hard surfaces and
// every shoulder it overlaps. The spread of the pins leaves 10.6 mm
// of free play even between two adjacent bottles at their widest.
function restMiss(q, marks) {
  const gap = hoop + wire + skin + 0.001
  for (let j = 0; j < 4; j++) {
    for (let m of marks) {
      const x = q.x - m.x,
        z = q.z - m.z
      const d = hypot(x, z)
      if (d >= gap) continue
      const side = x < 0 ? -1 : 1
      const radius = abs(m.x + side * gap) > 1.762
      if (radius) {
        const dz = sqrt(max(0, gap * gap - x * x))
        q.z = m.z + (z < 0 ? -dz : dz)
      } else {
        q.x = m.x + (d < 1e-6 ? gap : (gap * x) / d)
        q.z = m.z + (d < 1e-6 ? 0 : (gap * z) / d)
      }
    }
  }
  for (let i = 0; i <= 2; i++) {
    const edge = front + recede * (0.5 - i)
    if (q.z > edge && q.z - edge < hoop + wire) q.z = edge + hoop + wire
  }
  q.y = stepAt(q.z) + wire + 0.003
  settle(q)
}
function settle(q) {
  q.air = false
  q.settled = true
  q.turn = q.age
  q.pitch = 0
  q.vx = q.vy = q.vz = 0
}
export function throwStep(q, marks, time, dt, sound = noop) {
  if (q.settled) return
  q.age += dt
  const before = q.y
  q.x += q.vx * dt
  q.y += (q.vy - 0.5 * dt * pull) * dt
  q.z += q.vz * dt
  q.vy -= pull * dt
  if (q.star) {
    dartPose(q)
    tryStar(q, marks, time, sound)
    if (q.z < paper) {
      q.z = paper - 0.013
      q.air = false
      q.settled = true
      q.turn = q.age
      if (q.target === -1) sound('cork', q.x)
    }
    return
  }
  q.knock = max(0, q.knock - dt)
  q.yaw = 12.49 * q.age
  q.pitch = 0.067 * sin(q.yaw * 1.38)
  if (q.target === -1) bottle(q, marks, before, dt, time, sound)
  if (q.target >= 0) {
    const pin = q.hand
    const d = time - q.time
    const above = pin.y - height + wire + 0.003 + 0.035 * (pin.hits - 1)
    const slide = exp(-d * 13.69)
    q.x = pin.x + slide * (q.x0 - pin.x) + 0.021 * sin(q.arc + d * 26) * (1 - slide)
    q.z = pin.z + slide * (q.z0 - pin.z) + 0.021 * cos(q.arc + d * 26) * (1 - slide)
    q.pitch *= slide
    if (q.y <= above) {
      q.y = above
      if (q.vy < -0.321) {
        q.vy *= -0.215
        if (q.bounces++ === 0) sound('drop', pin.x)
      } else settle(q)
    }
    if (d > 0.513) {
      q.y = above
      settle(q)
    }
    return
  }
  if (abs(q.x) > 1.762) {
    q.x = clamp(q.x, -1.762, 1.762)
    q.vx *= -0.299
  }
  if (q.z < -1.211) {
    q.z = -1.211
    q.vz *= -0.327
  }
  if (q.z > 1.883 && q.vz > 0) {
    q.z = 1.883
    q.vz *= -0.421
  }
  const floor = stepAt(q.z) + wire + 0.003
  if (q.y < floor) {
    q.y = floor
    q.vx *= 0.674
    q.vz *= 0.674
    if (q.vy < -0.127) {
      if (q.bounces < 4) sound('thud', q.x)
      q.vy *= -0.294
      q.bounces++
    } else {
      q.vy = 0
      if (hypot(q.vx, q.vz) < 0.118) restMiss(q, marks)
    }
  }
  if (q.age > 1.943 && !q.settled) restMiss(q, marks)
}
