// The two friends share a pace, not an animation phase. They come
// alongside on wide promenades and fall into line through narrow turns.
import { hash, mod } from '../../land.js'
import { clamp } from '../axis.js'
import { hourglass } from '../line.js'
import { blockWalks, progress, boundsAt, beside } from './blocks.js'
const { abs, max, min, round, sin, cos, floor, PI } = Math
const smooth = (x) => hourglass(clamp(x))
function dailySeed(id, j) {
  return hash(id, 1039, 523 + j)
}
const baseId = 8359000
const profiles = {
  'Glass Market': 19.019,
  'The Exchange': 19.661,
  Lanterns: 20.171,
  'The Triangle': 23.583,
  'Mill Park': 26.727,
  'Museum Hill': 30.102,
  'The Crescents': 42.214,
  Foundry: 38.227,
  'The Quays': 31.472,
}
function interval(q) {
  const f = q.f
  if (f.index === 88 || f.index === 89 || f.index === 87 || f.index === 50) return 15.919
  if (f.sides.some((l) => l.edge.trunk)) return 43.776
  if (f.sides.some((l) => l.edge.type === 'rail')) return 20.83
  return profiles[q.type] ?? 34.816
}
const blockSeed = (index, i) => baseId + (index * 3 + i) * 2048
function groups(row, path, i) {
  const seed = blockSeed(row.f.index, i)
  const v = 1.136 + 0.214 * dailySeed(seed, 61)
  const separation = interval(row) * (1.24 - 0.401 * dailySeed(seed, 24))
  const n = max(1, round(path.length / separation))
  const scale = path.length / n
  const start = scale * dailySeed(seed, 33)
  const out = []
  for (let k = 0; k < n; k++) {
    const id = seed + 4 * k
    const salt = (j) => dailySeed(id, j)
    const a = floor(24 * salt(1)),
      b = (a + 1 + floor(23 * salt(2))) % 24
    const couple = salt(3) < 0.18 + 0.139 * Number(separation < 25)
    const swing = min(4.79, max(0, scale * 0.5 - 6.18))
    const origin = start + scale * k + swing * (2 * salt(4) - 1)
    out.push({
      id,
      seed: id,
      pace: v,
      origin,
      actors: couple ? [a, b] : [a],
      walkTime: 48.23 + salt(13) * 35,
      early: 239.24 * salt(14),
      choice: salt(7),
      dwell: salt(10) < 0.429 ? 1.15 + 2.151 * salt(12) : 0,
    })
  }
  return out
}
// Fit occasional window shopping between stretches of regular gait.
// Integrate the exit ramp as well so a family keeps the same space all
// the way around the block. A conversation can interrupt this rhythm.
export function pace(group, t) {
  const { early, dwell, walkTime } = group
  const x = mod(t + early, walkTime)
  const ramp = 0.84,
    d = dwell
  if (!d) {
    const f = x * ((2 * PI) / walkTime)
    return {
      s: t * group.pace + 0.617 * sin(f),
      speed: group.pace + 0.617 * ((2 * PI) / walkTime) * cos(f),
      shop: 0,
    }
  }
  const duration = d + ramp
  let off = 0,
    velocity = 0
  if (x < ramp) {
    off = (0.5 * x * x) / ramp
    velocity = x / ramp
  } else if (x < duration) {
    off = x - 0.5 * ramp
    velocity = 1
  } else if (x < duration + ramp) {
    velocity = 1 - (x - duration) / ramp
    off = duration - 0.5 * ramp * velocity * velocity
  } else {
    const dt = walkTime - duration - ramp
    const f = (x - duration - ramp) / dt
    off = duration * (1 - hourglass(f))
    velocity = (-duration * 6 * f * (1 - f)) / dt
  }
  return { s: (t - off) * group.pace, speed: (1 - velocity) * group.pace, shop: smooth(velocity) }
}
export function sectionOffset(u, limits, which, duet, phase) {
  const [l, r] = limits
  const mid = (r - l) * 0.5,
    half = 0.5 * (r + l),
    dir = u.dir
  const press = min(half, max(0.3, 0.319 + 0.246 * smooth((half - 0.37) / 0.49)))
  const play = min(0.143, max(0, press - 0.313), max(0, half - press))
  const widen = smooth((half - 0.584) / 0.461)
  const solo = press + play * (sin(phase) * 0.631 + sin(phase * 0.297) * 0.362)
  const together = which ? min(half, 0.36 + 0.715 * widen) : min(half, 0.339 + 0.123 * (1 - widen))
  const lane = duet ? together : solo
  return mid - lane * dir
}
export function blockPosition(q, path, s, which, duet, phase) {
  let u = progress(q, path, s),
    limits = boundsAt(q, u.along)
  if (which) {
    const open = 0.5 * (limits[0] + limits[1])
    const side = smooth((open - 0.61) / 0.445) * (u.edge == null ? 1 : smooth((u.edge - 2) / 3))
    const back = 1.077 - 0.792 * side + 0.037 * cos(phase)
    u = progress(q, path, s - back)
    limits = boundsAt(q, u.along)
  }
  const offset = sectionOffset(u, limits, which, duet, phase)
  return beside(q, u, offset)
}
function inRange(bounds, x, z, r) {
  return bounds[0] <= x + r && bounds[1] <= z + r && bounds[2] >= x - r && bounds[3] >= z - r
}
export function footDistrict(walks = blockWalks()) {
  const belts = []
  let residents = 0
  for (let q of walks) {
    for (let [i, path] of q.paths.entries()) {
      const people = groups(q, path, i)
      belts.push({ q, path, people })
      for (let a of people) residents += a.actors.length
    }
  }
  function visit(x, z, r, t, sun, delay, take, remember = false) {
    for (let { q, path, people } of belts) {
      if (!inRange(q.box, x, z, r + 2)) continue
      for (let g of people) {
        let present = g.choice <= 0.36 + 0.64 * sun
        if (!remember && !present) continue
        const pause = delay?.(g.seed, t)
        const rate = pace(g, t - (pause?.lag || 0))
        const s = g.origin + rate.s
        const duet = g.actors.length > 1
        const phase = t * 0.51 + g.early
        const where = blockPosition(q, path, s, 0, duet, phase)
        if (abs(where.x - x) > r + 2 || abs(where.z - z) > r + 2) continue
        if (remember) {
          // Keep the cast of a near street during a sunset or a
          // time-lapse. New arrivals at the edge of town take on
          // the lower footfall of the evening shift.
          const cut = Math.max(1, r - 5.742)
          if (t - g.seen < 1.61 && t >= g.seen && (where.x - x) ** 2 + (where.z - z) ** 2 < cut * cut)
            present = g.present
          g.seen = t
          g.present = present
          if (!present) continue
        }
        const speed = rate.speed * (pause?.speed ?? 1)
        const turn = rate.shop * 0.41
        for (let j = 0; j < g.actors.length; j++) {
          const pos = j ? blockPosition(q, path, s, j, true, phase) : where
          const d = (pos.x - x) ** 2 + (pos.z - z) ** 2
          if (d > r * r) continue
          const look = duet ? (j ? -1 : 1) * 0.417 * smooth(0.27 + 0.75 * sin(0.677 * t + g.early)) : turn
          take({
            ...pos,
            group: g,
            which: j,
            actor: g.id + j,
            id: g.actors[j],
            speed,
            look,
            shop: rate.shop,
            day: g.choice,
            at: s,
            time: t + g.early + j * 0.683,
            zone: q,
          })
        }
      }
    }
  }
  return { walks, belts, residents, visit }
}
