// The Seven Gardens. A bouquet is the same object on the seller's
// turntable, on a courier's ticket and on the rim of the fountain.
// Only palette indices go into a save. No pictures or personal data.
import { streets, offset, pose } from './lots.js'
import { quay, toss } from './book.js'
import { ephemeris } from './almanac.js'
import { tableY } from './awning.js'
import { landing } from './calls.js'
const { sin, cos, PI, abs, min, max, floor } = Math
export const tau = 2 * PI
export const petals = [
  ['Scarlet tulip', 0xd8151c, 0, 1.09],
  ['Amber tulip', 0xff9226, 0, 1.012],
  ['Sunflower', 0xffc629, 1, 1.124],
  ['Oxeye daisy', 0xfff9e7, 2, 0.958],
  ['Peony', 0xff7397, 3, 1.06],
  ['Camellia', 0xffead0, 3, 1.0],
  ['Dahlia', 0xb42051, 4, 1.083],
  ['Apricot dahlia', 0xff9658, 4, 1.108],
  ['Anemone', 0xb87cee, 5, 1.023],
  ['Iceland poppy', 0xff6639, 5, 0.966],
  ['Cosmos', 0xf478bb, 6, 0.913],
  ['Cornflower', 0x597fee, 7, 0.935],
].map(([name, ink, form, r], id) => ({ name, ink, form, r, id }))
export const glazes = [
  ['River jade', 0x28695b],
  ['China blue', 0x1d4684],
  ['Burnt honey', 0xb56720],
  ['Milk white', 0xeedcc2],
  ['Oxblood', 0x79242d],
  ['Deep green', 0x1f4040],
]
export const vases = ['Urn', 'Bottle', 'Fluted']
export const stalls = [
  { id: 7, name: 'Tulip', owner: 'Esther' },
  { id: 2, name: 'Sweet Pea', owner: 'Cora' },
  { id: 15, name: 'Chamomile', owner: 'Hattie' },
]
export const letters = [
  [
    'Leo',
    'My father painted half the bows on Brine. He still keeps a tin of that blue in his coat.',
    11,
    3,
    'He thought I’d brought the sea up to his chair. We sat until they took in the tables.',
  ],
  [
    'June',
    'This was a builders’ yard before the alder trees. My mother planted the first one on my birthday.',
    4,
    5,
    'The shade reaches the water now. I found a ribbon on her tree this morning.',
  ],
  [
    'Kit',
    'First day back on dry land. Leave them where I can see the offshore lights from the garden.',
    8,
    0,
    'I watched the lights come on in order, just like I used to on the midnight crossing.',
  ],
  [
    'Nell',
    'We promised each other a patch of summer, even here. Something the colour of the fields at harvest.',
    2,
    9,
    'He guessed who sent them from the first glimpse of gold. We’re walking back together.',
  ],
  [
    'Fen',
    'My sister steers the early boat. I leave her a roll here on the way to the ovens. A flower too, today.',
    1,
    7,
    'She pinned one beside the compass. I saw it go all the way around on the evening boat.',
  ],
  [
    'Della',
    'It would have been our thirtieth year on this corner. I’d like the square to look how he remembered it.',
    6,
    10,
    'Someone put his old café chair by the water. Even the paint on the arms is the same.',
  ],
  [
    'Iris',
    'The first kiln on South Pearl is warm again. I want a splash of colour against the new white glaze.',
    5,
    0,
    'The glaze took beautifully. I pressed a petal in the clay for the next firing.',
  ],
].map(([who, story, a, b, reply], i) => ({
  i,
  who,
  story,
  reply,
  a,
  b,
  garden: ephemeris[i][1] + ' Garden',
  island: ephemeris[i][0],
}))

export const bands = ['Crown', 'Heart', 'Fringe']
// The central stem, six flowers of the middle ring, twelve of the
// outer ring. Stable offsets let any individual bloom be changed.
export const stems = Array.from({ length: 19 }, (_, i) => {
  const ring = i === 0 ? 0 : i <= 6 ? 1 : 2
  const a = ring === 0 ? 0.1 : ((i - (ring === 1 ? 1 : 7) + (ring === 1 ? 0.33 : 0.14)) * tau) / (ring * 6)
  const r = (ring === 1 ? 0.134 : ring === 2 ? 0.244 : 0) * (1 + 0.049 * sin(i * 56.346))
  const y = [0.707, 0.636, 0.536][ring] + 0.011 * sin(i * 13.412)
  const f = [0.455, 0.792, 1.146][ring] + 0.13 * sin(i * 54.267)
  return {
    i,
    ring,
    a,
    r,
    y,
    f,
    x: sin(a) * r,
    z: cos(a) * r,
    size: [0.089, 0.072, 0.063][ring] * (1 + 0.088 * cos(i * 5.497)),
  }
})
export function palette(c, h, r, vase = 0, glaze = 0) {
  return { flowers: stems.map((o) => [c, h, r][o.ring]), vase, glaze }
}
const patterns = [
  [2, 6, 5, 0, 0],
  [0, 4, 3, 1, 1],
  [5, 8, 11, 2, 2],
  [4, 7, 9, 2, 0],
  [6, 5, 8, 0, 3],
  [1, 0, 2, 2, 1],
  [11, 3, 10, 1, 4],
]
export const initial = (i) => palette(...patterns[i % patterns.length])
export function bouquetCode(q) {
  return q.vase + ':' + q.glaze + ':' + q.flowers.join(',')
}
export const copyFlowers = (q) => ({ vase: q.vase, glaze: q.glaze, flowers: [...q.flowers] })
export const flowerValid = (q) =>
  q &&
  Array.isArray(q.flowers) &&
  q.flowers.length === 19 &&
  q.flowers.every((k) => Number.isInteger(k) && !!petals[k]) &&
  Number.isInteger(q.vase) &&
  !!vases[q.vase] &&
  Number.isInteger(q.glaze) &&
  !!glazes[q.glaze]
