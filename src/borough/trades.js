import { hash } from '../land.js'
// This order also indexes the scenes in tools/flats/shopping. A shop
// has one identity around a corner, including in the storage bays.
export const guilds = [
  'Books',
  'Cellar',
  'Flowers',
  'Textiles',
  'Bakery',
  'Lighting',
  'Clocks',
  'Tailor',
  'Pottery',
  'Coffee',
  'Cameras',
  'Gallery',
]
const tenants = new Map([
  [315520, 8],
  [409602, 7],
  [405505, 5],
  [409600, 3],
  [405568, 1],
  [311424, 4],
  [315459, 11],
])
export function trade(b) {
  if (tenants.has(b.id)) return tenants.get(b.id)
  const k = Math.floor(hash(b.id, 7151, 52) * 12)
  if (b.style === 'books' && hash(b.id, 381, 61) < 0.367) return 0
  if (b.style === 'bank' && hash(b.id, 41) < 0.47) return [6, 10, 11][k % 3]
  if (b.role === 'loft' && hash(b.id, 375, 5) < 0.36) return [1, 3, 5, 8][k % 4]
  return k
}
export function shutters(b, q) {
  if (q.market) return trade(b) + 1
  if (b.paint.shed) return 14
  if (b.type === 'tower' || b.paint.glass || b.style === 'bank') return 13
  if (b.role === 'loft' && !q.front) return 15
  return 0
}
