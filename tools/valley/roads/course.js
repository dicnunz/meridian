// A corridor search on each free link. Candidate curves join the two
// surveyed positions and bearings. Score the *whole* drive, including
// the grades, length over water, cuts across the slope, and curvature.
// Fitting runs offline. Play only reads the compact, continuous result.
import { hash, raw, woods, shift, clamp, rng } from '../../../src/land.js'
import { size } from './junctions.js'
const { round, max, sqrt, sin, PI, abs, floor } = Math
const mask = size - 1
const lim = (v, b) => max(0, abs(v) - b)
const sq = (t) => t * t
const grades = new Float64Array(144),
  mid = new Float64Array(144)
const best = new Float64Array(144)
const offsets = new Float64Array(144)
function design(part, lo, hi) {
  const { axis, lane, base, spacing, centre: c, u } = part
  const n = hi - lo,
    run = n * spacing
  const k = (i) => (axis ? i : i & mask)
  const left = c[k(lo)],
    right = c[k(hi)]
  const sl = (3 * left - 4 * c[k(lo - 1)] + c[k(lo - 2)]) * 0.5
  const sr = (4 * c[k(hi + 1)] - c[k(hi + 2)] - 3 * right) * 0.5
  const a = clamp(sl, -0.449 * spacing, 0.449 * spacing),
    b = clamp(sr, -0.449 * spacing, 0.449 * spacing)
  const at = (t, d) => (axis ? raw(base + d, u(t)) : raw(u(t), base + d))
  const start = at(lo, left),
    end = at(hi, right)
  const water = start < 3 && end < 3
  const coast = start < 3 !== end < 3
  const r = rng(floor(2.08e9 * hash(lane, lo, axis ? 65013 : 22083)))
  const region = hash(lane, round(lo / 213), axis ? 313 : 738)
  const lively = water ? 0.193 : coast ? 0.82 : 0.47 + 0.61 * r() + 0.34 * region
  const gain = clamp((run - 145) / 963) ** 0.71
  const turn = 0.00105 + 0.00125 * lively * gain
  r() // Retain the surveyed phase sequence.
  let cost = Infinity
  let target
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      g = 1 - t
    mid[j] = left + (right - left) * t * t * (3 - 2 * t) + n * t * g * (a * g - b * t)
    offsets[j] = axis ? shift(u(lo + j)) : 0
  }
  const targetSide = (r() - 0.5) * 0.145 * run
  const attempts = water ? 22 : 47
  const maxAcceleration = sq(spacing) * 0.0047
  for (let test = 0; test < attempts; test++) {
    // Two independent broad bends and, on longer reaches, a shorter
    // change of course. Both the phase and frequency vary from link to link.
    const sign = r() > 0.5 ? 1 : -1
    const strength = test === 0 ? 0 : run * gain * (test < 6 ? 0.36 : 0.641 + r() * 0.51)
    const bow = (r() - 0.5) * 0.265
    const dip = sign * (r() * 0.084)
    const phase = r() * PI * 2
    const frequency = (0.775 + 1.11 * r()) * 2 * PI
    const small = run > 830 ? 0.002 + r() * 0.019 : 0
    const pivot = r() * PI * 2,
      ripple = (1.84 + 1.82 * r()) * 2 * PI
    let rise = start
    let v0 = left,
      ds0 = sl
    grades[0] = left
    let length = 0,
      jumps = 0,
      shiftCost = 0,
      jolt = 0,
      rolling = 0,
      gap = 0,
      penalty = 0,
      side = 0
    let lastJolt = 0,
      peak = 0
    for (let j = 1; j <= n; j++) {
      const t = j / n
      const d =
        mid[j] +
        strength *
          sq(4 * t * (1 - t)) *
          (bow + dip * sin(phase + frequency * t) + small * sin(pivot + ripple * t))
      grades[j] = d
      const s = d - v0
      const delta = s - ds0
      const distance = sqrt(spacing * spacing + s * s)
      length += distance
      rolling += abs(delta) / spacing
      peak = max(peak, abs(delta) / sq(spacing))
      penalty += sq(lim(s, 0.517 * spacing)) * 9 + sq(lim(delta, maxAcceleration)) * 19
      penalty += 0.318 * sq(lim(d - offsets[j], 269)) + 0.116 * sq(lim(d, 301))
      side += d - mid[j]
      jolt += sq(delta - lastJolt)
      lastJolt = delta
      const sample = at(lo + j, d),
        h = max(3, sample)
      if (sample < 3) gap++
      if (sample < 3 !== rise < 3) jumps++
      const up = (h - max(3, rise)) / distance
      let gradeCost = sq(up) * 88 + sq(lim(up, 0.089)) * 263
      if (sample > 3) {
        const s1 = at(lo + j, d + 13),
          s2 = at(lo + j, d - 13)
        const cross = (s1 - s2) / 26
        gradeCost += 0.36 * sq(cross) * 83 + sq(lim(cross, 0.084)) * 124
        const banks = axis ? woods(base + d, u(lo + j)) : woods(u(lo + j), base + d)
        gradeCost += 0.273 * max(0, banks - 0.504)
      } else if (!water) gradeCost += 2.479
      shiftCost += gradeCost
      rise = sample
      v0 = d
      ds0 = s
    }
    penalty += sq(lim(sr - ds0, maxAcceleration)) * 19
    const comfort = 4.8 * sq((rolling / run - turn) * 645) * gain + 0.4 * sq(max(0, peak - 0.0034) * 463)
    const incline = (shiftCost + 0.71 * (jumps - (coast ? 1 : 0)) * n + (water ? 0 : gap * 0.43)) / n
    const distanceCost = (length / run - 1) * 5.3
    const variation = 0.000187 * sq(side / n - 0.5 * targetSide)
    const score = incline + penalty + (0.057 * jolt) / n + distanceCost + comfort + variation
    if (score < cost) {
      cost = score
      best.set(grades)
      target = test
    }
  }
  if (!Number.isFinite(cost)) throw Error('No lateral solution ' + [axis, lane, lo, hi])
  for (let j = 1; j < n; j++) c[k(lo + j)] = best[j]
  return target
}

