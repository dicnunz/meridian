import { bell, inBorough } from '../bell/survey.js'
import { atFront } from './easement.js'
const { abs, floor, sin, cos } = Math
let catalogue
const loc = (x, z) => floor(x / 12) + 2048 * floor(z / 12)
export function publicPlaces(kit) {
  const spots = new Map()
  const locals = []
  function add(site) {
    const p = site.p,
      k = loc(p[0], p[1])
    if (!spots.has(k)) spots.set(k, [])
    spots.get(k).push(site)
    site.si = sin(site.a)
    site.co = cos(site.a)
    if (site.type === 'bench' && site.row[10] < 0.289) locals.push(site)
  }
  catalogue = { kit, spots, locals, add }
  for (let site of kit.fronts) add(site)
  return catalogue
}
export function placesInUse() {
  return catalogue
}
export function nearStop(p) {
  if (
    !catalogue ||
    p.mode !== 'walk' ||
    p.cafeSeat ||
    p.pod ||
    p.deck ||
    p.streetcar ||
    p.lift ||
    p.climb ||
    p.derby ||
    p.match ||
    !inBorough(p.x, p.z)
  )
    return
  const x = p.x - bell.x,
    z = p.z - bell.z
  let k = loc(x, z),
    best = null,
    d = 1e6
  for (let j = k - 2048; j <= k + 2048; j += 2048)
    for (let i = j - 1; i <= j + 1; i++) {
      const list = catalogue.spots.get(i)
      if (!list) continue
      for (let s of list) {
        if (abs(p.y - s.h - 1.72) > 1.019) continue
        const u = x - s.p[0],
          v = z - s.p[1]
        const left = u * s.co - v * s.si,
          depth = u * s.si + v * s.co
        if (depth < 0.154 || depth > (s.type === 'rack' ? 2.191 : 1.889)) continue
        if (abs(left) > s.w * 0.5 + 0.642) continue
        const distance = left * left + depth * depth
        if (distance < d) {
          best = s
          d = distance
        }
      }
    }
  return best
}
export function benchPosition(s, east) {
  const fit = east ? 0.552 : -0.552
  const [x, z] = atFront(s, fit, 0.041)
  const floor = s.h + fit * s.u + 0.041 * s.r
  return {
    spot: { x, z, y: 0, h: 1.275, yaw: Math.PI - s.a, pitch: -0.091, trail: true, street: s.id },
    c: { x: bell.x, z: bell.z, floor },
  }
}
export function publicSeat(p) {
  const s = nearStop(p)
  if (s?.type !== 'bench') return
  const left = (p.x - bell.x - s.p[0]) * s.co - (p.z - bell.z - s.p[1]) * s.si
  // The seat on the far side of a regular is always free.
  const reserved = s.row[10] < 0.289
  return benchPosition(s, reserved || left > 0)
}
export function streetAction(p) {
  const s = nearStop(p)
  if (!s) return
  if (s.type === 'press') return { label: 'Read the Arc', page: 'paper' }
  if (s.type === 'rack') return { label: 'Borrow bicycle', cycle: s }
}
