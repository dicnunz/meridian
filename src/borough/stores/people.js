import { trading } from './visit.js'
import { street } from './plan.js'
import { bell } from '../../bell/survey.js'
import { leads } from '../../bell/market/library.js'
import { hash } from '../../land.js'
const { sin, floor } = Math

const leadsByTrade = [
  ['book', 'The owner at Mariner Books has the only copy I’ve seen with the old map still folded inside.'],
  [
    'cart',
    'Nell keeps the ripest oranges for the morning shift. Try one when you pass through the arcade.',
  ],
  [
    'fountain',
    'The palms love that brass fountain. Spin the handwheel and you’ll feel the spray halfway up the stairs.',
  ],
  [
    'lamp',
    'I like to sketch up in the gallery at the station. You can see the colours of all the stalls at once.',
  ],
  ['bakery', 'Lua at the station puts peel in the milk bread. She won’t tell me how much.'],
  ['lamp', 'See the lamps on the upper gallery? Each globe hangs from one little brass pin.'],
  ['fountain', 'The brasswork in the station is a clock of sorts. Have a go with the handwheel.'],
  ['sonata', 'I made a waistcoat for a pianist at Palm Court. Still waiting on my song.'],
  [
    'bakery',
    'Our first commission was the cake stands at Luna. They kept the chipped one for the kitchen.',
  ],
  ['paper', 'I do the paper puzzle on my break. Ivo keeps a spare for me at the station.'],
  ['lucent', 'You’ll want the darkroom in the east aisle of the station. Lucent still make prints there.'],
  [
    'sonata',
    'A student painted that from memory after a recital in Palm Court. I can almost hear the piano.',
  ],
]
const aprons = [1, 5, 8, 9, 10, 13, 16, 20, 21, 23]
const fixed = new Map([
  [405504, ['Ada', 13]],
  [409601, ['Robin', 8]],
  [315520, ['May', 10]],
  [311426, ['Leon', 5]],
  [311424, ['Kit', 20]],
])
function staff(r) {
  const id = r.e.id
  const [place, line] = leadsByTrade[r.code]
  const [alias, fit] = fixed.get(id) || [undefined, aprons[floor(aprons.length * hash(id, 57125))]]
  const job = {
    shop: 744000 + r.v.tile,
    indoors: true,
    counter: { top: r.service.h, side: r.service.side, quiet: 1 },
    base: r.e.y,
    alias,
    role: 'service',
    local: [leads[place], line],
  }
  const point = street(r, r.post.x, r.post.z)
  return { x: point[0] + bell.x, z: point[1] + bell.z, job, fit, time: hash(id, 731) * 36.73 }
}
export function serveVisitors(p, t, people) {
  const f = trading()?.current
  if (!f || f.angle < 0.0001) return
  const r = f.r
  const a = (r.clerk ??= staff(r))
  const time = t + a.time
  a.job.counter.quiet = Math.min(1, Math.max(0, (Math.hypot(p.x - a.x, p.z - a.z) - 2.4) * 0.571))
  a.job.look = 0.123 * sin(time * 0.843) + 0.067 * sin(1.91 * time)
  people.place(p, a.x, a.z, time, a.fit, r.e.yaw + 0.019 * sin(0.961 * time), 0, a.job)
}
