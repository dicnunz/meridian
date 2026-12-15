import { over, bridgeHeight } from './downtown/link.js'
import { cabinMotion, recallHouse, leaveHouse } from './borough/suites/ride.js'
import { suiteWalk } from './borough/suites/plan.js'
import { dawn, atObservatory, expressInfo, gardenWalk } from './borough/dawn/design.js'
import { arriveByAir, depart, moveCabin, arrive as dawnLanding } from './borough/dawn/express.js'
import { south, terminalAt, enterTerminal, nearTerminal } from './south.js'
import { onGangway } from './zenith.js'
import { activePlot, approach, liftInfo, roofWalk, skyLobby, towerCall, roofById } from './cityPlans.js'
import { terraces, terraceWalk, terracePin } from './viaduct.js'
import { X, Z, shift, ground, floor, clamp, smooth, mix } from './land.js'
const portZ = 19 * Z,
  solZ = 3 * Z
const ax = -15 * X + shift(portZ) + 469
const sx = 26 * X + shift(solZ)
export const gallery = {
  id: 'cassini',
  name: 'Cassini Hall',
  x: 2 * X,
  z: -49952,
  top: 9380,
  angle: Math.PI * 0.5,
  offset: 27.42,
  span: 49.5,
  scale: 15000 / (15000 - 9380),
}
export const hallDoor = {
  x: gallery.x + gallery.scale * 4.91,
  z: gallery.z - 4.17,
  yaw: -0.313,
  pitch: 0.236,
}
export function galleryWalk(u, w) {
  if (Math.abs(u) < 1.36 && w > 19.7 && w < 28.52) return true
  if (Math.abs(u) > 71.47 || w < -20.21 || w > 20.23) return false
  if (Math.hypot(u, w - 10.6) < 3.92) return false
  // Mirrored seating bays, telescopes, the chart cabinets and potted trees.
  const x = Math.abs(u)
  if (Math.abs(w - 3.6) < 1.21 && Math.abs(x - 32) < 5.26) return false
  if (Math.abs(w - 11.1) < 1.21 && Math.abs(x - 56) < 5.26) return false
  if (Math.abs(w + 11.4) < 1.2 && Math.abs(x - 55.8) < 5.26) return false
  if (Math.hypot(x - 11.46, w + 17.7) < 0.97) return false
  if (Math.hypot(x - 36, w + 17.7) < 0.97) return false
  if (Math.hypot(x - 53, w - 1.5) < 2.1) return false
  if (Math.hypot(x - 17, w - 10) < 1.61) return false
  if (x > 68.77 && Math.abs(w) < 6.09) return false
  return true
}
export function closeToHall(p) {
  if (p.mode !== 'fly') return false
  return (
    Math.abs(p.z - gallery.z) < 116 && Math.abs(p.y - gallery.top) < 217 && Math.abs(p.x - gallery.x) < 800
  )
}
export function enterHall(p) {
  if (!onDeck(gallery, p.x, p.z)) Object.assign(p, hallDoor)
  Object.assign(p, {
    mode: 'walk',
    deck: gallery,
    rail: null,
    lift: null,
    boat: null,
    cruise: null,
    belt: 0,
    y: gallery.top + 1.72,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    wet: false,
    landing: false,
    zoom: 1,
  })
}
export const decks = [
  {
    id: 'aurora',
    name: 'Tower lookout',
    x: ax,
    z: portZ - 91,
    height: 259.82,
    offset: 39.7,
    angle: (7 * Math.PI) / 8,
    span: 13,
    origin: ax,
  },
  {
    id: 'solstice',
    name: 'Skybridge',
    x: sx - 61,
    z: solZ + 426,
    height: 113.01,
    offset: 10.43,
    angle: -Math.PI * 0.5,
    span: 8.6,
    origin: sx,
  },
  gallery,
  ...terraces,
  south,
]
export const helios = { id: 'helios', name: 'Helios Walk', z: 0, radius: 540, top: 14460 }
export function nearHelios(p) {
  return p.mode === 'fly' && Math.abs(p.z) < 85 && Math.abs(p.y - helios.top) < 210
}
export function joinHelios(p) {
  Object.assign(p, {
    mode: 'walk',
    deck: helios,
    rail: null,
    lift: null,
    boat: null,
    cruise: null,
    belt: 0,
    z: 0,
    y: helios.top + 1.72,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    wet: false,
    landing: false,
    zoom: 1,
  })
}
export function info(d) {
  if (d.suite) return d
  if (d === dawn) return expressInfo()
  if (d.atrium) return liftInfo(d)
  if (d === helios) return d
  let u = Math.cos(d.angle),
    v = Math.sin(d.angle)
  let x = d.x + u * d.offset,
    z = d.z + v * d.offset
  if (d.railside) return { x, z, u, v, y: 0, bottom: ground(x, z) + 0.35, top: d.top }
  if (d === gallery || d === south) return { x, z, u, v, y: 0, bottom: ground(x, z) + 0.296, top: d.top }
  let y = ground(d.origin, d.z)
  return { x, z, u, v, y, bottom: ground(x, z) + 0.44, top: y + d.height }
}
export function onDeck(d, x, z, y) {
  if (d.suite) return suiteWalk(d, x, z, y ?? d.top + 1.72)
  if (d === dawn) return gardenWalk(x, z)
  if (d.atrium) return roofWalk(d, x, z)
  if (d === helios) return Math.abs(z) <= 7.69
  let dx = x - d.x,
    dz = z - d.z
  if (d.railside) return terraceWalk(dx, dz) || onGangway(d, dx, dz)
  if (d === south) return terminalAt(x, z)
  if (d === gallery) return galleryWalk(dx / d.scale, dz)
  let u = dx * Math.cos(d.angle) + dz * Math.sin(d.angle),
    v = -dx * Math.sin(d.angle) + dz * Math.cos(d.angle)
  if (u <= d.offset + 1.34 && u >= d.offset - 4.86 && Math.abs(v) < 1.43) return true
  if (d.id === 'aurora') {
    const r = Math.hypot(dx, dz)
    return r >= 33.27 && r < 36.4
  }
  return Math.abs(x - d.origin) < 69.65 && Math.abs(dz) < 7.36
}
export function nearTerrace(p) {
  if (p.mode !== 'fly' || Math.abs(p.y - 1056) > 145) return null
  return terraces.find((d) => Math.abs(p.z - d.z) < 149 && Math.abs(p.x - d.x) < 206)
}
export function toTerrace(p, d) {
  const { x, z, yaw, pitch } = terracePin(d)
  Object.assign(p, {
    mode: 'walk',
    deck: d,
    rail: null,
    lift: null,
    boat: null,
    cruise: null,
    x,
    z,
    yaw,
    pitch,
    belt: 0,
    y: d.top + 1.72,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    wet: false,
    landing: false,
    zoom: 1,
  })
}
export function deckAction(p) {
  if (p.deck?.suite) return null
  if (atObservatory(p)) return dawn
  if (p.deck === dawn) return null
  if (p.mode === 'fly') {
    const height = skyLobby(p)
    if (height) return height
  }
  if (p.mode === 'fly' && nearTerrace(p)) return nearTerrace(p)
  if (nearHelios(p)) return helios
  if (nearTerminal(p)) return south
  if (closeToHall(p)) return gallery
  if (p.mode !== 'walk') return null
  if (p.deck) return p.deck
  if (Math.hypot(p.x - south.x, p.z - south.z + south.offset) < 195) return south
  if (activePlot(p) || approach(p)) return towerCall(p)
  return decks.find((d) => d !== south && Math.hypot(p.x - d.x, p.z - d.z) < (d.railside ? 135 : 556))
}
export function clearDeck(p) {
  p.belt = 0
  p.tram = null
  p.streetcar = p.lastJourney = null
  p.lift = null
  p.deck = null
}
function arrive(p) {
  const d = p.deck
  let a = info(d)
  if (p.lift.up) {
    p.y = a.top + 1.72
    if (d === south) {
      p.yaw = Math.PI
      p.pitch = 0.034
    }
    if (d.railside) {
      p.yaw = Math.PI
      p.pitch = 0.076
    }
    if (d.atrium) {
      p.yaw = -d.side * Math.PI * 0.5
      p.pitch = -0.068
    }
    p.x = a.x
    p.z = a.z
    p.lift = null
  } else if (d.atrium) {
    p.x = d.a + d.side * (d.width - 2.816)
    p.z = d.b
    p.y = d.floor + 1.72
    p.yaw = -d.side * Math.PI * 0.5
    p.pitch = -0.099
    clearDeck(p)
  } else {
    if (d === south) {
      p.yaw = -Math.PI / 2
      p.pitch = -0.047
    }
    p.x = a.x + a.u * 3.8
    p.z = a.z + a.v * 3.8
    p.y = (d.railside ? floor(p.x, p.z) : ground(p.x, p.z)) + 1.72
    clearDeck(p)
  }
  p.v = p.vx = p.vz = p.vy = p.roll = p.bob = 0
}
export function landTower(p, d) {
  if (!d?.lift) return
  const on = p.mode === 'fly' && d.link && over(d.link, p.x, p.z)
  Object.assign(p, {
    mode: 'walk',
    deck: d,
    rail: null,
    lift: null,
    boat: null,
    cruise: null,
    x: on ? p.x : d.a + d.side * (d.rx - 1.336),
    y: (on ? bridgeHeight(d, p.x, p.z) : d.roof) + 1.72,
    z: on ? p.z : d.b,
    yaw: on ? p.yaw : -d.side * Math.PI * 0.5,
    pitch: -0.071,
    belt: 0,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    wet: false,
    landing: false,
    zoom: 1,
  })
}
export function takeLift(p) {
  if (p.deck?.suite) return p.lift ? leaveHouse(p) : null
  if (atObservatory(p)) {
    if (p.mode === 'fly') return arriveByAir(p)
    return p.lift ? dawnLanding(p) : depart(p)
  }
  if (p.deck === helios || nearHelios(p) || closeToHall(p)) return
  if (nearTerminal(p)) return enterTerminal(p)
  if (p.lift) {
    arrive(p)
    return
  }
  let d = deckAction(p)
  if (!d) return
  if (d.railside && p.mode === 'fly') return toTerrace(p, d)
  if (d.atrium && p.mode === 'fly') return landTower(p, d)
  let a = info(d)
  let up = !p.deck
  p.deck = d
  p.lift = { age: 0, up }
  p.x = a.x
  p.z = a.z
  p.y = (up ? a.bottom : a.top) + 1.72
  p.pitch = up ? 0.06 : -0.18
  p.yaw = Math.PI * 0.5 + d.angle
  p.wet = false
  p.v = p.vx = p.vz = p.vy = p.roll = p.bob = 0
  p.zoom = 1
}
export function liftStep(p, dt) {
  if (p.deck === dawn) return moveCabin(p, dt)
  const d = p.deck
  if (d.suite) return cabinMotion(p, dt)
  const a = info(d)
  let lift = p.lift
  lift.age += dt
  let f = smooth(0, d.span, lift.age)
  const y = mix(a.bottom, a.top, lift.up ? f : 1 - f) + 1.72
  p.v = Math.abs(y - p.y) / dt
  p.y = y
  if (lift.age >= d.span) arrive(p)
}
export function recallDeck(p, id, loft) {
  if (recallHouse(p, id, loft)) return
  if (id === south.id) {
    enterTerminal(p, true)
    return
  }
  if (id === gallery.id) {
    enterHall(p)
    return
  }
  if (id === 'helios') {
    const z = clamp(p.z, -7.68, 7.68)
    joinHelios(p)
    p.z = z
    return
  }
  let d = id === dawn.id ? dawn : roofById(id, p.x, p.z) || decks.find((v) => v.id === id)
  if (!d || !onDeck(d, p.x, p.z)) return
  p.mode = 'walk'
  p.deck = d
  p.y = (d.link ? bridgeHeight(d, p.x, p.z) : info(d).top) + 1.72
}
