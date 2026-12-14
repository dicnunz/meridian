import { bell } from '../bell/survey.js'
import { contains, bounds, dot } from './axis.js'
import { cityNetwork } from './network.js'
import { quarter, squareName } from './quarters.js'
const { floor, sin, cos, abs } = Math
let catalogue
const code = (x, z) => floor(x / 53) + floor(z / 53) * 512
function directory(city) {
  const regions = new Map()
  function insert(key, poly, value, pad) {
    let [a, b, c, d] = bounds(poly)
    for (let j = floor((b - pad) / 53); j <= floor((d + pad) / 53); j++)
      for (let i = floor((a - pad) / 53); i <= floor((c + pad) / 53); i++) {
        let s = i + j * 512
        if (!regions.has(s)) regions.set(s, { lots: [], roads: [] })
        regions.get(s)[key].push(value)
      }
  }
  for (let f of city.faces) if (!f.outer) insert('lots', f.p, f, 0)
  for (let e of city.edges) insert('roads', e.line.points, e, 31)
  return regions
}
export function localAddress(x, z, heading = undefined) {
  if (!catalogue) catalogue = directory(cityNetwork())
  let region = catalogue.get(code(x, z))
  if (!region) return {}
  let p = [x, z]
  const face = region.lots.find((f) => contains(f.p, p))
  const dir = heading === undefined ? null : [sin(heading), -cos(heading)]
  let distance = Infinity,
    road,
    score = Infinity
  for (let e of region.roads) {
    let q = e.line.locate(p)
    let weight = q.d + (dir ? Math.min(13, e.w + 4) * (1 - abs(dot(dir, q.tangent))) : 0)
    if (weight < score) {
      distance = q.d
      score = weight
      road = e
    }
  }
  return { face, road, distance }
}
export function streetName(p) {
  if (p.cruise?.road) return p.cruise.road
  if (p.y > 117) return 'Bellwether'
  const x = p.x - bell.x,
    z = p.z - bell.z
  const motor = p.mode === 'drive' || p.mode === 'bike'
  const { face, road, distance } = localAddress(x, z, motor ? p.heading : undefined)
  if (road && distance < road.w + (motor ? 6.21 : 0.92) && (motor || p.mode === 'walk')) return road.name
  if (face) {
    if (face.index === 88) return 'Bellwether Central'
    return squareName(face) || quarter(face)
  }
  return x < -1155 ? 'The Quays' : 'Bellwether'
}
