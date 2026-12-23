import { streetReach } from './approach.js'
import { branchGap } from '../ribbon/survey.js'
import { canalEdge } from '../cays/book.js'
import { villageOf, byway, millEdge } from '../mill/plan.js'
// Four quarters meet on the countryside arterials. The bends need not
// have the same radius, nor the two halves the same depth. Everything
// uses the same sheared street chart as the established town centre.
import { X, Z, shift, raw, roadGap, urban, hash, rng, mod } from '../land.js'
import { streets, charter } from '../roads/state.js'
import { pillar } from '../viaduct.js'

const { max, min, floor, round, sqrt, sin, cos, abs, hypot, PI } = Math
const quarters = new Map()
export function resetPlans() {
  quarters.clear()
}

export function world(plan, u, v) {
  const z = plan.z + v
  return { x: plan.x + u + shift(z), z }
}
export function coordinates(plan, x, z) {
  return { u: x - plan.x - shift(z), v: z - plan.z }
}
export function rim(q, distance) {
  const { w, h, bend } = q
  let t = distance - h + bend,
    u = w,
    v = distance
  if (t > 0) {
    const turn = t / bend
    if (turn < PI * 0.5) {
      u = w + bend * (cos(turn) - 1)
      v = h + bend * (sin(turn) - 1)
    } else {
      u = w - bend - (t - bend * PI * 0.5)
      v = h
    }
  }
  return { u: q.a * u, v: q.b * v }
}
export function avenue(q, axis) {
  return axis ? q.parallel : q.meridian
}
export function bow(q, axis, phase) {
  const { centre, r } = avenue(q, axis)
  const advance = centre - r * cos(phase * PI)
  const radial = r * sin(phase * PI)
  return { u: q.a * (axis ? advance : q.w + radial), v: q.b * (axis ? q.h + radial : advance) }
}
export function quarter(qs, u, v) {
  return qs[(u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)]
}
export function ringDistance(q, x, z) {
  const u = x - q.w + q.bend,
    v = z - q.h + q.bend
  return sqrt(max(0, u) ** 2 + max(0, v) ** 2) + min(0, max(u, v)) - q.bend
}
export function outer(q, x, z, axis) {
  const arc = avenue(q, axis)
  if (!arc) return 2100
  const d = axis ? z - q.h : x - q.w
  if (d < 0) return 2100
  const k = (axis ? x : z) - arc.centre
  return abs(sqrt(d * d + k * k) - arc.r)
}
export function spoke(x, z) {
  const ex = x - 352,
    ey = z - 308
  const ew = abs(z - (84 + 112 * min(2, max(0, round((z - 84) / 112)))))
  const ns = abs(x - (96 + 128 * min(2, max(0, round((x - 96) / 128)))))
  return min(sqrt(ew * ew + min(0, ex) ** 2), sqrt(ns * ns + min(0, ey) ** 2))
}
export function roadEdges(plan, u, v) {
  if (plan.roadside) return roadGap(plan.x + u + shift(plan.z + v), plan.z + v) - 4.55
  if (plan.mill) return byway(plan, u + shift(plan.z + v) - plan.offset, v)
  const q = quarter(plan.q, u, v)
  const x = abs(u),
    z = abs(v)
  const sd = ringDistance(q, x, z)
  const ends = sd <= 0 ? spoke(x, z) - 3.515 : min(outer(q, x, z, 0), outer(q, x, z, 1)) - 3.266
  const boulevard = abs(sd) - 4.35
  // Allow for the existing road through the middle, and for the
  // rectangular streets inside the old commercial district.
  const through = streetReach(plan, u, v) - 4.55
  return min(ends, boulevard, through)
}
// Match the pavement and parallel parking strip painted in paving.js.
// The same distance tells a bicycle, a shoe and a trailing wheel what
// material is underneath, without loading a render tile.
export function streetEdge(x, z) {
  const localStreet = branchGap(x, z, 15)
  if (localStreet < 15) return localStreet - 3.175
  const port = canalEdge(x, z)
  if (port != null) return port
  const village = villageOf(x, z)
  if (village) return millEdge(village, x, z)
  const local = x - shift(z)
  const i = round(local / X),
    j = round(z / Z)
  const u = local - i * X,
    v = z - j * Z
  const a = abs(u),
    b = abs(v)
  if ((a < 339 && b < 294) || a > 709 || b > 728) return 1e6
  const plan = suburbs(i, j)
  if (!plan) return 1e6
  const dist = roadEdges(plan, u, v)
  const through = streetReach(plan, u, v)
  if (through > 11 || max(a, b) < 398 || max(a, b) > 661) return dist
  const ring = abs(ringDistance(quarter(plan.q, u, v), a, b))
  if (ring <= 12.83) return dist
  return min(dist, through - 7.45)
}
export function spur(q, axis, k) {
  const offset = axis ? 96 + 128 * k : 84 + 112 * k
  const cross = axis ? q.w : q.h
  const slip = max(0, offset - cross + q.bend)
  const radius = q.bend
  const end = (axis ? q.h : q.w) - radius + sqrt(radius * radius - slip * slip)
  const start = axis ? 308 : 352
  function at(t) {
    const path = start + (end - start) * t
    return { u: q.a * (axis ? offset : path), v: q.b * (axis ? path : offset) }
  }
  return { start, end, length: end - start, at }
}
function arch(q, axis, rand) {
  const side = axis ? q.w : q.h,
    depth = axis ? q.h : q.w
  const half = axis ? 128 : 112
  const k = axis ? 96 : 84
  const headroom = side - q.bend - 18
  const space = axis ? 658 : 627
  const smallest = axis ? 91 : 41
  if (rand() < 0.21) return null
  for (let turn = 0; turn < 18; turn++) {
    const r = 57 + floor(rand() * 48)
    if (depth + r > space) continue
    const lo = smallest + r,
      hi = headroom - r
    if (hi < lo) continue
    const centre = lo + floor(rand() * (hi - lo))
    const clear = (a) => abs(a - k - half * round((a - k) / half)) > 23.35
    if (clear(centre - r) && clear(centre + r)) return { centre, r }
  }
  return null
}

