// The floor plan is also used for contact when a distant village
// is reached before the worker has sent its fine geometry.
import { wrap, ground } from '../land.js'
const { abs } = Math
const designs = new WeakMap()
export function elevator(b) {
  let g = designs.get(b)
  if (g) return g
  const { seed, h } = b
  const side = seed & 1 ? 1 : -1
  const x = 6.21 * side
  const house = { x, z: -4.21, w: 12.91, d: 10.9, h, type: 'head' }
  const hall = { x, z: 5.532, w: 15.488, d: 8.636, h: 6.135 + (seed % 4) * 0.271, type: 'hall' }
  const radius = 4.972 - (seed % 5) * 0.102
  const wall = (seed & 64 ? 0.615 : 0.537) * h
  const bins = [-1, 1].map((k) => ({
    x: -side * 9.78,
    z: k * 5.762,
    r: radius,
    h: wall + (k < 0 ? 1.342 : 0),
    type: 'bin',
  }))
  const brand = (seed * 47 + Math.floor(seed / 31)) % 12
  const parts = [house, hall, ...bins]
  g = { side, brand, house, hall, bins, parts }
  designs.set(b, g)
  return g
}
export function stairProfile(b, s = 1) {
  const { hall, house } = elevator(b)
  const x = s > 0 ? hall.x + 5.173 : house.x
  const edge = s > 0 ? 11.802 : -10.798
  let fall,
    n = 4,
    run
  const curb = 0.626
  for (let j = 0; j < 6; j++) {
    run = Math.min(s > 0 ? 3.613 : 3.42, n * 0.316)
    const h = ground(b.x + b.a * x, b.z + b.a * (edge + run * s))
    fall = b.y + curb - h
    const count = Math.max(2, Math.ceil(fall / 0.22) - 1)
    if (count === n) break
    n = count
  }
  return { x, edge, run, rise: Math.max(0.025, fall / (n + 1)), n, s, curb }
}
export function millContact(b, x, y, z, r = 0) {
  if (y < b.min - 1 || y > b.y + b.h + 5.774) return false
  const u = wrap(x - b.x) * b.a,
    v = (z - b.z) * b.a
  for (let q of elevator(b).parts) {
    const dx = abs(u - q.x),
      dz = abs(v - q.z)
    if (y > b.y + q.h + (q.r ? 3.16 : 4.227)) continue
    if (q.r) {
      if (dx * dx + dz * dz < (q.r + r + 0.141) ** 2) return true
    } else if (dx < q.w * 0.5 + r + 0.023 && dz < q.d * 0.5 + r + 0.017) return true
  }
  return false
}
// Each prefix and suffix indexes a word in the town-sign atlas.
// Two invertible shears form a unique place name across the seam.
export const roots = (
  'Honey Ember Rose Pearl White Ash Juniper Fox Bell Pecan Prairie Amber ' +
  'Elm Thistle Linden Liberty Otter Wheat Aspen Marlow Copper Sage Iron Claret ' +
  'Sugar Briar Pearlwood Chestnut Orchard Onyx Cider Sycamore Marble Mulberry Hazel Ivory ' +
  'Clover Opal Cedar Granite Elmwood Twin Walnut Morrow Maple Beacon Topaz Aubrey ' +
  'Fir Garnet Willow Saffron Silver Cotton Peach Blue Laurel Bird Birch Briarwood ' +
  'Cherry Falcon Aster Red'
).split(' ')
export const ends = (
  'Run Park Bluff Bridge Acres Brook Vale Field Bank Wood Ferry Meadow ' +
  'Bend Fork Glen Mills Downs Port Heights Falls Pass Point Township Bay ' +
  'Reach Hollow Crest Valley Dell Lake Walk River Shore Crossing Grove Springs ' +
  'Creek Creekside Wells Ridge Gardens Dale Landing Bluffton Center Summit Gables View ' +
  'Farm Hill Overlook Town Hilltop End Pines Terrace Square Oaks Rock Junction ' +
  'Commons Corners Harbor Green'
).split(' ')
export function townCode(p) {
  const a = (p.i + 17 * p.j + 5) & 63
  return [a, 64 + ((p.j + 37 * a - 13) & 63)]
}
export function townName(p) {
  const [a, b] = townCode(p)
  return roots[a] + ' ' + ends[b - 64]
}
export const labels = [
  ['THRESHER', 'GRAIN & SEED', 'OATS  •  RYE  •  BARLEY'],
  ['FIELD DAY', 'FAMILY MILLS', 'SLOW STONEGROUND FLOUR'],
  ['AMBER BEE', 'MALT WORKS', 'TWO ROW SPRING BARLEY'],
  ['PENNANT', 'BREAD FLOUR', 'THE MILL BY THE ROAD'],
  ['CROWN', 'SEED COMPANY', 'GROWERS’ COOPERATIVE'],
  ['WHISTLER', 'ROLLED OATS', 'SUN TOASTED SINCE 2198'],
  ['SILO N° 8', 'GRAIN & FEED', 'WHOLE GRAINS AND MASH'],
  ['MORNING', 'FLOUR MILL', 'SMALL BATCH  •  HARD RED'],
  ['LAKE STAR', 'GRANARY', 'WHEAT  •  OATS  •  MILLET'],
  ['FOXTAIL', 'MALT HOUSE', 'MALTSTERS AND ROASTERS'],
  ['AURORA', 'MILLING CO.', 'MILLED IN MERIDIAN'],
  ['GOOD TERN', 'SEEDS', 'GRASSES AND COVER CROPS'],
]
