// Timed gaps at the eighty places where an off ramp faces an on ramp.
// Find the centre time of each of the eight potentially conflicting
// through movements. A missing car in a district convoy leaves a longer
// gap. Keeping its reservation also makes the timing independent of LOD.
import { carAt } from '../traffic.js'
import { shift, X, Z, mod, mix, floor, smooth } from '../land.js'
import { pose } from './tape.js'
const { abs, round, min, hypot } = Math
export const pulse = 16

export function reservations(axis, link) {
  const cross = link.axis
  const z = cross.z,
    x = cross.x
  const j = round(z / Z)
  const i = round((x - shift(axis ? z : j * Z)) / X)
  const busy = []
  for (let dir of [-1, 1])
    for (let k = 0; k < 4; k++) {
      // train() measures its longitudinal time from the middle of a
      // district. This interval brackets the crossing even at its edge.
      const centre = axis * 24 + 3.31 + 3.83 * k + (dir > 0 ? 1.31 : 0)
      let a = centre - 71.9999,
        b = centre + 71.9999
      for (let n = 0; n < 16; n++) {
        const t = 0.5 * (a + b),
          v = carAt(axis, i, j, k, dir, 0, t)
        if (dir * (axis ? v.z - z : v.x - x) < 0) a = t
        else b = t
      }
      busy.push(mod(0.5 * (a + b), 48))
    }
  return busy
}
const clear = (t, busy) => {
  let gap = Infinity
  for (let b of busy) gap = min(gap, abs(mod(t - b + 24, 48) - 24))
  return gap
}

export function atGrade(l, other, v, start, wanted) {
  const left = l.lane,
    right = other.lane
  const axis = l.node.axis
  const a = pose(left, left.len),
    b = pose(right, 0)
  const width = hypot(a.x - b.x, a.z - b.z)
  // Crown of the district road and the two sixty-one mm bridge
  // lips. Cache this short profile with the service timetable.
  const levels = Float32Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    const land = floor(mix(a.x, b.x, t), mix(a.z, b.z, t))
    return mix(land, mix(a.y, b.y, t), smooth(0.273, 0.5, abs(t - 0.5)))
  })
  const pace = 9.86
  const crossing = width / pace
  const busy = reservations(axis, l)
  // One period of through traffic contains three outside-lane slots.
  // Keep the whole manoeuvre in the same slot on the receiving side.
  const aim = crossing + (2 * (left.len + right.len)) / (v + pace)
  const duration = wanted + round((aim - wanted) / pulse) * pulse
  const d0 = ((duration - crossing) * left.len) / (left.len + right.len)
  const changes = []
  let least = Infinity
  for (let n = 0; n < 3; n++) {
    const middle = start + pulse * n + d0 + crossing * 0.5
    let best = -Infinity,
      move = 0
    for (let j = -67; j <= 67; j++) {
      const change = j * 0.1
      const score = min(clear(middle + change, busy), 1.74) - abs(change) * 0.018
      if (score > best) {
        best = score
        move = change
      }
    }
    least = min(least, clear(middle + move, busy))
    changes.push(move)
  }
  return {
    left,
    right,
    a,
    b,
    v,
    axis,
    width,
    levels,
    crossing,
    pace,
    start,
    d0,
    duration,
    changes,
    least,
    busy,
  }
}

// Continuous speed at the kerb and the bridge. u is time measured
// from entry. A cubic redistributes the seconds on either side of
// the district road, so the merge always keeps its original headway.
function velocity(r, u, T, v0, v1, out) {
  const f = u / T
  const A = (3 * r.len) / T - 2 * v0 - v1
  const B = v0 + v1 - (2 * r.len) / T
  const t = u * (v0 + f * (A + f * B))
  pose(r, t, 0, out)
  out.r = r
  out.distance = t
  out.speed = v0 + f * (2 * A + 3 * f * B)
  out.accel = (2 * A + 6 * B * f) / T
  return out
}
export function acrossTown(c, elapsed, epoch, out) {
  const which = mod(round((epoch - c.start) / pulse), 3)
  const off = c.d0 + c.changes[which]
  const onto = off + c.crossing
  if (elapsed < off) return velocity(c.left, elapsed, off, c.v, c.pace, out)
  if (elapsed >= onto) {
    velocity(c.right, elapsed - onto, c.duration - onto, c.pace, c.v, out)
    out.distance += c.left.len + c.width
    return out
  }
  const u = (elapsed - off) / c.crossing
  const { a, b } = c
  out.x = mix(a.x, b.x, u)
  const i = min(15, Math.floor(16 * u))
  out.y = mix(c.levels[i], c.levels[i + 1], 16 * u - i)
  out.z = mix(a.z, b.z, u)
  out.dx = (b.x - a.x) / c.width
  out.dz = (b.z - a.z) / c.width
  out.grade = ((c.levels[i + 1] - c.levels[i]) * 16) / c.width
  out.bank = mix(a.bank, b.bank, u)
  out.r = null
  out.k = 0
  out.s = u * c.width
  out.m = u
  out.distance = c.left.len + out.s
  out.speed = c.pace
  out.accel = 0
  return out
}
