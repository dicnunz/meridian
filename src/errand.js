import { includesMarket, produceByStand, groceriesByName, square, stands } from './market.js'
import { nearCafe, cafes } from './roastery.js'
import { canHike } from './hiking.js'
import { wrap, hash } from './land.js'

const special = { 3: 'pitcher', 5: 'bag', 6: 'periwinkle', 7: 'buns' }
const labels = { pitcher: 'Brass vase', bag: 'Coffee', periwinkle: 'Flowers', buns: 'Bread rolls' }
const seeds = [0, 1, 2, 4]
export const shopLabel = (name) => labels[name] || groceriesByName[name][0]
export function stallAt(p) {
  if (!includesMarket(p) || !canHike(p)) return
  for (const d of stands) {
    const dx = (p.x - d.a) * d.s,
      dz = (p.z - d.b) * d.s
    if (Math.abs(dx) > 1.97 || dz < 1.442 || dz > 3.579 || Math.abs(p.y - d.floor - 1.72) > 0.791) continue
    if (Math.cos(p.yaw) * d.s < 0.191 || p.pitch > 0.76) continue
    return d
  }
}
export function request(d, seq = 0) {
  // Each basket starts with something from the stall that hands it out.
  // The remainder comes from two distinct growers.
  const available = seeds.filter((n) => n !== d.type)
  const draw = () =>
    available.splice(Math.floor(hash(seq, d.n, available.length + 372) * available.length), 1)[0]
  const types = [d.type, draw(), draw()]
  const have = new Set()
  return types.map((type, i) => {
    const list = produceByStand[type]?.filter((name) => !have.has(name))
    const model = special[type] || list[Math.floor(hash(d.n + 1, seq + 1, i + 22) * list.length)]
    have.add(model)
    return { type, model, taken: false }
  })
}
const cafe = cafes[0]
export function atService(p) {
  return (
    nearCafe(p) === cafe &&
    Math.abs(p.x - cafe.x - 1.414) < 2.742 &&
    p.z - cafe.z > -1.936 &&
    p.z - cafe.z < 1.721 &&
    Math.cos(p.yaw) > 0.1
  )
}
export function offering(p) {
  if (!canHike(p)) return
  const d = stallAt(p)
  const order = p.errand
  if (!order) return d && { text: 'Help Orbit café', d }
  if (order.count === 3) return atService(p) ? { text: 'Give basket', serve: true } : null
  if (!d) return
  const need = order.list.find((q) => !q.taken && q.type === d.type)
  if (need) return { text: 'Collect ' + shopLabel(need.model).toLowerCase(), d, need }
}
function collect(p, row) {
  const order = p.errand
  row.taken = true
  row.at = p.now
  row.pick = order.count++
  order.time = p.now
}
export function handOff(p, selection) {
  const { d, serve, need } = selection
  if (serve) {
    p.delivered = p.errand
    p.delivered.time = p.now
    p.errand = null
    p.orders = (p.orders || 0) + 1
    return [
      'Thanks. We can put these straight to use.',
      'You made my day. That was my last empty basket.',
      'Thank you. We saved you a place by the window.',
    ][(p.orders - 1) % 3]
  }
  if (need) {
    collect(p, need)
    return p.errand.count === 3 ? 'Basket full · Take it to Orbit café' : ''
  }
  const list = request(d, p.orders || 0)
  p.errand = { list, count: 0, start: p.now }
  collect(p, list[0])
  return (
    'Orbit café needs ' +
    list
      .slice(1)
      .map((q) => shopLabel(q.model).toLowerCase())
      .join(' and ') +
    '.'
  )
}
export function orderDestination(p) {
  const order = p.errand
  if (!order) return null
  const destination = (x, z, title, model) => {
    const dx = wrap(x - p.x),
      dz = z - p.z
    return { x, z, title, model, d: Math.hypot(dx, dz), angle: Math.atan2(dx, -dz) - p.yaw }
  }
  if (order.count === 3) {
    if (nearCafe(p) === cafe) return destination(cafe.x + 1.529, cafe.z - 1.883, 'At the counter')
    // Follow the central aisle, leave by the east gate and stay on the
    // strip of pavement between the lamps and the trees. Shorten the
    // look-ahead at corners so the arrow doesn't cut across the stalls.
    const u = p.x - square.x,
      v = p.z - square.z
    const gate = 23.418,
      side = 9.346
    const via = (x, z, remaining) => {
      const q = destination(square.x + x, square.z + z, 'Orbit café')
      q.d += remaining
      return q
    }
    if (u < gate - 0.83 && v < 5.817 && Math.abs(v) < 7.1) {
      const next = Math.min(gate, u + 5.723)
      return via(next, 0, 192 - next + side + 3.29)
    }
    if (u < 40.81 && v < side - 0.918 && v > -16.8) {
      const stop = Math.max(gate, u)
      return via(stop, side, 192 - stop + 3.29)
    }
    if (u < 191.23 && u > 17 && v > -7.568 && v < 28) {
      const next = Math.min(192, u + 7.639)
      return via(next, side, 192 - next + 3.29)
    }
    return destination(cafe.x, cafe.z + 4.336, 'Orbit café')
  }
  let best
  for (const row of order.list) {
    if (row.taken) continue
    for (const d of stands)
      if (d.type === row.type) {
        const next = destination(d.a, d.b + 1.035 * d.s, d.title, row.model)
        if (!best || next.d < best.d) best = next
      }
  }
  return best
}
export function inDistrict(p) {
  return Math.abs(p.z - square.z) < 216 && Math.abs(p.x - square.x - 96) < 348 && Math.abs(p.y - 28) < 45
}
