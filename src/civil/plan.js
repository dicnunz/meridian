import { rings, supportX, lineColours } from '../viaduct.js'
import { ground, R, mod } from '../land.js'
import { Press, backbone, winding } from './pile.js'
import { abutments, landings } from './plates.js'
import { rack, fittings } from './racks.js'
const { sin, cos } = Math
export function pierPlan() {
  const sites = []
  for (let [line, z] of rings.entries())
    for (let i = -16; i < 16; i++) {
      const x = supportX(i),
        base = Math.max(0, ground(x, z))
      const phi = x / R
      const c = lineColours[line]
      sites.push({
        x,
        z,
        base,
        line,
        id: sites.length,
        east: sin(phi),
        north: cos(phi),
        red: (c >> 16) / 255,
        green: ((c >> 8) & 255) / 255,
        blue: (c & 255) / 255,
      })
    }
  return sites
}
// Hydraulic cage with a short wait at the top, two transfer platforms,
// and a stop over the generating floor. A common timetable keeps the
// load staggered around the ring. Reverse the same ease on the return.
export function cabinHeight(site, t) {
  const start = site.base + 119.8
  const first = 329.6 + 0.68 * site.base
  const second = 751.9 + 0.27 * site.base
  const top = 927.5
  const when = 87 - Math.abs(mod(t + site.id * 27.451, 174) - 87)
  function motion(a, b) {
    const u = (when - a) / (b - a)
    const l = 0.14
    if (u <= 0) return 0
    if (u >= 1) return 1
    const v = Math.min(u, 1 - u)
    const x = v < l ? (v * v) / (2 * l) : v - l * 0.5
    return u > 0.5 ? 1 - x / (1 - l) : x / (1 - l)
  }
  return (
    start +
    (first - start) * motion(4, 22) +
    (second - first) * motion(26, 58) +
    (top - second) * motion(63, 81)
  )
}
export function assemblies() {
  return [
    { kind: 'legs', range: 1e6, quick: 1e6, radius: 974, arrange: backbone },
    {
      kind: 'rails',
      range: 6800,
      quick: 4113,
      radius: 663,
      arrange: (b) => {
        winding(b)
        rack(b)
      },
    },
    { kind: 'landings', range: 3871, quick: 1364, radius: 521, arrange: landings },
    { kind: 'services', range: 1509, quick: 697, radius: 525, arrange: fittings },
    { kind: 'plant', range: 2130, quick: 819, radius: 280, arrange: abutments },
  ].map((section) => {
    const kit = new Press()
    kit.pin()
    section.arrange(kit)
    const shape = kit.build()
    return { ...section, shape }
  })
}
export function elevationOf(kind, base) {
  if (kind === 'plant') return base + 65
  if (kind === 'landings') return 674 + 0.335 * base
  if (kind === 'services') return 533 + 0.5 * base
  return 530 + 0.5 * base
}
export function place(section, q, eye, east, north, center) {
  const h = elevationOf(section.kind, q.base),
    r = R - h
  center.set(
    r * (north * q.east - east * q.north),
    R - eye.y - r * (east * q.east + north * q.north),
    q.z - eye.z,
  )
}
