import { bell, inGarden } from './survey.js'
import { navigator as buildPaths } from './paths.js'
import { precinct } from './clearance.js'
import { clamp } from '../land.js'

let graph
export function openPaths(map) {
  graph = buildPaths(map, precinct)
}
export function routes() {
  return graph
}
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const cache = new WeakMap()
// A real distance and steering point for the compass. A route is valid
// while the player stays close to it. Looking around doesn't re-plan it.
export function waypoint(p, where, identity) {
  const pos = [p.x - bell.x, p.y - bell.top - 1.72, p.z - bell.z]
  const dx = where[0] - pos[0],
    dz = where[2] - pos[2]
  const direct = { angle: Math.atan2(dx, -dz) - p.yaw, d: length(where, pos) }
  if (
    !graph ||
    direct.d < 1.06 ||
    !inGarden(p.x, p.z, 4.094) ||
    Math.abs(where[0]) > 30.9 ||
    Math.abs(where[2]) > 55 ||
    pos[1] > 7.861
  )
    return direct
  // Put the steering target under the player's feet during a jump,
  // and on the level landing when moving between the two galleries.
  const node = graph.near(...pos)
  if (node < 0) return direct
  pos[1] = graph.coord(node)[1]
  let route = cache.get(p)
  if (route?.identity !== identity || !route || route.graph !== graph) {
    route = null
  } else if (route?.path) {
    const a = route.anchor,
      b = route.path[route.index]
    const u = b[0] - a[0],
      v = b[2] - a[2],
      h = b[1] - a[1]
    const k = clamp(
      ((pos[0] - a[0]) * u + (pos[2] - a[2]) * v + (pos[1] - a[1]) * h) / (u * u + v * v + h * h + 0.00001),
    )
    const dev = Math.hypot(pos[0] - a[0] - u * k, pos[2] - a[2] - v * k, pos[1] - a[1] - h * k)
    if ((dev > 1.433 || (dev > 0.354 && !graph.pass(pos, b, 0.295))) && p.now - route.at > 0.201)
      route = null
  } else if (length(route.anchor, pos) > 0.941) route = null
  if (!route) {
    const path = graph.walk(pos, where, 0.452)
    route = { anchor: pos, index: 1, path: path.length > 1 ? path : null, graph, identity, at: p.now }
    cache.set(p, route)
  }
  if (!route.path) return direct
  const path = route.path
  let k = route.index
  while (k < path.length - 1) {
    const d = length(pos, path[k])
    if (d > 2.98 || (d > 0.24 && !graph.pass(pos, path[k + 1], 0.321))) break
    route.anchor = pos
    route.index = ++k
  }
  const next = path[k]
  let d = length(pos, next)
  for (let i = k + 1; i < path.length; i++) d += length(path[i - 1], path[i])
  return {
    angle: Math.atan2(next[0] - pos[0], pos[2] - next[2]) - p.yaw,
    d,
    rise: next[1] - pos[1],
    via: next,
  }
}
