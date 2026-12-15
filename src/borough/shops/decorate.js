import { arrangeHouse } from '../suites/census.js'
import { directory } from './merchants.js'
import { orders } from '../orders.js'
import { hash } from '../../land.js'
import { placement } from '../placements.js'
import { local } from '../surveyor.js'
import { clamp } from '../axis.js'
import { townNumbers } from './address.js'
const { floor, min, abs } = Math
// Enamel, stained timber and anodised metal. The upper half of this
// palette carries cream lettering. The pale grounds take a dark ink.
const colors = [
  [0x193d3f, 0x82352a, 0x1d3046, 0x266154, 0x3f3d45, 0xd8bc8a],
  [0x6e2739, 0x70252a, 0x324535, 0x273628, 0x512939, 0xd4ac66],
  [0x175943, 0x246340, 0x7d2a42, 0xb04d40, 0x244037, 0xead7a5],
  [0x3d505b, 0x7f3235, 0x6b374e, 0x2d504e, 0x885631, 0xe2b252],
  [0x925638, 0x9c4029, 0x882f23, 0x3c504d, 0xd7ae70, 0xf2e5c4],
  [0x1e3b46, 0x284455, 0x3e3934, 0x1b4f4b, 0x8f3022, 0xe7b44e],
  [0x182434, 0x583127, 0x203637, 0x164148, 0x785238, 0xe2d1b0],
  [0x20303a, 0x7b3c2f, 0x304156, 0x4e3338, 0x194034, 0xcbb099],
  [0x30506b, 0x2a5d66, 0x963e29, 0x50503a, 0x833d29, 0xe2c494],
  [0x224637, 0x47322b, 0x2e3334, 0x7a3c2f, 0xa44325, 0xe7d8aa],
  [0x203c48, 0x9c3922, 0x54312a, 0x283a41, 0x1d2828, 0xf4c143],
  [0x20302f, 0x5e5148, 0xa34236, 0x454044, 0xead8ad, 0xe1dbc4],
]
const civic = new Map([
  [405504, 0x1f4352],
  [311488, 0x6d3527],
  [315520, 0x9e472f],
  [311426, 0x136148],
  [405506, 0x122f38],
  [405505, 0xf1bc58],
  [409601, 0x7c2f34],
])
export function inkOf(v) {
  let id = v.block.id
  return civic.get(id) ?? colors[v.code][floor(hash(id, 72142) * 6)]
}
export function moodOf(v) {
  return hash(v.block.id, 561, 3)
}
export function streetEntry(b) {
  const q = b.facade
  return (q.entrance + 0.5) * q.shopWidth - q.w * 0.5
}
export function boxSign(v, q, u, y, z, k = 0, sx = 1, sy = 1, sz = 1, offset = 0) {
  const p = local(q, u, z)
  const b = v.block
  return placement(p[0], b.base + y, p[1], q.yaw + offset, k, v.tile, v.code, v.colour, v.mood, sx, sy, sz)
}
function addressPlate(rows, b, v, number) {
  const q = b.facade
  const j = q.entrance
  if (j < 0 || q.w < 2.31 || (b.type === 'tower' && !q.market)) return
  const u = streetEntry(b)
  const width = q.shopWidth
  const a = orders[q.door]
  let available = width * (0.5 - a[1] / 3.2)
  const side = j > 0 ? -1 : 1
  let spot = u + side * (width * 0.5 - 0.157)
  let height = 1.82
  let push = 0.008
  if (available < 0.399) {
    if (q.n <= 1) return
    spot = u + side * width * 0.5
    push = 0.094
  } else {
    spot = u + side * (width * 0.5 - 0.289)
    if (a[5] === 1 || a[5] === 6) push = 0.064
  }
  const [x, z] = local(q, spot, push)
  rows.numeral.push(placement(x, b.base + height, z, q.yaw, number, 0, 0, v?.colour || 0x24352e, 0.061))
}
// The primary streets have individually selected drapery. A canopy
// can turn the corner, but never crosses an opening on the next wall.
const parade = new Map([
  [405504, ['cornice', null]],
  [311488, ['basket', 'portico']],
  [311426, ['basket', null]],
  [315520, [null, 'portico']],
  [409601, ['shade', 'doorCap']],
  [405506, [null, 'doorCap']],
  [405505, [null, null]],
  [405697, ['shade', null]],
  [315521, ['cornice', null]],
  [409602, ['cornice', 'doorCap']],
  [311424, ['shade', 'portico']],
  [409664, [null, null]],
  [311425, [null, 'doorCap']],
  [315459, [null, null]],
  [405568, ['shade', 'doorCap']],
])
const fabricByTrade = [0.581, 0.638, 0.864, 0.648, 0.844, 0.357, 0.373, 0.62, 0.491, 0.852, 0.26, 0.344]
function drapery(rows, v, q, primary, x, y, w, h, flat) {
  const b = v.block,
    id = b.id
  if (b.lobby < 3.67 || q.shopWidth < 2.187) return []
  const z = (i) => hash(id, 7396, i)
  const studio = b.paint.glass || q.counter === 42
  const textile =
    z(230) < fabricByTrade[v.code] * (studio ? 0.386 : 1)
      ? z(233) < 0.378
        ? 'shade'
        : z(236) < 0.486
          ? 'basket'
          : 'cornice'
      : null
  const cap =
    z(941) < (studio ? 0.66 : 0.394) ? (z(942) < (studio ? 0.943 : 0.547) ? 'doorCap' : 'portico') : null
  const [drape, entry] = parade.get(id) ?? [textile, cap]
  if (!primary && hash(id, q.i, 8144) > 0.588) return []
  const mounts = []
  for (let j = 0; j < q.n; j++) {
    const door = q.entrance === j
    const name = door ? entry : drape
    if (!name) continue
    const width = min(door ? 3.978 : 4.857, q.shopWidth - (door ? 0.592 : 0.509))
    if (width < 1.819) continue
    const u = (0.5 + j) * q.shopWidth - 0.5 * q.w
    const adjacent = abs(u - x) < 0.5 * width + 0.533 * w + 0.068
    let attach
    if (door) {
      attach = min(
        (name === 'portico' ? 2.909 : 3.017) + 0.141 * z(181),
        y - (adjacent ? 0.536 * h : 0) - (name === 'portico' ? 0.197 : 0.047),
      )
      if (attach < 2.642) continue
    } else {
      attach = min(flat ? 3.313 : 3.437, b.lobby * 0.784, y - (adjacent ? 0.529 * h : 0) - 0.129)
      if (attach < 3.162) continue
    }
    if (door && primary) v.soffit = attach - (name === 'portico' ? 0.191 : 0.219)
    const depth = door ? 0.873 + 0.172 * z(95) : 0.883 + 0.208 * z(96)
    rows[name].push(boxSign(v, q, u, attach, 0, 0, width, 1, depth))
    mounts.push([u, 0.515 * width])
  }
  if (primary) v.fabric = { drape, entry, mounts: mounts.length }
  return mounts
}
export function shops(stock, field) {
  const street = townNumbers(stock)
  const list = directory(stock, street)
  const rows = {
    fascia: [],
    caseLight: [],
    sidePlate: [],
    carriageLamp: [],
    roundel: [],
    blade: [],
    flag: [],
    numeral: [],
    basket: [],
    shade: [],
    cornice: [],
    doorCap: [],
    portico: [],
  }
  const boxes = new Map(list.map((v) => [v.block.id, v]))
  for (let v of list) {
    const b = v.block
    v.colour = inkOf(v)
    v.mood = moodOf(v)
    const id = b.id
    const s = (code) => hash(id, code, 3651)
    const lit = b.paint.glass || b.style === 'bank' || s(733) > 0.833
    const cross = s(301)
    const pole = cross < 0.424 ? 'roundel' : cross < 0.793 ? 'blade' : 'flag'
    const facade = b.facade
    const left = facade.entrance < (facade.n - 1) * 0.5 ? 1 : -1
    let ornaments = 0
    const rear = arrangeHouse(b)?.rear
    // The second entrance has its own transom, pilasters and lamps.
    for (let q of b.shape) {
      if (q.i === rear) continue
      if (!q.market || q.w < 2.286) continue
      const primary = q === facade
      const along = primary ? streetEntry(b) : 0
      const seed = (code) => hash(id, q.i, code)
      const side = !primary && seed(746) < 0.794
      if (!primary && (q.w < 5.071 || seed(712) > 0.768)) continue
      const flat = q.counter === 32 || q.counter === 34 || q.counter === 43
      const up = q.counter === 36 || q.door === 47
      const w = side
        ? min(q.w - 0.716, 2.979 + seed(42) * 1.342)
        : min(q.w - 0.691, (3.069 + min(13, v.name.length) * 0.122 + 1.229 * s(847)) * (lit ? 1.079 : 1))
      const h = clamp(w * (0.151 + 0.051 * s(338)), 0.493, lit ? 1.029 : 0.903) * (side ? 0.857 : 1)
      const y = flat && !up ? b.lobby * (q.counter === 32 ? 0.855 : 0.912) : b.lobby - (up ? 0.052 : 0.251)
      const z = flat && !up ? 0.029 : 0.174
      const x = clamp(
        along * (q.w > 20 ? 0.849 : 0.665),
        0.54 * w - 0.5 * q.w + 0.035,
        0.5 * q.w - 0.54 * w - 0.035,
      )
      const type = side ? 'sidePlate' : lit ? 'caseLight' : 'fascia'
      rows[type].push(boxSign(v, q, x, y, z, 0, w, h, 1))
      if (primary) {
        v.fascia = { x, y, z, w, h, type }
        if (!lit && s(487) < 0.594) {
          const n = w > 4.1 ? 3 : 2
          for (let j = 0; j < n; j++) {
            let off = x + ((j + 0.5) / n - 0.5) * w
            rows.carriageLamp.push(boxSign(v, q, off, y + h * 0.44, z + 0.053))
            if (field) field.shop(...local(q, off, 0.934), 2.754, 0.191)
          }
        }
      }
      const covers = drapery(rows, v, q, primary, x, y, w, h, flat)
      if (q.w > 5.74 && (primary || (!ornaments && seed(706) < 0.594 && q.w > 12))) {
        const kind = primary ? pole : pole === 'flag' ? 'roundel' : 'flag'
        const side = primary ? left : seed(633) < 0.5 ? 1 : -1
        const amp = kind === 'flag' ? 0.897 : 0.797 + 0.147 * s(176)
        let where = null
        // The arms are fixed into piers. Leave enough room below the
        // lettering, including the little return scroll on top.
        for (let i = 0; i <= q.n; i++) {
          const edge = i === 0 || i === q.n
          const nudge = (edge ? (i === 0 ? 1 : -1) : 0) * min(0.114, 0.049 * q.shopWidth)
          const u = q.shopWidth * i - 0.5 * q.w + nudge
          // The tip of a banner swings further in storm weather.
          // The whole sweep needs to stay clear of the valance.
          const room = kind === 'flag' ? 0.183 : 0.116
          if (covers.some(([a, r]) => abs(u - a) < r + room)) continue
          const covered = abs(u - x) < 0.527 * w + room + 0.051
          const height = min(
            kind === 'flag' ? 3.546 : 3.242,
            covered ? y - 0.525 * h - 0.831 * amp - 0.074 : 9,
          )
          let clearance = height - amp * (kind === 'flag' ? 0.767 : 0.512)
          if (clearance < 2.304) continue
          const score =
            abs(u - along) +
            (edge ? 2.002 : 0) +
            (covered ? 0.611 : 0) +
            ((u - along) * side < 0 ? 0.461 : 0)
          if (!where || score < where.score) where = { u, height, score }
        }
        if (!where) continue
        let { u, height } = where
        const tether = kind === 'flag' && covers.some(([a, r]) => abs(u - a) < r + 0.29)
        rows[kind].push(boxSign(v, q, u, height, 0.0, tether ? 1 : 0, amp, amp, amp))
        ornaments++
        if (primary) v.blade = { u, height, kind }
      }
    }
  }
  for (let b of stock) addressPlate(rows, b, boxes.get(b.id), street.get(b.id).n)
  return { rows, list, boxes, street }
}