export const bound = (v, a, b) => min(b, max(a, v))
export const mod = (i, n) => ((i % n) + n) % n
export function mixGarden(index, seed, goal) {
  const rng = toss(63 + seed * 917 + index * 3645),
    n = (k) => floor(rng() * k)
  const req = letters[index]
  let c = goal ? req.a : n(petals.length)
  let h = goal ? req.b : mod(c + 2 + n(9), petals.length)
  let r = mod(h + 2 + n(9), petals.length)
  if (r === c) r = mod(r + 2, petals.length)
  const q = palette(c, h, r, n(vases.length), n(glazes.length))
  const k = n(petals.length),
    l = n(petals.length)
  for (let j = 0; j < 6; j++) if (j % 2 === 0) q.flowers[7 + 2 * j] = k
  if (seed % 3 === 0) for (let i = 2; i <= 6; i += 2) q.flowers[i] = l
  return q
}
export function flowerScore(q, id) {
  const r = letters[id]
  return q ? Number(q.flowers.includes(r.a)) + Number(q.flowers.includes(r.b)) : 0
}
// A low lacquer stand on the coping, centred midway between
// the brass dividers. Margin to the inside lip is 21 mm or more.
let workshop
export function stands() {
  if (workshop) return workshop
  const { gardens, mercato } = streets()
  const tables = stalls.map((s) => {
    const q = mercato.stands.find((o) => o.number === s.id)
    const p = offset(q, 0, 1.598, tableY + 0.002)
    return { ...pose(p.x, p.y, p.z, q.a), ...s, stall: q }
  })
  const lawns = gardens.basins.map((o, i) => {
    const a = ((i === 1 || i === 6 ? 8 : i === 5 ? 24 : i === 4 ? 2 : 0) * PI) / 16 + PI / 32
    const x = o.x + sin(a) * 4.202,
      z = o.z + cos(a) * 4.202
    const q = pose(x, quay + 0.89, z, a)
    const step = offset(q, 0, 2.284)
    const call = {
      ...landing(letters[i].garden, 'Flowers for ' + letters[i].who, step.x, step.z, -a, -0.067),
      garden: o.title,
      sheet: 'sights',
      request: i,
      hint: 'X to place flowers at the fountain',
      walkup: 0.93,
    }
    return { ...q, i, o, call }
  })
  return (workshop = { tables, lawns })
}
// Approach from any side of an assigned fountain. Approach the
// florist from the aisle, not through the rear shelf or the next stall.
export function atCounter(x, z) {
  if (abs(z + 49.5) > 19 || abs(x + 7) > 20) return
  for (const q of stands().tables) {
    const u = x - q.x,
      v = z - q.z
    if (abs(u * q.c - v * q.s) > 3.568) continue
    const d = u * q.s + v * q.c
    if (d > 0.403 && d < 4.19) return q
  }
}
const storeKey = 'meridian-garden-letters-v1'
export function inventory(read) {
  const blank = () => ({ gifts: Array(7).fill(null), parcel: null, draft: initial(0), request: 0 })
  const ok = (n) => Number.isInteger(n) && n >= 0 && n < 7
  const next = blank()
  try {
    const q = JSON.parse(read ? read() : localStorage.getItem(storeKey))
    if (ok(q?.request)) next.request = q.request
    if (flowerValid(q?.draft)) {
      next.draft = copyFlowers(q.draft)
      if (ok(q.parcel)) next.parcel = q.parcel
    }
    for (let i = 0; i < 7; i++) if (flowerValid(q?.gifts?.[i])) next.gifts[i] = copyFlowers(q.gifts[i])
  } catch {}
  return next
}
export function fileGarden(state, write) {
  try {
    const data = JSON.stringify(state)
    if (write) write(data)
    else localStorage.setItem(storeKey, data)
    return true
  } catch {
    return false
  }
}
export const journal = inventory()
export function offer(q, i, state = journal) {
  state.request = i
  state.draft = copyFlowers(q)
  state.parcel = i
  return stands().lawns[i].call
}
export function deliver(i, state = journal) {
  if (state.parcel !== i) return false
  state.gifts[i] = copyFlowers(state.draft)
  state.parcel = null
  const left = letters.find((o) => !state.gifts[o.i])
  state.request = left?.i ?? mod(i + 1, 7)
  return true
}
export function flowerAt(x, z, state = journal) {
  for (const q of stands().lawns) {
    const dx = x - q.o.x,
      dz = z - q.o.z
    if (dx * dx + dz * dz > 8.763 ** 2) continue
    if (state.parcel === q.i || state.gifts[q.i] || Math.hypot(x - q.x, z - q.z) < 3.826) return q
  }
}
