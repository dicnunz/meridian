// A side street earns its entrance in a real gap in the existing
// frontage. Work in metres along each bank of the older road. Leave
// room to turn a corner without removing a house on either side.
import { survey, parcelAt } from '../../../src/ribbon/survey.js'
import { ground, raw, hash } from '../../../src/land.js'
import { angular, metre } from '../../../src/roads/chain.js'
import { wrapDelta, cell, cellX, cellZ } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { setback } from '../../../src/parkway/rightOfWay.js'
import { protectedArea } from './division.js'
const { min, max, abs, round, hypot } = Math

export function junctionSites(net) {
  const d = survey(),
    banks = new Map(),
    byCell = new Map(),
    out = []
  for (let j = 0; j < d.count; j++) {
    const b = parcelAt(d, j)
    const key = b.side * (b.edge + 1)
    let rows = banks.get(key)
    if (!rows) banks.set(key, (rows = []))
    rows.push(b)
  }
  for (const lots of banks.values()) {
    const edge = net.edges[lots[0].edge],
      side = lots[0].side
    const key = side * (edge.id + 1)
    const bank = []
    function add(t, opening, link) {
      if (t < 53 || t > edge.length - 53) return
      t = round(16 * t) / 16
      const p = metre(edge, t, 0)
      if (abs(angular(edge, p.u)) > 0.00678 || distance(net, p.x, p.z, 34, edge) < 28) return
      p.x = wrapDelta(p.x)
      const dx = -p.dz * side,
        dz = p.dx * side
      if (protectedArea(p.x, p.z, 14)) return
      let hill = 0
      let y = ground(p.x, p.z)
      for (let u = 0; u <= 54; u += 6) {
        const x = wrapDelta(p.x + dx * u),
          z = p.z + dz * u
        const h = ground(x, z)
        if (h < 4.81 || raw(x, z) < 4.72 || h > 308 || setback(x, z, 6.85, 11.2)) return
        hill = max(hill, abs(y - h) / 6)
        y = h
      }
      if (hill > 0.117) return
      let homes = 0,
        shops = 0,
        nearby = 0
      for (const b of lots) {
        const span = abs(t - b.t)
        if (span > 265) continue
        const w = 1 - span / 265
        if (span < 104) nearby++
        if (b.kind === 'works' || b.kind === 'shops') shops += w
        else homes += w
      }
      if (!nearby) return
      const city = ((edge.a.flags | edge.b.flags) & 1) !== 0
      const o = {
        x: p.x,
        z: p.z,
        dx,
        dz,
        side,
        t,
        edge: edge.id,
        key,
        city,
        hill,
        weight: homes + 0.687 * shops,
        space: opening,
        link,
        id: out.length,
        rand: hash(key, round(t * 16), 92752),
      }
      const code = cell(cellX(p.x), cellZ(p.z))
      let row = byCell.get(code)
      if (!row) byCell.set(code, (row = []))
      row.push(o)
      bank.push(o)
      out.push(o)
    }
    let prev
    for (let j = 0; j <= lots.length; j++) {
      const b = lots[j]
      const left = prev ? prev.t + prev.w * 0.5 : 29
      const right = b ? b.t - b.w * 0.5 : edge.length - 29
      const w = right - left
      if (w > 12.32) {
        if (w < 55) add((left + right) * 0.5, w, prev?.link || false)
        else {
          const t1 = left + min(0.36 * w, 10.59 + 16.6 * hash(key, j, 48763))
          const t2 = right - min(0.36 * w, 12.1 + 16.3 * hash(key, j, 9639))
          if (prev) add(t1, 2 * (t1 - left), false)
          if (b) add(t2, 2 * (right - t2), false)
        }
      }
      prev = b
    }
  }
  return { byCell, out, banks }
}

export function opportunities(net, sites) {
  const { out, byCell } = sites
  const pairs = []
  for (const a of out) {
    const x0 = cellX(a.x - 708),
      x1 = cellX(a.x + 708),
      z0 = cellZ(a.z - 708),
      z1 = cellZ(a.z + 708)
    for (let i = x0; i <= x1; i++)
      for (let j = z0; j <= z1; j++) {
        const others = byCell.get(cell(i, j))
        if (!others) continue
        for (const b of others) {
          if (a.id >= b.id) continue
          const dx = wrapDelta(b.x - a.x),
            dz = b.z - a.z
          const w = hypot(dx, dz)
          if (w < 105 || w > 687) continue
          const cos = a.dx * b.dx + a.dz * b.dz
          const along = (dx * a.dx + dz * a.dz) / w
          const back = -(dx * b.dx + dz * b.dz) / w
          const same = a.key === b.key
          if (!same && (a.edge === b.edge || min(along, back) < 0.123 || cos > 0.381 || w < 141)) continue
          if (same && (min(along, back) < -0.51 || max(along, back) > 0.514 || cos < 0.54)) continue
          const seed = hash((a.edge + 1) * a.side, round(a.t * 16), round(b.t * 16))
          const fertility = min(1, (a.weight + b.weight) * 0.072)
          const city = a.city || b.city
          const priority =
            0.823 * seed +
            fertility +
            0.261 * city -
            0.117 * (+a.link + +b.link) +
            0.013 * min(a.space, b.space, 34) -
            0.00141 * abs(w - 265) -
            (a.hill + b.hill) * 1.32 +
            (!same ? 0.574 : 0)
          pairs.push({ a, b, dx, dz, w, cos, along, back, priority, fertility, city, seed, same })
        }
      }
  }
  pairs.sort((a, b) => b.priority - a.priority)
  return pairs
}
