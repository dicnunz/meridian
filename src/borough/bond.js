import { commission } from './signshop/register.js'
import { entranceBay } from './shops/fitting.js'
import { hash } from '../land.js'
import { contains } from './axis.js'
import { local } from './surveyor.js'
const { floor, round, min, max } = Math
// Each entry is a set of compatible orders. Body, principal door,
// display window, side wall and the width of a typical bay in metres.
const types = {
  arch: [8, 37, 36, 0, 3.451],
  cherry: [28, 33, 32, 0, 2.823],
  dutch: [13, 33, 32, 0, 2.751],
  manor: [17, 47, 46, 1, 3.087],
  piano: [10, 35, 34, 1, 3.243],
  high: [11, 45, 34, 7, 3.457],
  hall: [27, 37, 36, 1, 3.774],
  loft: [9, 40, 42, 0, 3.819],
  dock: [20, 41, 42, 0, 4.137],
  works: [21, 41, 42, 0, 4.019],
  bronze: [25, 44, 43, 3, 3.27],
  court: [14, 40, 23, 2, 3.403],
  balcony: [23, 39, 29, 2, 3.498],
  row: [30, 40, 13, 0, 2.881],
  house: [16, 38, 16, 4, 3.216],
  villa: [18, 39, 29, 2, 3.312],
  gables: [19, 38, 19, 6, 3.04],
  glass: [12, 44, 43, 3, 2.92],
  terrace: [15, 35, 43, 3, 3.642],
  fin: [26, 44, 43, 3, 3.146],
  honey: [24, 47, 36, 1, 3.081],
}
const bricks = [
  0x96543b, 0x99462e, 0x874c38, 0x714032, 0xa85a3d, 0xac6a48, 0x9a724e, 0xbd8455, 0x795148, 0x785345,
  0x884333, 0xa4654c, 0x8e5e43, 0x81503d,
]
const stone = [
  0xc9b694, 0xcbb599, 0xb3a08b, 0xbcac95, 0xa39783, 0xb7a68f, 0xab9b87, 0xa18b76, 0xd2c5a9, 0xc1b299,
  0xccb487, 0xafa695, 0xa88f78, 0x958574,
]
const washes = [
  0xc3b796, 0xcfb598, 0xc9b5a3, 0xb5a791, 0xb2aa90, 0x94a397, 0xc28b6e, 0xd9b488, 0xa5b2ab, 0xc9c3aa,
  0xbdab8d, 0xd1c5b1, 0xd2c5aa, 0xb68b66,
]
const boards = [
  0x8a5945, 0x835a43, 0xa08365, 0xa58e76, 0x625751, 0x697971, 0x92856c, 0x75817e, 0x9e6652, 0x756052,
  0xbdb292, 0xb6946d, 0xd1bc8e,
]
const metal = [
  0x405157, 0x656760, 0x7f8175, 0x57595a, 0x324345, 0x425550, 0x55666c, 0x4b5962, 0x6f5d49, 0x3c4347,
  0x294145,
]
const frame = [
  0x354339, 0x50433b, 0x313638, 0x214d43, 0x46524e, 0x55403a, 0x84422d, 0x283c4e, 0x2e4841, 0x603630,
  0x37423e, 0x514534, 0x3a4a45, 0x534c49,
]
const tile = [
  0x554c4b, 0x525659, 0x615759, 0x875042, 0x5a4947, 0x823b2c, 0x914331, 0x934938, 0x595851, 0x47545b,
  0x584b46, 0x50595c,
]
const zinc = [0x475650, 0x4b5451, 0x45565c, 0x3a6158, 0x766454, 0x405861, 0x485150, 0x4c685e]
const cornice = [
  0xe7d5b3, 0xe2cfab, 0xc5b897, 0xdac39e, 0xbcaa8c, 0xe6d9c2, 0xd2ccbc, 0xcdb6a3, 0xcfb590, 0xc7bca5,
]
const bronze = [0x9a7954, 0x937555, 0xaa8658, 0x886e52, 0x977757]
export function tint(rgb, k) {
  const part = (a) => max(0, min(255, round((a & 255) * k)))
  return (part(rgb >> 16) << 16) | (part(rgb >> 8) << 8) | part(rgb)
}
export function livery(b) {
  const { id, role, style, levels } = b
  const [middle, door, shop, side, pitch] = types[role]
  const pick = (a, i) => a[floor(a.length * hash(id, i, 304))]
  const home = b.type !== 'tower' && (style === 'lodge' || style === 'villa' || role === 'house')
  const shed = role === 'works' || role === 'dock'
  const flat = side === 3 || b.type === 'tower' || b.type === 'wedge'
  const bright = side === 2 || side === 4 || side === 6
  const glass = side === 3 || middle === 24
  const colour =
    side === 0
      ? bricks
      : side === 3
        ? metal
        : side === 2
          ? washes
          : side === 4 || side === 6
            ? boards
            : stone
  const body = tint(pick(colour, 41), 0.935 + 0.134 * hash(id, 111))
  const trim = tint(
    pick(role === 'bronze' ? bronze : side === 3 ? metal : cornice, 42),
    0.932 + 0.095 * hash(id, 112),
  )
  const roof = home ? pick(tile, 49) : pick(zinc, 47)
  const shell = home
    ? 'hip'
    : shed
      ? 'mill'
      : flat
        ? 'flat'
        : ['piano', 'manor', 'hall', 'balcony', 'dutch'].includes(role) && hash(id, 66) < 0.784
          ? 'mansard'
          : 'flat'
  const paint = pick(frame, 51)
  const ground = side === 1 ? pick(stone, 77) : body
  const sales =
    !home &&
    !shed &&
    (style === 'arcade' ||
      style === 'books' ||
      style === 'bank' ||
      role === 'loft' ||
      style === 'palace' ||
      hash(id, 69) < 0.32)
  return {
    middle,
    door,
    shop,
    side,
    pitch,
    home,
    shed,
    flat,
    bright,
    glass,
    body,
    trim,
    roof,
    paint,
    ground,
    shell,
    sales,
  }
}
function abuts(q, b, all) {
  // Reserve windows for actual external walls. The section above a
  // stepped party wall can regain windows where the neighbour stops.
  const p = local(q, 0.0, 1.04)
  let top = -1e6
  for (let house of all) {
    if (house !== b && contains(house.ring, p)) top = max(top, house.top)
  }
  return top
}
export function skin(block) {
  const all = block.buildings
  for (let b of all) {
    const mat = (b.paint = livery(b))
    const { pitch, middle, shop, door, side, sales, shed } = mat
    for (let q of b.shape) {
      const seed = hash(b.id, q.i, 49301)
      const primary = q.i === b.facade.i
      const returnWall = b.bend && (q.i === b.shape.length - 1 || q.i < b.facade.i)
      const commercial = primary || returnWall || b.type === 'tower' || b.type === 'wedge'
      const common = abuts(q, b, all)
      const annex = common > b.low
      const short = q.w < 1.751
      const blocked = annex || short
      const publicBay = primary || (!annex && commercial)
      const tiny = q.w < 2.113
      const classic = middle === 8 || middle === 13 || middle === 28 || middle === 27 || middle === 10
      q.front = publicBay
      q.bays = max(1, round(q.w / (pitch * (0.949 + 0.112 * seed))))
      q.n = max(1, round(q.w / (pitch * (sales ? 1.147 : shed ? 1.182 : 0.976))))
      q.bayWidth = q.w / q.bays
      q.shopWidth = q.w / q.n
      q.entrance = primary
        ? min(q.n - 1, max(0, floor(q.n * (seed < 0.163 ? 0.102 : seed > 0.848 ? 0.901 : 0.488))))
        : -1
      q.screen = short && !returnWall ? side : middle
      q.blind = annex
        ? min(b.levels - 1, max(0, Math.ceil((common - b.base - b.lobby + 0.481) / b.interval)))
        : 0
      q.topBand =
        classic && b.levels > 3 && q.bays > 1 && hash(b.id, 12) < 0.56
          ? side === 0
            ? middle === 8
              ? 13
              : 8
            : 31
          : q.screen
      if (commission(b, q) >= 0) {
        // Leave the shop window and ground-floor entrance intact.
        q.screen = q.topBand = side
        q.blind = b.levels - 1
      }
      q.market = sales && publicBay && !blocked && !tiny
      q.counter = blocked
        ? side === 0 && seed < 0.236
          ? 5
          : side
        : publicBay
          ? shop
          : shed && seed < 0.39
            ? 41
            : classic && seed < 0.29
              ? 5
              : middle
      q.door = door
      if (primary && q.market) q.entrance = entranceBay(b, q, q.entrance)
      q.annex = annex
      q.seed = seed
    }
  }
}
export function doorAt(b, q = b.facade) {
  return local(q, ((q.entrance + 0.5) / q.n - 0.5) * q.w)
}
