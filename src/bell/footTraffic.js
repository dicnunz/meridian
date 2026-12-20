import { heel } from './walla.js'
import { reception } from './salon.js'
import { equip, passengerItem } from './baggage.js'
import { commute, anchor } from './promenade.js'
import { bell, stair, climb, inGarden } from './survey.js'
import { bench } from './song/venue.js'
import { walkDelay } from '../neighbours.js'
import { leads } from './market/library.js'
import { hallPt, counters } from './market/address.js'
import { staffSeats } from './market/seating.js'
import { routes } from './routing.js'
const { abs, PI } = Math
const half = PI * 0.5
const post = (fit, id, role, alias, key, line) => ({ fit, id, role, alias, local: [leads[key], line] })
export const duty = [
  post(
    hallPt(counters.orchard, 0.56, 0, -0.98),
    5,
    'service',
    'Nell Rao',
    'bakery',
    'Save a little orange peel for the bakers. They put it in the milk bread.',
  ),
  post(
    hallPt(counters.daily, 0.741, 0, 0.042),
    16,
    'service',
    'Ivo',
    'post',
    'Can you spare five minutes? I’ve got three bundles at the loading desk, just round the back.',
  ),
  post(
    hallPt(counters.mariner, -0.94, 0, 0.038),
    9,
    'service',
    'Mara',
    'sonata',
    'Etta wrote the second half in a timetable. Go on, ask them to play it.',
  ),
  post(
    hallPt(counters.luna, 1.238, 0, 0.461),
    20,
    'service',
    'Lua',
    'cart',
    'The tins of peel are Nell’s. Go try an orange while they’re in season.',
  ),
  post(
    hallPt(counters.luna, -1.69, 0, -1.58, PI),
    10,
    'maker',
    'Ferran',
    'bakery',
    'We’ve got the new batch out. Try the corner piece, it has the most sugar.',
  ),
  post(
    reception,
    8,
    'vendor',
    'Jo',
    'paper',
    'I order the evening mail just for the drawings. It comes up here in a red parcel.',
  ),
  post(
    [-17.993, 0, 2.223, half - 0.461],
    21,
    'vendor',
    'Elsie Dore',
    'platform',
    'Dad punched tickets here. I can still hear that little click.',
  ),
  post(
    hallPt(counters.annex, 2.973, 0, 0.511),
    13,
    'service',
    'Niko Voss',
    'lamp',
    'I shoot from the balcony. When the shutter opens you see the entire court between the hands of the clock.',
  ),
]
const tips = [
  ['lucent', 'Lucent puts your pictures up on the wall for you. Ask at the counter for a photo walk.'],
  ['lamp', 'My favourite view is from the top of the stairs. You can watch the whole floor going to work.'],
  ['fountain', 'When the planets stop moving, turn the red wheel on the clock side of the fountain.'],
  ['bakery', 'On the way to work I save ten minutes for a warm pastry. Today I might need fifteen.'],
  ['sonata', 'There’s room for two in the band. Have a go on the chimes.'],
  ['book', 'The blue one on the top shelf is my sister’s. She wrote the last chapter on the train.'],
  ['paper', 'Seen the front page? That’s the very first passenger on the new line.'],
  ['platform', 'Go out by the lake on the Lakeside Line. Sit on the outside of the car.'],
  ['cart', 'We used to get four oranges each for the whole winter. Would you look at those crates now?'],
  ['post', 'Tell Ivo I’ll do the afternoon round. I left the mail at the numbered drawers.'],
].map(([k, line]) => [leads[k], line])
export const regulars = duty.concat(
  staffSeats.map(({ fit, style, spot }, j) => ({
    fit,
    id: (j * 13 + 7) % 24,
    role: style ? 'chat' : j % 3 ? 'rest' : 'listen',
    aboard: spot.kind === 'bench' ? 'bench' : false,
    local: tips[j % tips.length],
  })),
)
for (const [j, d] of regulars.entries()) {
  d.base = bell.top + d.fit[1]
  d.item =
    j < duty.length
      ? ['provisions', 'newspaper', 'paperback', 'drink', null, 'ticket', 'ticket', 'device'][j]
      : [
          'newspaper',
          'device',
          'paperback',
          null,
          'device',
          'drink',
          null,
          'newspaper',
          'paperback',
          'ticket',
          'drink',
          'device',
          null,
          'paperback',
          'newspaper',
          'drink',
        ][j - duty.length]
  d.shop = 413052 + j
  d.indoors = true
}
function level(a) {
  if (a.h > 0.003 && a.h < bell.gallery - 0.003 && abs(a.x - stair.x) < stair.halfWidth)
    a.h = climb(abs(a.z))
}
export function footTraffic(plans, graph) {
  const fixed = regulars.map((d) => anchor(d.fit, d.aboard ? 0.414 : 0.346))
  fixed.push(anchor(bench, 0.409))
  const player = anchor([0, 0, 340], 0.438)
  player.tracked = true
  fixed.push(player)
  function open(x, h, z) {
    const v = abs(z)
    if (h > 0.1 && h < bell.gallery - 0.1) {
      if (abs(x - stair.x) > stair.halfWidth - 0.432 || abs(climb(v) - h) > 0.489) return false
    } else if (h > 5) {
      if (x < 15.35 && (v < 13.49 || v > 17.379 || x < 11.056)) return false
    } else if (abs(x - stair.x) < stair.halfWidth + 0.378 && v >= 17 && v < 32 && climb(v) < 2.187)
      return false
    return !graph.blocked(x, h, z, 0.324)
  }
  const simulate = commute(plans, fixed, open, level, walkDelay)
  return { player, simulate, fixed }
}
let house
export function openConcourse(plans) {
  house = footTraffic(plans, routes())
}
export function stationGuests(p, t, people, fast) {
  if (!house || !inGarden(p.x, p.z, fast ? 65 : 111) || abs(p.y - bell.top) > 98) return
  const visitor = house.player
  visitor.x = p.x - bell.x
  visitor.h = p.mode === 'walk' ? p.y - bell.top - 1.72 : 138
  visitor.z = p.z - bell.z
  for (let a of house.simulate(t)) {
    const { id, index, seed, k } = a.person
    // The same walkers must remain present through a quality change.
    // Their individual outfits and silhouettes already have motion LOD.
    const pose = (a.pose ??= {
      shop: 413100 + index,
      item: passengerItem(k, index),
      walk: true,
      pause: true,
      seed,
      indoors: true,
      steered: true,
      local: index % 3 ? undefined : tips[(k + index) % tips.length],
    })
    heel(a, t + index * 13.421, id)
    pose.base = bell.top + a.h
    pose.look = 0.092 * a.wait * Math.sin(t * 1.72 + index)
    const person = people.place(
      p,
      bell.x + a.x,
      bell.z + a.z,
      t + index * 13.421,
      id,
      a.bearing,
      a.pace,
      pose,
    )
    equip(person, pose.item, t + index * 13.421, a.pace, a.wait, false, false, p, fast)
  }
  for (let d of regulars) {
    const [x, , z, yaw] = d.fit
    const person = people.place(p, bell.x + x, bell.z + z, t + d.id * 2.859, d.id, yaw, 0, d)
    const staff = d.role === 'maker' || d.role === 'vendor' || d.role === 'service'
    equip(person, d.item, t + d.id * 2.859, 0, 1, !staff, staff, p, fast)
  }
}
