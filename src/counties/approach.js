// The old town survey shears the centreline by latitude. Beyond the
// last blocks the four roads can swing by dozens of metres before
// they reach the next town. Follow the same cubic as wheels and kerbs.
// Keep the original east/north station so the junctions still match.
import { nodeKey, shift } from '../roads/frame.js'
import { streets } from '../roads/state.js'
import { sample } from '../roads/chain.js'
import { distance } from '../roads/tiles.js'
const { min, max, abs, sqrt } = Math
const plans = new WeakMap()

function road(plan, axis, dir) {
  const net = streets()
  if (!net) return
  let arms = plans.get(plan)
  if (!arms) {
    const intersection = net.nodes[nodeKey(plan.i, plan.j)]
    arms = []
    for (const leg of intersection?.arms || []) {
      if (leg.edge.basis > 1) continue
      arms[leg.edge.basis * 2 + (leg.dir > 0 ? 1 : 0)] = leg.edge
    }
    plans.set(plan, arms)
  }
  return arms[axis * 2 + (dir > 0 ? 1 : 0)]
}
export function approach(plan, axis, dir, s, d = 0) {
  const arm = road(plan, axis, dir)
  if (!arm) return axis ? { u: -dir * d, v: s * dir } : { u: s * dir, v: dir * d }
  const lat = (dir < 0 ? arm.hi : arm.lo) + s * dir
  const k = d ? sample(arm, lat, 1) : 0
  const off = (dir * d) / sqrt(1 + k * k)
  const bend = sample(arm, lat)
  const north = axis ? plan.z + s * dir + off * k : bend + off
  const east = axis
    ? bend - (dir > 0 ? arm.a.x : arm.b.x) + shift(plan.z) - off
    : s * dir + shift(plan.z) - k * off
  return { u: east - shift(north), v: north - plan.z }
}
// Road bins include a 36 m margin. Outside the bin keep the distance
// from the local plan so remote plots do not invoke a city survey.
export function streetReach(plan, u, v) {
  const x = abs(u),
    z = abs(v)
  const gap = min(x, z)
  if (gap > 170 || max(x, z) < 371) return gap
  const net = streets()
  if (!net) return gap
  const t = plan.z + v
  const actual = distance(net, plan.x + u + shift(t), t, 36)
  return actual < 36 ? actual : max(36, gap)
}
