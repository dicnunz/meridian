import { descriptions, pitches } from './fair.js'
// A little collection of still lifes. The three objects can be packed
// in any order and may come from different merchants or different days.
export const tableNames = { 50: 'Glass Market', 89: 'Exchange Square', 96: 'Warwick Square' }
export const prizes = [
  [
    'Orchard light',
    'apple pear pomegranate',
    'Silas',
    'The pears are best when the neck gives a little under your thumb. Cut one open and you can smell the hill.',
    '#9f4737',
  ],
  [
    'Blue china',
    'heliophila glaze lemon',
    'Yura',
    'My first blue jug came out of the kiln almost black. Put it in sunlight and there was a whole sky in the glaze.',
    '#275675',
  ],
  [
    'A second helping',
    'buns carrot chocolate',
    'Lou',
    'In the old bakehouse we worked three to a bench. I still cut every cake in multiples of three.',
    '#8c4833',
  ],
  [
    'The east house',
    'yam ginger avocado',
    'Ally',
    'A growing bed gives away its best secrets in winter. See the fresh little pink points on the ginger?',
    '#65682f',
  ],
  [
    'Pinks at noon',
    'periwinkle apple carrot',
    'Marion',
    'Someone leaves pink flowers by the clock every Saturday. Today they left a slice of cake as well.',
    '#9a4c68',
  ],
  [
    'A windowsill',
    'pot succulent pitcher',
    'Dara',
    'Water it well once. Then let the pot grow light before you think of picking up that jug again.',
    '#4c6359',
  ],
  [
    'Three in bloom',
    'gazania heliophila periwinkle',
    'Kori',
    'We grow blue flax in the narrow beds. On warm afternoons every bee in the quarter seems to fit in there.',
    '#695b92',
  ],
  [
    'Rain on the roof',
    'lemon ginger pear',
    'Rey',
    'We leave a few slivers of ginger in the pear pot. The scent carries right along the arcade when the rain starts.',
    '#b05c24',
  ],
  [
    'Glasshouse fruit',
    'kiwi lychee lime',
    'Nilan',
    'Try the lime on a cold lychee. We passed them down the line in the packing shed on the first day of the harvest.',
    '#457350',
  ],
  [
    'First tram',
    'buns onion yam',
    'Gia',
    'I leave with two pans of caramelised onions on the first tram. Everyone in our car knows which end the kitchen is at.',
    '#97482a',
  ],
  [
    'Ten to four',
    'chocolate pitcher gazania',
    'Ada',
    'The afternoon service is just winding down. Have the last cake. I can always make another for the night shift.',
    '#625044',
  ],
  [
    'A place in the sun',
    'lemon avocado buns',
    'Fen',
    'I go round once to find a bench in the sun and twice more for people I know. Then I sit for the whole morning.',
    '#b07621',
  ],
].map(([title, n, host, note, ink], i) => ({ i, n: n.split(' '), title, host, note, ink }))
export const freeChoice = {
  i: -1,
  host: 'Bellwether',
  title: 'A table of your own',
  ink: '#285855',
  note: 'A few things from the stalls, a chair in the square and a little time to watch the world go by.',
}
export const product = (key) => descriptions[key][0]
export function matching(names, hint = -1) {
  const fits = (d) => d && names.every((n) => d.n.includes(n))
  if (fits(prizes[hint])) return prizes[hint]
  return prizes.find(fits)
}
const key = 'meridian.almanac.1'
const acceptable = (slip) => {
  if (
    !slip ||
    !Number.isInteger(slip.table) ||
    slip.table < 0 ||
    slip.table >= 22 ||
    !Number.isInteger(slip.square) ||
    !Object.hasOwn(tableNames, slip.square)
  )
    return false
  if (
    !Array.isArray(slip.list) ||
    slip.list.length !== 3 ||
    !Number.isFinite(slip.hour) ||
    slip.hour < 0 ||
    slip.hour > 24
  )
    return false
  const chosen = new Set()
  for (let a of slip.list) {
    if (!Number.isInteger(a?.pitch) || !pitches[a.pitch]?.[3].includes(a.model) || chosen.has(a.model))
      return false
    chosen.add(a.model)
  }
  const expected = matching([...chosen])?.i ?? -1
  return slip.i === expected
}
const copy = (q) => ({
  i: q.i,
  hour: q.hour,
  square: q.square | 0,
  table: q.table,
  list: q.list.map(({ pitch, model }) => ({ pitch, model })),
})
export function almanac(storage = () => localStorage) {
  const entries = Array(prizes.length).fill(null)
  let last = null
  try {
    const data = JSON.parse(storage().getItem(key))
    if (Array.isArray(data?.entries))
      data.entries.slice(0, entries.length).forEach((d, i) => {
        if (acceptable(d) && d.i === i) entries[i] = copy(d)
      })
    if (acceptable(data?.last)) last = copy(data.last)
  } catch {}
  return {
    get last() {
      return last
    },
    get entries() {
      return entries
    },
    get count() {
      return entries.filter(Boolean).length
    },
    keep(q) {
      if (!acceptable(q)) return false
      const fresh = q.i >= 0 && !entries[q.i]
      last = copy(q)
      if (q.i >= 0) entries[q.i] = last
      try {
        storage().setItem(key, JSON.stringify({ last, entries }))
      } catch {}
      return fresh
    },
  }
}
let memory
export const album = () => (memory ??= almanac())
export function picked(items) {
  return items.map((a) => product(a.model)).join(' · ')
}
