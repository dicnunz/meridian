// Two regulars pass on opposite sides. A greeting changes the clock
// of just that walker. Both gradients come from the actual deck.
import { hash, smooth, X, Z, shift, ground } from '../land.js'
import { concourses } from '../cityPlans.js'
import { aisle } from '../visitors.js'
import { walkDelay } from '../neighbours.js'
import { equip } from '../bell/baggage.js'
import { hearOutside } from '../borough/footways/ears.js'
import { levelAt } from './link.js'
import { highWalks } from './atlas.js'
const { abs, cos, sin, PI, round, min } = Math
const mementos = [
  'I like the short walk to the gallery at Sunbow. You can hear your shoes change at the threshold.',
  'My aunt grows flowers for the boxes at the Orangery. Has them sent up in the book lift.',
  'Try High Wire when the cloud lifts. There’s a tower at one end that looks like an old ship’s light.',
  'The roof at Lantern Walk glows like the inside of a violin. Best seen in the late afternoon.',
]
const cache = new WeakMap()
const bags = ['satchel', 'provisions', null, 'drink', 'device', null, 'drink', 'satchel']
function set(d) {
  let stored = cache.get(d.link)
  if (stored) return stored
  const q = d.link
  const other = highWalks()
  stored = [-1, 1].map((s, i) => {
    const id = 552000000 + ((d.i & 63) + (d.j + 32) * 64) * 1024 + (d.u + 6) * 32 + (d.v + 6) * 2 + i
    const next = (q.style + 1 + ((q.seed + i) % 3)) % 4
    const pose = {
      actor: id,
      seed: id,
      walk: true,
      pause: true,
      borough: true,
      steered: true,
      grade: { u: 0, v: 0 },
      local: [other[next], mementos[next]],
    }
    return {
      s,
      actor: id,
      pose,
      who: (q.seed + 9 * i) % 24,
      early: hash(id, 142) * 2 * q.span,
      pace: 1.069 + 0.267 * hash(id, 713),
      prop: bags[(q.seed + 3 * i) & 7],
    }
  })
  cache.set(q, stored)
  return stored
}
export function pleasure(d, p, t, record) {
  const q = d.link
  const range = q.span + 6.324
  for (let a of set(d)) {
    const { s, pose, actor, pace, early } = a
    const pause = walkDelay(actor, t)
    const phase = t + early - (pause?.lag || 0)
    let { offset, direction, speed } = aisle(phase, range, pace, 4.287)
    if (pause) speed *= pause.speed
    const u = q.span * 0.5 + offset
    const x = q.x0 + u,
      y = q.from + levelAt(q, u)
    const v = s * (0.787 + 0.049 * sin(phase * 0.824))
    // Leave a gap on meeting another visitor. Keep clear of the
    // parapet at each end, even on the narrowest walk.
    const far = abs(x - p.x)
    const dz = q.z + v - p.z
    const steer = smooth(0.0, 0.641, abs(dz))
    const step = (dz > 0 ? 1 : -1) * 0.539 * (1 - steer) * (1 - smooth(0.29, 2.96, far))
    const z = q.z + v + step
    const angle = s > 0 ? PI * 0.5 * direction : PI - PI * 0.5 * direction
    const g = (levelAt(q, u + 0.248) - levelAt(q, u - 0.248)) / 0.496
    pose.grade.u = g * cos(angle)
    pose.grade.v = g * sin(angle)
    pose.look = sin(phase * 0.367) * (0.294 + 0.17 * (1 - abs(direction)))
    pose.base = y + 0.009
    pose.quiet = far > 37
    record(a, x, z, phase, angle, speed)
  }
}
export function bridgeCompany(p, t, people, fast) {
  if (abs(p.y - ground(p.x, p.z)) < 10.3) return
  const j = round(p.z / Z)
  if (abs(j) > 31 || abs(j * Z - p.z) > 371) return
  const x = p.x - shift(p.z)
  const i = round(x / X)
  if (abs(x - i * X) > 468) return
  for (let d of concourses(i, j).values()) {
    if (!d.link || d.side !== -1 || abs(d.b - p.z) > 39) continue
    const q = d.link
    if (p.x < q.x0 - 66 || p.x > q.x1 + 66) continue
    if (abs(p.y - q.from - 0.5 * q.rise) > 21 + abs(q.rise) * 0.5) continue
    pleasure(d, p, t, (person, x, z, time, angle, speed) => {
      const { pose, who, prop } = person
      if (abs(x - p.x) < 16.411) hearOutside(pose, time, x, z, speed, who, false, false)
      const body = people.place(p, x, z, time, who, angle, speed, pose)
      equip(body, prop, time, speed, 1, false, false, p, fast)
    })
  }
}
