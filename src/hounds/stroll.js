import { record, length } from './records.js'
import { floor } from '../land.js'
import { gardenBlocked } from '../bell/clearance.js'
import { gardenLevel, inBorough } from '../bell/survey.js'
import { streetBlocked } from '../borough/space.js'
import { walkCompanion } from './trail.js'

// Keep game actors and their closures out of the player's saved data.
const walks = new WeakMap()

function solid(x, y, z, r) {
  return streetBlocked(x, y, z, r) || gardenBlocked(x, y, z, r)
}
export function atHome(p, s) {
  return walks.get(p)?.s !== s
}
export function takeAlong(p, s, d) {
  // The handler camera is at knee height. Frame the same dog from
  // standing height on release, then hand the camera right back. The
  // opening direction is fixed in world space, so turning to watch the
  // tail never makes a stationary dog orbit you.
  if (Math.hypot(d.x - p.x, d.z - p.z) < 0.86) {
    const wait = s.wait
    if (Math.hypot(wait.x - p.x, wait.z - p.z) > 0.94) {
      d.x = wait.x
      d.z = wait.z
    } else {
      const [u, v] = s.world(0, s.gate - 3.71)
      d.x = s.X + u - s.x
      d.z = s.Z + v - s.z
    }
    d.y = s.field(d.x, d.z)
  }
  if (!p.footView) {
    p.yaw = Math.atan2(d.x - p.x, p.z - d.z)
    p.pitch = -0.499
    p.zoom = 1
  }
  const aspect = (globalThis.innerWidth || 1.4) / (globalThis.innerHeight || 1)
  const spread = Math.min(1, Math.max(0.356, aspect * 0.848))
  // The two flights in Palm Court cross an accessible ground floor.
  // Use the dog's height to decide which landing it can step onto.
  const ground = (x, z) => gardenLevel(x, z, (route?.d.y ?? d.y) + 0.896, floor(x, z))
  let route
  route = walkCompanion(d, p, ground, solid, s.wait, spread)
  walks.set(p, { s, d: route.d, route, last: p.now, checkpoint: record(s).outing(), next: 10 })
}

export function walkingDog(p, t) {
  const walk = walks.get(p)
  if (!walk) return null
  if (
    p.mode !== 'walk' ||
    p.pastime ||
    p.deck ||
    p.wet ||
    p.lift ||
    p.streetcar ||
    p.tram ||
    p.match ||
    p.derby ||
    p.pod ||
    p.dive ||
    !inBorough(p.x, p.z)
  ) {
    walk.checkpoint(walk.route.metres)
    walks.delete(p)
    return null
  }
  const now = p.now ?? t
  if (walk.last !== undefined && now > walk.last) walk.route.advance(p, now - walk.last)
  walk.last = now
  if (walk.route.metres >= walk.next) {
    walk.checkpoint(walk.route.metres)
    walk.next = Math.floor(walk.route.metres) + 50
  }
  if (walk.route.done) {
    walk.checkpoint(walk.route.metres)
    walks.delete(p)
    return null
  }
  return walk
}

// Checked after the other street actions, so a tram, seat or shop always wins.
export function walkAction(p) {
  const walk = walks.get(p)
  if (!walk || walk.route.returning) return null
  const name = walk.d.name
  return {
    label: 'Send ' + name + ' home',
    use() {
      const metres = Math.floor(walk.route.metres)
      walk.checkpoint(metres)
      walk.route.dismiss()
      return (
        name +
        ' is heading back to ' +
        walk.s.plot.name +
        '.' +
        (metres >= 10 ? '  You walked ' + length(metres) + ' together.' : '')
      )
    },
  }
}
