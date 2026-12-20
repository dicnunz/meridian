// Land registry for the large scale chart. All the points are in the
// same metre grid as the road builder. No aerial photograph or second
// drawing of the city to fall out of alignment.
import { bell } from '../../bell/survey.js'
import { atRail, circuit } from '../line.js'
import { cityNetwork } from '../network.js'
import { gardens } from '../gardens/plate.js'
import { guilds } from '../trades.js'
import { waypoint } from '../stores/directory.js'
import { stopOutside } from '../suites/census.js'

let make
export const boroughSheet = () => make?.()
const { abs, min, PI } = Math
export const livery = [
  '#933c2d',
  '#7b4768',
  '#247344',
  '#9e6543',
  '#bf5526',
  '#416983',
  '#345177',
  '#853c44',
  '#ae5127',
  '#744831',
  '#3d5180',
  '#844575',
]
export const houses = ['#a8a49a', '#b1a099', '#a19c93', '#aaa69c', '#9c9c93', '#a4a7a1']
export const arms = ['#156864', '#19477b', '#a5442e', '#684279', '#526628']
export function registerSurvey(stock, garden, trade, courts, stops) {
  // Only keep the footprints. Window, light and ornament records
  // may be released by the scene builder.
  const mass = stock.map((b) => ({ ring: b.ring, c: b.c, height: b.top - b.base, id: b.id, lot: b.lot }))
  const trees = garden.trees.map((r) => [r[0], r[2], Math.min(5.8, r[4] * 0.434), r[7] % 4])
  let built
  make = () => (built ??= engrave(mass, trees, trade, courts, stops))
}
function engrave(mass, trees, service, courts, stops) {
  const graph = cityNetwork(),
    park = gardens(graph)
  const covers = new Map(service.directory.index().map((v) => [v.shop, v]))
  const lots = graph.faces
    .filter((d) => !d.outer)
    .map((d) => ({
      id: d.index,
      plot: park.byId.get(d.index),
      paved: d.p,
      curb: d.outline,
      box: d.box,
      blocks: [],
      forest: [],
    }))
  const byLot = new Map(lots.map((d) => [d.id, d]))
  const buildings = [],
    map = new Map(),
    open = []
  for (const b of mass) {
    const lot = byLot.get(b.lot)
    const entry = covers.get(b.id)
    const roof = b.ring
    const shade = min(8.21, b.height * 0.16)
    const building = { id: b.id, roof, b: b.c, shade }
    if (entry) {
      const p = waypoint(entry)
      p.kind = guilds[entry.trade]
      p.civic = true
      p.local = true
      p.address = entry.address
      p.trade = entry.trade
      p.label = entry.name
      building.entry = p
      open.push(p)
    }
    map.set(b.id, building)
    buildings.push(building)
    if (lot) lot.blocks.push(building)
  }
  for (const row of trees) {
    const [x, z] = row
    const lot = park.lots.find(
      (v) => x >= v.x + v.a - 3 && x <= v.x + v.c + 3 && z >= v.z + v.b - 3 && z <= v.z + v.d + 3,
    )
    if (lot) byLot.get(lot.id)?.forest.push(row)
  }
  const suites = (service.rooms || []).map((r) =>
    Object.assign(stopOutside(r), { civic: true, local: true, room: r.trade }),
  )
  const rails = Array.from({ length: 620 }, (_, i) => atRail((i * circuit) / 620).p)
  const roads = graph.edges
    .map((e) => {
      const pts = e.line.points
      const mid = e.line.frame(e.begin + 0.5 * e.span)
      const wide = e.lanes.length > 1
      const angle = Math.atan2(mid.v[1], mid.v[0])
      return {
        name: e.name,
        points: pts,
        breadth: e.w,
        wide,
        arterial: wide || e.type === 'main',
        lanes: e.lanes.length,
        rotary: e.rotary,
        life: e.limit,
        trunk: e.trunk,
        span: e.span,
        road: e,
        c: mid.p,
        theta: abs(angle) > PI * 0.5 ? angle + PI : angle,
        bridges: e.pair
          .filter((a) => a.zebra)
          .map((a) => {
            const u = a === e.out ? e.begin + 1.67 : e.end - 1.67
            const { p, v } = e.line.frame(u)
            return { p, theta: Math.atan2(v[1], v[0]) }
          }),
      }
    })
    .sort((a, b) => Number(b.wide) - Number(a.wide) || b.span - a.span)
  const zones = lots
    .filter((l) => l.plot)
    .map(({ plot: q }) => ({ name: q.name, x: q.x, z: q.z, ring: q.ring }))
  const fair = courts.map(({ x, z }) => [x - bell.x, z - bell.z])
  return { graph, lots, buildings, map, open, zones, stops, suites, rails, roads, courts: fair }
}
export function containsParcel(ring, x, z) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}
export function hitShop(u, v, sheet = boroughSheet()) {
  if (!sheet) return null
  for (const lot of sheet.lots) {
    const [a, b, c, d] = lot.box
    if (u < a || u > c || v < b || v > d) continue
    for (const b of lot.blocks) {
      if (b.entry && containsParcel(b.roof, u, v)) return b.entry
    }
  }
  return null
}
