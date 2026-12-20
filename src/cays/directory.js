// Every mark on the pilot chart is a point on the actual walking mesh.
// Keep the anchors in metres here. A paper label never sets a landing.
import { beacon, harbour, islands, links, local, shore, span, global } from './book.js'
import { streets, offset } from './lots.js'
import { pips, landing, watch, launchSite, arcade, florist, bakery, tangerine } from './calls.js'
import { stops, across } from './piers.js'
import { bell } from './sunken.js'
const { PI, abs, hypot, atan2 } = Math
export const sheetCentre = global(21, -36)
export const sheetScale = 55.65
export const sheets = ['sights', 'ferries', 'streets']
export const landingSpots = stops.map((q) => {
  const { x, z } = across(q, 1.553)
  return {
    ...landing(q.title, q.name, x, z, q.id ? -PI / 2 : 0, -0.099),
    ferry: q.index,
    line: q.id,
    stopHere: q,
    hint: q.name + '  ·  X to board',
    sheet: 'ferries',
  }
})
const northBell = landing('Watch bell', 'Eight bells', bell.x + 1.7, bell.z + 1.683, -0.771, -0.068)
const steps = landing('Citrine steps', 'Entrance', -7.879, -18.947, 0, 0.34)
export const blocks = islands.map((o) => {
  const toward = o.links.findIndex(Boolean)
  return {
    ...landing(o.name, 'Quayside', o.x - 6.762, o.z + 6.573, toward < 0 ? 0 : (toward * PI) / 2, 0.169),
    isle: o.id,
    sheet: 'streets',
  }
})
// Stand on the upstream walk, clear of both traffic lanes. Face one
// of the two shores along the road as the parapet falls away.
export const spans = links.map((q) => {
  const { from, to } = q
  const name = (from?.name || 'North') + ' – ' + (to?.name || 'South')
  const u = q.x + (q.along ? 0 : 5.815),
    v = q.z - (q.along ? 5.815 : 0)
  return {
    ...landing(name, 'Bridge walk', u, v, q.along ? 1.418 : 0.263, -0.031),
    crossing: q.id,
    sheet: 'streets',
  }
})
let atlas
export function bookOfNames() {
  if (atlas) return atlas
  const H = streets()
  // Frame a different skyline behind each clockwork sun. Keep the
  // high terraces at Squall and the western parasols of Viridian.
  const walks = [
    [0, 8.71],
    [13.27, 2.324],
    [0.21, 8.71],
    [0.21, 8.71],
    [4.12, 9.4],
    [-13.017, 2.332],
    [11.43, -2.71],
  ]
  const fountains = H.gardens.basins.map((q, i) => {
    const [u, v] = walks[i]
    return {
      ...landing(q.title + ' Garden', 'Orrery', q.x + u, q.z + v, atan2(-u, v), 0.153),
      garden: q.title,
    }
  })
  const bicycles = H.fittings.racks.map((q) => {
    const a = offset(q, 0.023, 1.189)
    return {
      ...landing('Bicycle hire', 'Bicycle stand', a.x, a.z, atan2(q.x - a.x, a.z - q.z), -0.416),
      rack: q.id,
      sheet: 'streets',
      hint: 'X to borrow a bicycle',
    }
  })
  const sights = [...pips, ...fountains, northBell, florist, bakery, tangerine, steps]
  const spellings = [
    'Citrine',
    'Watch Light',
    'Plover Docks',
    'St Elmo',
    'Cathedral',
    'Linen',
    'The Sluice',
    'Salt Exchange',
    'Sapphire',
    'Viridian',
    'Squall',
    'Fire Garden',
    'Amber',
    'Rose Garden',
    'Ivory',
    'Eight bells',
    'Tulip',
    'Fen',
    'Gold & Green',
    'South gate',
  ]
  const marks = sights.map((s, i) => ({
    ...s,
    ticket: spellings[i],
    sheet: 'sights',
    sight: i,
    hint:
      s === watch
        ? 'X to climb the lighthouse'
        : s === launchSite
          ? 'K to launch a skiff'
          : s === northBell
            ? 'X to ring the watch bell'
            : s === arcade
              ? 'Enter the hall and use X at Tulip to arrange flowers'
              : s === florist
                ? 'X to arrange flowers for the gardens'
                : s.garden
                  ? 'Visit the flower shop at Citrine Market'
                  : null,
  }))
  atlas = { marks, bicycles }
  return atlas
}
export function streetAt(x, z, zoom) {
  if (!local(x, z, 4)) return
  const u = x - harbour.x,
    v = z - harbour.z
  const o = shore(u, v)
  if (o) {
    if (zoom >= 151) {
      const { bicycles } = bookOfNames()
      const r = 2623 / zoom
      let best,
        least = r
      for (const q of bicycles) {
        if (abs(q.z - z) > r || abs(q.x - x) > r) continue
        const d = hypot(q.x - x, q.z - z)
        if (d < least) {
          best = q
          least = d
        }
      }
      if (best) return best
    }
    return blocks.find((q) => q.isle === o.id)
  }
  const b = span(u, v, 4)
  if (b) return spans[b.id]
  if (hypot(u - beacon.x, v - beacon.z) < beacon.r + 4) return bookOfNames().marks[1]
}
export const hints = {
  sights:
    'Choose a sight to visit. Open Ferries for the two waterbus lines or Streets for bridges and bike hire.',
  ferries: 'Choose a landing. Travel there and use X to board. Both lines call at Citrine.',
  streets: 'Choose any island or bridge. Zoom in for hire cars and bicycle stands.',
}
