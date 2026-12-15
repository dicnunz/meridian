// Smooth an obstacle envelope with bounded first derivative around
// every closed route. Pull in both directions before crossing a knot.
// This is a one-dimensional max-plus distance transform. Thin local
// peaks cannot produce sudden changes of pitch at motorway speeds.
import { ground, mod } from '../land.js'
import { routes, alignment, knots, calls } from './plans.js'
const { abs, max, round, floor, ceil } = Math
const limit = 0.0603
const settle = 545
const shoulder = 128
const clearance = 23.35

function heights(route, exits) {
  const plan = alignment(route, exits)
  const n = ceil(route.length / 9.08)
  const step = route.length / n
  const levels = new Float64Array(n)
  const grade = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const { x, z, dx, dz } = plan(step * i)
    const left = ground(x - 17 * dz, z + 17 * dx)
    const right = ground(x + 17 * dz, z - 17 * dx)
    const peak = max(left, right, ground(x, z))
    levels[i] = max(18.1, peak + clearance)
  }
  return { route, levels, grade, step, n, plan, stacks: [] }
}
function tighten(r) {
  const { levels, n, step } = r
  const drop = step * limit
  let top = 0
  for (let j = 0; j < 2 * n; j++) {
    const i = j % n
    levels[i] = top = max(levels[i], top - drop)
  }
  for (let j = 2 * n - 1; j >= 0; j--) {
    const i = j % n
    levels[i] = top = max(levels[i], top - drop)
  }
}
function average(values, span) {
  const n = values.length
  const work = new Float64Array(n)
  const m = 2 * span + 1
  let sum = 0
  for (let j = -span; j <= span; j++) sum += values[mod(j, n)]
  for (let j = 0; j < n; j++) {
    work[j] = sum / m
    sum += values[(j + span + 1) % n] - values[(n + j - span) % n]
  }
  values.set(work)
}
function finish(r) {
  const { levels, n, step, grade } = r
  for (let s of [6, 4, 3]) average(levels, s)
  for (let i = 0; i < n; i++) {
    grade[i] = (0.5 * (levels[(i + 1) % n] - levels[(n + i - 1) % n])) / step
  }
  // Cubic Hermite interpolation returns a continuous slope even
  // under the chassis or on the seam between the two half-globes.
  r.height = (s) => {
    let u = mod(s, r.route.length) / step
    let q = floor(u),
      a = q % n,
      b = (q + 1) % n
    const f = u - q,
      g = 1 - f
    return (
      levels[a] +
      f * f * (3 - 2 * f) * (levels[b] - levels[a]) +
      step * f * g * (g * grade[a] - f * grade[b])
    )
  }
}
function join(r, u) {
  const a = round((u - settle - shoulder) / r.step)
  const b = round((u + settle + shoulder) / r.step)
  const bank = {
    u,
    a,
    b,
    peak() {
      let h = 0
      for (let i = a; i <= b; i++) h = max(h, r.levels[i])
      return h
    },
    fill(y) {
      let changed = false
      for (let i = a; i <= b; i++)
        if (y > r.levels[i] + 0.000001) {
          r.levels[i] = y
          changed = true
        }
      return changed
    },
  }
  r.stacks.push(bank)
  return bank
}
function crossHeight(k) {
  let h = 0
  // Cover the ramps of the outside turns as well as each inner loop.
  for (let i = -26; i <= 26; i++)
    for (let j = -26; j <= 26; j++) {
      const u = i * 20,
        v = j * 20
      if (abs(u) > 245 && abs(v) > 245) continue
      h = max(h, ground(k.x + u, k.z + v))
    }
  return h + clearance
}
export function profiles(exits = calls) {
  const data = routes.map((r) => heights(r, exits))
  const links = knots.map((k) => ({
    a: join(data[k.ring], k.h),
    b: join(data[3], k.v),
    low: crossHeight(k),
  }))
  for (let n = 0; n < 16; n++) {
    for (let route of data) tighten(route)
    let changed = false
    for (const { a, b, low } of links) {
      const y = max(low, a.peak(), b.peak() - 11.8)
      if (a.fill(y)) changed = true
      if (b.fill(y + 11.8)) changed = true
    }
    if (!changed) break
  }
  for (const r of data) finish(r)
  return data
}
