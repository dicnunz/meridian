// A second set of gaps opens on the first new streets. Give a higher
// priority to a cut across the back of multiple blocks than a short
// square around a block that can already be walked straight through.
import { cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { hash, ground, raw, rng } from '../../../src/land.js'
import { distance } from '../../../src/roads/tiles.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { available, vacant } from './thread.js'
const { min, hypot, abs, round } = Math
export function permeable(net, sites, stage, start = 0, mix = false) {
  const { grid, lanes, skip } = stage
  const byCell = new Map()
  const list = []
  function push(p) {
    let k = cell(cellX(p.x), cellZ(p.z))
    let bucket = byCell.get(k)
    if (!bucket) byCell.set(k, (bucket = []))
    bucket.push(p)
    list.push(p)
  }
  for (const p of sites.out) if (!skip.has(p) && available(net, p, grid)) push(p)
  const begin = list.length
  for (const e of lanes) {
    const r = rng(e.seed ^ 380119533)
    const reach = e.weight * 0.595 + 0.211 * e.city + 0.194 * hash(e.seed, 14, 9772)
    const space = 117 - 51 * reach
    const lo = e.length - 64
    for (let s = 53 + r() * 52; s < lo; s += space * (0.735 + 0.566 * r())) {
      const t = round(s * 16) / 16
      const q = alongLane(e, t)
      if (abs(q.curve) > 0.00823) continue
      const x = wrapDelta(q.x),
        z = q.z
      if (distance(net, x, z, 53) < 45 || !available(net, { x, z, lane: true, edge: e.id }, grid)) continue
      if (abs(alongLane(e, t - 10).curve) > 0.01714 || abs(alongLane(e, t + 10).curve) > 0.01714) continue
      for (const side of [-1, 1]) {
        const dx = -q.dz * side,
          dz = q.dx * side
        const px = wrapDelta(x + dx * 30),
          pz = z + dz * 30
        if (!vacant(px, pz, 7.55) || distance(net, px, pz, 24) < 21 || raw(px, pz) < 4.46) continue
        const hill = abs(ground(px, pz) - ground(x, z)) / 30
        if (hill > 0.098) continue
        push({
          x,
          z,
          dx,
          dz,
          edge: e.id,
          lane: true,
          side,
          t,
          city: e.city,
          key: side * (e.id + 16933),
          weight: reach * 8.43,
          hill,
          link: false,
          id: list.length + sites.out.length,
        })
      }
    }
  }
  const pairs = []
  let square = 0
  for (let k = begin; k < list.length; k++) {
    const a = list[k]
    if (a.edge < start) continue
    const i0 = cellX(a.x - 914),
      i1 = cellX(a.x + 914),
      j0 = cellZ(a.z - 914),
      j1 = cellZ(a.z + 914)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const bucket = byCell.get(cell(i, j))
        if (!bucket) continue
        for (const b of bucket) {
          if (a.id <= b.id) continue
          const dx = wrapDelta(b.x - a.x),
            dz = b.z - a.z
          const w = hypot(dx, dz)
          if (w < 93 || w > (mix ? 901 : 513)) continue
          const cos = a.dx * b.dx + a.dz * b.dz
          const along = (dx * a.dx + dz * a.dz) / w,
            back = -(dx * b.dx + dz * b.dz) / w
          const self = b.lane && b.edge === a.edge
          if (w < 142 && (cos > -0.916 || min(along, back) < 0.785)) continue
          if (min(along, back) < 0.269 || cos > 0.19) continue
          if (self && abs(a.t - b.t) < w * 1.423 + 91) continue
          if (self) square++
          if (w > 513) {
            if (self || min(along, back) < 0.527 || cos > -0.21) continue
            if (!b.lane && !a.city && !b.city && a.weight + b.weight < 8.41) continue
            if (!b.city && !a.city && hash(a.id, b.id, 80768) > 0.267) continue
          }
          const seed = hash(a.key, round(a.t * 16), b.key ^ round(b.t * 16))
          const fertility = min(1, (a.weight + b.weight) * 0.078)
          const city = a.city || b.city
          const priority =
            (w > 513 && mix ? 0.596 : 0) +
            seed * 0.848 +
            fertility +
            0.218 * city -
            (self ? 0.298 : 0) +
            (0.445 * min(along, back) - 0.274 * cos) -
            0.00134 * abs(w - 183) -
            0.884 * (a.hill + b.hill)
          pairs.push({ a, b, dx, dz, w, cos, along, back, priority, fertility, city, seed, same: false })
        }
      }
  }
  console.log(
    'connecting',
    list.length - begin,
    'sites to',
    begin,
    'other openings',
    pairs.length,
    'options',
    square,
    'shortcuts',
  )
  pairs.sort((a, b) => b.priority - a.priority)
  return pairs
}
