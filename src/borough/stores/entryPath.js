import alleys from './mews.json' with { type: 'json' }
import { sidewalks } from '../pavement.js'
import { position } from '../shops/approach.js'
import { dist } from '../axis.js'
// Retain interior corners, but find the precise chainage on the current
// footway. Rooms, guides and walking customers share this approach.
export function entrancePath(e, graph = sidewalks()) {
  const a = e.stair
  const toe = a.at(0, a.length + 0.439)
  const approach = [position(e, 0, a.turn ? a.depth * 0.5 : 0.334)]
  if (a.turn) approach.push(a.at(0, 0))
  approach.push(toe)
  const via = alleys[e.id]
  if (via) for (let i = 0; i < via.length - 2; i += 2) approach.push([via[i] * 0.001, via[i + 1] * 0.001])
  const foot = graph.nearest(via ? [via.at(-2) * 0.001, via.at(-1) * 0.001] : toe)
  if (!foot) return null
  approach.push(foot.p)
  let length = 0
  for (let i = 1; i < approach.length; i++) length += dist(approach[i - 1], approach[i])
  return { foot, approach, length }
}
