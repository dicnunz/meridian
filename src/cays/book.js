import { platformAt, wharf } from './piers.js'
// Survey of the Lantern Islands. Heights are absolute, X points along
// the hoop, Z down-lake. The origin is 1,340 m east and 800 m north of
// Aurora Quay. The real bathymetry continues under quays and bridges.
export const harbour = { x: -20056, z: 28922 }
export const tarmac = 3.087,
  quay = 3.225,
  lane = 4.45,
  verge = 10.53
export const beacon = { x: -421, z: -124.5, r: 19.4, tower: 6.9, foot: 3.793 }
export const N = 0,
  E = 1,
  S = 2,
  W = 3
export const tau = 2 * Math.PI
const { abs, floor, min, max } = Math
export function toss(key) {
  // Independent from the terrain module so this can define the floor.
  let i = 0
  return () => {
    let n = Math.imul(++i, 1597334677) ^ Math.imul(key, 3812015801) ^ 4721
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
}
export function local(x, z, r = 0) {
  return (
    z > harbour.z - 804 - r && z < harbour.z + 774 + r && x > harbour.x - 483 - r && x < harbour.x + 503 + r
  )
}
export const global = (x, z) => ({ x: x + harbour.x, z: z + harbour.z })
const names = [
  ['Plover', 'Netloft', 'Long Wharf', 'Halyard', null],
  [null, 'Brine', 'Albion', 'Salt Exchange', 'Spinnaker'],
  ['Stow', 'Alder Bank', 'Saint Elmo', 'Tidehouse', 'Windward'],
  ['Watch', 'Linen Island', 'Citrine', 'Cathedral', 'Drystack'],
  ['Saffron', 'Low Lantern', 'Goldfish', 'Stella', 'Herringbone'],
  ['Penny Bank', 'Tern', 'Citron', 'North Pearl', 'Glazier'],
  ['Beehive', 'Sugar Quay', 'Waxwork', 'South Pearl', null],
]
export const colX = [-376, -197, 30, 216, 399],
  rowZ = [-576, -400, -230, -12, 172, 365, 565]
export const islands = [],
  links = []
export const compass = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const lots = names.map((row, j) =>
  row.map((name, i) => {
    if (!name) return null
    const id = i + 5 * j
    const r = toss(5530 + id)
    let w = [70, 74, 72, 80, 65][i],
      d = [71, 67, 66, 73, 71, 78, 79][j]
    // Each island was built out separately. The inherited street centre
    // stays put even where the boatyards or granaries advanced a wall.
    if (j === 0 && i === 1) d = 88
    else if (j === 0 && i === 2) w = 77
    else if (j === 2 && i === 0) w = 64
    else if (j === 1 && i === 1) d = 63
    else if (j === 6 && i === 2) d = 92
    else if (j === 6 && i === 0) w = 82
    else if (i === 4) w = 61 + floor(r() * 12)
    const x = colX[i],
      z = rowZ[j]
    const cut = i === 4 || j === 0 ? 14 : 5 + floor(r() * 6)
    const o = {
      x,
      z,
      w,
      d,
      i,
      j,
      id,
      name,
      cut,
      links: [null, null, null, null],
      areas: [],
      ornaments: [],
      a: x - w,
      b: x + w,
      c: z - d,
      e: z + d,
    }
    islands.push(o)
    return o
  }),
)
export function cay(i, j) {
  return lots[j]?.[i] || null
}
function join(from, to, along, outer = 0) {
  const island = from || to
  const a = from ? (along ? from.b : from.e) : -792
  const b = to ? (along ? to.a : to.c) : 760.5
  const long = along ? from.i === 1 : from && to && from.j === 2
  const size = b - a
  const x = along ? (a + b) * 0.5 : island.x
  const z = along ? island.z : (a + b) * 0.5
  const crown = long ? 5.15 : outer ? 1.63 : min(1.894, size * 0.045)
  const style = long ? 2 : outer ? 3 : (7 * island.id + Number(along)) % 2
  const id = links.length
  const link = { from, to, along, outer, a, b, x, z, size, long: !!long, crown, style, id, width: 7.32 }
  links.push(link)
  if (from) from.links[along ? E : S] = link
  if (to) to.links[along ? W : N] = link
}
for (const o of islands) {
  const { i, j } = o
  if (cay(i + 1, j) && !(i === 1 && ![1, 5].includes(j)) && ![12, 25].includes(o.id))
    join(o, cay(i + 1, j), true)
  if (cay(i, j + 1) && !(j === 2 && ![0, 3, 4].includes(i)) && ![2, 8, 17, 26].includes(o.id))
    join(o, cay(i, j + 1), false)
  if (j === 0 && [1, 3].includes(i)) join(null, o, false, -1)
  if (j === 6 && [0, 2].includes(i)) join(o, null, false, 1)
}
// The elevation is piecewise linear, using the same divisions as the
// deck in the renderer. Lane paint, wheels and footfalls don't float
// off the mesh near the crest. Keep a dry 6.4 m shipping clearance.
export const segments = (b) => 2 * Math.ceil(b.size / 6)
export function girder(b, f) {
  return tarmac + b.crown * 4 * f * (1 - f) - 0.087 * (b.outer < 0 ? 1 - f : b.outer > 0 ? f : 0)
}
export function deckAt(b, s) {
  const n = segments(b),
    u = min(n, max(0, ((s - b.a) * n) / b.size)),
    j = min(n - 1, floor(u))
  const a = girder(b, j / n),
    h = girder(b, (j + 1) / n)
  return a + (u - j) * (h - a)
}
// Octagons with four equal, forty-five degree corners.
export function outlines(o, pad = 0) {
  const { w, d, cut } = o
  const h = w - pad,
    k = d - pad,
    a = h - cut + 0.5857864376 * pad,
    b = k - cut + 0.5857864376 * pad
  return [
    [-a, -k],
    [a, -k],
    [h, -b],
    [h, b],
    [a, k],
    [-a, k],
    [-h, b],
    [-h, -b],
  ]
}
export const inBounds = (o, u, v, r = 0) =>
  u < o.w + r && v < o.d + r && u + v < o.w + o.d - o.cut + 1.41421356 * r
const no = Object.freeze([])
function block(x, z) {
  return floor(x / 44) + 64 * floor(z / 44)
}
export function index() {
  const bins = new Map()
  const key = (x, z) => block(x, z)
  return {
    insert(o, x, z, w, d) {
      for (let j = floor((z - d) / 44); j <= floor((z + d) / 44); j++)
        for (let i = floor((x - w) / 44); i <= floor((x + w) / 44); i++) {
          const a = i + j * 64
          if (!bins.has(a)) bins.set(a, [])
          bins.get(a).push(o)
        }
    },
    at(x, z) {
      return bins.get(key(x, z)) || no
    },
  }
}
const ground = index(),
  spans = index()
for (const o of islands) ground.insert(o, o.x, o.z, o.w + 8, o.d + 8)
for (const b of links)
  spans.insert(b, b.x, b.z, b.along ? b.size * 0.5 + 8 : 17, b.along ? 17 : b.size * 0.5 + 8)
export function shore(x, z, r = 0) {
  for (const o of ground.at(x, z)) if (inBounds(o, abs(x - o.x), abs(z - o.z), r)) return o
  return null
}
export function span(x, z, r = 0) {
  for (const b of spans.at(x, z)) {
    const s = b.along ? x : z
    if (s >= b.a - r && s <= b.b + r && abs(b.along ? z - b.z : x - b.x) < b.width + r) return b
  }
  return null
}
export function opening(x, z, edge) {
  if (abs(z - harbour.z) > 806 || abs(x - harbour.x) > 478) return
  const b = span(x - harbour.x, z - harbour.z, 7.1)
  if (!b?.outer || b.outer * edge > 0) return
  return [b.x + harbour.x, b.width + 0.56]
}
export function isleLevel(u, v) {
  const s = min(u, v)
  if (s < lane) return tarmac
  if (s > lane + 0.16) return quay
  return tarmac + (s - lane) * (0.138 / 0.16)
}
export function bridgeEdge(lateral) {
  return 0.138 * min(1, max(0, (lateral - lane) / 0.16))
}
export function waterLine(x, z, r = 0) {
  // Passage below the narrow gallery between the light and Watch.
  return abs(x - beacon.x) < 2.531 + r && z >= beacon.z + beacon.r - 0.25 - r && z <= -85 + r
}
function tideHeight(z) {
  const start = beacon.z + beacon.r - 0.25
  return quay + (beacon.foot - quay) * min(1, max(0, (-85 - z) / (-85 - start)))
}
export function harbourFloor(x, z) {
  if (!local(x, z)) return
  x -= harbour.x
  z -= harbour.z
  const o = shore(x, z, 0.00001)
  if (o) return isleLevel(abs(x - o.x), abs(z - o.z))
  const b = span(x, z, 0.023)
  if (b) return deckAt(b, b.along ? x : z) + bridgeEdge(abs(b.along ? z - b.z : x - b.x))
  if (
    abs(x - beacon.x) < 20 &&
    abs(z - beacon.z) < 20 &&
    (x - beacon.x) ** 2 + (z - beacon.z) ** 2 <= beacon.r ** 2
  )
    return beacon.foot
  if (waterLine(x, z)) return tideHeight(z)
  return platformAt(x, z)
}
// Rectangles of reclaimed ground are solid down to the lake bed.
// Skiffs and divers can still pass all the way under each bridge.
export function quayWall(x, z, r = 0) {
  if (!local(x, z, r)) return false
  x -= harbour.x
  z -= harbour.z
  return (
    !!shore(x, z, r) || !!wharf(x, z, r) || (x - beacon.x) ** 2 + (z - beacon.z) ** 2 < (beacon.r + r) ** 2
  )
}
export function overhead(x, z) {
  return (
    local(x, z) &&
    (!!span(x - harbour.x, z - harbour.z, 0.44) || waterLine(x - harbour.x, z - harbour.z, 0.44))
  )
}
export function pier(x, z, r) {
  if (!local(x, z, r)) return false
  x -= harbour.x
  z -= harbour.z
  const b = span(x, z, r)
  if (!b) return false
  const l = b.long || b.outer
  const d = abs(b.along ? x - b.x : z - b.z)
  return l && abs(d - b.size * (b.outer ? 0.22 : 0.308)) < r + 1.27
}
export function pin() {
  return {
    ...global(-37.81, -72.2),
    yaw: -1.314,
    pitch: 0.083,
    name: 'Lantern Islands',
    kind: 'Port Aurora',
    canal: true,
    hour: 16.37,
  }
}

export function canalEdge(x, z) {
  if (!local(x, z)) return
  x -= harbour.x
  z -= harbour.z
  const o = shore(x, z)
  if (o) return min(abs(x - o.x), abs(z - o.z)) - lane
  const b = span(x, z)
  if (b) return abs(b.along ? z - b.z : x - b.x) - lane
}
export function pierRoad(x, z) {
  if (!local(x, z)) return false
  const b = span(x - harbour.x, z - harbour.z)
  return !!b
}