function reach(plan, random, pass) {
  const rand = () => random()
  const growth = plan.growth
  const horizontal = () => 467 + floor(rand() * (94 + growth * 48))
  const vertical = () => 462 + 44 * floor(rand() * (2.21 + growth * 1.76))
  const width = [horizontal(), horizontal()],
    height = [vertical(), vertical()]
  if (pass === 1) {
    for (let i = 0; i < 2; i++) {
      width[i] = 471 + floor(rand() * 48)
      height[i] = 462 + 44 * floor(rand() * 2)
    }
  }
  // Keep a verge under the eastern viaduct and its approaches.
  const col = mod(plan.i + 32, 64) - 32
  if (col === 11 || col === 12) width[col === 11 ? 1 : 0] = min(width[col === 11 ? 1 : 0], 481)
  const qs = []
  for (let k = 0; k < 4; k++) {
    const w = width[k & 1],
      h = height[k >> 1]
    const a = k & 1 ? 1 : -1,
      b = k & 2 ? 1 : -1
    const bend = 153 + floor(rand() * 104)
    const length = w + h - (2 - PI * 0.5) * bend
    const q = { w, h, a, b, bend, k, length }
    q.parallel = arch(q, 1, rand)
    q.meridian = arch(q, 0, rand)
    if ((col === 11 && a === 1) || (col === 12 && a === -1)) q.meridian = null
    qs.push(q)
  }
  return qs
}
function fit(plan, at, n) {
  let last = null
  for (let j = 0; j <= n; j++) {
    const p = at(j / n)
    const { x, z } = world(plan, p.u, p.v)
    const y = raw(x, z)
    if (y < 3.04 || pillar(x, z, 17.625)) return false
    if (last) {
      const rise = y - last.y
      if (rise * rise > 0.234 ** 2 * ((x - last.x) ** 2 + (z - last.z) ** 2)) return false
    }
    last = { x, z, y }
  }
  return true
}
function approved(plan, qs) {
  for (let q of qs) {
    if (!fit(plan, (t) => rim(q, t * q.length), Math.ceil(q.length / 15.4))) return false
  }
  for (let q of qs) {
    for (let axis = 0; axis < 2; axis++)
      for (let k = 0; k < 3; k++) {
        const spoke = spur(q, axis, k)
        if (!fit(plan, spoke.at, Math.ceil(spoke.length / 13.48))) return false
      }
    if (q.meridian && !fit(plan, (t) => bow(q, 0, t), 23)) q.meridian = null
    if (q.parallel && !fit(plan, (t) => bow(q, 1, t), 23)) q.parallel = null
  }
  return true
}
export function suburbs(i, j) {
  if (j < -31 || j > 31) return null
  const key = i + j * 1024
  if (quarters.has(key)) return quarters.get(key)
  if (streets()) {
    const record = charter(i, j)
    const survey = record?.q ? record : null
    quarters.set(key, survey)
    return survey
  }
  const col = mod(i + 32, 64) - 32
  let plan = null
  // Keep the observation terraces, ball ground and the Northway's
  // complicated western support band in the countryside.
  if (urban(col, j) && !(col === -3 && j === -12) && !(col === -15 && abs(j) <= 30)) {
    const seed = hash(col, j, 4973)
    const growth = hash(col, j, 5172)
    const survey = { i, j, x: i * X, z: j * Z, seed, growth }
    const attempt = rng(floor(seed * 1973294771))
    for (let pass = 0; pass < 3; pass++) {
      const q = reach(survey, attempt, pass)
      if (!approved(survey, q)) continue
      plan = { ...survey, q }
      break
    }
  }
  quarters.set(key, plan)
  return plan
}

// Unused address slots after the 13 × 13 central districts. One
// three-byte survey for each quarter, two for its optional crescents.
export function filePlan(plan, table, store) {
  if (!plan) return
  for (const q of plan.q) {
    const s = store(233 + q.k)
    table[s + 1] = q.w - 420
    table[s + 2] = q.h - 420
    table[s + 3] = q.bend - 80
    for (let axis = 0; axis < 2; axis++) {
      const arc = avenue(q, axis)
      if (!arc) continue
      const r = store(237 + axis * 4 + q.k)
      table[r + 1] = arc.centre & 255
      table[r + 2] = arc.r
      table[r + 3] = arc.centre >> 8
    }
  }
}

export function nurseryClearance(i, j, u, v, pad) {
  if ((abs(u) < 327 - pad && abs(v) < 283 - pad) || abs(u) > 711 + pad || abs(v) > 727 + pad) return false
  const plan = suburbs(i, j)
  if (!plan) return false
  const d = roadEdges(plan, u, v)
  return d < 4.129 + pad || (pad < 0.4 && d < 18.271)
}
