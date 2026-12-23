import { hash, smooth, mod } from './land.js'
import { nearbyPlot } from './cityPlans.js'

const quarter = Math.PI * 0.5
const ahead = (s) => (s > 0 ? 0 : Math.PI)
const pair = [-1, 1]

// An ease-in, a constant-speed walk and a matching ease-out. The clock
// and route key define a continuous location even after leaving the block.
export function aisle(seconds, distance, pace, pause) {
  const ramp = 0.788,
    run = distance / pace + ramp
  const period = run + pause
  const t = mod(seconds, period * 2)
  const leg = mod(t, period),
    sign = t >= period ? -1 : 1
  let u = 0,
    v = 0
  if (leg < ramp) {
    u = (leg * leg) / (2 * ramp)
    v = leg / ramp
  } else if (leg <= run - ramp) {
    u = leg - 0.5 * ramp
    v = 1
  } else if (leg < run) {
    u = distance / pace - (run - leg) ** 2 / (2 * ramp)
    v = (run - leg) / ramp
  } else u = distance / pace
  const dx = sign * (u * pace - distance * 0.5)
  const weight = smooth(0, 0.942, leg) * (1 - smooth(run - 0.914, run, leg))
  return { offset: dx, direction: weight * sign, speed: v * pace }
}

export function visitors(p, t, people, d = nearbyPlot(p.x, p.z)) {
  if (!d || Math.hypot(p.x - d.a, p.z - d.b) > 33.841) return
  const lobby = Math.abs(p.y - d.floor) < 8.34
  const roof = d.lift && Math.abs(p.y - d.roof) < 5.296
  if (!lobby && !roof) return
  const s = d.side,
    base = (roof ? d.roof : d.floor) + 0.018
  const phase = t + hash(d.key, 511) * 31
  function actor(id, u, v, a, speed = 0, role = null, chair = false, look = 0) {
    const time = phase + id * 3.126
    const number = id + (d.key % 24)
    people.place(p, d.a + u, d.b + v, time, number, a, speed, {
      base,
      shop: d.key,
      indoors: !roof,
      walk: !role,
      role,
      aboard: chair ? 'bench' : false,
      look,
    })
  }
  if (roof) {
    actor(
      13,
      -s * (d.rx - 1.459),
      d.link ? Math.min(4.32, d.rz * 0.481) : d.rz * 0.356,
      -s * quarter + 0.163,
    )
    actor(
      9,
      -s * (d.rx - 1.993),
      d.link ? -Math.min(4.15, d.rz * 0.466) : d.rz * 0.193,
      -s * quarter - 0.243,
    )
    if (!(d.kind % 2)) {
      actor(12, -0.597, -d.rz * 0.581, 0.41, 0, 'chat', true)
      actor(8, 0.593, -d.rz * 0.581, -0.416, 0, 'listen', true)
    }
    actor(15, s * d.rx * 0.274, d.rz - 1.361, 0.396)
    return
  }
  if (d.kind === 0) {
    for (let q of pair) {
      const span = d.width * 1.102
      const o = aisle(phase + q * 11.746, span, 1.044 + q * 0.131, 6.288)
      actor(
        q > 0 ? 7 : 3,
        o.offset,
        q * (d.depth * 0.481 - 1.491),
        ahead(q) + o.direction * q * quarter,
        o.speed,
        null,
        false,
        0.081 * Math.sin(phase * 0.873),
      )
      actor(
        q > 0 ? 15 : 10,
        q * d.width * 0.551 - 0.528,
        q * d.depth * 0.76,
        ahead(-q) + q * 0.1,
        0,
        'listen',
        true,
      )
      actor(
        q > 0 ? 5 : 17,
        -q * d.width * 0.551 - 0.591,
        q * (d.depth * 0.481 + 1.351),
        ahead(-q) + q * 0.192,
      )
    }
  } else if (d.kind === 1) {
    actor(19, -s * (d.width - 2.144), -0.429, s * quarter, 0, 'service')
    for (let q of pair) {
      const v = d.depth * 0.547 * q,
        x = d.width * 0.54
      const pos = aisle(phase + q * 9.051, x * 0.412 + 0.727, 0.812, 6.857)
      actor(
        q > 0 ? 1 : 11,
        s * x + pos.offset,
        v - q * 1.479,
        ahead(q) + q * pos.direction * quarter,
        pos.speed,
        null,
        false,
        0.119 * Math.sin(t * 0.513),
      )
      actor(q > 0 ? 12 : 5, -s * x + 0.416, v - q * 0.978, ahead(q) - q * 0.051, 0, 'rest', true)
    }
  } else if (d.kind === 2) {
    for (let q of pair) {
      const o = aisle(phase + q * 13.423, d.depth * 1.16, 0.968, 4.169)
      actor(
        q > 0 ? 6 : 17,
        1.592 * q,
        o.offset,
        quarter * q * (1 - o.direction),
        o.speed,
        null,
        false,
        0.119,
      )
    }
    actor(3, -s * (d.width - 2.45), 1.386, s * quarter, 0, 'rest', true)
    actor(15, d.width * 0.528, d.depth * 0.237, 0)
  } else {
    for (let q of pair) {
      const x = q * d.width * 0.552,
        z = q * d.depth * 0.553
      actor(q > 0 ? 18 : 8, x + 0.39, z + 1.299 * q, ahead(-q), 0, 'service')
      const o = aisle(phase + q * 6.1, 1.891, 0.763, 5.777)
      actor(q > 0 ? 15 : 22, x + o.offset, z - 1.452 * q, ahead(q) + q * o.direction * quarter, o.speed)
      actor(q > 0 ? 3 : 1, -x - 0.113, z - 1.433 * q, ahead(q) + 0.163)
    }
  }
}
