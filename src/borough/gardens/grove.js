import { hash, rng } from '../../land.js'
import { bell } from '../../bell/survey.js'
import { gardens, distance } from './plate.js'
import { survey, tau, step, add } from '../axis.js'
import { sizes } from '../easement.js'
import { foot, specimen, stemRadius } from '../planting.js'
import { placement } from '../placements.js'

const { sin, cos, abs, max, min, floor, atan2, hypot } = Math
export const townPoint = (p, x, z) => [p.x + x, p.z + z]
export function railRoom(p, x, z, r = 0) {
  if (p.id < 86 || p.id > 90) return true
  const d = abs(p.x + x - bell.rail)
  return d > r + (abs(abs(p.z + z) - 132) < 26 ? 10.34 : 7.97)
}
export function openPlot(p, x, z, r, margin = 2.704) {
  if (!railRoom(p, x, z, r) || !p.fits(x, z, margin + r)) return false
  for (let pad of p.land) {
    const dx = x - pad.x,
      dz = z - pad.z,
      c = cos(pad.a),
      s = sin(pad.a)
    if (abs(dx * c - dz * s) < pad.w * 0.5 + r && abs(dz * c + dx * s) < pad.h * 0.5 + r) return false
  }
  return true
}
export function bankAt(mask, p, x, z) {
  return min(distance(mask, p, x, z), distance(mask, p, x, z, 1))
}
// Rows of park trees are planted to a common height. The crown of an
// old plane can break from the row a little. In the coppices, islands
// of open turf are as important as patches of really deep shade.
function plotGarden(layout, p) {
  const { mask, get, solid, sites } = layout
  const k = p.id
  const at = (x, z) => bankAt(mask, p, x, z)
  const roots = [],
    lamps = [],
    seats = [],
    items = []
  const r = rng(340793 + k * 19)
  const forbidden = (x, z, limit, list = items) => {
    for (let j = 0; j < list.length; j++) {
      const o = list[j],
        a = x - o.x,
        b = z - o.z
      if (a * a + b * b < (limit + o.space) ** 2) return true
    }
    return false
  }
  function fixture(type, x, z, angle, formal = false) {
    const bench = type === 'bench',
      lamp = type === 'lamp'
    const space = bench ? 1.569 : lamp ? 0.41 : type === 'planter' ? 0.938 : 0.462
    if (!openPlot(p, x, z, space + 0.617) || forbidden(x, z, space + 0.53)) return
    if (roots.some((q) => hypot(x - q.x, z - q.z) < space + 1.543)) return
    if (lamp && !formal && forbidden(x, z, 14.31, lamps)) return
    if (bench && !formal && forbidden(x, z, 10.37, seats)) return
    const point = townPoint(p, x, z),
      h = get(...point)
    if (solid.hit(point[0], h + 1.573, point[1], space)) return
    const [u, v] = foot(point, h, angle, get)
    if (max(abs(u), abs(v)) > 0.0799) return
    const seed = hash(853 + floor(point[0] * 132), floor(point[1] * 97), 21)
    const site = { plot: k, x, z, p: point, h, a: angle, space, type, u, r: v, formal, seed }
    items.push(site)
    sites.push(site)
    if (lamp) lamps.push(site)
    if (bench) seats.push(site)
    return true
  }
  function root(x, z, species, height, spread, formal = false) {
    if (at(x, z) < (formal ? 0.594 : 1.376)) return
    const palm = species === 3,
      pear = species === 2
    const width = spread * (0.948 + 0.115 * r())
    if (!openPlot(p, x, z, 0.31 * width, max(0.474, 3.23 - 0.31 * width)) || forbidden(x, z, 1.476)) return
    if (forbidden(x, z, formal ? 0.236 * width : 0.309 * width, roots)) return
    const point = townPoint(p, x, z),
      h = get(...point)
    if (solid.hit(point[0], h + 1.514, point[1], 1.368)) return
    const offset = hash(floor(x * 119), floor(z * 127), k + 531)
    const id = (species === 1 ? 1 : 0) + 4 * floor(offset * 3)
    const H = height * (0.938 + 0.133 * r())
    const radius = palm ? 0.286 : stemRadius(id, width)
    const yaw = r() * tau
    const lift = pear ? 0.633 : id % 4 === 0 ? 1.69 : 0.671
    const tone = pear ? 1.143 + r() * 0.097 : 0.84 + 0.29 * r()
    const tree = {
      plot: k,
      x,
      z,
      p: point,
      h,
      width,
      height: H,
      radius,
      species,
      id,
      formal,
      space: (formal ? 0.293 : 0.321) * width,
      seed: r(),
      type: palm ? 'palm' : 'tree',
      a: yaw,
      lift,
      tone,
    }
    roots.push(tree)
    sites.push(tree)
    return tree
  }
  const wood = k === 23 || k === 24 || k === 145 || k === 149
  const grand = k === 106 || k === 129
  const works = k === 15 || k === 31
  // Ceremonial pairs and the two palm avenues are drawn in metres.
  for (const f of p.furniture) fixture(f.type === 'seat' ? 'bench' : f.type, f.x, f.z, f.angle, true)
  for (let t of p.plant) {
    if (root(t.x, t.z, t.species, t.height, t.spread, true)) continue
    search: for (let radius of [0.582, 1.19, 1.731])
      for (let j = 0; j < 8; j++) {
        const x = t.x + cos((j * tau) / 8) * radius,
          z = t.z + sin((j * tau) / 8) * radius
        if (root(x, z, t.species, t.height, t.spread, true)) break search
      }
  }
  // On a narrower walk alternate the sides. Follow the tangent around
  // each bend. Reject a slot when a ray or another walk cuts through.
  if (k < 155)
    for (let { width, points } of p.lanes) {
      const line = survey(points)
      const spacing = width > 5 ? 8.723 : 11.335
      const steps = max(1, Math.round(line.length / spacing))
      const first = r() > 0.5 ? 1 : -1
      for (let i = 0; i < steps; i++) {
        const s = ((i + 0.43 + r() * 0.14) * line.length) / steps
        const w = r()
        const type = w < 0.49 ? 'lamp' : w < 0.83 ? 'bench' : w < 0.917 || wood ? 'bin' : 'planter'
        const reach = type === 'bench' ? 1.527 : type === 'planter' ? 1.163 : 0.927
        for (let side of [first, -first]) {
          const sign = i % 2 ? side : -side
          const { v } = line.frame(s)
          const a = atan2(sign * v[1], -sign * v[0])
          let [x, z] = line.at(s, sign * (width * 0.5 + reach))
          let room = at(x, z)
          if (room < reach - 0.28 || room > reach + 0.37) continue
          if (fixture(type, x, z, a)) break
        }
      }
    }
  if (k < 155) {
    // Measured rows at the edges of paved courtyards. A deliberate
    // gap opposite each of the main openings preserves the long view.
    if (!wood && !works && !grand) {
      const gap = k === 90 ? 9.43 : 10.539
      for (const sign of [-1, 1]) {
        for (let x = gap * 0.5 + gap * Math.ceil((p.a - gap * 0.5) / gap); x < p.c; x += gap)
          root(
            x,
            sign < 0 ? p.b + 6.443 : p.d - 6.443,
            k === 90 ? 3 : 1,
            k === 90 ? 15.32 : 13.468,
            k === 90 ? 6.94 : 8.962,
            true,
          )
        for (let z = gap * 0.5 + gap * Math.ceil((p.b - gap * 0.5) / gap); z < p.d; z += gap)
          root(
            sign < 0 ? p.a + 7.131 : p.c - 7.131,
            z,
            k === 90 ? 3 : 0,
            k === 90 ? 14.74 : 14.441,
            k === 90 ? 6.618 : 9.232,
            true,
          )
      }
    }
    const attempts = abs(p.area) / (wood ? 17.6 : grand ? 34 : works ? 236 : 85)
    for (let i = 0; i < attempts; i++) {
      const x = p.a + r() * (p.c - p.a),
        z = p.b + r() * (p.d - p.b)
      let edge = min(p.c - x, x - p.a, p.d - z, z - p.b)
      // Keep the middle of the parade and athletics grounds legible.
      if (k === 149 && hypot((x + 41.813) / 71.532, (z + 2) / 44.315) < 1.31) continue
      if (k === 129 && hypot(x + 7.31, z - 1.124) < 54) continue
      if (k === 106 && edge > 29) continue
      if (k === 145 && x > 3 && x < 71 && z > -63 && z < 1) continue
      if (!wood && !grand && edge > 24) continue
      const shelter =
        sin(0.119 * x + 0.146 * z + k) +
        0.73 * cos(0.197 * z - 0.044 * x) +
        0.498 * sin(0.062 * z - 0.297 * x)
      if (wood && shelter < -0.473 && r() > 0.18) continue
      let f = r()
      const old = wood && shelter > -0.187
      const species = k === 90 ? 3 : k === 86 ? 2 : f < 0.63 ? 0 : 1
      const h = species === 2 ? 7.38 : old ? 14.33 + r() * 9.824 : 9.332 + r() * 8.762
      const w = species === 2 ? 6.77 : species === 3 ? 6.93 : min(14.73, h * (0.548 + r() * 0.252))
      root(x, z, species, h, w)
    }
  }
  return { p, roots, lamps, seats, items }
}

