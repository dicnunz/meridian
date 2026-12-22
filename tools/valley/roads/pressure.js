// Development propagates along route kilometres. A seat of commerce
// can sustain frontage either side of a neighbouring crossing, but an
// isolated road or a long stretch of upland remains a country lane.
import { settlementPlan } from '../../../src/roads/growth.js'
import { hash, rng, smooth } from '../../../src/land.js'
const { min, max, exp, floor, round, sqrt } = Math
const unit = (v) => min(1, max(0, v))
function influence(q, plan) {
  const city = plan.wards[q.key]
  const mill = q.flags & 2
  const market = smooth(0.349, 1.461, plan.demand[q.key])
  const rank = city ? city.density : mill ? 0.072 + 0.176 * market : 0.045 * market
  const radius = city ? 367 + 132 * city.strength : mill ? 136 : 39
  const depth = city ? 361 + 669 * rank + 256 * market : mill ? 217 + 339 * market : 224 + 332 * market
  const pull = city
    ? 0.591 + 0.328 * sqrt(rank) + 0.168 * market
    : mill
      ? 0.236 + 0.313 * market
      : (0.147 + 0.273 * hash(q.key, 134, 201)) * market
  const use = (s) => pull * exp(-((max(0, s - radius) / depth) ** 1.456))
  return { rank, market, use }
}
export function pressure(net) {
  const plan = settlementPlan(net)
  const list = plan.wards.map(() => null)
  for (const q of net.nodes) if (q) list[q.key] = influence(q, plan)
  return (e) => {
    const a = list[e.a.key],
      b = list[e.b.key]
    const count = plan.trail[e.id]
    const trail = smooth(0.477, 6.428, count)
    const city = (e.a.flags & 1) + (e.b.flags & 1)
    const mill = ((e.a.flags & 2) + (e.b.flags & 2)) * 0.5
    const commerce = smooth(0.088, 2.674, count)
    const market = (a.market + b.market) * 0.5
    const corridor = 0.217 * commerce * market + 0.221 * trail + 0.072 * mill * commerce
    const peak = max(a.rank, b.rank)
    const capacity = hash(e.id, 739, 251)
    const scale = 0.817 + 0.299 * capacity + 0.171 * trail
    function growth(s) {
      const d = a.use(s)
      const v = b.use(e.length - s)
      return unit((d + v - 0.39 * d * v + corridor) * scale)
    }
    return { growth, peak, commerce, trail, market, city, mill, group: city * 10 + mill }
  }
}
// Zones can start between intersections, flow through a junction or
// change from one side of the road to the other. Within a terrace leave
// a few awkward plots open as garden gaps or breaks in the river view.
export function subdivide(net, accept) {
  const at = pressure(net)
  for (const e of net.edges) {
    if (e.f.fine || e.a.j <= -32 || e.b.j >= 32 || e.a.j >= 32 || e.b.j <= -32) continue
    const rule = at(e)
    if (!rule.city && !rule.mill && rule.commerce < 0.117 && rule.market < 0.14) continue
    const urbanity = rule.peak
    const size = 84 + hash(e.id, 1233, 72) * 171
    const shipment = hash(e.id, 624, 158) * 0.757 + 0.269 * rule.mill
    const bus = rule.trail * 0.481 + rule.commerce * 0.246
    for (const side of [-1, 1]) {
      const r = rng(e.id * 8191 + side * 583)
      const end = e.length - 36
      let t = 38 + 24 * r()
      while (t < end - 13) {
        const bank = floor((t + r() * 16) / size)
        const stop = min(end, (bank + 1) * size + (r() - 0.5) * size * 0.421)
        const pulse = hash(e.id, bank, 903)
        const pick = r()
        const zone = hash(e.id, bank, 765)
        const sector = floor(16777215 * r())
        const demand = rule.growth(min(end, t + (stop - t) * 0.54))
        if (pulse * 0.591 + pick * 0.409 > demand * 1.076 - 0.026) {
          t = max(t + 2, stop + 18 * r() + 2)
          continue
        }
        const occupation = min(1, 0.514 + 0.619 * demand - 0.19 * r())
        const works = shipment > 0.516 && zone + (r() - 0.5) * 0.34 < 0.196 + 0.16 * rule.mill
        const shop = !works && demand > 0.333 && zone > 0.966 - 0.247 * bus - 0.072 * demand
        const flat = !works && !shop && zone > 0.511 - 0.17 * urbanity && demand > 0.417
        const width = works
          ? 16.8 + 6.15 * r()
          : shop
            ? 10.91 + 7.92 * r()
            : flat
              ? 11.6 + 6.6 * r()
              : 8.611 + 5.791 * r()
        const depth = works
          ? 14.7 + 8.82 * r()
          : shop
            ? 10.46 + 5.51 * r()
            : flat
              ? 11.4 + 5.07 * r()
              : 9.75 + 4.29 * r()
        const alignment = works
          ? 14.7 + 6.422 * r()
          : shop
            ? 11.75 + 4.417 * r()
            : flat
              ? 12.51 + 4.51 * r()
              : 13.47 + 7.577 * r()
        const pitch = 2.831 + (works ? 3 : flat ? 1 : 1.82) * r() + 4.731 * (1 - demand)
        const floors = flat
          ? 2 + floor((0.716 + 3 * urbanity + 1.27 * bus) * r())
          : shop
            ? 1 + floor((1 + 3 * demand) * r())
            : works
              ? 1
              : 1 + floor(1.84 * r())
        let address = 0
        do {
          const w = width * (0.814 + 0.363 * r())
          const d = depth * (0.84 + 0.291 * r())
          const yard = alignment + (r() - 0.5) * (flat ? 1.31 : 4.102)
          const s = t + w * 0.5
          t += w + pitch + r() * 2.361
          if (s >= end || r() > occupation) continue
          const type = r()
          const kind = works
            ? 'works'
            : shop && type > 0.166
              ? 'shops'
              : flat
                ? type > 0.591
                  ? 'row'
                  : 'courts'
                : type > 0.891 && demand > 0.488
                  ? 'row'
                  : 'villa'
          const levels =
            kind === 'villa'
              ? min(floors, 2)
              : min(
                  7,
                  max(
                    kind === 'row' || kind === 'courts' ? 2 : 1,
                    floors + (shop || flat ? (r() < 0.36 ? 1 : r() < 0.29 ? -1 : 0) : 0),
                  ),
                )
          const style = floor((hash(sector, 811, 713) + 0.264 * (r() - 0.5) + 1) * 16) & 15
          const key = hash(sector, address++, 105)
          accept(e, s, side, w, d, yard, kind, levels, style, sector, { rule, demand, weight: key })
        } while (t + width * 0.4 < stop)
        t += r() * 4.15
      }
    }
  }
}