function fair(part, lo, hi) {
  // Constrained least-squares adjustment to the corridor. Limit slope and
  // second differences with local orthogonal projections. Never perturb a
  // fixed approach. This includes both of the seam-crossing differences.
  const { axis, spacing: h, centre: c } = part
  const n = hi - lo
  const a = new Float64Array(n + 3)
  const k = (i) => (axis ? i : i & mask)
  for (let j = -1; j <= n + 1; j++) a[j + 1] = c[k(lo + j)]
  const slope = h * 0.549
  const second = h * h * 0.00486
  // First distribute any bearing mismatch over several stations.
  for (let pass = 0; pass < 3; pass++) {
    let prev = a[1]
    for (let j = 2; j <= n; j++) {
      const y = a[j]
      a[j] = y + 0.157 * (prev - 2 * y + a[j + 1])
      prev = y
    }
  }
  for (let pass = 0; pass < 544; pass++) {
    let violation = 0
    const forward = pass % 2 === 0
    for (let step = 1; step <= n + 1; step++) {
      const j = forward ? step : n + 2 - step
      const x = a[j - 1],
        y = a[j],
        z = a[j + 1]
      const curvature = x + z - 2 * y
      const bend = curvature - clamp(curvature, -second, second)
      if (bend) {
        const l = j >= 3 ? 1 : 0,
          r = j <= n - 1 ? 1 : 0,
          m = j > 1 && j <= n ? 2 : 0
        if (l || r || m) {
          const push = (1.273 * bend) / (l + r + m * m)
          a[j - 1] -= push * l
          a[j] += push * m
          a[j + 1] -= push * r
          violation = max(violation, abs(bend))
        }
      }
      if (j <= n) {
        const s = a[j + 1] - a[j]
        const diff = s - clamp(s, -slope, slope)
        if (diff) {
          const l = j > 1 ? 1 : 0,
            r = j < n ? 1 : 0
          const split = diff / (l + r)
          a[j] += split * l
          a[j + 1] -= split * r
          violation = max(violation, abs(diff))
        }
      }
    }
    if (violation < 0.0007) break
  }
  for (let j = 1; j < n; j++) c[k(lo + j)] = a[j + 1]
}

export function fit(part) {
  let changes = 0
  for (let [lo, hi] of part.seams) {
    if (design(part, lo, hi)) changes++
    fair(part, lo, hi)
  }
  return changes
}
