import { bell } from '../../bell/survey.js'
import { guilds } from '../trades.js'

// The visitor arrives at the same place as a walk from the pavement.
// The head of a turned flight often points along the street, not at it.
export function tradeDescriptor(v, e) {
  const a = e.stair
  const [x, z] = a ? a.at(0, a.length + 0.439) : [e.x + e.s * 1.66, e.z + e.c * 1.66]
  return {
    shop: e.id,
    name: v.name,
    address: v.address.full,
    trade: v.code,
    place: [bell.x + x, bell.z + z, -(a?.angle ?? e.yaw)],
  }
}
export function waypoint(record) {
  const [x, z, yaw] = record.place
  return {
    x,
    z,
    yaw,
    pitch: -0.081,
    name: record.name,
    kind: record.address,
    shopId: record.shop,
    walkup: 1.765,
  }
}
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
export function shopList(market) {
  let list
  function lookup(id) {
    const v = market.boxes.get(id),
      e = market.doors.lookup.get(id)
    if (!v || !e || e.private) return null
    return tradeDescriptor(v, e)
  }
  function index() {
    if (!list) {
      list = market.list.map((v) => {
        const a = lookup(v.block.id)
        const keywords = normalize(a.name + ' ' + a.address + ' ' + guilds[a.trade])
        return { ...a, keywords }
      })
    }
    return list
  }
  function search(p, trade = -1, query = '') {
    const words = normalize(query).trim().split(/ +/).filter(Boolean)
    let rows = []
    for (let r of index()) {
      if (trade !== -1 && trade !== r.trade) continue
      if (words.length && !words.every((k) => r.keywords.includes(k))) continue
      const d = Math.hypot(r.place[0] - p.x, r.place[1] - p.z)
      rows.push({ r, d })
    }
    return rows.sort((a, b) => a.d - b.d || a.r.shop - b.r.shop)
  }
  return { lookup, search, index }
}
