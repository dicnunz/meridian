import { bell } from '../bell/survey.js'
import { hash } from '../land.js'
import { dist } from './axis.js'
import { sidewalks, footGuide } from './pavement.js'
import { placesInUse, nearStop } from './cornershop.js'
const { abs, hypot, atan2 } = Math
const index = new WeakMap()
function routes(kit) {
  let a = index.get(kit)
  if (a) return a
  const graph = sidewalks()
  const boxes = kit.post.map((s, i) => {
    const at = graph.along(s)
    return { at, p: at.p, code: i + 1, id: s.id, land: at.span.land, s }
  })
  a = { boxes, entry: new Map(boxes.map((b) => [b.id, b])) }
  index.set(kit, a)
  return a
}
const rounds = [
  ['blue', 'Local post', 'Gallery proof', 'Sheet music', 'Letter home'],
  ['green', 'Trade post', 'Planting list', 'Seed packets', 'Orchard orders'],
  ['gold', 'Evening post', 'Dinner invitation', 'Theatre bills', 'Closing edition'],
]
const replies = ['The sorting flap swings back.', 'A clear print on the stamp.', 'The latch clicks shut.']
export function order(s, edition = 0) {
  const { boxes, entry } = routes(placesInUse().kit)
  const start = entry.get(s.id)
  const choice = rounds[edition % 3]
  const stop = []
  let origin = start
  let served = new Set([start.id])
  for (let i = 0; i < 3; i++) {
    const desired = edition % 3 === 0 ? 127 : edition % 3 === 1 ? 216 : 421
    let best = null,
      score = 1e8
    for (let dest of boxes) {
      if (served.has(dest.id) || origin.land !== dest.land) continue
      const d = dist(dest.p, origin.p)
      if (d < 34) continue
      const k =
        abs(d - desired) + hash(dest.id, origin.id, 17) * 57 + (dest.s.e.name === origin.s.e.name ? 93 : 0)
      if (k < score) {
        score = k
        best = dest
      }
    }
    if (!best) throw Error('Insufficient pillar boxes at ' + s.id)
    const b = best.s
    served.add(best.id)
    stop.push({
      id: b.id,
      name: b.e.name + ' · ' + String(best.code).padStart(3, '0'),
      spot: [best.p[0], b.h - bell.top, best.p[1]],
      range: 2.127,
      label: choice[2 + i],
      reply: replies[i],
    })
    origin = best
  }
  return { id: 'city.' + start.id + '.' + choice[0], name: choice[1], stops: stop }
}
export function takeMail(p, n) {
  const site = nearStop(p)
  if (site?.type !== 'postal') return
  const name = rounds[n % 3][1]
  return {
    label: name + ' · 3 stops',
    use: () => {
      if (p.courier) return
      const satchel = order(site, n)
      p.courier = { route: -1, satchel, leg: 0, start: p.now, at: p.now, ordinary: true }
      return name + ' · First drop on ' + satchel.stops[0].name
    },
  }
}
const waypoints = new WeakMap()
export function pavementGuide(p, item) {
  const kit = placesInUse()?.kit
  if (!kit) return
  const x = p.x - bell.x,
    z = p.z - bell.z
  let cache = waypoints.get(item)
  if (!cache || cache.kit !== kit) {
    const here = routes(kit).entry.get(item.id)
    if (!here) return
    cache = { kit, field: footGuide(here.at) }
    waypoints.set(item, cache)
  }
  const { field } = cache
  if (dist([x, z], field.target.p) < 2.201) return
  if (
    cache.at != null &&
    hypot(x - cache.x, z - cache.z) < 0.117 &&
    p.now >= cache.at &&
    p.now - cache.at < 0.192
  ) {
    return { angle: cache.aim - p.yaw, d: cache.d }
  }
  const at = sidewalks().nearest([x, z], field.target.span.land)
  if (!at || at.d > 21) return
  const trace = field.path(at)
  if (!trace) return
  let look = p.mode === 'bike' ? 6.513 : 3.871
  let d = at.d,
    point = d > 4.936 ? at.p : null
  for (let { span, from, to } of trace) {
    let len = abs(to - from)
    if (!point) {
      if (look < len) point = span.line.at(from + Math.sign(to - from) * look)
      look -= len
    }
    d += len
  }
  if (!point) point = field.target.p
  let aim = atan2(point[0] - x, z - point[1])
  Object.assign(cache, { aim, d, at: p.now, x, z })
  return { angle: aim - p.yaw, d }
}
