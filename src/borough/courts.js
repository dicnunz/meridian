import { bell } from '../bell/survey.js'
import { X, Z } from '../land.js'
import { cityNetwork } from './network.js'
import { clamp } from './axis.js'
import { cutsFor } from './avenue.js'
import { grade } from './grade.js'
import { walkRise, cobble, hourglass } from './line.js'
import { floorType } from './quarters.js'
import { divide, triangles } from './polygon.js'
import { Slip } from './slips.js'

const { abs, ceil, max, min, round, floor, sqrt } = Math
const dx = X / 32,
  dz = Z / 32
const increasing = (a, b) => a - b
export function plotRing(f) {
  const points = []
  for (let link of f.sides) {
    let e = link.edge
    let samples = cutsFor(e)
    if (link.s < 0) samples.reverse()
    let w = link.s * (e.w + e.walk)
    for (let i = 0; i < samples.length - 1; i++) points.push(e.line.at(e.begin + samples[i], w))
    let returnPath = link.back.left.path
    for (let i = returnPath.length - 1; i >= 1; i--) points.push(returnPath[i].bank)
  }
  return points
}
const atTerminal = (x, z) => {
  if (abs(x) < 654 || abs(z) < 721) return 1
  return hourglass(clamp((Math.hypot(abs(x) - X * 0.5, abs(z) - Z * 0.5) - 13.12) / 12.3))
}
export function groundFill(f, x, z) {
  let height = cobble + walkRise - 0.011
  if (f.index >= 86 && f.index <= 90) {
    let d = abs(x - bell.rail)
    let ramp = hourglass(clamp((d - 4.139) / 2.318))
    height = cobble - 0.013 + ramp * (walkRise + 0.002)
  }
  return grade(x, z) + height * atTerminal(x, z)
}
function lines(start, end, step) {
  const cuts = []
  for (let k = floor(start / step) + 1; k * step < end; k++) cuts.push(k * step)
  return cuts
}
function intervals(low, high, n) {
  let r = []
  for (let i = 1; i < n; i++) r.push(low + ((high - low) * i) / n)
  return r
}
function patch(ring, f, G, plate) {
  // Keep metrical UVs. A translation puts the civic squares on a
  // second atlas while preserving their derivatives in metres.
  const shiftX = plate ? plate.u * plate.pitch - plate.x - plate.low : 0
  const shiftZ = plate ? plate.v * plate.pitch - plate.z - plate.left : 0
  const [u, v, U, V] = f.box
  const xCuts = lines(u - 32, U + 32, dx),
    zCuts = lines(v - 32, V + 32, dz)
  const kind = floorType(f)
  if (f.index >= 86 && f.index <= 90) {
    for (let k of [-1, 1]) for (let d of [4.139, 4.896, 5.661, 6.457]) xCuts.push(bell.rail + k * d)
    xCuts.sort(increasing)
  }
  const known = new Map()
  function vertex(p) {
    let x = p[0],
      z = p[1]
    let key = round(x * 10000) + 33554432 * round(z * 10000)
    let old = known.get(key)
    if (old !== undefined) return old
    const index = G.vertex(p, groundFill(f, x, z), x + shiftX, z + shiftZ, kind, plate ? 1 : 0, 0, f.index)
    known.set(key, index)
    return index
  }
  function fill(poly) {
    const indices = poly.map(vertex)
    const coords = indices.map((i) => [G.p[i * 3], G.p[i * 3 + 2]])
    triangles(coords, (i, j, k) => G.tri(indices[i], indices[j], indices[k]))
  }
  function square(poly) {
    let a = Infinity,
      b = Infinity,
      c = -Infinity,
      d = -Infinity
    for (let p of poly) {
      a = min(a, p[0])
      b = min(b, p[1])
      c = max(c, p[0])
      d = max(d, p[1])
    }
    const variation = abs(grade(a, b) + grade(c, d) - grade(a, d) - grade(c, b))
    let n = max(1, ceil(sqrt(variation / 0.055)))
    if (abs((a + c) * 0.5) > 633 && abs((b + d) * 0.5) > 706)
      n = max(n, ceil((c - a) / 3.6), ceil((d - b) / 3.6))
    if (n <= 1) return fill(poly)
    let x = intervals(a, c, n),
      z = intervals(b, d, n)
    divide(poly, 0, x, (stripe) => divide(stripe, 1, z, fill))
  }
  divide(ring, 0, xCuts, (stripe) => divide(stripe, 1, zCuts, square))
}
export function groundworks(city = cityNetwork(), parks) {
  const G = new Slip(38000)
  for (let f of city.faces) {
    if (f.outer) continue
    const ring = plotRing(f)
    patch(ring, f, G, parks?.byId.get(f.index))
  }
  return G.geometry()
}
