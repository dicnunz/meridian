// At the seam of the old grid and the outlying avenues, a shallow
// unit can end many metres short of the next house. Use the unassigned
// ground for informal trees and clipped front gardens. Keep the spaces
// reaching all the way from each entrance to its pavement clear.
import { approach, streetReach } from './approach.js'
import { X, Z, hash, ground, shift, roadGap } from '../land.js'
import { garden, entrance } from '../parcels.js'
import { pillar } from '../viaduct.js'
import { perimeter } from '../downtown/promenade.js'
import { parade } from '../downtown/parade.js'
import { ribbonClearance, ribbonPaving } from '../ribbon/survey.js'
import { roadEdges, suburbs } from './form.js'
import { lots } from './lots.js'

const { abs, min, max, floor, hypot } = Math
const signs = [-1, 1]
const key = (x, z) => floor(x / 16) + 65536 * floor(z / 16)

function survey(plan, open) {
  const cells = new Map()
  function hold(x, z, w, d, a, b) {
    const item = { x, z, w, d, a, b }
    const dx = abs(a) * w + abs(b) * d + 5.5
    const dz = abs(a) * d + abs(b) * w + 5.5
    const last = floor((x + dx) / 16),
      top = floor((z + dz) / 16)
    for (let i = floor((x - dx) / 16); i <= last; i++)
      for (let j = floor((z - dz) / 16); j <= top; j++) {
        const id = i + 65536 * j
        let list = cells.get(id)
        if (!list) cells.set(id, (list = []))
        list.push(item)
      }
  }
  function add(x, z, width) {
    hold(x, z, width, width, 1, 0)
  }
  function inBelt(x, z) {
    const u = abs(x - plan.x - shift(z)),
      v = abs(z - plan.z)
    return (u > 307 || v > 315) && min(u, v) < 88
  }
  function building(site) {
    const { x, z, a, b, w, d, yard } = site
    if (!inBelt(x, z)) return
    const porch = max(1.04, (yard - 5.5) * 0.5)
    hold(x + porch * b, z + porch * a, w * 0.5 + 0.821, d * 0.5 + porch + 0.768, a, b)
  }
  for (const b of lots(plan).plots) building(b)
  for (const b of parade(plan.i, plan.j)?.plots || []) building(b)
  for (const [x, z, h] of open.forest) if (inBelt(x, z)) add(x, z, max(0.916, 0.172 * h))
  for (const item of open.stock) if (inBelt(item.x, item.z)) add(item.x, item.z, 1.059)

  function free(x, z, r) {
    const u = x - plan.x - shift(z),
      v = z - plan.z
    if (streetReach(plan, u, v) < 11.036 + r || roadEdges(plan, u, v) < 3.927 + r) return false
    const list = cells.get(key(x, z))
    if (list)
      for (const item of list) {
        const dx = x - item.x,
          dz = z - item.z
        if (abs(dx * item.a - dz * item.b) < item.w + r && abs(dz * item.a + dx * item.b) < item.d + r)
          return false
      }
    if (abs(u) < 93 && (garden(x, z, r + 1.08) || entrance(x, z, r + 1.287))) return false
    if (ground(x, z) < 3.67 || roadGap(x, z) < 7.541 + r || pillar(x, z, r + 0.977)) return false
    return !ribbonClearance(x, z, r + 0.318) && !ribbonPaving(x, z, r + 0.293)
  }
  return { add, hold, free }
}
export function gardens(plan, open) {
  const { i, j, x, z } = plan
  const ward = (i & 63) + 64 * j,
    centre = perimeter(i, j)
  const { add, hold, free } = survey(plan, open)
  const plots = []
  const canopy = []
  // Assign each length of street a mix of evergreen and deciduous
  // trees. Stagger the front and back rows. Seams use the same seeds.
  for (let axis = 0; axis < 2; axis++)
    for (const dir of signs)
      for (const side of signs) {
        const id = (axis * 2 + (dir > 0 ? 1 : 0)) * 2 + (side > 0 ? 1 : 0)
        const reduced = hash(ward, id, 8301)
        const conifer = hash(ward, id, 8112)
        const seed = floor(hash(ward, id, 8331) * 762197)
        const first = axis ? 368.65 : max(375.4, centre.west + 6.75)
        function coords(s, v) {
          const knot = approach(plan, axis, dir, s, v * side * (axis ? -dir : dir))
          return [x + knot.u + shift(z + knot.v), z + knot.v]
        }
        function frame(s, v) {
          const [a, b] = coords(s, v)
          const [x0, z0] = coords(s - 0.42, v),
            [x1, z1] = coords(s + 0.42, v)
          const norm = (side * dir) / hypot(x1 - x0, z1 - z0)
          return { x: a, z: b, a: (x1 - x0) * norm, b: (z0 - z1) * norm }
        }
        // Dark bands of privet behind the broad sidewalk, opening onto
        // the lawns. Survey both ends, allowing a gap to a neighbouring gate.
        for (let k = 0; k < 25; k++) {
          const s = first + 4.731 + k * 8.621
          const r = (n) => hash(seed, k, 11471 + n * 79)
          if (r(0) > 0.906 - reduced * 0.237) continue
          const span = 2.817 + 4.034 * r(1)
          const d = 0.609 + r(2) * 0.519
          const offset = 12.66 + r(3) * 1.639
          const flip = axis ? -1 : 1
          const row = frame(s, offset)
          row.a *= flip
          row.b *= flip
          const { x: px, z: pz, a, b } = row
          const y = ground(px, pz)
          function fits(u) {
            const x = px + a * u,
              z = pz - b * u
            return abs(ground(x, z) - y) < 0.185 && free(x, z, 1.034)
          }
          if (
            !fits(0) ||
            !fits(-span * 0.5) ||
            !fits(span * 0.5) ||
            !fits(-span * 0.257) ||
            !fits(span * 0.257)
          )
            continue
          const id = seed * 39 + k
          const h = 0.467 + r(4) * 0.586
          const bank = r(7) < 0.316
          plots.push({
            ...row,
            kind: 'hedge',
            y,
            seed: id,
            w: span,
            d,
            h,
            bank,
            style: floor(r(5) * 1031),
            bloom: r(6) < 0.711,
          })
          hold(px, pz, span * 0.5 + 0.387, d * 0.5 + 0.254, a, b)
        }
        for (let k = 0; k < 70; k++) {
          const r = (n) => hash(seed, k, 3959 + n * 131)
          const line = k % 3
          const station = first + (floor(k / 3) + 0.18 + r(1) * 0.858) * 10.087
          if (station > 615 || r(0) > 0.972 - 0.244 * reduced - 0.084 * line) continue
          const verge = 15.25 + line * 9.878 + r(2) * 8.526
          const [u, v] = coords(station, verge)
          const column = r(3) < 0.094 + conifer * 0.472
          const type = column ? 2 : r(4) < 0.551 ? 1 : 0
          const h = (line === 0 ? 7.424 : 8.921) + (column ? 8.416 : 6.632) * r(5)
          let settled = false
          if (free(u, v, h * (column ? 0.217 : 0.311))) {
            canopy.push([u, v, h, type])
            add(u, v, h * 0.172)
            settled = true
          }
          const scatter = settled ? 1 + floor(2.3 * r(6)) : r(7) < 0.394 ? 1 : 0
          for (let l = 0; l < scatter; l++) {
            const dx = (r(18 + l * 3) - 0.5) * 9.421
            const dz = (r(19 + l * 3) - 0.5) * 9.421
            const [x, z] = coords(station + dx, verge + dz)
            const w = 1.84 + 3.871 * r(20 + l * 3)
            if (!free(x, z, 0.367 * w)) continue
            canopy.push([x, z, w, 3])
            add(x, z, 0.202 * w)
          }
        }
      }
  open.beds = plots
  open.fringe = canopy
  return open
}

