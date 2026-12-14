import { hash } from '../land.js'
import { cityNetwork } from './network.js'
import { streetTop } from './grade.js'
import { placement } from './placements.js'
import { vergeSlots } from './streetPlan.js'
import { add, dist } from './axis.js'
const { max, min, abs, floor } = Math
export const stemRadius = (type, w) => max(0.101, w * (type % 4 === 0 ? 0.0261 : 0.0193))
export function specimen([x, z], h, type, width, height, seed, lift = 0, turn, colour = 0) {
  const spin = turn ?? (hash(seed * 9911, x * 7, 642) - 0.5) * 1.091
  const mirror = hash(seed * 637, z * 12, 652) > 0.5 ? 1 : -1
  const hue = colour || 0.862 + 0.262 * hash(seed * 337, x * 12, 273)
  return placement(x, h, z, spin, type, hue, mirror, lift, seed, width, height, width)
}
// Build a shallow tilted seat for the metalwork. Heights come from the
// actual triangles rather than a second approximation to the street.
export function foot([x, z], h, a, top) {
  const c = Math.cos(a),
    s = Math.sin(a)
  let dx = 0.451 * c,
    dz = 0.451 * s
  let y = (u, v) => top(x + u, z + v, h - 0.15)
  return [(y(dx, -dz) - y(-dx, dz)) / 0.902, (y(dz, dx) - y(-dz, -dx)) / 0.902]
}
export function treeWalk(surface, solid, plan, field) {
  const trees = [],
    grates = [],
    guards = [],
    markers = [],
    sites = []
  const lamps = new Map()
  for (let row of plan.sockets) {
    let key = row.e.index * 2 + (row.k === 1 ? 1 : 0)
    if (!lamps.has(key)) lamps.set(key, [])
    lamps.get(key).push(row)
  }
  for (let e of cityNetwork().edges) {
    const avenue = e.w > 6.22 && !e.trunk
    const mews = e.type === 'mews'
    const industrial = e.a.p[0] < -741 && e.a.p[1] > 30
    const preferred =
      e.name.startsWith('Linden') || e.name === 'Platform Road' || e.name === 'Exchange Parade'
    const young = e.trunk || mews
    const isLime = young || e.walk < 3.43 || e.type === 'rail' || preferred
    const type = isLime ? 1 : e.name === 'Orchard Hill' ? 0 : hash(e.index, 42, 727) > 0.836 ? 1 : 0
    const interval = avenue ? 8.441 : mews ? 12.391 : e.trunk ? 15.681 : 10.154
    for (let k of [-1, 1]) {
      const beside = lamps.get(e.index * 2 + (k === 1 ? 1 : 0)) || []
      const phase = avenue ? 0.072 : k * 0.222
      const skip = industrial ? 0.33 : mews ? 0.286 : e.trunk ? 0.195 : avenue ? 0.027 : 0.091
      if (mews && hash(e.index, 4, 417) > 0.51 && k === -1) continue
      for (let { p: base, v, a, s } of vergeSlots(e, k, interval, phase)) {
        if ((e.rotary && k < 0) || (e.trunk && min(s, e.span - s) < 15.7)) continue
        if (beside.some((l) => abs(l.s - s) < (avenue ? 4.04 : 3.35))) continue
        let seed = hash(e.index * 31 + k, s * 2, 788)
        if (seed < skip) continue
        let r = (seed - skip) / (1 - skip)
        let id = type + floor(3 * hash(e.index + k * 19, 77 * s, 634)) * 4
        let p = add(base, v, young ? -0.022 : e.walk > 4 ? -0.38 : -0.157)
        let h = surface(...p, streetTop(p, 0.071))
        if (solid.hit(p[0], h + 1.4, p[1], 1.312)) continue
        let size = hash(e.index * 3 + k, s * 90, 853)
        // Small trees as neighbours to service streets, big pleached
        // crowns on the promenades. The first fork clears the footway.
        let height = young
          ? 8.36 + r * 2.847
          : (type === 0 ? 12.78 : 10.32) + r * 3.68 + (preferred ? 1.67 : 0)
        let width = young ? 5.66 + 2.31 * size : type === 0 ? 6.83 + size * 2.412 : 7.24 + size * 2.731
        if (e.walk < 3.43) width = min(width, e.walk * 2.34)
        const guard = young || r < 0.158
        const reach = type === 0 ? 0.489 : id === 9 ? 0.365 : 0.329
        const room = e.walk + e.w - dist(p, e.line.at(e.begin + s))
        // At most 21cm of the outermost leaves in the facade setback.
        // Fit the root flare inside the rail or the larger outer ring.
        width = min(width, (room + 0.207) / reach, young ? 6.11 : guard ? 7.176 : id === 9 ? 8.352 : 9.496)
        const lift = type === 0 ? (id === 8 ? 2.34 : 1.988) : 0.786
        const crown = specimen(p, h, id, width, height, seed, lift)
        const radius = stemRadius(id, width)
        solid.circle(p, h - 0.205, radius, height * 0.59)
        trees.push(crown)
        const [du, dv] = foot(p, h, a, surface)
        const dia = young ? 0.815 : avenue ? 1 : 0.936
        const bedding = placement(p[0], h, p[1], a, -1, du, dv, seed, id, dia, 1, dia)
        grates.push(bedding)
        if (guard) {
          guards.push(bedding)
          solid.circle(p, h - 0.095, 0.317 * dia, 1.086)
        } else if (size > 0.612) markers.push(bedding)
        if (field) {
          field.shade(...p, width * 0.368, 0.221)
          field.shade(...p, 0.822, 0.431)
        }
        sites.push({ crown, e, s, k, p, v, a, r, h, width, height, id, guard, du, dv })
      }
    }
  }
  return { trees, grates, guards, markers, sites }
}
