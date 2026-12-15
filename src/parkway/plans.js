// Route survey. Stations on the drawing are measured in metres along
// the original tangent. The trip meter follows the as-built centreline.
// Closed paths use a common winding in the unrolled habitat.
import { C, X, Z, mix, shift, hash } from '../land.js'
import { rings as rails } from '../viaduct.js'

const { sin, cos, PI, floor, min, max, round } = Math
const north = -29.5 * Z,
  south = 29.5 * Z
const west = -15.38 * X,
  east = 11.5 * X
const bend = 417
const block = east - west - 2 * bend
const reach = south - north - 2 * bend
const sweep = (bend * PI) / 2
const northLeg = 0
const eastLeg = block + sweep
const southLeg = block + sweep + reach + sweep
const westLeg = southLeg + block + sweep
const belt = westLeg + reach + sweep

export const routes = [
  {
    name: 'Marigold Ring',
    short: 'Marigold',
    code: 'M1',
    key: 0,
    row: -18,
    codeColour: '#f5b532',
    length: C,
  },
  {
    name: 'Ridge Parkway',
    short: 'Ridgeline',
    code: 'M2',
    key: 1,
    row: 6,
    codeColour: '#66cbae',
    length: C,
  },
  { name: 'Aurora Coast', short: 'Aurora', code: 'M3', key: 2, row: 19, codeColour: '#67bde3', length: C },
  { name: 'Northway', short: 'Northway', code: 'M4', key: 3, codeColour: '#ef794c', length: belt },
]
export const centres = routes.slice(0, 3).map((r) => (r.row + 0.5) * Z)
export const across = 16,
  branch = 3,
  shoulder = across - branch
export const stripes = [2.67, 6.4, 10.13]
export const fork = 512,
  loop = 89.6,
  apron = 716
export const elbows = {
  north,
  east,
  south,
  west,
  bend,
  northLeg,
  eastLeg,
  southLeg,
  westLeg,
  reach,
  block,
  sweep,
  belt,
}
const axial = (x, z, dx, dz) => ({ x, z, dx, dz })
const arc = (t, cx, cz) => axial(cx + bend * sin(t), cz - bend * cos(t), cos(t), sin(t))

// Clockwise as seen on the atlas. X increases to the east, Z south.
export function baseLine(id, t) {
  if (id !== 3) return axial(t - C / 2, centres[id], 1, 0)
  if (t < eastLeg) {
    if (t < block) return axial(west + bend + t, north, 1, 0)
    return arc((t - block) / bend, east - bend, north + bend)
  }
  if (t < southLeg) {
    const u = t - eastLeg
    if (u < reach) return axial(east, north + bend + u, 0, 1)
    return arc(PI / 2 + (u - reach) / bend, east - bend, south - bend)
  }
  if (t < westLeg) {
    const u = t - southLeg
    if (u < block) return axial(east - bend - u, south, -1, 0)
    return arc(PI + (u - block) / bend, west + bend, south - bend)
  }
  const u = t - westLeg
  if (u < reach) return axial(west, south - bend - u, 0, -1)
  return arc(PI * 1.5 + (u - reach) / bend, west + bend, north + bend)
}
export const shelf = (side, z) => (side > 0 ? eastLeg + z - north - bend : westLeg + south - bend - z)

// Names as printed on the advance direction panels.
export const knots = []
for (let [k, z] of centres.entries())
  for (let side of [-1, 1]) {
    const x = side === -1 ? west : east
    const name = ['Mooring Sound', 'Birch Hill', 'Highwater', 'The Crags', 'Aurora West', 'Red Sail'][
      knots.length
    ]
    knots.push({ i: knots.length, name, x, z, side, ring: k, h: x + C / 2, v: shelf(side, z) })
  }

