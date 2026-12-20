import { onLead, advance } from '../../hounds/neighbours.js'
import visits from './visitors.json' with { type: 'json' }
import { hash, smooth, clamp } from '../../land.js'
import { frameHz, unpackPath, sample } from './promenade.js'
import { suggestTray } from './picnic.js'
import { prizes } from './supper.js'
import { dressFor } from '../footways/wardrobes.js'
const { abs, floor, sin, cos } = Math
const carry = ['provisions', null, 'satchel', 'drink', null, 'provisions', 'device', null, 'provisions']
function openWalk(visit, id) {
  const path = unpackPath(visit)
  const customers = visit[2] === 1
  const people = visit[3].map((v, i) => {
    const actor = id + i * 2
    const b = (j) => hash(actor, 994, j)
    const first = floor(b(4) * 24)
    const actors = [first]
    if (v < 0) {
      let k = (1 + first + floor(b(35) * 23)) % 24
      for (
        let attempt = 0;
        attempt < 24 && (k === first || dressFor(k, actor + 1) === dressFor(first, actor));
        attempt++
      )
        k = (k + 1) % 24
      actors.push(k)
    }
    const basket = customers ? carry[floor(carry.length * b(7))] : undefined
    const walk = {
      id: actor,
      seed: actor,
      actors,
      choice: b(17),
      offset: (v < 0 ? -1 - v : v) / frameHz,
      early: b(3) * 143.385,
      customer: customers,
      basket,
    }
    return walk
  })
  return { path, people }
}
// Each friend follows the inside or outside radius of the bend. Ease
// the change of stride on each side of a transition into a curved path.
function adjust(path, d, t, speed) {
  if (speed < 0.03) return d.curve
  const a = sample(path, t - 0.315, lookAhead).curve
  const b = sample(path, t + 0.315, lookAhead).curve
  return 0.25 * (a + b) + 0.5 * d.curve
}
const lookAhead = {}
export function visitorCircuit(plan) {
  let n = 0,
    guests = 0
  const plots = new Map(plan.layout.plots.map(({ p }) => [p.id, p]))
  const paths = []
  for (let [k, rows] of visits) {
    const plot = plots.get(k)
    if (!plot || !rows.length) continue
    const lines = rows.map((visit) => {
      const walk = openWalk(visit, 10960000 + n * 2)
      n += walk.people.length
      for (let g of walk.people) guests += g.actors.length
      return walk
    })
    paths.push({ plot, lines })
  }
  const m = {}
  function visit(x, z, r, t, sun, delay, take, remember = false) {
    const rr = r * r
    for (let s of plan.booths) s.customer = null
    for (let { plot: q, lines } of paths) {
      const u = x - q.x,
        v = z - q.z,
        margin = r + 1.915
      if (u < q.a - margin || u > q.c + margin || v < q.b - margin || v > q.d + margin) continue
      for (let { path, people } of lines)
        for (let g of people) {
          const pause = delay?.(g.seed, t)
          const when = t + g.offset - (pause?.lag || 0)
          const rate = pause?.speed ?? 1
          sample(path, when, m)
          const du = m.x - u,
            dv = m.z - v
          const d = du * du + dv * dv
          if (d > (r + 0.47) * (r + 0.47)) continue
          let present = g.choice < (g.customer ? 0.493 + 0.507 * sun : 0.269 + 0.731 * sun)
          if (remember) {
            if (t - g.seen < 1.61 && t >= g.seen && d < (r - 6) * (r - 6)) present = g.present
            g.present = present
            g.seen = t
          }
          if (!present) continue
          const pair = g.actors.length === 2
          const curve = pair ? adjust(path, m, when, m.speed) : 0
          const X = q.x + m.x,
            Z = q.z + m.z
          const time = t + g.early
          const swap = pair ? smooth(-0.57, 0.83, sin(0.771 * time)) : 0
          for (let i = 0; i < g.actors.length; i++) {
            const offset = pair ? (i ? 0.451 : -0.451) : 0
            const px = X + offset * cos(m.a),
              pz = Z - offset * sin(m.a)
            if ((px - x) ** 2 + (pz - z) ** 2 > rr) continue
            const speed = m.speed * rate * (1 - clamp(curve * offset, -0.401, 0.446))
            const check = m.by != null ? plan.booths[m.by] : null
            const indoors = q.id === 50 && abs(m.x) < 18.72 && abs(m.z) < 16.195
            const look = pair ? (i ? -1 : 1) * swap * 0.443 : m.look + 0.172 * sin(0.737 * time)
            const item = {
              group: g,
              which: i,
              actor: g.id + i,
              id: g.actors[i],
              x: px,
              z: pz,
              speed,
              a: m.a,
              look,
              time: time + i * 0.779,
              shop: m.shop,
              stall: check,
              indoors,
              garden: q.id,
            }
            if(!pair && !g.customer && q.id!==50 && m.speed>.08 && onLead(g.id,true)) {
              const next = sample(path,when+advance(t,g.id)/m.speed)
              item.dog = {x:q.x+next.x,z:q.z+next.z,angle:next.a}
            }
            take(item)
            if (check && m.shop > 0.06) {
              const dx = item.x - check.x,
                dz = item.z - check.z
              const lateral = dx * cos(check.a) - dz * sin(check.a)
              check.customer = { t: m.shop, u: lateral, s: item.time }
            }
          }
        }
    }
  }
  return { paths, guests, visit }
}

const remarks = [
  'We always start at the fruit stall. The pears bruise if you put anything on top.',
  'That blue vase holds exactly three stems. I keep one on my desk.',
  'We each get a piece. It takes two plates to catch the crumbs.',
  'The yams roast in twenty minutes. I rub the ginger over them as soon as they come out.',
  'My mum painted these in a bowl. The icing slid off the cake before she finished.',
  'They make the little pots in a shed out the back. You can still see the thumbprints.',
  'Take a bunch from three different trays. Sit down at the café and see the colours together.',
  'I had this on the little terrace under a parasol. A warm pear in the rain.',
  'The limes are so bright you can see them from the glass roof.',
  'I’m meeting my brother here in an hour. This is what we always have when he comes home.',
  'Go easy on that cake if you want to sleep tonight. There’s coffee in there.',
  'I like the lemon on top so you can see it when you walk.',
]
export function suggestion(actor, p) {
  const d = prizes[floor(hash(actor, 830) * prizes.length)]
  const next = suggestTray(p, d.n)
  return next ? [next, remarks[d.i] + ' Try “' + d.title + '” in the Saturday book.'] : null
}
