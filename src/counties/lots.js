import { approach, streetReach } from './approach.js'
import { headroom } from './stairs.js'
import { arcadeAt } from '../downtown/parade.js'
import { registerOutlets } from '../downtown/licenses.js'
import { millContact } from '../mill/works.js'
import { millBuilding } from '../mill/plots.js'
// Put the front of every building towards its own street. The way the
// grid bends on the cylinder matters, particularly at the shoulder of
// a rising road. Use the actual tangent, level each sill separately
// and give every projecting bay, cornice and garden room to breathe.
import { X, Z, ground, shift, rng, hash, wrap } from '../land.js'
import { address } from '../parcels.js'
import { pillar } from '../viaduct.js'
import { suburbs, quarter, ringDistance, rim, bow, spur, avenue, world, roadEdges } from './form.js'

const { max, min, abs, hypot, sqrt, floor, atan2, cos, sin, round, PI } = Math
const both = [-1, 1]
const key = (x, z) => floor(x / 38) + floor(z / 38) * 2048
const seen = new WeakMap()
function separation(u, v, x, z) {
  const along = abs(u.a * v.a + u.b * v.b),
    across = abs(u.a * v.b - u.b * v.a)
  return max(
    abs(x * u.a - z * u.b) - 0.5 * (u.w + v.w * along + v.d * across),
    abs(z * u.a + x * u.b) - 0.5 * (u.d + v.d * along + v.w * across),
  )
}
export function apart(u, v) {
  const x = u.x - v.x,
    z = u.z - v.z
  return max(separation(u, v, x, z), separation(v, u, x, z))
}
function insert(row, entry, r) {
  const n = floor((entry.x + r) / 38)
  const m = floor((entry.z + r) / 38)
  for (let i = floor((entry.x - r) / 38); i <= n; i++)
    for (let j = floor((entry.z - r) / 38); j <= m; j++) {
      const label = i + j * 2048
      const others = row.get(label)
      if (others) others.push(entry)
      else row.set(label, [entry])
    }
}
export function point(site, u, v) {
  return { x: site.x + site.a * u + site.b * v, z: site.z - site.b * u + site.a * v }
}
export function inside(site, x, z, pad = 0) {
  const dx = wrap(x - site.x),
    dz = z - site.z
  return (
    abs(dx * site.a - dz * site.b) < site.w * 0.5 + pad &&
    abs(dz * site.a + dx * site.b) < site.d * 0.5 + pad
  )
}
export function frontAt(x, z, margin = 0) {
  const rural = millBuilding(x, z, margin)
  if (rural) return rural
  const i = round((x - shift(z)) / X),
    j = round(z / Z)
  const u = x - i * X - shift(z),
    v = z - j * Z
  if ((abs(u) < 387 - margin && abs(v) < 342 - margin) || abs(u) > 711 + margin || abs(v) > 728 + margin)
    return
  const plan = suburbs(i, j)
  if (!plan) return
  if (!seen.has(plan) && roadEdges(plan, u, v) > 47 + margin) return
  const cell = lots(plan).row.get(key(x, z))
  if (cell) for (let b of cell) if (inside(b, x, z, margin)) return b
}
export function frontWall(x, y, z, r) {
  const b = frontAt(x, z, r) || arcadeAt(x, z, r)
  if (b?.kind === 'granary') return millContact(b, x, y, z, r)
  return !!b && y < b.y + b.h + 1.117 && y > b.min - 1
}
function footprint(plan, site, cottages) {
  const { x, z, w, d, a, b } = site
  const corner = site.r
  const u = x - plan.x - shift(z),
    v = z - plan.z
  if ((abs(u) < 396 && abs(v) < 356) || abs(v) > 703 || abs(u) > 683) return false
  if (pillar(x, z, corner + 7.75)) return false
  const col = ((plan.i % 64) + 64) % 64
  if ((col === 11 && x - plan.x + corner > 536) || (col === 12 && plan.x - x + corner > 536)) return false
  if (abs(u) < 184) {
    for (let home of cottages)
      if (abs(z - home.z) < corner + 13.928 && abs(x - home.x) < corner + 18.74) return false
  }
  let lo = Infinity,
    hi = -Infinity,
    across = 0,
    base = 0,
    front = 0
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const dx = i * w * 0.5,
        dz = j * d * 0.5
      const xx = x + dx * a + dz * b,
        zz = z - dx * b + dz * a
      const local = xx - plan.x - shift(zz),
        depth = zz - plan.z
      if (abs(local) < 416.93 && abs(depth) < 367.943) return false
      const clear = roadEdges(plan, local, depth)
      // Leave the parking strip and the walk behind it clear of corners,
      // even where the shop faces the next street around the bend.
      if (clear < 4.19 || streetReach(plan, local, depth) < 11.946) return false
      const y = ground(xx, zz)
      if (y < 3.1) return false
      if (j === 1) {
        if (i === -1) across = y
        else if (!i) front = y
        else if (abs(across - y) > 0.932) return false
      }
      if (!i && !j) base = y
      hi = max(y, hi)
      lo = min(y, lo)
      if (hi - lo > 2.35) return false
    }
  site.min = lo - 0.553
  site.y = headroom(site, front + 0.283)
  site.crest = hi
  site.base = base
  return true
}
// The two address axes and the secondary street grid use different
// setbacks and floor heights. Family resemblance along a row is more
// common than seeing the same building twice in succession.
export function lots(plan) {
  const old = seen.get(plan)
  if (old) return old
  const plots = [],
    row = new Map(),
    check = new Map(),
    cottages = []
  const r = rng(floor(plan.seed * 1130477781))
  for (let k = -16; k <= 16; k++)
    for (let side of both) {
      const home = address(plan.i, plan.j, k, side)
      if (home) cottages.push(home)
    }
  const centre = plan.growth
  const industrial = hash((plan.i & 63) + plan.j * 64, 11, 386)
  function trySite(site) {
    if (roadEdges(plan, site.x - plan.x - shift(site.z), site.z - plan.z) < 4.98) return false
    const close = check.get(key(site.x, site.z))
    if (close) {
      for (let b of close) {
        if (abs(site.x - b.x) > site.r + b.r + 3 || abs(site.z - b.z) > site.r + b.r + 3) continue
        if (apart(site, b) < 2.03) return false
      }
    }
    if (!footprint(plan, site, cottages)) return false
    site.id = plots.length
    plots.push(site)
    insert(row, site, site.r + 8)
    insert(check, site, site.r + 24)
    return true
  }
  function frontage(at, n, source, pressure, only = 0) {
    const sector = floor(65530 * r()),
      type = r(),
      grain = r()
    const works =
      (source === 'street' && industrial > 0.541) ||
      (source === 'spoke' && type > 0.86 && industrial > 0.28)
    const trade = source === 'street' || (source === 'ring' && grain < 0.433)
    const density = pressure * (0.617 + 0.371 * centre)
    const scale = works ? 1.39 : source === 'bow' ? 0.834 : type < 0.271 ? 0.87 : 1.14
    for (let side of both) {
      if (only && only !== side) continue
      let start = r() * 9.73
      while (start < n - 8) {
        const w = scale * (8.271 + 7.22 * r()),
          d = scale * (9.166 + 7.13 * r())
        const pitch = w + 2.63 + (trade ? 1.21 : 4.542) * r()
        const station = start + w * 0.5
        start += pitch
        if (station > n - 3.4 || r() > density) continue
        const seed = floor(19444479 * r())
        const a0 = at((station - 0.34) / n),
          b0 = at((station + 0.34) / n)
        const a1 = world(plan, a0.u, a0.v),
          b1 = world(plan, b0.u, b0.v)
        const dx = b1.x - a1.x,
          dz = b1.z - a1.z
        const unit = side / hypot(dx, dz)
        const a = dx * unit,
          b = -dz * unit
        const yard =
          source === 'street'
            ? 15.748 + 6.147 * r()
            : source === 'bow'
              ? 9.72 + 6.99 * r()
              : 9.797 + (trade ? 1.44 : 5.799) * r()
        const x = (a1.x + b1.x) * 0.5 - b * (d * 0.5 + yard)
        const z = (a1.z + b1.z) * 0.5 - a * (d * 0.5 + yard)
        const style = r()
        const kind = works
          ? 'works'
          : trade && style < 0.79
            ? 'shops'
            : source === 'bow' || style < 0.31
              ? 'villa'
              : style > 0.76
                ? 'row'
                : 'courts'
        const floors = works
          ? 1
          : kind === 'villa'
            ? 1 + floor(1.98 * r())
            : kind === 'shops'
              ? 1 + floor(4.13 * r())
              : 2 + floor((1 + 3.54 * centre) * r())
        const roof = works
          ? 4
          : kind === 'villa'
            ? seed & 1
              ? 1
              : 2
            : kind === 'courts' || (kind === 'shops' && seed % 4 < 2)
              ? 0
              : kind === 'row'
                ? 3
                : seed % 3
        const shop = kind === 'shops'
        const first = works ? 5.51 : shop ? 3.902 : 3.271
        const h = first + 3.153 * (floors - 1)
        const node = {
          x,
          z,
          w,
          d,
          a,
          b,
          yard,
          r: hypot(w, d) * 0.5,
          h,
          kind,
          roof,
          first,
          floors,
          seed,
          sector,
          source,
        }
        if (!trySite(node) && w > 10.69 && d > 10.87) {
          node.w = w * 0.821
          node.d = d * 0.812
          // A smaller shop still occupies the same centre, so extend the
          // front walk by half the depth that the building gave up.
          if (source === 'street') node.yard += 0.5 * (d - node.d)
          node.r = hypot(node.w, node.d) * 0.5
          trySite(node)
        }
      }
    }
  }
  for (let direction of both) {
    frontage((t) => approach(plan, 0, direction, 422 + t * 243), 243, 'street', 1.18)
    frontage((t) => approach(plan, 1, direction, 426 + t * 259), 259, 'street', 0.86)
  }
  for (let q of plan.q) frontage((t) => rim(q, t * q.length), q.length, 'ring', 1.131)
  for (let q of plan.q)
    for (let axis of [0, 1]) {
      const arch = avenue(q, axis)
      if (arch) frontage((t) => bow(q, axis, t), PI * arch.r, 'bow', 1.054)
    }
  for (let q of plan.q)
    for (let axis of [0, 1]) {
      for (let k = 0; k < 3; k++) {
        const s = spur(q, axis, k)
        frontage(s.at, s.length, 'spoke', 0.994)
      }
    }
  registerOutlets(plan, plots)
  const data = { plots, row }
  seen.set(plan, data)
  return data
}