// Only grade and road clearance decide which exits can touch ground.
// These are the straight portions reserved at the start of the survey.
const proposals = [
  [-24, -19, -7, -3, 1, 5, 9, 15, 21, 27],
  [-17, -13, -9, -7, -5, -1],
  [-26, -22, -20, -17, -12, -7, -3, 1, 4, 7, 15, 30],
]
export const calls = []
for (let r of routes.slice(0, 3)) {
  const z = centres[r.key]
  for (let i of proposals[r.key]) {
    const x = i * X + shift(z)
    calls.push({ r: r.key, i, j: r.row, x, z, edge: x + C / 2, axis: 1 })
  }
}
for (let [side, rows] of [
  [-1, [-26, -14, -8, 8, 11, 17, 28]],
  [1, [-16, -6, -3, 0]],
]) {
  for (let j of rows) {
    const z = j * Z,
      x = side < 0 ? west : east
    calls.push({ r: 3, side, x, z, j, edge: shelf(side, z), axis: 0 })
  }
}

for (let [i, side] of [[-2, -1]]) {
  const z = side > 0 ? north : south
  const x = i * X + shift(z)
  const edge = side > 0 ? x - west - bend : southLeg + east - bend - x
  calls.push({ r: 3, side, x, z, i, edge, axis: 1 })
}
function intervals(id, exits) {
  const out = []
  const add = (s, g) => out.push([s - g, s + g])
  if (id === 3) {
    // Provide a generous margin on the outside of each rail tower.
    for (let z of rails) add(shelf(-1, z), 284)
    for (let t of [eastLeg, southLeg, westLeg, belt]) out.push([t - sweep - 24, t + 24])
    out.push([0, 24])
  }
  // Rampart escarpment. Hold the contour past the shoulder of
  // the hill to keep the lower exit within climbing grade.
  if (id === 2) add(22 * X + shift(centres[2]) + C / 2, 731)
  for (let k of knots) {
    if (id === k.ring) add(k.h, apron + 17)
    if (id === 3) add(k.v, apron + 17)
  }
  for (let p of exits) if (p.r === id) add(p.edge, apron + 15)
  out.sort((a, b) => a[0] - b[0])
  return out
}

// Hold a straight tangent through each set of switchbacks and let the
// deck drift gently across the fields between them. Value and first two
// derivatives vanish at the ends of a run, including the world seam.
function layingOut(route, exits) {
  const id = route.key
  const straight = intervals(id, exits)
  const spans = []
  let p = id === 3 ? 0 : straight[0][1]
  function gap(a, b) {
    const n = max(1, round((b - a) / 2530))
    if (b - a < 690) return
    let start = a
    for (let j = 0; j < n; j++) {
      const stop = j === n - 1 ? b : mix(a, b, (j + 0.13 - 0.26 * hash(j, id, 1256)) / n + 1 / n)
      const mid = 0.5 * (start + stop)
      const seed = floor(mid * 1.489)
      const long = stop - start
      const dy = id === 3 ? (mid > westLeg ? -1 : mid > eastLeg && mid < southLeg ? 1 : 0) : 0
      const direction = dy === -1 ? -1 : hash(seed, 628, id) < 0.5 ? -1 : 1
      const maxWidth = dy === -1 ? 298 : dy === 1 ? 172 : 254
      const width =
        direction *
        (0.674 + 0.325 * hash(seed, id, 799)) *
        min(maxWidth, 0.082 * long, 0.000025 * long * long)
      spans.push({ start, stop, width, scale: PI / long })
      start = stop
    }
  }
  for (let [a, b] of straight) {
    if (a > p) gap(p, a)
    p = max(p, b)
  }
  if (id !== 3) gap(p, straight[0][0] + route.length)
  return spans
}
export function alignment(route, exits) {
  const id = route.key,
    L = route.length,
    spans = layingOut(route, exits)
  return (station) => {
    let t = station
    const a = baseLine(id, t)
    if (spans.length === 0) return a
    if (t < spans[0].start) t += L
    let lo = 0,
      hi = spans.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (spans[mid].stop < t) lo = mid + 1
      else hi = mid
    }
    const arc = spans[lo]
    if (!arc || arc.start >= t) return a
    const r = (t - arc.start) * arc.scale
    const h = sin(r)
    const v = h * h * h * arc.width
    const d = 3 * h * h * cos(r) * arc.width * arc.scale
    const norm = 1 / Math.sqrt(1 + d * d)
    let { dx, dz } = a
    a.x -= dz * v
    a.z += dx * v
    a.dx = (dx - dz * d) * norm
    a.dz = (dz + dx * d) * norm
    return a
  }
}
