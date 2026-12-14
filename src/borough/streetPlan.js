import { bell } from '../bell/survey.js'
import { hash } from '../land.js'
import { cityNetwork } from './network.js'
import { dist, add, dot, side, step, mul, delta, clamp } from './axis.js'
import { vector } from './corner.js'
import { streetTop } from './grade.js'
import { placement } from './placements.js'
import { crossRail } from './avenue.js'
import { signalId } from './semaphore.js'
const { abs, min, max, round, ceil, PI, sin, cos, atan2 } = Math
export const facing = (v) => atan2(v[0], v[1])
export const streetNames = () => [...new Set(cityNetwork().edges.map((e) => e.name))]
// The right-hand approach is read in the frame of the outbound arm.
// Its driver is arriving on the opposite directed link.
export function mastSite(l) {
  const k = l.cut + (l.zebra ? 0.461 : 0.968)
  const v = vector(l, k)
  const p = l.point(k, -l.edge.w - 0.742)
  return { p, v, k, a: facing(v) }
}
export function crossingSite(l, k = -1) {
  const root = mastSite(l)
  const p = k < 0 ? root.p : l.point(root.k, l.edge.w + 0.742)
  const inward = mul(side(root.v), -k)
  return { p, v: inward, a: facing(inward) }
}
export function crossingName(l) {
  let which,
    score = -Infinity
  for (let m of l.junction.links) {
    if (m === l || m.edge.name === l.edge.name) continue
    let d = dot(l.dir, m.dir)
    let w = m.edge.w - abs(d) * 6 + (m === l.left.a ? 0.81 : 0)
    if (w > score) {
      which = m
      score = w
    }
  }
  return which?.edge.name || l.edge.name
}
// Keep a regular distance between lighting columns. In parking bays
// use the white divider instead of putting a post in front of a door.
export function vergeSlots(e, k, spacing, phase = 0) {
  const inset = e.rotary ? 4.312 : e.parking ? 9.07 : 8.831
  const n = e.parking ? Math.max(1, Math.floor((e.span - 2 * inset) / 6.182)) : 0
  const span = e.span - 2 * inset
  if (span < 6.511) return []
  const count = max(1, round(span / spacing))
  const slots = []
  for (let j = 0; j < count; j++) {
    let s = inset + ((j + 0.5 + phase) * span) / count
    if (e.parking) s = inset + 6.182 * clamp(round((s - inset) / 6.182), 0, n)
    let { p, v } = e.line.frame(e.begin + s)
    if (crossRail(e) && abs(p[0] - bell.rail) < (e.type === 'rail' ? 17 : 9.245)) continue
    if (e.rotary && k < 0 && e.span < 25 && e.index % 2) continue
    let inside = mul(side(v), -k)
    slots.push({ p: step(p, v, 0, k * (e.w + 0.814)), v: inside, along: v, a: facing(inside), s, k, e })
  }
  return slots
}
export function streetPlan(surface, solid, signals) {
  const city = cityNetwork(),
    names = streetNames()
  const lamps = [],
    crossings = [],
    holders = [],
    gates = [],
    sockets = [],
    quiet = [],
    locs = []
  const batches = {}
  function place(type, row) {
    const list = batches[type] || (batches[type] = [])
    list.push(row)
    return row
  }
  function top(p) {
    return surface(...p, streetTop(p, 0.046))
  }
  function post(p, h, r = 0.153, height = 4) {
    if (solid.hit(p[0], h + 1.65, p[1], r + 0.086)) return false
    solid.circle(p, h - 0.261, r, height + 0.261)
    locs.push(p)
    return true
  }
  for (let l of city.arms) {
    const n = l.junction
    if (n.degree < 3 || n.rotary) continue
    const { p, v, a, k } = mastSite(l)
    const h = top(p),
      code = signalId(l)
    const road = names.indexOf(l.edge.name),
      cross = names.indexOf(crossingName(l))
    if (n.signal) {
      if (!post(p, h, 0.204, 7)) throw Error('Overlapping signal masts at ' + n.id)
      const reach = l.edge.w + 0.742 - l.edge.lanes[0] + 0.334
      place('mast', placement(p[0], h, p[1], a, code, cross, road))
      place('arm', placement(p[0], h, p[1], a, code, cross, road, 0, 0, reach))
      let lamp = add(p, side(v), 1.16)
      lamps.push([lamp[0], h + 6.081, lamp[1], 0.477])
      let heads = []
      for (let lane of l.edge.lanes) {
        let m = l.point(k, -lane)
        heads.push(place('head', placement(m[0], h + 5.41, m[1], a, code)))
      }
      let q = add(p, side(v), 0.453)
      heads.push(place('head', placement(q[0], h + 3.755, q[1], a, code, 0, 0, 0, 0, 0.811, 0.811, 0.811)))
      holders.push({ p, h, l, a, heads, reach, code })
      if (l.zebra) {
        let pair = []
        for (let z of [-1, 1]) {
          const { p: here, a: against, v: axis } = crossingSite(l, z)
          const base = top(here)
          if (z > 0 && post(here, base, 0.121, 3.079))
            place('lowPost', placement(here[0], base, here[1], against, code))
          let screen = add(here, axis, 0.242)
          pair.push(place('pedestrian', placement(screen[0], base, screen[1], against, code, z)))
        }
        crossings.push({ l, pair })
      }
    } else if (l.zebra && post(p, h, 0.112, 3.21)) {
      place('streetpost', placement(p[0], h, p[1], a, code, cross, road))
      quiet.push({ l, p, h, a })
    }
  }
  for (let { l, gate } of signals.gates) {
    let s = l.cut + gate.where - gate.stop + 1.216
    let p = l.point(s, l.edge.w + 0.683)
    const h = top(p),
      code = signalId(l.back)
    if (!post(p, h, 0.153, 4.8)) throw Error('Clash at crossing ' + l.edge.index)
    place('gate', placement(p[0], h, p[1], facing(mul(vector(l, s), -1)), code))
    gates.push({ l, p, h, gate, code })
  }
  for (let e of city.edges)
    for (let k of [-1, 1]) {
      const broad = e.w >= 6.221 || e.trunk
      const spacing = broad ? 28.63 : e.rotary ? 27.426 : e.type === 'mews' ? 41.721 : 33.724
      const shift = broad ? 0 : k * 0.227
      const sites = vergeSlots(e, k, spacing, shift)
      let seed = hash(e.index, k, 276)
      for (let j = 0; j < sites.length; j++) {
        let { p, a, v, s } = sites[j]
        if (e.trunk && min(s, e.span - s) < 14.2) continue
        let h = top(p)
        if (!post(p, h, broad ? 0.191 : 0.166, broad ? 8.658 : 5.16)) continue
        const code = e.index * 65536 + (k + 1) * 256 + j
        const banner = broad && !e.trunk && abs(p[0]) < 657 && abs(p[1]) < 646
        let preferred = +(!j && seed > 0.39)
        let plate = e.limit === 50 ? 3 : e.limit === 45 ? 2 : e.limit === 35 ? 1 : e.limit === 60 ? 4 : 0
        const street = names.indexOf(e.name)
        const base = placement(p[0], h, p[1], a, j, street, plate, seed, code)
        place(broad ? 'swan' : 'lamp', base)
        if (banner) place('banner', base)
        if (preferred && !e.rotary) place('trafficSign', base)
        const q = add(p, v, broad ? 2.68 : 0)
        lamps.push([q[0], h + (broad ? 7.428 : 4.269), q[1], broad ? 1.24 : 0.94])
        if (broad) {
          const r = add(p, v, -1.051)
          lamps.push([r[0], h + 4.169, r[1], 0.573])
        }
        sockets.push({ e, k, s, p, v, h, a, broad })
      }
    }
  return { batches, lamps, crossings, holders, gates, sockets, quiet, locs, names }
}
