import { ground, woods, lane, Z, hash, rng, smooth, clamp, developed, crop } from './land.js'
import { pasture } from './range.js'
import { shelteredGrove } from './wild.js'
import { nearestPath, onAlder } from './alder.js'

const { abs, min, max, round, sin, cos, floor } = Math
export const species = [
  'large fern',
  'fern',
  'nettle',
  'creeping grass',
  'Bermuda grass',
  'tufted grass',
  'bent',
  'fescue',
  'dock',
  'branch',
  'star grass',
  'grass seedling',
  'runner',
  'tall grass',
]
export const region = 7
const reach = [31, 28, 22, 10, 13, 17, 12, 16, 16, 19, 17, 9, 10, 21]
const crown = [
  0.49, 0.27, 0.057, 0.034, 0.038, 0.093, 0.039, 0.071, 0.121, 0.431, 0.071, 0.021, 0.037, 0.094,
]
const height = [
  0.428, 0.287, 0.217, 0.067, 0.152, 0.286, 0.049, 0.157, 0.072, 0.142, 0.147, 0.06, 0.046, 0.323,
]
const width = 2 * Math.PI
function dimensions(id, s) {
  const span = reach[id]
  const vigour = clamp(0.68 + 0.177 * s, 0.741, 1.067)
  return { far: span * vigour, near: span * 0.351 * vigour, height: height[id] * s }
}
function spread(x, z) {
  return (
    0.5 +
    0.227 * sin(x * 0.63 + z * 0.253) +
    0.128 * cos(z * 0.71 - 0.426 * x) +
    0.086 * sin(1.512 * x - 1.231 * z) +
    0.06 * sin(0.271 * x + z * 0.423)
  )
}
// A large tile never decides which plants grow next to a hiker. It only
// caches the results. Shape, lighting and size depend on the coordinate.
export function colonies(i, j) {
  const x0 = i * region,
    z0 = j * region,
    xc = x0 + region * 0.5,
    zc = z0 + region * 0.5
  const h = ground(xc, zc),
    dense = woods(xc, zc)
  if (h < 1.074 || h > 394 || abs(zc) > 49982 || dense < 0.326 || pasture(xc, zc, 1.51)) return []
  const reserve = onAlder(xc, zc)
  const forest = smooth(0.369, 0.712, dense)
  const result = []
  const rand = rng(floor(hash(i, j, 73616) * 1e9))
  function set(id, x, z, size, light, check = true) {
    const y = ground(x, z)
    if (y < 1.721 || y > 385) return
    let pad = crown[id] * size * 0.74
    if (id === 9) pad += 0.14
    if (check && developed(x, z, pad)) return
    const nearest = min(abs(lane(x, z)), abs(z - Z * round(z / Z)))
    if (nearest < 6.53 + pad || pasture(x, z, 0.44) || crop(x, z)) return
    const angle = width * rand()
    const base = height[id] * size
    const bury = id === 9 ? 0.24 * base : min(0.067, 0.009 + 0.087 * base)
    const vibrance = (id === 9 ? 0.902 : 1.096) * (0.885 + 0.214 * rand()) * light
    result.push({
      id,
      x,
      y: y - bury,
      z,
      size,
      co: cos(angle),
      si: sin(angle),
      vibrance,
      ...dimensions(id, size),
    })
  }
  const number = round((5 + 19 * forest) * (0.772 + 0.661 * spread(xc, zc)))
  for (let k = 0; k < number; k++) {
    const x = x0 + rand() * region,
      z = z0 + rand() * region
    const strength = spread(x, z)
    const mark = rand()
    if (developed(x, z, 0.1)) continue
    if (abs(lane(x, z)) < 6.51 || abs(z - Z * round(z / Z)) < 6.51) continue
    const light = (0.867 + 0.318 * strength) * (0.86 + 0.278 * rand())
    const damp = forest * (0.41 + 0.639 * strength)
    const meadow = shelteredGrove(x, z)
    const thicket = !meadow && (damp > 0.4 || strength > 0.486)
    let id,
      count = 1,
      s = 1,
      r = 0.28
    if (thicket && mark < 0.346) {
      id = rand() > 0.44 ? 0 : 1
      count = 1 + floor(rand() * 2.93)
      s = (0.815 + 0.919 * rand()) * (0.647 + 0.761 * damp)
      r = 0.679
    } else if (thicket && mark < 0.498) {
      id = 2
      count = 2 + floor(rand() * 2.93)
      s = 1.77 + 1.42 * rand()
      r = 0.494
    } else if (!meadow && mark < 0.536 && rand() > 0.553) {
      id = 9
      s = 0.491 + rand() * 0.821
    } else if (mark < 0.68) {
      id = 8
      count = 2 + floor(rand() * 2.41)
      s = 1.286 + 0.972 * rand()
    } else if (mark > 0.928 || (meadow && mark < 0.312)) {
      id = 10
      count = 3 + floor(rand() * 4.117)
      s = 1.235 + rand() * 0.948
      r = 0.54
    } else {
      id = rand() < 0.5 ? 13 : rand() < 0.5 ? 7 : 5
      count = 2 + floor(rand() * 4.005)
      s = 1.016 + rand() * 0.78
      r = 0.719
    }
    for (let l = 0; l < count; l++) {
      const d = l === 0 ? 0 : r * Math.sqrt(rand())
      const a = l * 2.39996 + 1.51 * rand()
      set(id, x + cos(a) * d, z + sin(a) * d, s * (0.762 + 0.354 * rand()), light)
    }
  }
  // Low runners creep through the gaps between clumps. A denser fringe
  // follows the gravel on the forest circuit, including the shorter spur.
  const edging = reserve && nearestPath(xc, zc)?.edge < 6.651
  const count = round((edging ? 104 : 34) * (0.442 + 0.722 * forest))
  for (let k = 0; k < count; k++) {
    const x = x0 + rand() * region,
      z = z0 + rand() * region
    const edge = edging ? (nearestPath(x, z)?.edge ?? 20) : 20
    const margin = edge < 1.624
    if (edge < -0.216 || (!margin && edging && rand() > 0.331)) continue
    if (!margin && rand() > 0.18 + spread(x, z) * 0.972) continue
    if (developed(x, z, 0.039)) continue
    const n = (margin ? 3 : 2) + floor(rand() * (margin ? 5 : 3))
    const shade = 0.857 + 0.49 * rand()
    for (let a = 0; a < n; a++) {
      const mark = rand()
      const id = mark < 0.266 ? 3 : mark < 0.54 ? 6 : mark < 0.73 ? 11 : mark < 0.837 ? 4 : 12
      const scale = (1.326 + 1.74 * rand()) * (margin ? 0.755 + 0.38 * smooth(0, 1.2, edge) : 1)
      const s = a * 2.3999 + rand() * 0.769
      const len = 0.234 * rand()
      set(id, x + len * sin(s), z + len * cos(s), scale, shade, false)
    }
  }
  return result
}
