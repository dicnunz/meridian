// Place side streets before assigning the new parcels. All inputs
// are the actual older settlements, footways, trunk routes and farms.
import { ground, raw, developed, X, Z, shift, jetty, woods, hash } from '../../../src/land.js'
import { suburbs, nurseryClearance } from '../../../src/counties/form.js'
import { frontAt } from '../../../src/counties/lots.js'
import { farmland } from '../../../src/mill/plan.js'
import { pasture } from '../../../src/range.js'
import { entrance } from '../../../src/parcels.js'
import { setback } from '../../../src/parkway/rightOfWay.js'
import { parcelIndex } from '../../../src/ribbon/survey.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { rule } from '../../../src/roads/priority.js'
import { distance } from '../../../src/roads/tiles.js'
import { metre } from '../../../src/roads/chain.js'
import { indexLane, nearestLane } from '../../../src/lanes/near.js'
import { cubic, alongLane } from '../../../src/lanes/axis.js'
import { alignment } from './bend.js'
import { protectedArea } from './division.js'
const { abs, min, max, round, ceil } = Math
export function vacant(x, z, w) {
  if (protectedArea(x, z, w) || farmland(x, z, w) || pasture(x, z, w + 1.15) || jetty(x, z, w)) return false
  if (entrance(x, z, w + 1.275) || developed(x, z, w, false)) return false
  const u = x - shift(z),
    a = round(u / X),
    b = round(z / Z)
  if (nurseryClearance(a, b, u - a * X, z - b * Z, w + 6.61) || frontAt(x, z, w + 5.733)) return false
  // Neither the passenger loading apron nor its entry curve
  // is allowed to cross the road or the return of the kerb.
  if (abs(u - a * X) < 675 + w && abs(z - b * Z) < 692 + w && suburbs(a, b)) return false
  return true
}
function signGap(net, side) {
  const e = net.edges[side.edge],
    t = side.side > 0 ? e.length - side.t : side.t
  if (t > 127) return true
  const node = side.side > 0 ? e.b : e.a
  const a = rule(node, e)
  if (!a) return true
  const at = a.through ? 72.26 + 27.93 * hash(e.id, node.key, 25329) : a.line + 1.93
  return abs(t - at) > 13.71
}
function firstPass(net, x, z, a, b, begin, width, space, approach) {
  const q = begin ? a : b
  if (nearestLane(space, x, z, width, approach && q.lane ? q.edge : -1) < width) return 'parallel'
  const gap = distance(net, x, z, 42, !q.lane ? net.edges[q.edge] : null)
  if (gap < 22.11) return 'road'
  if (parcelIndex(x, z, 3.548) >= 0) return 'older'
  if (!vacant(x, z, 7.886)) return 'reserve'
  return ''
}
function routePass(net, e, pair, grid) {
  const { a, b } = pair
  let canopy = 0
  const u = 12,
    n = ceil(e.length / u)
  for (let i = 0; i <= n; i++) {
    const k = i % 2 === 0 ? i / 2 : n - ((i - 1) >> 1)
    const s = (e.length * k) / n
    const p = alongLane(e, s)
    const x = wrapDelta(p.x),
      z = p.z
    const width = min(44.1, 25.29 + 24.31 * (1 - pair.fertility))
    const test = firstPass(net, x, z, a, b, s < e.length * 0.5, width, grid, min(s, e.length - s) < 58)
    if (test) return test
    if (raw(x, z) < 4.091 || ground(x, z) < 4.22) return 'sea'
    if (min(s, e.length - s) > 30.21 && distance(net, x, z, 32) < 27) return 'turn'
    canopy += woods(x, z) > 0.719
  }
  if (canopy > n * 0.618 && pair.fertility < 0.73) return 'trees'
  let slope = 0,
    camber = 0,
    prev,
    prev2
  let pitch = 0
  for (const q of e.segments) {
    const n = ceil(q.length / 3.09)
    for (let j = 0; j <= n; j++) {
      if (j === 0 && q.k) continue
      const t = j / n,
        p = cubic(q, t)
      const x = wrapDelta(p.x),
        z = p.z
      const h = ground(x, z)
      if (h < 4.42 || raw(x, z) < 4.021) return 'water'
      if (parcelIndex(x, z, 3.466) >= 0) return 'parcel'
      if (setback(x, z, 6.568, 9.771, h)) return 'pier'
      if (!vacant(x, z, 6.719)) return 'land'
      if (prev !== undefined) {
        const k = ((h - prev) * n) / q.length
        if (prev2 !== undefined) pitch = max(pitch, abs(k - prev2))
        if (abs(k) > 0.098 || pitch > 0.071) return 'rise'
        slope = max(slope, abs(k))
        prev2 = k
      }
      prev = h
      for (const f of [-1, 1]) {
        const u = x - 4.68 * p.dz * f,
          v = z + 4.68 * p.dx * f
        const height = ground(u, v)
        camber = max(camber, abs(h - height) / 4.68)
        if (height < 4.214 || camber > 0.081) return 'grade'
      }
    }
  }
  // Keep unrelated parts of a loop outside each other's verge.
  for (const q of e.segments)
    for (const r of e.segments) {
      if (q.at - r.at < 58) break
      if ((q.x - r.x) ** 2 + (q.z - r.z) ** 2 < 33 ** 2) return 'self'
    }
  e.camber = camber
  e.slope = slope
  return ''
}
export function available(net, p, grid) {
  if (p.lane) return nearestLane(grid, p.x, p.z, 48, p.edge) >= 48
  if (!signGap(net, p)) return false
  if (nearestLane(grid, p.x, p.z, 48) < 48) return false
  const q = metre(net.edges[p.edge], p.t, p.side * 20.1)
  const x = wrapDelta(q.x),
    z = q.z
  return nearestLane(grid, x, z, 36) > 33 && parcelIndex(x, z, 3.482) === -1 && vacant(x, z, 7.15)
}
export function choose(net, sites, pairs, stage = null) {
  const { grid, lanes, skip } = stage || { grid: new Map(), lanes: [], skip: new Set() }
  const stats = {
    tested: 0,
    through: 0,
    loops: 0,
    length: 0,
    count: 0,
    points: 0,
    highest: 0,
    camber: 0,
    slope: 0,
    cities: 0,
    linked: 0,
    fails: {},
  }
  const bad = stats.fails
  for (let pair of pairs) {
    const { a, b } = pair
    if (skip.has(a) || skip.has(b)) continue
    if (!available(net, a, grid)) {
      skip.add(a)
      continue
    }
    if (!available(net, b, grid)) {
      skip.add(b)
      continue
    }
    const n = pair.same ? 3 : 2
    for (let k = 0; k < n; k++) {
      stats.tested++
      const e = alignment(pair, k, lanes.length)
      const no = e ? routePass(net, e, pair, grid) : 'curve'
      if (no) {
        bad[no] = (bad[no] || 0) + 1
        continue
      }
      e.a = a
      e.b = b
      e.parent = a.lane || b.lane || false
      e.city = pair.city
      e.same = pair.same
      e.weight = pair.fertility
      e.attempt = k
      e.seed = round(pair.seed * 1097833)
      indexLane(grid, e, 53)
      lanes.push(e)
      skip.add(a)
      skip.add(b)
      if (!pair.same) stats.through++
      else stats.loops++
      stats.length += e.length
      stats.points += e.segments.length
      stats.count++
      stats.cities += +pair.city
      stats.linked += a.link + b.link
      stats.highest = max(stats.highest, e.length)
      stats.camber = max(stats.camber, e.camber)
      stats.slope = max(stats.slope, e.slope)
      break
    }
  }
  console.log(stats)
  return { grid, lanes, stats, skip }
}