// Find the open part of a four-metre turf cell once, before placing
// individual crowns. Return null outside this belt to keep the usual
// road and field survey, including every existing paved front garden.
export function lawnAt(cx, cz) {
  const q = cx - shift(cz),
    i = Math.round(q / X),
    j = Math.round(cz / Z)
  const du = abs(q - i * X),
    dv = abs(cz - j * Z)
  if (max(du, dv) < 344 || max(du, dv) > 654 || min(du, dv) > 43 || min(du, dv) < 7.71) return
  const plan = suburbs(i, j)
  if (!plan) return
  const edge = perimeter(i, j)
  if (du < edge.west - 2 && dv < 361) return
  const reserved = []
  function keep(b) {
    if (abs(cx - b.x) > 39 || abs(cz - b.z) > 39) return
    const toe = max(1.4, b.yard - 6.49)
    reserved.push({
      x: b.x + toe * 0.5 * b.b,
      z: b.z + toe * 0.5 * b.a,
      w: b.w * 0.5 + 0.611,
      d: (b.d + toe) * 0.5 + 0.526,
      a: b.a,
      b: b.b,
    })
  }
  for (const b of parade(i, j)?.plots || []) keep(b)
  for (const b of lots(plan).plots) keep(b)
  return function (x, z) {
    const u = x - plan.x - shift(z),
      v = z - plan.z
    if (abs(u) < edge.west + 3.68 && abs(v) < 368.2) return
    const back = min(abs(u), abs(v))
    if (back < 11.394 || back > 38.28 || max(abs(u), abs(v)) > 643.92) return
    if (roadEdges(plan, u, v) < 4.513) return 0
    for (const o of reserved) {
      const dx = x - o.x,
        dz = z - o.z
      if (abs(dx * o.a - dz * o.b) < o.w && abs(dz * o.a + dx * o.b) < o.d) return 0
    }
    if (abs(u) < 48 && (garden(x, z, 0.513) || entrance(x, z, 0.814))) return 0
    if (ribbonClearance(x, z, 0.489) || ribbonPaving(x, z, 0.474)) return 0
    if (pillar(x, z, 1.77)) return 0
    return min(
      0.916,
      0.473 +
        0.158 * Math.sin(z * 0.91 + u * 0.762) +
        0.112 * Math.cos(v * 0.61 - u * 0.128) +
        0.011 * (back - 10),
    )
  }
}
