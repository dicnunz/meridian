import { stepAboard, mooringHeading, berthProximity } from './valley/keel/boarding.js'
import { boardAt } from './valley/keel/pontoons.js'
import { pumpReserve } from './works/yardstick.js'
import { footway } from './works/pierWay.js'
import { shoreline } from './works/bounds.js'
import { pileContact, graze } from './valley/keel/abutments.js'
import { fend, inWay } from './valley/keel/fender.js'
import { anchored } from './cays/moorings.js'
import { berth, tieUp, skiffHull, launchable } from './cays/skiff.js'
import { pier, quayWall, local as inlet } from './cays/book.js'
import { onOverlook, woodSites } from './alder.js'
import { waterContact } from './contactTrail.js'
import { floatHull } from './swell.js'
import { pillar } from './viaduct.js'
import { channel } from './ravine.js'
import { hitsPier } from './roads/trestle.js'
import { C, X, piers, jetty, ground, roadGap, clamp, mod, mix, wrap, shift } from './land.js'

export function nearWater(p) {
  if (p.mode !== 'walk' || p.deck) return false
  if (launchable(p)) return true
  if (ground(p.x, p.z) < -0.42 && p.y < 3.8) return true
  return piers.some((d) => Math.hypot(p.x - d.x, p.z - d.z) < 82)
}
function dock(x, z) {
  let nearest = piers[0],
    d = Infinity
  for (const pier of piers) {
    let r = Math.hypot(wrap(x - pier.x), z - pier.z)
    if (r < d) {
      nearest = pier
      d = r
    }
  }
  return nearest
}
export function openWater(x, z, whole = false) {
  if (
    Math.abs(z) > 49980 ||
    pillar(x, z, 2.5) ||
    pier(x, z, 1.38) ||
    quayWall(x, z, 1.33) ||
    anchored(x, z, 1.33) ||
    ground(x, z) > -0.43 ||
    jetty(x, z, whole ? 0.11 : 1.59) ||
    (!whole && (pumpReserve(x, z, 1.29) || footway(x - shoreline.x, z - shoreline.z) != null)) ||
    !channel(x, z)
  )
    return false
  // Bridge abutments and the piers under both families of causeways.
  if (!whole && hitsPier(x, z, 1.35)) return false
  if (!whole && Math.abs(z + 20312.5) < 16.7) {
    let cx = 4 * X + shift(-20312.5)
    if (Math.abs(x - cx - 98) < 6.54 || Math.abs(x - cx - 554) < 6.54) return false
  }
  return true
}
export function launch(p, resume = false) {
  let home = dock(p.x, p.z)
  let dist = Math.hypot(wrap(p.x - home.x), p.z - home.z)
  let local = ground(p.x, p.z) < -0.42 && dist > 83
  const heron = onOverlook(p.x, p.z, 0.48)
  if (heron) {
    local = true
    p.yaw = woodSites[0].yaw
  }
  const canal = !resume && berth(p)
  let spot = canal?.bay || null
  if (canal) p.yaw = canal.yaw
  if (!resume && !heron && !spot && boardAt(p, home)) {
    spot = stepAboard(p, home)
    p.yaw = mooringHeading(home)
  }
  if (!spot && (local || resume)) {
    for (let j = 0; j < 96; j++) {
      let d = j * 0.54,
        ang = p.yaw + 2.402 * j
      let x = wrap(p.x + Math.sin(ang) * d),
        z = p.z - Math.cos(ang) * d
      if (!clearBoat(x, z, p.yaw)) continue
      if (inWay(x, z, p.yaw, p.now)) continue
      if (!resume && roadGap(x, z) < 13) continue
      spot = { x, z }
      break
    }
  }
  if (!spot) {
    spot = { x: home.x + home.u * 48 - home.v * 6, z: home.z + home.v * 48 + home.u * 6 }
    p.yaw = home.yaw + 0.28
  }
  p.aerostat =
    p.streetcar =
    p.lastJourney =
    p.tram =
    p.plane =
    p.dive =
    p.match =
    p.derby =
    p.bike =
    p.pod =
    p.cafeSeat =
    p.spill =
    p.splash =
      null
  p.boat = {
    home: heron ? woodSites[0].name : home.name,
    started: 0,
    pitch: 0,
    steer: 0,
    throttle: 0,
    view: false,
  }
  p.mode = 'boat'
  p.rail = p.deck = p.lift = p.cruise = p.scope = null
  p.belt = 0
  p.x = spot.x
  p.z = spot.z
  p.heading = p.yaw
  if (!resume) p.pitch = p.slip ? -0.124 : 0.011
  p.zoom = 1
  p.bob = p.vx = p.vy = p.vz = p.v = p.roll = 0
  p.landing = p.wet = false
  p.y = 1.69
}
export function moor(p) {
  const berth = tieUp(p)
  if (berth) return berth
  const heron = woodSites[0]
  if (p.boat?.home === heron.name || Math.hypot(heron.x - p.x, heron.z - p.z) < 141) return { ...heron }
  let d = dock(p.x, p.z)
  return berthProximity(p, d)
}
export function clearBoat(x, z, yaw) {
  return openWater(x, z, true) && skiffHull(x, z, yaw) && !pileContact(x, z, yaw)
}
export function sail(p, dt, f, s, boost, brake) {
  if (f || s || brake) p.cruise = null
  let cap = boost ? 24.7 : 14.2
  let goal = brake ? 0 : p.cruise ? cap * 0.74 : f < 0 ? f * 5 : cap * f
  p.v = mix(
    p.v,
    goal,
    1 - Math.exp(-dt * (brake ? 1.95 : goal === 0 ? 0.54 : goal * p.v < 0 ? 1.12 : 0.44)),
  )
  let steer = s * clamp(p.v / 3.2, -1, 1) * (0.88 - 0.47 * clamp(Math.abs(p.v) / 24))
  // Use the bow thruster at walking pace in the small basins. It is
  // possible to turn around between the packet and the end of a pier.
  p.boat.thruster = 0
  if (s && !f && !brake && Math.abs(p.v) < 2.1 && inlet(p.x, p.z, 8)) {
    p.boat.thruster = s * (1 - Math.abs(p.v) / 2.1)
    steer = mix(s * 0.697, steer, Math.abs(p.v) / 2.1)
  }
  const before = p.heading
  p.yaw += steer * dt
  p.heading += steer * dt
  const x = wrap(p.x + Math.sin(p.heading) * p.v * dt)
  const z = p.z - Math.cos(p.heading) * p.v * dt
  const edge = pileContact(x, z, p.heading)
  const moved = edge && graze(p, edge, x, z, steer, clearBoat)
  if (!edge && openWater(x, z, true) && skiffHull(x, z, p.heading)) {
    p.x = x
    p.z = z
  } else if (!moved) {
    p.cruise = null
    if (Math.abs(p.v) > 0.88 && (!p.boat.fender || p.now - p.boat.fender.t > 0.39)) {
      const arm = p.v > 0 ? 3.717 : -2.16
      p.boat.fender = {
        t: p.now,
        speed: Math.abs(p.v),
        side: 0,
        x: wrap(p.x + Math.sin(p.heading) * arm),
        z: p.z - Math.cos(p.heading) * arm,
      }
    }
    p.v *= -0.19
    // Let the rudder turn the bow even with very little forward motion.
    const turn = steer * dt + s * dt * 0.79
    if (clearBoat(p.x, p.z, before + turn)) {
      p.heading = before + turn
      p.yaw += turn - steer * dt
    } else if (!clearBoat(p.x, p.z, p.heading)) {
      p.heading = before
      p.yaw -= steer * dt
      steer = 0
    }
  }
  fend(p, dt, clearBoat)
  p.boat.started += dt
  p.boat.throttle = mix(
    p.boat.throttle,
    (f || p.cruise) && !brake ? goal / (goal < 0 ? 5 : cap) : 0,
    1 - Math.exp(-dt * 5.84),
  )
  p.boat.steer = mix(p.boat.steer, s, 1 - Math.exp(-dt * 6.8))
  waterContact(p, p.boat, clamp((Math.abs(p.v) - 0.9) / 14.72))
  floatHull(p, steer, dt)
  p.y = 1.69
  p.wet = false
}
