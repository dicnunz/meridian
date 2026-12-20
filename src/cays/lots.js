import { fence } from './piers.js'
import { terraces, watchRail } from './sunken.js'
import { strips } from './strips.js'
import { plazas } from './almanac.js'
import { tables } from './crosshall.js'
import { docks } from './capacity.js'
import { anchored } from './moorings.js'
import {
  compass,
  links,
  harbour,
  index,
  islands,
  quay,
  verge,
  local,
  shore,
  toss,
  span,
  deckAt,
  beacon,
  waterLine,
} from './book.js'
const { floor, abs, min, round, max, sin, cos, PI } = Math
export const paint = [
  0xba5438, 0xe7b050, 0xd98d55, 0xefa982, 0xf4e4b9, 0xbb6149, 0x689488, 0xd7b688, 0xe9c875, 0xe99676,
  0x96afad, 0x84a9b7, 0xd6d5b5, 0xa84936, 0x5e928d, 0xc98363, 0xe68547, 0xb6b980, 0xebd5bf, 0xb97b46,
  0xd8a487, 0xcb594b, 0x92acba, 0xedb660,
]
const clays = [0x894730, 0x7c4739, 0xab5838, 0xbd6947, 0x967152, 0x99453e, 0xdaae7d, 0xbd815b]
export const types = [
  // wall width, depth, shop floor, number of upper courses, storey, head
  { key: 'wharf', w: 11.7, d: 12.6, plinth: 4.35, n: 3, h: 3.43, rise: 5.08, form: 0 },
  { key: 'steps', w: 12.1, d: 12.8, plinth: 4.58, n: 4, h: 3.22, rise: 5.09, form: 1 },
  { key: 'balcony', w: 15, d: 13, plinth: 4.4, n: 4, h: 3.64, rise: 2.86, form: 2 },
  { key: 'courtyard', w: 12.5, d: 12.8, plinth: 4.25, n: 2, h: 3.47, rise: 2.79, form: 3 },
  { key: 'arcade', w: 14.6, d: 13.2, plinth: 4.69, n: 3, h: 3.48, rise: 3.22, form: 4 },
  { key: 'inn', w: 13.8, d: 13.4, plinth: 4.45, n: 6, h: 3.16, rise: 1.84, form: 5 },
  { key: 'brick', w: 15, d: 13.4, plinth: 4.75, n: 3, h: 3.79, rise: 4.12, form: 6 },
  { key: 'lantern', w: 11, d: 12.6, plinth: 4.22, n: 3, h: 3.11, rise: 4.72, form: 7 },
  { key: 'pavilion', w: 27, d: 25, plinth: 5.7, n: 11, h: 3.6, rise: 13, form: 8 },
  { key: 'tower', w: 31, d: 29, plinth: 5.2, n: 21, h: 3.625, rise: 20, form: 9 },
  { key: 'loft', w: 22, d: 30, plinth: 6.2, n: 2, h: 4.37, rise: 5.7, form: 10 },
]
for (const shape of types) {
  shape.eaves = shape.plinth + shape.n * shape.h
  shape.height = shape.eaves + shape.rise
}
const palaces = [0xf4ddac, 0xe1c390, 0xf0e2c6, 0xacbfba, 0x89a3a6, 0xe5cbac]
const housing = [0, 0, 1, 2, 2, 3, 3, 4, 4, 7, 7]
const sandy = [3, 2, 0, 4, 5, 5, 4, 5, 1, 7, 0, 3]
const quayHouses = [7, 0, 4, 1, 7, 2, 3, 0, 1, 7, 6, 2, 1]
const trade = [6, 6, 0, 1, 6, 6, 3, 0, 5, 6]
const special = new Map([
  ['17:0', 'square'],
  ['15:0', 'light'],
  ['18:1', 'cupola'],
  ['12:3', 'clock'],
  ['0:0', 'quarry'],
  ['0:3', 'quarry'],
  ['1:1', 'quarry'],
  ['2:0', 'quarry'],
  ['10:2', 'clock'],
  ['22:0', 'park'],
  ['20:2', 'park'],
  ['33:2', 'park'],
  ['6:3', 'park'],
  ['11:3', 'park'],
  ['14:2', 'park'],
  ['27:1', 'park'],
])
export const newTown = {
  7: ['keel', 'swirl', 'pavilion', 'bell'],
  8: ['zephyr', 'tower', 'swirl', 'bell'],
  9: ['', 'keel', '', 'swirl'],
  14: ['swirl', 'pavilion'],
  18: ['bell', '', '', 'swirl'],
  19: ['', 'pavilion', 'swirl'],
  24: ['', '', 'bell', 'tower'],
  29: ['swirl'],
}
const inland = new Set([3, 7, 8, 9, 13, 14, 18, 19, 24, 29])
const tradePorts = new Set([0, 1, 2, 6, 10, 25])
export function pose(x, y, z, a = 0, ink = 0xffffff, code = 0, sx = 1, sy = 1, sz = 1) {
  return { x, y, z, a, ink, code, sx, sy, sz, s: sin(a), c: cos(a) }
}
export function offset(o, u, v, y = 0) {
  return { x: o.x + o.c * u + o.s * v, z: o.z + o.c * v - o.s * u, y: o.y + y }
}
// The walking stream, window interiors, map and street furniture all use
// the same front wall. Measure exposure to the sky from the party edges.
let book = null
export function streets() {
  if (book) return book
  const walls = index(),
    lots = [],
    furniture = [],
    trees = [],
    lamps = [],
    bays = [],
    mooring = [],
    crown = [],
    retail = []
  const treeBays = index()
  let number = 0
  function block(x, z, w, d, h, radius = false, y = quay - 0.35) {
    const o = { x, z, w, d, h, radius, y }
    walls.insert(o, x, z, w + 2.2, d + 2.2)
    return o
  }
  function tree(x, z, h, kind = 1) {
    const o = { x, z, h, kind }
    trees.push(o)
    treeBays.insert(o, x, z, 1, 1)
    block(x, z, 0.223 + h * 0.004, 0.223 + h * 0.004, h, true)
  }
  function lamp(x, z, a, kind = 0, h = quay) {
    let o = pose(x, h, z, a, 0xffcf84, lamps.length)
    o.kind = kind
    lamps.push(o)
    block(x, z, 0.157, 0.157, 4.31, true)
  }
  function chair(x, z, a, kind = 0, h = quay) {
    let o = pose(x, h, z, a, 0xafffff, furniture.length)
    o.kind = kind
    furniture.push(o)
    const turn = abs(o.s) > 0.5
    block(x, z, turn ? 0.402 : 1.12, turn ? 1.12 : 0.402, 1.34)
  }
  function bollard(x, z, a, i) {
    const o = pose(x, quay, z, a, i % 3 ? 0x314552 : 0xa03424, mooring.length)
    mooring.push(o)
    block(x, z, 0.229, 0.229, 0.79, true)
  }
  for (const o of islands) {
    const random = toss(176489 + o.id * 71)
    const pick = (a) => a[floor(a.length * random())]
    const tradeSide = tradePorts.has(o.id)
    const high = inland.has(o.id)
    for (let q = 0; q < 4; q++) {
      const s = q === 1 || q === 2 ? 1 : -1,
        t = q >= 2 ? 1 : -1
      const firstX = verge + 0.43 * random(),
        firstZ = verge + 0.42 * random()
      const lastX = o.w - 8.69 - random() * 0.89,
        lastZ = o.d - 8.69 - random() * 0.94
      const width = lastX - firstX,
        depth = lastZ - firstZ
      const mx = o.x + s * (firstX + lastX) * 0.5,
        mz = o.z + t * (firstZ + lastZ) * 0.5
      const parcel = {
        q,
        x: mx,
        z: mz,
        w: width,
        d: depth,
        s,
        t,
        firstX,
        firstZ,
        lastX,
        lastZ,
        lots: [],
        o,
      }
      o.areas.push(parcel)
      let usage = special.get(o.id + ':' + q)
      if (!usage) {
        if (high && random() < (o.id === 8 || o.id === 9 ? 0.85 : 0.45)) usage = 'exchange'
        else if (tradeSide && random() < 0.411) usage = 'dock'
        else usage = 'court'
      }
      parcel.usage = usage
      function build(x, z, a, w, d, type) {
        const shape = types[type],
          r = random()
        let ink = type === 6 || type === 10 ? pick(clays) : type >= 8 ? pick(palaces) : pick(paint)
        if (ink === parcel.lots.at(-1)?.ink) ink = type === 6 || type === 10 ? 0xbb7254 : pick(paint)
        const style = type === 8 || type === 9 ? newTown[o.id]?.[q] || shape.key : shape.key
        const sy =
          (0.922 + random() * 0.152 + (type === 9 ? random() * 0.539 : 0)) *
          (type === 9 && (style === 'swirl' || style === 'bell')
            ? 0.792
            : style === 'keel'
              ? o.id === 9
                ? 0.685
                : 1.025
              : style === 'zephyr'
                ? 1.083
                : 1)
        const crownHeight =
          style === 'keel' || style === 'zephyr'
            ? 18.69
            : style === 'bell'
              ? 16.9
              : style === 'swirl'
                ? 18.85
                : shape.rise
        const h = (shape.eaves + crownHeight) * sy
        const item = pose(x, quay, z, a, ink, number++, w / shape.w, sy, d / shape.d)
        const u = abs(item.c) > 0.5 ? w * 0.5 : d * 0.5,
          v = abs(item.c) > 0.5 ? d * 0.5 : w * 0.5
        Object.assign(item, { w, d, h, u, v, type, parcel, shape, r, style })
        item.wall = block(x, z, u, v, h)
        parcel.lots.push(item)
        lots.push(item)
        if (type < 8) retail.push(item)
      }
      if (usage === 'court') {
        const deep = min(13.88, max(9.7, (depth - 12.98) / 2), 10.32 + 4.89 * random())
        const narrow = min(13.51, max(9.43, (width - 9.87) * 0.48), 10.12 + 5.17 * random())
        // North and south fronts run full width. A narrow passage gives
        // each court at least one way out even in the densest quarter.
        function terrace(u, d, across, outer, inner) {
          const space = across ? width : depth - deep * 2 - 0.08
          const count = max(1, round((space - (inner ? 4.42 : 0)) / (11.75 + random() * 1.791)))
          const alley = inner && count > 1 ? 1 + floor(random() * (count - 1)) : -1
          const gap = alley > 0 ? 4.461 : inner ? 3.67 : 0
          const weights = Array.from({ length: count }, () => 0.84 + random() * 0.38)
          const k = (space - gap) / weights.reduce((a, b) => a + b, 0)
          const direction = outer ? 1 : -1
          const angle = across ? (t * direction === 1 ? 0 : PI) : s * direction * PI * 0.5
          let f = (across ? firstX : firstZ + deep + 0.04) + (inner && alley < 0 ? gap : 0)
          for (let i = 0; i < count; i++) {
            if (i === alley) f += gap
            const w = weights[i] * k,
              length = d - random() * 0.63
            const u0 = f + w * 0.5,
              v0 = u - direction * length * 0.5
            let type = pick(tradeSide ? trade : outer ? quayHouses : high ? sandy : housing)
            if (w > 16.8) type = pick([2, 2, 4, 6, 5])
            if (w < 9.67) type = pick([0, 1, 7])
            build(o.x + s * (across ? u0 : v0), o.z + t * (across ? v0 : u0), angle, w - 0.05, length, type)
            f += w
          }
        }
        terrace(lastZ, deep, true, true, false)
        terrace(firstZ, deep, true, false, true)
        terrace(lastX, narrow, false, true, false)
        terrace(firstX, narrow, false, false, random() < 0.425)
        if (depth > deep * 2 + 9 && width > narrow * 2 + 9) tree(mx, mz, 8.52 + random() * 5.22, 0)
      } else if (usage === 'exchange' || usage === 'clock' || usage === 'cupola') {
        if (usage === 'exchange') {
          const type = random() > (o.id === 8 ? 0.22 : 0.67) ? 9 : 8
          const w = min(width - 7.05, (type === 9 ? 31 : 27) * (0.913 + random() * 0.239)),
            d = min(depth - 6.29, 26 + random() * 7)
          build(mx, mz, t > 0 ? PI : 0, w, d, type)
        } else {
          crown.push(parcel)
          const w = usage === 'cupola' ? 16 : (o.id === 10 ? 0.862 : 1) * 9.921
          parcel.h = usage === 'cupola' ? 73 : o.id === 10 ? 55.64 : 75.76
          block(mx, mz, w, w, parcel.h, usage === 'cupola')
        }
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            tree(mx + i * (width * 0.5 - 1.19), mz + j * (depth * 0.5 - 1.16), 9.17 + random() * 3.92)
      } else if (usage === 'dock') {
        const w = (width - 6.37) * 0.5
        for (const k of [-1, 1])
          build(mx + k * (w * 0.5 + 2.37), mz, t > 0 ? 0 : PI, w, min(depth - 4, 39), 10)
      } else if (usage === 'park') {
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            if (!i || !j || random() < 0.183) continue
            tree(
              mx + i * (width * 0.5 - 3.45) * 0.47 + random() - 0.52,
              mz + j * (depth * 0.5 - 3.18) * 0.473 + random() - 0.5,
              7.36 + random() * 7.8,
              pick([0, 0, 1, 3]),
            )
          }
      }
    }
    // Quay goods and curbside parking are arranged from the same posts
    // as the boatmans' chart. Leave the arcade and lifeboat slip open.
    for (let face = 0; face < 4; face++) {
      const [nx, nz] = compass[face]
      const angle = PI - face * PI * 0.5
      const length = nx ? o.d : o.w,
        d = nx ? o.w : o.d
      const at = (u, v) => [o.x + nz * u + nx * (d - v), o.z - nx * u + nz * (d - v)]
      for (const side of [-1, 1]) {
        const count = round((length - o.cut - 12) / 16.2)
        const space = (length - o.cut - 10) / count
        for (let i = 0; i < count; i++) {
          const u = side * (11.74 + i * space)
          const [x, z] = at(u, 1.286)
          if (
            (o.id === 15 && face === 0 && x < o.x) ||
            (o.id === 17 && (face === 0 || face === 3) && (x < o.x || z < o.z))
          )
            continue
          lamp(x, z, angle)
          if (i && random() < 0.361)
            tree(...at(u - side * space * 0.369, 1.945), 7.58 + random() * 2.288, pick([0, 1, 1, 3]))
          else if (i) chair(...at(u - side * space * 0.48, 1.322), angle)
          for (let j = 0; j < 2; j++)
            bollard(...at(u + side * space * (j ? 0.771 : 0.182), 0.489), angle, j)
        }
        const maxLength = length - 12.84
        for (let v = 18.74; v < maxLength; v += 16.42) {
          const [x, z] = at(v * side, d - 5.331)
          lamp(x, z, angle + PI, 1)
          if (v + 7 < maxLength && random() > 0.449)
            tree(...at(side * (v + 4.32), d - 5.502), 8.04 + random() * 3.105, 1)
          if (v + 12.8 < maxLength && random() > 0.41) {
            const [a, b] = at((v + 10.124) * side, d - 5.877)
            const heading = angle + PI * 0.5
            bays.push({
              id: 8100000 + bays.length,
              x: harbour.x + a,
              z: harbour.z + b,
              y: quay,
              c: cos(heading),
              s: sin(heading),
              heading,
              colour: floor(random() * 512),
              door: { u: 1.93, v: 0.24 },
              canal: true,
            })
          }
        }
      }
    }
  }
  const parcels = islands.flatMap((o) => o.areas)
  const freight = docks({ parcels, pose, offset, block, lamp })
  const mercato = tables({ pose, block, chair, tree, lamp, bollard })
  const gardens = plazas({ parcels, pose, block, chair, lamp, offset })
  const fittings = strips({ lamps, pose, offset, retail, block })
  terraces(block, chair, lamp)
  book = {
    fittings,
    gardens,
    mercato,
    freight,
    parcels,
    walls,
    lots,
    furniture,
    trees,
    lamps,
    bays,
    mooring,
    crown,
    retail,
    treeBays,
    block,
    lamp,
    chair,
    bollard,
    tree,
  }
  return book
}
export function quayFleet(x, z, rx, rz, visit) {
  if (!local(x, z, max(rx, rz))) return
  for (const car of streets().bays) if (abs(car.x - x) < rx && abs(car.z - z) < rz) visit(car)
}
export function harbourTrees(x, z, size, add) {
  if (!local(x + size * 0.5, z + size * 0.5, size * 0.5 + 8)) return
  for (const tree of streets().trees) {
    const a = tree.x + harbour.x,
      b = tree.z + harbour.z
    if (a >= x && a < x + size && b >= z && b < z + size) add(a, b, tree.h, tree.kind, true, quay)
  }
}
export function wallAt(x, y, z, r = 0.28) {
  if (!local(x, z, 4) || y > 260) return false
  const a = x - harbour.x,
    b = z - harbour.z
  if (y < 4.4 && anchored(x, z, r)) return true
  if (fence(a, b, y, r)) return true
  for (const o of streets().walls.at(a, b)) {
    if (y < o.y || y > o.y + o.h + 1.97) continue
    const dx = abs(a - o.x),
      dz = abs(b - o.z)
    if (dx < o.w + r && dz < o.d + r && (!o.radius || dx * dx + dz * dz < (o.w + r) ** 2)) return true
  }
  const link = span(a, b, 1.14 + r)
  if (link) {
    const s = link.along ? a : b,
      v = link.along ? abs(b - link.z) : abs(a - link.x)
    if (s > link.a - 0.017 - r && s < link.b + 0.017 + r && abs(v - (link.width - 0.198)) < r + 0.162) {
      const h = deckAt(link, s)
      if (y < h + 2.82 && y > h - 0.2) return true
    }
  }
  if (abs(b - beacon.z) < 51 && abs(a - beacon.x) < 23) {
    if (watchRail(a, b, y, r)) return true
    if (waterLine(a, b, r) && abs(abs(a - beacon.x) - 2.33) < 0.147 + r && y > 2.471 && y < 6.413)
      return true
    if ((a - beacon.x) ** 2 + (b - beacon.z) ** 2 < (beacon.tower + r) ** 2 && y < 84) return true
  }
  // Respect the safety posts at a dead end. A swimmer can climb onto
  // the dock anywhere else, as at the two original marinas.
  const o = shore(a, b, 1.73)
  if (o) {
    for (const d of [0, 1, 2, 3])
      if (!o.links[d]) {
        const [u, v] = compass[d]
        if (
          abs((a - o.x) * v - (b - o.z) * u) < 7.18 + r &&
          abs((a - o.x) * u + (b - o.z) * v - (u ? o.w : o.d) + 0.856) < 0.19 + r &&
          y < 5.95 &&
          y > 1.4
        )
          return true
      }
  }
  return false
}
export function fullyDry(x, z) {
  return local(x, z) && !!shore(x - harbour.x, z - harbour.z)
}

