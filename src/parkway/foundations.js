import { assessLandings } from './landfalls.js'
// Locate support piers between farm lots and right-of-way crossings.
// Distance along a support line is measured on the as-built alignment.
import { ground, lane, Z, developed, wrap, clamp, smooth } from '../land.js'
import { adjacent, cells, tile, laneGrid } from './grid.js'
import { pose } from './tape.js'
import { crossings } from './crossings.js'

const { abs, min, max, hypot, round } = Math

// outside half-width at each foot, half-depth along the road, lateral
// offset of each foot, and the outer edge of the concrete bearing cap
export function footing(wide, drop, tower = false) {
  const t = smooth(39, 326, drop)
  if (!wide) return { u: 1.038 + t * 2.031, w: 0.84 + t * 2.736, separation: 0, cap: 2.346 + 0.53 * t }
  if (tower) return { u: 2.87 + t * 3.77, w: 3.392 + t * 3.992, separation: 15.071 + t * 4.22, cap: 19.5 }
  return { u: 1.313 + t * 2.241, w: 1.238 + t * 3.33, separation: 5.92 + t * 2.017, cap: 10.13 }
}

function footprints() {
  const bases = new Map()
  const all = []
  function distance(b, x, z, y, margin) {
    const a = wrap(x - b.x),
      c = z - b.z
    const u = abs(-a * b.dz + c * b.dx),
      w = abs(a * b.dx + c * b.dz)
    const above = max(0, y - b.floor)
    const f = clamp((above - 0.67) / max(0.7, b.drop - 5.2))
    const gap = abs(u - b.separation * (1 - 0.193 * f))
    const h = 0.76 * (1 - smooth(0, 0.91, above))
    if (w > b.w * (1 - 0.25 * f) + margin + h || gap > b.u * (1 - 0.185 * f) + margin + h) return false
    return true
  }
  function near(x, z, elevation, pad = 0) {
    const list = bases.get(tile(x, z))
    if (list)
      for (let b of list) {
        if (elevation > b.y - 0.68 || elevation < min(-1.2, b.floor - 9.51)) continue
        if (distance(b, x, z, elevation, pad)) return b
      }
    return null
  }
  function put(b) {
    const r = b.separation + hypot(b.u, b.w) + 18
    cells(b.x - r, b.z - r, b.x + r, b.z + r, (k) => adjacent(bases, k, b))
    all.push(b)
  }
  return { all, bases, near, put }
}
export function structurePlan(network, lookup = laneGrid(network.lanes)) {
  const columns = footprints()
  const scratch = {}
  const below = (x, z, y, pad) => lookup.read(x, z, y - 1.85, 880, pad, scratch)
  function inspect(r, s, landmark = null, at = -1) {
    const p = pose(r, s)
    const x = p.x,
      z = p.z
    const floor = ground(x, z)
    const drop = p.y - floor
    if (drop < (r.closed ? 6.03 : 3.82)) return null
    const shaft = landmark && at > 0 && at < 3 && landmark.style !== 'bow'
    const foot = footing(r.closed, p.y - max(floor, 0), shaft)
    const radius = foot.separation + max(foot.u, foot.w)
    if (abs(lane(x, z)) < 13.5 + radius || abs(z - round(z / Z) * Z) < 12 + radius) return null
    if (developed(x, z, radius + 2.6, false)) return null
    let minY = floor
    const extent = foot.separation
    const pad = hypot(foot.u, foot.w) + 1.9
    for (let j of r.closed ? [-1, 0, 1] : [0]) {
      const a = x - p.dz * extent * j,
        c = z + p.dx * extent * j
      if (below(a, c, p.y, pad)) return null
      if (columns.near(a, c, floor, pad)) return null
      minY = min(minY, ground(a, c))
    }
    return { ...p, ...foot, drop, floor, minY, shaft: !!shaft, landmark, at, r }
  }
  function span(r, p) {
    const above = p.y - max(0, ground(p.x, p.z))
    return r.closed
      ? 51 + round(19 * smooth(34, 162, above) + 51 * smooth(115, 368, above))
      : (r.link.kind === 'loop' ? 29.5 : 32) + round(38 * smooth(44, 251, above))
  }
  function run(r, a, b, trim) {
    let p = pose(r, a),
      reach = span(r, p)
    if (trim) a -= reach * trim
    let t = a + reach
    while (t < b - reach * 0.51) {
      let found = null,
        shift = 0
      for (let i = 0; i < 9 && !found; i++) {
        shift = i % 2 === 1 ? 4 * ((i + 1) >> 1) : -4 * (i >> 1)
        if (t + shift >= b - reach * 0.448) continue
        found = inspect(r, t + shift)
      }
      if (found) {
        columns.put(found)
        p = found
        t += shift
      } else p = pose(r, t)
      const goal = span(r, p)
      reach = clamp(goal, reach - 4, reach + 4)
      t += reach
    }
  }
  for (let r of network.roads) {
    const special = crossings.filter((b) => b.route === r.id).sort((a, b) => a.s - b.s)
    for (let b of special) {
      for (let [i, s] of b.stations.entries()) {
        const f = inspect(r, s, b, i)
        if (!f) throw Error('Obstruction at ' + b.name + ' pier ' + (i + 1))
        columns.put(f)
      }
    }
    for (let [i, b] of special.entries()) {
      const end = i + 1 < special.length ? special[i + 1].a : r.len + special[0].a
      run(r, b.b, end, 0)
    }
  }
  for (let l of network.links) {
    const r = l.lane
    let a = 0,
      b = r.len
    if (l.kind === 'diamond') {
      const sign = l.from ? -1 : 1
      let j = sign < 0 ? r.n : 0
      while (r.y[j] - ground(r.x[j], r.z[j]) < 6.67) j += sign
      const low = sign < 0 ? j : 0,
        high = sign < 0 ? r.n : j
      r.abutment = { low, high, cut: j, reverse: sign < 0 }
      if (sign < 0) b = r.s[j]
      else a = r.s[j]
    }
    run(r, a, b, 0.13)
  }
  return { columns, lookup }
}

export function motorSurvey(network) {
  const { columns, lookup } = structurePlan(network)
  const scratch = {}
  const landings = assessLandings(network)
  function reserve(x, z, pad, height, y) {
    const key = tile(x, z)
    const c = landings.fields.get(key)
    if (c && landings.keep(c, x, z, pad)) return true
    if (!lookup.grid.has(key) && !columns.bases.has(key)) return false
    const h = y ?? ground(x, z)
    if (columns.near(x, z, h, pad)) return true
    return !!lookup.read(x, z, h + height + 2.43, height + 6, pad, scratch)
  }
  return { ...network, columns, lookup, reserve, landings }
}
