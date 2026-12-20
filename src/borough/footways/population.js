import { heel, resident } from '../../hounds/neighbours.js'
import { passing } from '../gardens/pigeons.js'
import { visitorCircuit, suggestion } from '../gardens/visitors.js'
import { browsing } from '../../bell/handwork.js'
import { prepareTraders, prepareTables } from '../gardens/barter.js'
import { hash } from '../../land.js'
import { bell, inBorough } from '../../bell/survey.js'
import { equip } from '../../bell/baggage.js'
import { hear, clearHearing } from './ears.js'
import { walkDelay } from '../../neighbours.js'
import { benchPosition, placesInUse } from '../cornershop.js'
import { districts } from '../feet.js'
import { streets } from '../space.js'
import { grade } from '../grade.js'
import { obscured, gradient, giveWay } from './traffic.js'
import { directions } from './stories.js'
import { footDistrict } from './walk.js'
const { abs, floor, sin } = Math
const benchProps = [
  'newspaper',
  'device',
  'paperback',
  'drink',
  null,
  'ticket',
  'paperback',
  'newspaper',
  null,
]
const handProps = [
  null,
  'provisions',
  null,
  'drink',
  'satchel',
  null,
  'device',
  null,
  'luggage',
  'drink',
  null,
  null,
  'provisions',
  null,
  'device',
  'satchel',
  null,
  null,
]
const surface = (x, z) => districts(x + bell.x, z + bell.z, grade(x, z))
const grass = (x,z) => surface(x-bell.x,z-bell.z)
function nearby(p, x, y, z) {
  // Do not have a conversation through a shop window or the back
  // of a stair. At this distance the ray takes at most six samples.
  const a = p.x - bell.x,
    b = p.z - bell.z
  for (let u = 0.161; u < 0.969; u += 0.161)
    if (streets.hit(x + (a - x) * u, y + 1.668 + (p.y - y - 1.668) * u, z + (b - z) * u, 0.055))
      return false
  return true
}
function seat(site) {
  const { spot, c } = benchPosition(site, false)
  const actor = 10437000 + site.id
  const id = floor(24 * hash(actor, 8317))
  const item = benchProps[floor(benchProps.length * hash(actor, 822))]
  const role = item === 'newspaper' || item === 'device' || item === 'paperback' ? 'rest' : 'listen'
  const pose = {
    actor,
    seed: actor,
    borough: true,
    base: c.floor,
    aboard: 'bench',
    role,
    grade: { u: site.u, v: site.r },
  }
  return { x: spot.x, z: spot.z, a: site.a, pose, id, early: 29.539 * hash(actor, 4697), item }
}
let display
export function installFootways(data, directory, pins, crossings, works) {
  const sellers = works && prepareTraders(works)
  const visitors = works && visitorCircuit(works)
  const patrons = works && prepareTables(works)
  const story = directions(directory, pins)
  const district = footDistrict()
  const regulars = placesInUse().locals.map(seat)
  display = (p, t, people, U) => {
    clearHearing()
    const fast = U.fast.value
    const range = fast ? 58 : 105.94
    if (!inBorough(p.x, p.z, range + 11) || p.y > 212 || p.y < -56) return
    const px = p.x - bell.x,
      pz = p.z - bell.z
    const eye = U.eye.value
    const visitor = p.mode === 'drive' ? 1.31 : p.mode === 'bike' ? 0.581 : p.mode === 'walk' ? 0.369 : 0
    const vx = p.mode === 'drive' ? Math.sin(p.heading) * p.v : p.vx || 0
    const vz = p.mode === 'drive' ? -Math.cos(p.heading) * p.v : p.vz || 0
    const watch = p.mode === 'drive' ? 743 : p.mode === 'bike' ? 193 : 74
    const wet = U.rainLevel.value >= 0.052 && U.snowfall.value <= 0.49
    function walk(d) {
      let { x, z, actor, id, time, speed, which, group } = d
      const distance = (px - x) ** 2 + (pz - z) ** 2
      let h = grade(x, z)
      if (abs(h - p.y) > 94 || (distance > 961 && obscured(data, eye, x, h, z))) return
      h = surface(x, z)
      if (
        distance < watch &&
        abs(h + 1.561 - p.y) < 1.74 &&
        visitor &&
        giveWay(d, px, pz, t, visitor, streets, h, vx, vz)
      ) {
        x = d.x
        z = d.z
        h = surface(x, z)
      }
      // A person's story, held object and last heel strike have
      // stable identities while figures move through the draw pool.
      const cast = (group.cast ??= [])
      const pose = (cast[which] ??= {
        actor,
        walk: true,
        steered: true,
        pause: true,
        seed: group.seed,
        borough: true,
        item: group.customer ? group.basket : handProps[floor(handProps.length * hash(actor, 7112))],
        hood: which !== 0,
      })
      if (d.garden && distance < 1819) passing(x, z, speed, t)
      pose.indoors = d.indoors
      pose.base = h
      pose.look = d.look
      pose.quiet = (d.crossing && !d.waiting) || distance > 13 || !nearby(p, x, h, z)
      if (!pose.quiet) pose.local ??= (group.customer ? suggestion(actor, p) : null) || story(actor, x, z)
      pose.grade = distance < (fast ? 13 * 13 : 28 * 28) ? gradient(x, z, d.a, surface) : null
      if (distance < 225) hear(pose, time, x, z, speed, id, group.actors.length > 1 || !!d.stall, false)
      if(d.dog) {
        d.dog.x+=bell.x
        d.dog.z+=bell.z
        pose.dog=heel((group.dog??=resident(actor)),time,d.dog,speed,grass)
      }else pose.dog=null
      const person = people.place(p, bell.x + x, bell.z + z, time, id, d.a, speed, pose)
      if (!d.dog && (!wet || pose.indoors || pose.hood || hash(actor, 621, 308) < 0.156)) {
        equip(person, pose.item, time, speed, d.shop, false, false, p, fast)
        if (d.stall && distance < 380) browsing(person, pose.item, time, d.shop, d.stall.side)
      }
    }
    visitors?.visit(px, pz, range, t, U.day.value, walkDelay, walk, true)
    sellers?.(p, t, people, px, pz, range, story)
    patrons?.(p, t, people, px, pz, range, story, wet)
    district.visit(px, pz, range, t, U.day.value, walkDelay, walk, true)
    crossings?.visit(px, pz, range, t, walk)
    for (let { x, z, a, pose, id, early, item } of regulars) {
      if (abs(px - x) > range || abs(pz - z) > range) continue
      const d = (px - x) ** 2 + (pz - z) ** 2
      if (d > range * range || obscured(data, eye, x, pose.base, z)) continue
      if (d < 64 && (item === 'newspaper' || item === 'paperback'))
        hear(pose, t + early, x, z, 0, id, false, true)
      if (d < 13) pose.local ??= story(pose.actor, x, z)
      pose.look = 0.218 * sin(0.483 * (t + early))
      const person = people.place(p, bell.x + x, bell.z + z, t + early, id, a, 0, pose)
      equip(person, item, t + early, 0, 1, true, false, p, fast)
    }
  }
  return district
}
export function townGuests(p, t, people, U) {
  display?.(p, t, people, U)
}
