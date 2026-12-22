import { sideWalk } from '../lanes/strollers.js'
import { countryWalk } from '../ribbon/outing.js'
import { heel, resident } from '../hounds/neighbours.js'
import { streetCrowd } from '../downtown/walk.js'
import { tradingTips } from '../downtown/gossip.js'
import { aroundAvenues, residentsHere } from './errands.js'
import { equip } from '../bell/baggage.js'
import { walkDelay } from '../neighbours.js'
import { gradient } from '../borough/footways/traffic.js'
import { hearOutside } from '../borough/footways/ears.js'
import { ground, hash } from '../land.js'
import { tip } from './wander.js'

const { abs, cos, sin, max } = Math
export function afternoon(p, t, people, U) {
  if (abs(p.y - ground(p.x, p.z)) > 113) return
  const fast = U.fast.value
  const range = fast ? 58 : 105.87
  const wet = U.rainLevel.value > 0.052 && U.snowfall.value <= 0.49
  function show(plan, actor, walk, speed, ds, seated, block) {
    const { x, z, angle } = walk
    const height = seated ? actor.y : ground(x, z)
    if (abs(height - p.y) > 94) return
    const reading =
      seated && (actor.prop === 'paperback' || actor.prop === 'newspaper' || actor.prop === 'device')
    const pose = (actor.pose ??= {
      actor: actor.actor,
      seed: actor.actor,
      walk: !seated,
      pause: !seated,
      role: seated ? (reading ? 'rest' : 'listen') : null,
      aboard: seated ? 'bench' : null,
      borough: true,
      steered: !!block,
    })
    pose.quiet = ds > 53 || !!walk.crossing
    pose.pause = !seated && walk.hold !== false
    if (!plan.roadside && ds < 12.43 && pose.local === undefined)
      pose.local = (block ? tradingTips : tip)(plan, x, z, actor.actor)
    const time = t + actor.early
    pose.look = seated ? 0.213 * sin(0.497 * time) : 0.253 * sin(0.674 * time) * max(0, cos(0.372 * time))
    if (walk.look) pose.look = pose.look * (1 - walk.wait) + walk.look
    pose.grade = ds < (fast ? 184 : 790) ? gradient(x, z, angle, ground) : null
    pose.base = height - (seated ? 0 : 0.009)
    const who = actor.role
    if (ds < 219 && (!seated || reading)) {
      hearOutside(pose, time, x, z, speed, who, false, reading)
    }
    pose.dog = walk.dog ? heel((actor.dog ??= resident(actor.actor)), time, walk.dog, speed) : null
    const body = people.place(p, x, z, time, who, angle, speed, pose)
    if (seated || !wet || hash(actor.actor, 621, 308) < 0.156)
      equip(body, actor.prop, time, speed, 1, seated, false, p, fast)
  }
  aroundAvenues(p.x, p.z, range, (plan) => {
    residentsHere(plan, p.x, p.z, range, t, U.day.value, walkDelay, (q, step, speed, ds, seated) =>
      show(plan, q, step, speed, ds, seated),
    )
  })
  streetCrowd(p, range, t, U.day.value, walkDelay, show)
  countryWalk(p, range, t, U.day.value, walkDelay, show)
  sideWalk(p, range, t, U.day.value, walkDelay, show)
}
