import { bell } from '../../bell/survey.js'
import { topRing } from '../tier.js'
import { profile } from '../surveyor.js'
import { guilds } from '../trades.js'

// A double-height pied-à-terre over one workshop of each trade.
// The shaft is in the core. Its north or east gate opens into the
// upper room and the opposite gate into the ground-floor arcade.
export const houses = [
  [375985, 'The Bindery', 'Leather', 0x80382d, 0x255048, 0xdec8a5],
  [408753, 'Hearth & Vine', 'Cypress', 0x254744, 0xa25132, 0xcdab79],
  [351409, 'Wild Briar', 'Magnolia', 0x52674d, 0x9f4e54, 0xe0c398],
  [416945, 'Woven House', 'Heather', 0x4b415b, 0x974337, 0xc99d87],
  [490673, 'Cedar Hill', 'Saffron', 0x783e2b, 0xffbe58, 0xeed4af],
  [220337, 'Lantern Court', 'Indigo', 0x20364f, 0xb56532, 0xc7b79f],
  [404657, 'The Pendulum', 'Smoke', 0x394442, 0x966547, 0xb7b5a5],
  [486577, 'Silk & Worsted', 'Russet', 0x844233, 0x34475a, 0xddddbd],
  [257201, 'Clay Works', 'Celadon', 0x416562, 0x624b39, 0xdbc599],
  [470193, 'Starlight', 'Coffee', 0x513a2d, 0x536448, 0xcdaa68],
  [445617, 'Silver Salt', 'Prussian blue', 0x2d4560, 0x608388, 0xe4d4b2],
  [502961, 'The Atelier', 'Vermilion', 0x98402b, 0x363732, 0xcab689],
].map(([id, name, finish, paint, trim, linen], trade) => ({
  id,
  name,
  finish,
  paint,
  trim,
  linen,
  trade,
  guild: guilds[trade],
}))
const register = new Map(houses.map((h) => [h.id, h]))
export const leaseFor = (b) => register.get(b.id)

// Origin at the centre of the top storey's principal face. Outside
// lies along +Z. X runs towards the east in a south-facing room. The
// lobby is always further inland, behind the shop facing the street.
export const housePlan = {
  width: 11.64,
  depth: 11.393,
  height: 6.943,
  mezzanine: 3.372,
  lift: -12.818,
  cabinDepth: 2.446,
  windowWidth: 10.932,
  sill: 0.248,
  windowTop: 6.572,
  gateWidth: 2.782,
  gateTop: 3.364,
}
const { cos, sin, abs } = Math

// First-person focus comes down to the rig's pupil height as you climb.
// Keep gameplay's ground datum unchanged. Both the ray picker and the
// reflected eye use the same offset, even on the steps below the glass.
export function lensDrop(height) {
  const t = Math.min(1, Math.max(0, (height - 2.19) / 2.797))
  return 0.132 * t * t * (3 - 2 * t)
}
export const lobbyStop = (r) => (r.shopId === 416945 ? 1.54 : r.shopId === 490673 ? 1.987 : 2.26)
export function groundPoint(r, x, z) {
  return [r.u + r.c * x + r.s * z, r.v + r.c * z - r.s * x]
}
export function loungePoint(r, x, z) {
  return [(x - r.x) * r.c - (z - r.z) * r.s, (x - r.x) * r.s + (z - r.z) * r.c]
}
export function suitePoint(r, x, z, angle = 0, pitch = 0, y = 1.72) {
  return { x: r.x + r.c * x + r.s * z, z: r.z + r.c * z - r.s * x, y: r.top + y, yaw: angle - r.yaw, pitch }
}
export function arrangeHouse(b) {
  const h = leaseFor(b)
  if (!h) return
  const f = profile(topRing(b))[b.facade.i]
  const [u, v] = f.mid
  const yaw = f.yaw,
    c = cos(yaw),
    s = sin(yaw)
  const toRoom = (p) => [(p[0] - u) * c - (p[1] - v) * s, (p[0] - u) * s + (p[1] - v) * c]
  // Intersect the rear normal with the projected centre of the cabin.
  const q = b.shape.find((q) => {
    const [x, z] = toRoom(q.a),
      [x1, z1] = toRoom(q.b)
    return x < 0 && x1 > 0 && z < 0 && z1 < 0
  })
  if (!q) throw Error('Missing court face at ' + b.id)
  const [left, start] = toRoom(q.a),
    [right, end] = toRoom(q.b)
  const weight = left / (left - right)
  const gate = start + weight * (end - start)
  const bottom = b.base + 0.018,
    top = b.top - 2 * b.interval + 0.107
  const deck = {
    ...h,
    id: 'guild' + h.trade,
    shopId: b.id,
    suite: true,
    x: bell.x + u,
    z: bell.z + v,
    u,
    v,
    yaw,
    c,
    s,
    roof: b.top,
    top,
    bottom,
    floor: b.levels - 1,
    face: f.i,
    rear: q.i,
    gate,
    distance: (1 - weight) * q.w,
    alignment: abs(left - right) / q.w,
    level: b.interval,
  }
  const e = groundPoint(deck, 0, gate)
  deck.porch = { x: bell.x + e[0], z: bell.z + e[1], yaw: Math.PI - yaw, pitch: 0.081 }
  const [m, n] = groundPoint(deck, 0, gate * 0.5)
  deck.cover = [bell.x + m, bottom, bell.z + n, housePlan.width * 0.5, b.top - bottom, -gate * 0.5, c, s]
  const z = groundPoint(deck, 0, housePlan.lift)
  deck.cab = [bell.x + z[0], bell.z + z[1]]
  deck.walk = 1.496 + (housePlan.lift - gate) / 2.679
  deck.rise = deck.walk + 0.963
  deck.cruise = 3.113 + (top - bottom) / 13.447
  deck.dock = deck.rise + deck.cruise
  deck.span = deck.dock + 3.492
  return deck
}
export function residence(book, trade) {
  return book.find((r) => r.trade === trade)
}
export const stopOutside = (r, d = lobbyStop(r)) => ({
  ...suitePoint(r, 0, r.gate - d, Math.PI, 0.277 + 0.174 * (2.26 - d)),
  y: r.bottom + 1.655,
  walkup: 1.76,
  name: r.name,
  kind: 'Guild Rooms',
  guildId: r.trade,
})
export const landing = (r) => suitePoint(r, 0, -9.897, Math.PI, -0.046)
export const levelOf = (r) => r.floor

export const rooms = []
export function directoryOfHouses(stock, list) {
  rooms.length = 0
  for (let b of stock)
    if (leaseFor(b)) {
      const r = arrangeHouse(b)
      if (list) r.at = list.lookup(r.shopId)
      rooms.push(r)
    }
  rooms.sort((a, b) => a.trade - b.trade)
  return rooms
}