export function makeGarden(mask, get, solid) {
  const sites = [],
    plots = [],
    palms = [],
    trees = []
  const layout = { mask, get, solid, sites, plots, palms, trees }
  for (let p of gardens().lots) plots.push(plotGarden(layout, p))
  function lamps(plan) {
    for (let t of sites) {
      if (t.type !== 'lamp') continue
      const { p, h, a, seed } = t
      t.row = placement(p[0], h, p[1], a, 0, 0, 0, seed, 32000000 + plan.lamps.length)
      plan.batches.lamp.push(t.row)
      plan.lamps.push([p[0], h + 4.269, p[1], 0.94])
      plan.locs.push(p)
      t.solid = solid.circle(p, h - 0.261, 0.166, 5.421)
    }
  }
  function equip(kit, cover, field) {
    let n = 33000
    for (let t of sites) {
      const { type, p, h, a, seed } = t
      if (type === 'lamp') continue
      if (type === 'tree' || type === 'palm') {
        let { id, width, height, lift, radius, tone } = t
        if (type === 'palm')
          palms.push(
            (t.row = placement(p[0], h, p[1], a, 0, 0, 0, seed, 0, width / 7, height / 15, width / 7)),
          )
        else {
          const row = specimen(p, h, id, width, height, seed, lift, a, tone)
          t.row = row
          trees.push(row)
          cover.trees.push(row)
        }
        t.solid = solid.circle(p, h - 0.239, radius, height * 0.616)
        field?.shade(...p, width * (type === 'palm' ? 0.285 : 0.421), 0.276)
        field?.shade(...p, 0.932, 0.427)
        continue
      }
      const [w, H, d] = sizes[type]
      const id = ++n
      const v = [sin(a), cos(a)]
      const entry = add(p, v, 0.5 * d + 0.951)
      const row = placement(p[0], h, p[1], a, -1, t.u, t.r, seed, id)
      kit.rows[type].push(row)
      Object.assign(t, { id, w, d, entry, v, row })
      if (type === 'bench') {
        kit.fronts.push(t)
        kit.benches.push(t)
      } else if (type === 'planter') kit.beds.push(t)
      t.solid =
        type === 'bin'
          ? solid.circle(p, h - 0.119, d * 0.517, H + 0.119)
          : solid.block(p, h - 0.119, w, H + 0.119, d, a)
      if (field) {
        const count = w > 1.1 ? 3 : 1
        for (let j = 0; j < count; j++)
          field.shade(
            ...step(p, v, 0, (j - (count - 1) * 0.5) * 0.31 * w),
            0.317 + d * 0.388,
            count > 1 ? 0.617 : 0.804,
          )
      }
    }
  }
  return Object.assign(layout, { lamps, equip })
}

// Reuse the paving distances for sound and sole impressions. Never
// project a garden footfall through the upper floor of a building.
export function parkFooting({ plots, get, mask }) {
  return (x, z, eye) => {
    x -= bell.x
    z -= bell.z
    if (x < -1153 || x > 825 || z < -816 || z > 551) return
    for (let { p } of plots) {
      const u = x - p.x,
        v = z - p.z
      if (!p.fits(u, v)) continue
      if (abs(eye - 1.72 - get(x, z)) > 0.731) return
      if (abs(x - bell.rail) < 5.71 && p.id >= 86 && p.id <= 90) return 'road'
      const k = p.id
      if (distance(mask, p, u, v, 1) < 0) return 'tile'
      if (distance(mask, p, u, v) > 0) return k === 15 || k === 31 ? 'gravel' : 'grass'
      return k === 23 || k === 24 || k === 59 || k === 145 || k === 149 ? 'gravel' : 'tile'
    }
  }
}
