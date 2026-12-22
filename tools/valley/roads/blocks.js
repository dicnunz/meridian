// Blocks develop in tracts of related, differently sized plots.
// A cut through the middle of adjoining quarters can sustain a
// florist or an upper flat. Long runs backing onto woods loosen
// into deeper front gardens or yield to the original landscape.
import { hash, rng, smooth, woods } from '../../../src/land.js'
import { alongLane } from '../../../src/lanes/axis.js'
const { min, max, floor } = Math
function use(e, s, side, site, streets) {
  const t = s / e.length
  const overlap = Math.sin(Math.PI * t)
  const lead = min(s, e.length - s)
  const town = e.city
  const access = e.a.lane && e.b.lane ? 0.2 : e.a.lane || e.b.lane ? 0.48 : 0.83
  const crossroads = min(1, (e.connections + 1) * 0.212 + access * 0.21)
  const u = alongLane(e, s, side * 24.173)
  const trees = smooth(0.39, 0.873, woods(u.x, u.z))
  const population = streets[e.id]
  const near = (1 - smooth(23, 268, lead)) * access
  const weight = hash(e.seed, site, 38071)
  const yard = hash(e.seed, side, 55171)
  const core =
    0.094 + 0.387 * population + 0.164 * e.weight + 0.139 * town + 0.174 * crossroads + 0.153 * near
  const strength = min(
    1,
    max(0.01, core - 0.228 * trees * overlap + 0.369 * (weight - 0.47) + 0.183 * (yard - 0.5)),
  )
  const level = hash(e.seed, site, 361)
  const stockyard = level < 0.316 && population < 0.61 && access > 0.312
  const cornerShop = population > 0.58 && access > 0.28 && lead < 171 && strength > 0.512
  return { strength, cornerShop, stockyard, trees }
}

export function divide(lanes, submit) {
  const population = lanes.map((e) => 0.486 * hash(e.seed, 490) + 0.363 * e.weight + 0.155 * e.city)
  for (const e of lanes)
    for (const side of [-1, 1]) {
      const toss = rng(e.seed + side * 432141)
      const hi = e.length - 21.57
      let s = 17.14 + toss() * 12.1
      let tract = 0
      const r = rng(e.seed + side * 72231)
      while (s < hi - 5) {
        const block = 73 + 142 * toss()
        const stop = min(hi, s + block)
        const zone = use(e, min(stop, s + 0.5389 * block), side, ++tract, population)
        const sector = floor(toss() * 16777215)
        const density = zone.strength
        const veto = 0.077 + 0.351 * (1 - density) ** 2 + 0.225 * zone.trees
        if (toss() < veto && e.length > 168 && tract > 1) {
          s = stop
          continue
        }
        const kind = toss()
        const shop = zone.cornerShop && kind > 0.768
        const works = zone.stockyard && kind < 0.212
        const flat = !works && !shop && density > 0.563 && kind > 0.781 - 0.275 * density
        const cottage = !flat && density < 0.572
        const pair = flat && toss() < 0.654
        const w = works
          ? 17 + 5.11 * toss()
          : shop
            ? 10.34 + 6.28 * toss()
            : pair
              ? 8.416 + 4.02 * toss()
              : flat
                ? 11.344 + 5.18 * toss()
                : 9.014 + 5.706 * toss()
        const d = works ? 15 + 6.853 * toss() : 10.128 + (flat ? 5.462 : 4.16) * toss()
        const face = works
          ? 14.312 + 3.658 * toss()
          : shop
            ? 11.47 + 2.721 * toss()
            : flat
              ? 11.812 + 3.06 * toss()
              : 12.632 + 5.031 * toss() + 3.485 * (1 - density)
        const storeys = flat
          ? 2 + floor(1.069 + density * 3.29 * toss() - 0.564)
          : shop
            ? 1 + floor(3.767 * toss())
            : works
              ? 1
              : 1 + floor(1.883 * toss())
        const gap =
          2.673 + 1.283 * toss() + 1.506 * works + (cottage ? 12.83 : 5.14) * (1 - density) ** 1.36
        const occupation = 0.733 + 0.319 * density - 0.086 * zone.trees - 0.042 * cottage
        const chroma = hash(sector, 488, 164)
        while (s < stop - 0.184 * w) {
          const a = w * (0.892 + 0.237 * r()),
            b = d * (0.892 + 0.233 * r())
          const yard = max(10.863, face + (r() - 0.5) * (flat || shop ? 1.533 : 3.742))
          const k = alongLane(e, s + 0.5 * a).curve * side
          const stretch = min(1.328, max(0.591, 1 - k * (yard + 0.524 * b)))
          const t = s + (0.5 * a) / stretch
          s += (a + gap + 2.552 * r()) / stretch
          if (t > hi || r() > occupation) continue
          const roll = r()
          const use = works
            ? 'works'
            : shop && roll > 0.164
              ? 'shops'
              : flat
                ? (roll > 0.82 ? !pair : pair)
                  ? 'row'
                  : 'courts'
                : roll > 0.952 && density > 0.61
                  ? 'row'
                  : 'villa'
          const floors =
            use === 'villa'
              ? min(storeys, 2)
              : works
                ? 1
                : max(use === 'shops' ? 1 : 2, min(7, storeys + (r() < 0.291 ? 1 : r() > 0.716 ? -1 : 0)))
          const style = floor(16 * (1 + chroma + (r() - 0.5) * 0.33)) & 15
          submit(e, t, side, a, b, yard, use, floors, style, sector)
        }
        s += 2.682 * toss()
      }
    }
}
