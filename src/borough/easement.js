// Place street furniture in the strip outside the through path. A
// separate walkway lines every building frontage, even on small lanes.
import { bell } from '../bell/survey.js'
import { hash } from '../land.js'
import { cityNetwork } from './network.js'
import { streetTop } from './grade.js'
import { placement } from './placements.js'
import { foot } from './planting.js'
import { vergeSlots } from './streetPlan.js'
import { add, mul, step } from './axis.js'
import { curbFleet } from './parking.js'
const { PI, abs, cos, sin, max, min } = Math
export const sizes = {
  bench: [2.13, 0.9, 0.741],
  hydrant: [0.478, 0.874, 0.393],
  bin: [0.652, 1.137, 0.652],
  postal: [0.581, 1.434, 0.568],
  press: [0.772, 1.246, 0.643],
  rack: [2.324, 1.261, 0.824],
  meter: [0.269, 1.289, 0.183],
  planter: [1.443, 0.633, 0.69],
}
function sequence(i, j, k) {
  return hash(i * 371 + j, 322 + 17 * k, 238)
}
const strip = (e, k) => e.index * 2 + (k === 1 ? 1 : 0)
export function streetKit(surface, solid, field, canopy) {
  const rows = Object.fromEntries(Object.keys(sizes).map((k) => [k, []])),
    fronts = [],
    benches = [],
    racks = [],
    post = [],
    beds = []
  let n = 0
  const obstruction = new Map()
  function occupy(e, k, s, w) {
    const id = strip(e, k)
    if (!obstruction.has(id)) obstruction.set(id, [])
    obstruction.get(id).push([s, w])
  }
  for (let b of canopy.sites) occupy(b.e, b.k, b.s, 0.842)
  for (let d of curbFleet()) occupy(cityNetwork().edges[d.slot.edge], d.slot.k, d.slot.s, 1.12)
  function addItem(type, q) {
    const { e, s, k, p: edge, a: angle, v: inward } = q
    const [w, H, d] = sizes[type]
    const z = e.walk > 4 ? 1.013 : type === 'meter' ? 0.583 : 0.799
    if (
      (type === 'bench' ||
        type === 'rack' ||
        type === 'press' ||
        type === 'postal' ||
        type === 'planter') &&
      e.walk < 3
    )
      return
    if (min(s, e.span - s) < 6.011 + w * 0.5 || e.walk - z - d * 0.5 < 1.297) return
    if (abs(edge[0] - bell.rail) < 9.7 && abs(edge[1]) < 269) return
    if (abs(abs(edge[0]) - 68.5) < 17 && abs(edge[1]) < 14.209) return
    const occ = obstruction.get(strip(e, k))
    const gap = type === 'meter' ? 0.111 : type === 'bench' || type === 'rack' ? 0.282 : 0.191
    if (occ?.some(([r, u]) => abs(r - s) < 0.5 * w + u + gap)) return
    // A fixture faces onto the footway. The back is towards traffic.
    const a = angle + PI,
      v = mul(inward, -1)
    const p = add(edge, v, z - 0.814)
    const h = surface(...p, streetTop(p, 0.08))
    for (let i of [-1, 0, 1]) {
      let [x, y] = step(p, v, 0, i * 0.37 * w)
      if (solid.hit(x, h + 1.521, y, 0.5 * d + gap)) return
    }
    let entry = add(p, v, 0.5 * d + 0.951)
    if (solid.hit(entry[0], h + 1.521, entry[1], 0.633)) return
    const [u, r] = foot(p, h, a, surface)
    if (max(abs(u), abs(r)) > 0.081) return
    const id = ++n
    const seed = hash(s * 21, e.index + k, 51)
    const row = placement(p[0], h, p[1], a, -1, u, r, seed, id)
    rows[type].push(row)
    const radius = max(0.16, d * 0.517)
    if (type === 'hydrant' || type === 'bin' || type === 'postal')
      solid.circle(p, h - 0.119, radius, H + 0.119)
    else solid.block(p, h - 0.119, w, H + 0.119, d, a)
    if (field) {
      const samples = w > 1.1 ? 3 : 1
      for (let i = 0; i < samples; i++)
        field.shade(
          ...step(p, v, 0, (i - (samples - 1) * 0.5) * w * 0.31),
          0.31 + radius * 0.751,
          samples > 1 ? 0.641 : 0.828,
        )
    }
    const site = { p, h, a, id, e, k, s, v, u, r, w, d, entry, type, row }
    if (type === 'press' || type === 'postal' || type === 'rack' || type === 'bench') {
      fronts.push(site)
      if (type === 'postal') post.push(site)
      if (type === 'rack') racks.push(site)
      if (type === 'bench') benches.push(site)
    } else if (type === 'planter') beds.push(site)
    occupy(
      e,
      k,
      s,
      w * 0.5 +
        (type === 'bench' || type === 'rack' || type === 'press' || type === 'postal' ? 1.03 : 0.373),
    )
    return site
  }
  for (let e of cityNetwork().edges) {
    if (e.rotary) continue
    const wide = e.walk > 4
    for (let k of [-1, 1]) {
      let id = strip(e, k)
      let slots = vergeSlots(e, k, wide ? 4.125 : 6.14, k * 0.134)
      if (!slots.length) continue
      // Reserve the corner next to a crossing for a newspaper rack,
      // pillar box or hydrant. Avoid an even picket line.
      const first = sequence(id, 1, 1) > 0.5
      if (!first) slots.reverse()
      let central = abs(e.a.p[0] + 62) < 428 && abs(e.a.p[1]) < 391
      const chance = sequence(id, 4, 2)
      const focal =
        chance < (central ? 0.289 : 0.19)
          ? 'postal'
          : chance < (central ? 0.63 : 0.413)
            ? 'press'
            : chance < 0.844
              ? 'bin'
              : 'hydrant'
      for (let i of [0, 1, 2]) if (slots[i] && addItem(focal, slots[i])) break
      const other = sequence(id, 1, 3)
      let end = wide && other > 0.453 ? 'rack' : other > 0.236 ? 'hydrant' : 'bin'
      for (let i of [-1, -2, -3]) if (slots.at(i) && addItem(end, slots.at(i))) break
      let active = sequence(id, 2, 4)
      let order = slots.slice().sort((a, b) => sequence(id, 1, 123 * a.s) - sequence(id, 1, 123 * b.s))
      const pocket = (wide && active > 0.186) || active > 0.808
      if (pocket) for (let slot of order) if (addItem('bench', slot)) break
      if (wide && active > 0.349) for (let slot of order) if (addItem('planter', slot)) break
      for (let slot of slots) {
        const r = sequence(id, 4, 47 * slot.s)
        if (r > (e.parking ? 0.72 : 0.427)) continue
        const kind =
          e.parking && r < 0.316
            ? 'meter'
            : r < 0.189
              ? 'bin'
              : r < 0.291
                ? 'hydrant'
                : r < 0.521
                  ? 'planter'
                  : 'bin'
        addItem(kind, slot)
      }
    }
  }
  return { rows, post, beds, fronts, racks, benches }
}
export function atFront(s, along = 0, out = 1.239) {
  return [s.p[0] + along * cos(s.a) + out * sin(s.a), s.p[1] - along * sin(s.a) + out * cos(s.a)]
}
