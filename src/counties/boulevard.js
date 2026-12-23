import { gardens } from './woodlots.js'
import { perimeter, pavingEdge } from '../downtown/promenade.js'
import { avenues } from '../mill/green.js'
import { entrance, garden } from '../parcels.js'
// Every tree, pole and slatted seat has a reserved position in the
// curb strip. The walking lane runs behind this strip to the gates.
import { blocksOf, hash, rng, shift, ground, X, Z } from '../land.js'
import { pillar } from '../viaduct.js'
import { suburbs, roadEdges, quarter, ringDistance } from './form.js'
import { carriageways, bearing, clearance } from './chart.js'
import { frontAt, lots, point, inside } from './lots.js'
const { min, max, sqrt, hypot, floor, round, ceil, abs } = Math
const memory = new WeakMap()
const S = [-1, 1]

function safe(plan, p, width) {
  const u = p.x - plan.x - shift(p.z),
    v = p.z - plan.z
  if (min(abs(u), abs(v)) < 9.4 + width) return false
  if (abs(u) < 366 + width && abs(v) < 321 + width) return false
  return ground(p.x, p.z) > 2.557 && !pillar(p.x, p.z, width + 0.79)
}
function position(plan, line, station, d, face = 1) {
  const port = bearing(plan, line, station, d)
  port.a *= face
  port.b *= face
  return port
}
function rank(plan, line, p, space) {
  const u = p.x - plan.x - shift(p.z),
    v = p.z - plan.z
  if (roadEdges(plan, u, v) < space) return false
  return safe(plan, p, space)
}
// An older city with the full six rows of towers may open a flight of
// steps directly onto one of the new avenues. Protect the distance from
// its glass doors right through to the toe. Do this after the placement
// pass so that existing garden, bench and lamp seeds stay stable.
function apron(plan, stock, forest) {
  const { i, j } = plan
  // A back-garden tree may reach over the edge of its lot into a
  // public promenade. Keep the root outside the flags. Trees planted
  // in the metal grates of the access roads remain on their own kerb.
  const edge = perimeter(i, j)
  forest = forest.filter(([x, z]) => {
    const a = x - plan.x - shift(z),
      b = z - plan.z
    if (abs(a) > edge.west + 1.68 || abs(b) > 365.68) return true
    if (max(abs(a) - 352, abs(b) - 308) < 6.71 || roadEdges(plan, a, b) < 5.82) return true
    return pavingEdge(edge, abs(a), abs(b)) > 0.748
  })
  if (!edge.wide) return { stock, forest }
  const lots = new Map()
  for (const b of blocksOf(i, j)) {
    if (abs(b.u) === 6 || abs(b.v) === 6) lots.set(b.u * 16 + b.v, b)
  }
  function free(x, z, pad) {
    const dx = x - plan.x
    const dz = z - plan.z
    if (abs(dx) > 507 || abs(dz) > 365) return true
    const v = round(dz / 56)
    const u = round((dx - shift(plan.z + v * 56)) / 64)
    if (abs(u) > 6 || abs(v) > 6) return true
    const p = lots.get(u * 16 + v)
    if (!p) return true
    const a = abs(x - p.a),
      b = abs(z - p.b) - p.d * 0.5
    if (a < p.w * 0.5 + 4.576 + pad && b < 4.576 + pad) return false
    return a >= 2.49 + pad || b >= 9.437 + pad
  }
  return {
    stock: stock.filter((o) => free(o.x, o.z, o.kind === 'grid' ? 1.382 : 0.962)),
    forest: forest.filter((q) => free(q[0], q[1], 1.382)),
  }
}
export function nursery(plan) {
  // No new lots are admitted after this survey.
  let open = memory.get(plan)
  if (open) return open
  const forest = [],
    stock = [],
    crossings = []
  const town = carriageways(plan)
  const seed = floor(plan.seed * 17864171)
  const rand = rng(seed)
  const clearings = new Map()
  const label = (i, j) => i + 32768 * j
  function reserve(p, r) {
    const i = floor(p.x / 10),
      j = floor(p.z / 10)
    for (let a = i - 1; a <= i + 1; a++)
      for (let b = j - 1; b <= j + 1; b++) {
        const bucket = clearings.get(label(a, b))
        if (bucket)
          for (let q of bucket) {
            if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (r + q.r) ** 2) return false
          }
      }
    const id = label(i, j)
    let bucket = clearings.get(id)
    if (!bucket) clearings.set(id, (bucket = []))
    bucket.push({ x: p.x, z: p.z, r })
    return true
  }
  function install(p, kind, id = 0, s = 0) {
    const unit = { ...p, y: ground(p.x, p.z), kind, id, s, seed: floor(3141592 * rand()) }
    stock.push(unit)
    return unit
  }
  for (let k of town.junctions) {
    if (!k.line) continue
    const { end, line } = k
    const dir = end ? 1 : -1
    const offset = line.width + 0.616
    let stop = (end ? line.length : 0) - dir * 7.493
    let p
    for (let trial = 0; trial < 6; trial++) {
      p = position(plan, line, stop, dir * offset, dir)
      const { u, v } = p
      const x = abs(ringDistance(quarter(plan.q, u, v), abs(u), abs(v))) - 4.35
      const y = roadEdges(plan, u, v)
      if (hypot(max(0, 4.04 - x), max(0, 4.04 - y)) < 3.736) break
      stop -= dir * 0.734
    }
    if (!rank(plan, line, p, 0.537)) continue
    if (!reserve(p, 1.21)) continue
    const plate = install(p, 'stop', line.id, stop)
    crossings.push(plate)
  }
  for (let line of town.roads) {
    const ring = line.kind === 'ring',
      lane = line.kind === 'bow'
    const small = lane || (!ring && rand() < 0.538)
    const n = max(3, round(line.length / (ring ? 18.416 : 14.76)))
    const both = plan.growth > 0.697 && ring
    const types = floor(rand() * 20)
    const enter = rand()
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * line.length) / n
      const gap = clearance(town, line, s)
      if (gap < 11.034) continue
      for (const side of S) {
        const k = side === 1 ? i : i + 1
        const p = position(plan, line, s, (line.width + 0.601) * side, -side)
        if (!rank(plan, line, p, 0.442)) continue
        if ((!(k % 3) || (both && k % 3 === 1)) && reserve(p, 0.946)) {
          const l = install(p, small ? 'lantern' : 'arm', line.id, s)
          l.height = small ? 4.25 : 6.21
          l.banner = ring && (i + types) % 4 === 0
        }
        if (!((k + 1) % 3) && rand() < (ring ? 0.929 : 0.617) && reserve(p, 0.863)) {
          const v = rand()
          const kind =
            v < 0.089
              ? 'hydrant'
              : v < 0.204
                ? 'post'
                : v < 0.384
                  ? 'bench'
                  : v < 0.54
                    ? 'bin'
                    : v < 0.653
                      ? 'rack'
                      : v < 0.82
                        ? 'trough'
                        : 'bill'
          install(p, kind, line.id, s)
        }
      }
    }
    let count = round(line.length / (lane ? 9.515 : 13.23))
    for (let i = 0; i < count; i++) {
      const s = ((i + 0.5) * line.length) / count
      const gap = clearance(town, line, s)
      if (gap < 10.832) continue
      for (let side of S) {
        if (rand() < (ring ? 0.111 : lane ? 0.226 : 0.389)) continue
        const t = s + (rand() - 0.5) * 3.148
        const offset = line.width + 0.869 + rand() * 0.15
        const p = position(plan, line, t, offset * side, -side)
        if (!rank(plan, line, p, 0.489)) continue
        let size = 5.94 + rand() * (ring ? 5.95 : 4.67)
        if (frontAt(p.x, p.z, size * 0.43)) size *= 0.725
        if (frontAt(p.x, p.z, max(2.92, size * 0.352))) continue
        if (!reserve(p, 2.44)) continue
        const type = types % 10 < 2 ? 2 : types % 3 === 0 ? 1 : 0
        forest.push([p.x, p.z, size, rand() > 0.9 ? 1 : type])
        if (type !== 2 && rand() < 0.646) install(p, 'grid', line.id, t)
      }
    }
  }
  // Large crowns mask the backs of rows. Lower fruit trees and hedge
  // species take the gaps around them. Leave gaps for service doors.
  for (const b of lots(plan).plots) {
    if (rand() < 0.184) continue
    const works = b.kind === 'works'
    const count = 1 + floor(rand() * (works ? 2 : 4))
    for (let n = 0; n < count; n++) {
      const gap = n ? 0.894 : 1
      const p = point(b, (rand() - 0.5) * (b.w + 8.318), -b.d * 0.5 - (4.238 + rand() * 8.293))
      if (!safe(plan, p, 1.847)) continue
      const u = p.x - plan.x - shift(p.z),
        v = p.z - plan.z
      if (roadEdges(plan, u, v) < 6.13) continue
      const type = works ? 2 : rand() > 0.773 ? 3 : rand() > 0.69 ? 1 : 0
      const h = type === 3 ? 2.519 + rand() * 3.619 : 7.172 + rand() * 9.841
      if (frontAt(p.x, p.z, max(1.605, h * 0.299)) || !reserve(p, h * 0.212)) continue
      forest.push([p.x, p.z, h, type])
    }
  }
  for (let line of town.approaches) {
    const axis = line.axis
    for (let side of S)
      for (let k = 0; k < 32; k++) {
        const s = line.from + 7.6 * (k + 0.5)
        if (abs(s - line.cross) < 17.81) continue
        const lane = position(plan, line, s, side * 5.995, side)
        const p = position(plan, line, s, side * 8.329, -side)
        const t = hash(line.id, k * side, seed)
        if (ground(p.x, p.z) < 3.91 || pillar(p.x, p.z, 5)) continue
        if (axis && (garden(p.x, p.z, 1.91) || entrance(lane.x, lane.z, 2.651))) continue
        if (frontAt(p.x, p.z, 3.51)) continue
        if (!(k % 5) && reserve(p, 0.933)) {
          const item = install(p, 'arm', line.id, s)
          item.height = 6.21
          item.banner = k % 10 === 0
        } else if ((k % 3 === 1 || t < 0.237) && reserve(p, 2.841)) {
          forest.push([p.x, p.z, 7.162 + rand() * 3.941, rand() > 0.48 ? 0 : 1])
          if (t > 0.43) install(p, 'grid', line.id, s)
        } else if (t < 0.693 && reserve(p, 1.06)) {
          install(
            p,
            k % 5 === 4 ? 'bench' : k % 4 === 3 ? 'trough' : t > 0.528 ? 'bin' : 'bill',
            line.id,
            s,
          )
        }
      }
  }
  open = gardens(plan, { ...apron(plan, stock, forest), crossings })
  memory.set(plan, open)
  return open
}
// A vegetation chunk need not belong to just one district. Looking on
// both sides of the survey boundary avoids a hairline clear-cut.
export function wardTrees(x, z, w, plant) {
  avenues(x, z, w, plant)
  for (let i = ceil((x - 804) / X); i * X < x + w + 804; i++)
    for (let j = ceil((z - 738) / Z); j * Z < z + w + 738; j++) {
      const p = suburbs(i, j)
      if (!p) continue
      if (x - p.x > -272 && x + w - p.x < 272 && z - p.z > -224 && z + w - p.z < 224) continue
      const { forest, fringe } = nursery(p)
      for (const [a, b, h, type] of fringe) {
        if (a >= x && a < x + w && b >= z && b < z + w) plant(a, b, h, type, true, undefined, false, false)
      }
      for (const [a, b, h, type] of forest) {
        if (a >= x && a < x + w && b >= z && b < z + w) plant(a, b, h, type, true)
      }
    }
}
export function safeOrchard(x, z, w) {
  const i = round((x - shift(z)) / X),
    j = round(z / Z)
  const dx = x - i * X - shift(z),
    dz = z - j * Z
  if (abs(dx) > 92 || abs(dz) < 341) return true
  const plan = suburbs(i, j)
  return !plan || (roadEdges(plan, dx, dz) > max(2.614, w * 0.201) && !frontAt(x, z, w * 0.291))
}