// A free pilot may leave the seaplane course. Blend in taller roofs
// inside the maritime district, leaving the surveyed takeoff and
// landing lanes completely unaffected.
const causeways = links.filter((b) => b.outer)
export function airway(x, z) {
  if (!local(x, z, 114)) return 0
  const u = x - harbour.x,
    v = z - harbour.z
  if (v > 807) return 0
  let target = 0
  const fall = (d) => {
    const t = min(1, max(0, d))
    return 1 - t * t * (3 - 2 * t)
  }
  for (const o of islands) {
    const from = Math.hypot(max(0, abs(o.x - u) - o.w - 7), max(0, abs(o.z - v) - o.d - 7))
    if (from > 125) continue
    target = max(target, 61 * fall(from / 72))
    if (o.id === 0 || o.id === 1 || o.id === 2 || o.id === 10) target = max(target, 95 * fall(from / 98))
    if (inland.has(o.id)) target = max(target, 185 * fall(from / 122))
    if (o.id === 12 || o.id === 15 || o.id === 18) target = max(target, 126 * fall(from / 114))
  }
  for (const b of causeways) {
    const dz = max(0, b.a - v - 6, v - b.b - 6)
    const dx = max(0, abs(b.x - u) - 19)
    target = max(target, 35 * fall(Math.hypot(dx, dz) / 39))
  }
  target = max(target, 111 * fall((Math.hypot(u - beacon.x, v - beacon.z) - 26) / 92))
  return target
}
