import {harbourShift} from './valley/keel/boarding.js'
import {pierObjects} from './valley/keel/pontoons.js'
import {pumpBlocks,pumpFoot} from './works/yardstick.js'
import {ground as hillSurface} from './land.js'
import { waterTraffic } from './cays/passage.js'
import { quayCars } from './cays/avenues.js'
import { wallAt } from './cays/lots.js'
import { movementInput } from './movementInput.js'
import { controls, releaseView, stepView, stepAmount } from './controls.js'
import { joinLocal, engageLocal, roundTrip } from './counties/rounds.js'
import { branchFleet } from './lanes/fleet.js'
import { localTraffic } from './counties/flow.js'
import { bridgeHeight } from './downtown/link.js'
import { ribbonWall } from './ribbon/town.js'
import { frontWall } from './counties/lots.js'
import { tickClock } from './parkway/club/timing.js'
import { countyRoads } from './motors/district.js'
import { findExit } from './motors/alight.js'
import { startStep, advanceStep } from './motors/step.js'
import { roadStep, resetRoad, passingBy } from './motors/physical.js'
import { occupiesIncident, incidents } from './motors/claims.js'
import { passage } from './motors/residue.js'
import { throttle, rollGround, settleGround } from './motors/contact.js'
import { coachBoard, nextChange, leaveCoach, walkAisle } from './parkway/windowSeat.js'
import { engageHighway, highwayDrive, settleInto, placeCar } from './parkway/pilot.js'
import { onLine } from './parkway/alignment.js'
import { infrastructure } from './parkway/rightOfWay.js'
import { tarLevel, rack, alight, findLane, roadGrade } from './parkway/surface.js'
import { avoidStock } from './borough/lakeside/conductor.js'
import { stepAboard, syncRide, leaveCar } from './borough/lakeside/passage.js'
import { suiteFloor, suiteCeiling } from './borough/suites/plan.js'
import { trading, approachAssist, avoidLintel } from './borough/stores/visit.js'
import { stepMotion } from './stepMotion.js'
import { atObservatory } from './borough/dawn/design.js'
import { arriveByAir } from './borough/dawn/express.js'
import { streetBlocked } from './borough/space.js'
import { pullUp, engage, roadTrip, guideCar } from './borough/driving.js'
import { gardenLevel } from './bell/survey.js'
import { gardenBlocked } from './bell/clearance.js'
import { rock } from './veranda.js'
import { flyFloat, trimFlight } from './flying.js'
import { carBlocks, byCar, boardAuto, unload, returnToBay } from './carshare.js'
import { retailShapes } from './cityRooms.js'
import { indoorShapes } from './indoors.js'
import { stepPassage, freeLook, skipPassage } from './launch.js'
import { south, southWalls, enterTerminal, nearTerminal } from './south.js'
import { landTower } from './decks.js'
import { activePlot, skyLobby, streetLevel, nextGarden } from './cityPlans.js'
import { walkingFloor } from './residence.js'
import { entryAt, returnPoint, dive, swim } from './dive.js'
import { startDrive, driveTrip } from './journey.js'
import { pillar, atEntrance } from './viaduct.js'
import { tennisStep, endMatch } from './tennis.js'
import { roadRail } from './roads/trestle.js'
import { roadsideBarrier } from './fences.js'
import { assist } from './shoulder.js'
import { animateFeet } from './pedals.js'
import { pedal, leaveCycle } from './cycle.js'
import { advanceHiker, canHike, faceTrail } from './hiking.js'
import { pace, spring, eyeMotion } from './valley/stride.js'
import { glide, sill } from './valley/slide.js'
import { chassis } from './powertrain.js'
import { recenter } from './follow.js'
import { steerExplorer, changePath } from './orbit.js'
import { bridgeLevel, poolLevel, escarpment, followCurrent } from './ravine.js'
import { analog } from './controller.js'
import { standUp, sitting } from './roastery.js'
import { occupies, cultivate, dismount } from './tiller.js'
import { leaveScope } from './scope.js'
import { joinCounty } from './roads/locator.js'
import { setCourse, followCourse } from './roads/journey.js'
import { followRoad } from './driver.js'
import { obstacles } from './scatter.js'
import { grazingCollision, atRails } from './range.js'
import { soil } from './tiller.js'
import { end as leaveDiamond, playBall } from './derby.js'
import { nearPark, park, fieldBlock, bankFloor } from './ballpark.js'
import { loftFloor, ascend } from './loft.js'
import { treeCollisions } from './nature.js'
import { R, C, L, X, Z, clamp, ground, floor, mix, mod, homeZ, wrap, lane, shift } from './land.js'
import { contact } from './batch.js'
import { balloonFence, balloonPin, liftFlight, winch } from './winch.js'
import { buildingShapes } from './objects.js'
import { board, ride, trackTrain } from './transit.js'
import { leaveTram, tramStep } from './zenith.js'
import {
  nearTerrace,
  toTerrace,
  clearDeck,
  info,
  liftStep,
  onDeck,
  helios,
  nearHelios,
  joinHelios,
  gallery,
  closeToHall,
  enterHall,
} from './decks.js'
import { sail } from './sailing.js'
export const keys = new Set(),
  touch = { x: 0, y: 0 }
export const playerInput = movementInput(keys, touch)
export const p = {
  x: 6.1,
  z: homeZ,
  y: 0,
  yaw: -0.12,
  pitch: 0.115,
  mode: 'walk',
  dive: null,
  plane: null,
  v: 0,
  vy: 0,
  vx: 0,
  vz: 0,
  bob: 0,
  roll: 0,
  heading: 0,
  wet: false,
  dist: 0,
  flySpeed: 115,
  zoom: 1,
  now: 0,
  rail: null,
  footView: false,
  hiker: null,
  walkRig: null,
  impact: 0,
  driveCam: 0,
  model: 6,
  paint: 3,
  steer: 0,
  trip: 0,
  switchFoot: 0,
  pressGas: 0,
}
export const start = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch }
function tyreSurface(x, z) {
  return tarLevel(x, z, p.y) ?? bridgeLevel(x, z, p.y) ?? floor(x, z)
}
export function footing(x, z) {
  const works=pumpFoot(x,z,p.y,hillSurface)
  if(works!=null)return works
  if (p.deck?.suite && !p.lift) return suiteFloor(p.deck, x, z, p.y)
  const motorway = tarLevel(x, z, p.y)
  if (motorway != null && !p.deck) return motorway
  let y =
    Math.abs(x - 40) < 8 && Math.abs(z - homeZ + 76) < 13
      ? soil(x, z)
      : (bridgeLevel(x, z, p.y) ?? floor(x, z))
  for (const box of buildingShapes.select(x, z, 0.2)) {
    const top = box[1] + box[4]
    if (top > y && top < y + 1.4 && contact(box, x, z, 0.2)) y = top
  }
  y = gardenLevel(x, z, p.y, streetLevel(x, z, walkingFloor(x, z, p.y, y)))
  return nearPark(x, z) ? bankFloor(x - park.x, z - park.z, y) : loftFloor(x, z, p.y, y)
}
export function blocked(x, y, z, r = 0.29, skipTool = false, staticOnly = false) {
  if(pumpBlocks(x,y,z,r,staticOnly)||pierObjects(x,y,z,r,p.mode!=='boat'))return true
  if (rack(x, y, z, r) || frontWall(x, y, z, r) || ribbonWall(x, y, z, r)) return true
  if (gardenBlocked(x, y, z, r) || streetBlocked(x, y, z, r)) return true
  if (wallAt(x, y, z, r) || balloonFence(x, y, z, r)) return true
  if (!staticOnly && (
    carBlocks(x, y, z, r) ||
    localTraffic.barrier(x, y, z, r) ||
    branchFleet.barrier(x, y, z, r) ||
    (p.mode==='walk' && countyRoads.occupied(x,y,z,r)) ||
    quayCars.occupied(x, y, z, r, p.mode === 'walk' && (x !== p.x || z !== p.z)) ||
    (incidents.size && occupiesIncident(x, y, z, r))
  ))
    return true
  if (pillar(x, z, r) || atEntrance(x, z, r)) return true
  if (roadsideBarrier(x, y, z, r, staticOnly)||roadRail(x,y,z,r)) return true
  for (const b of retailShapes.select(x, z, r)) {
    if (y > b[1] - b[4] && y - 1.571 < b[1] + b[4] && contact(b, x, z, r)) return true
  }
  for (const b of indoorShapes.select(x, z, r)) {
    if (y > b[1] - b[4] && y - 1.571 < b[1] + b[4] && contact(b, x, z, r)) return true
  }
  if (escarpment(x, y, z, r)) return true
  if (!skipTool && occupies(x, y, z, r)) return true
  if (z > 49872 && southWalls(x, y, z, r)) return true
  if (nearPark(x, z) && fieldBlock(x, y, z, r)) return true
  if (grazingCollision(x, y, z, r) || atRails(x, y, z, r)) return true
  for (let [a, b, c, w, h] of obstacles) {
    if ((x - a) ** 2 + (z - c) ** 2 < (w + r) ** 2 && y > b && y < b + h + 1.208) return true
  }
  for (let [a, b, c, w] of treeCollisions)
    if (Math.abs(x - a) < w + r && Math.abs(z - c) < w + r && y > b && y < b + 6) return true
  for (const box of buildingShapes.select(x, z, r))
    if (y > box[1] - box[4] && y - 0.97 < box[1] + box[4] && contact(box, x, z, r)) return true
  return false
}
// Large jumps can arrive before the buildings and tree trunks for the new
// neighborhood exist. Resolve the landing once more after streaming.
function findOpenSpot() {
  if (alight(p)) return
  for (let i = 0; i < 361; i++) {
    let x = wrap(p.x + Math.cos(i * 2.4) * i * 0.34),
      z = clamp(p.z + Math.sin(i * 2.4) * i * 0.34, -49992, 49992)
    const h = bridgeLevel(x, z, p.y) ?? floor(x, z)
    const water = poolLevel(x, z, h)
    if (!blocked(x, Math.max(water + 0.55, h + 1.72), z)) {
      p.x = x
      p.z = z
      p.wet = h < water - 0.5
      p.y = p.wet ? water + 0.55 : Math.max(water + 0.55, footing(x, z) + 1.72)
      return
    }
  }
}
export function settle() {
  if (!p.landing) return false
  p.landing = false
  if (p.mode !== 'walk' || p.deck) return false
  const actual = p.y
  if (nearPark(p.x, p.z)) p.y = Math.max(p.y, bankFloor(p.x - park.x, p.z - park.z, park.y) + 1.72)
  if (blocked(p.x, p.y, p.z)) {
    findOpenSpot()
    return true
  }
  const target = footing(p.x, p.z)
  if (target >= 0 && p.y < target + 1.72) {
    p.y = target + 1.72
    return true
  }
  return p.y !== actual
}
export function landAt(x, z, ang = 0, pitch = 0.04, alt = 0) {
  releaseView()
  p.trial?.retire()
  p.contactStep = null
  leaveCoach(p)
  trading()?.shut()
  p.shopUntil = 0
  p.dynamics = p.turnQueue = p.assist = p.highwayGoal = p.rub = p.markerTap = null
  p.warnUntil = 0
  passage.forget()
  infrastructure()?.traffic?.reset()
  localTraffic.reset()
  branchFleet.reset()
  quayCars.reset()
  resetRoad()
  p.slip = p.carStep = null
  returnToBay(p)
  p.dents = null
  endMatch(p)
  leaveScope(p)
  p.aerostat = p.plane = p.bike = p.hiker = p.walkRig = null
  p.dive = p.pod = p.climb = p.spill = p.splash = null
  p.cafeSeat = p.porchMotion = null
  p.derby = null
  clearDeck(p)
  p.boat = null
  p.rail = null
  p.cruise = null
  p.x = wrap(x)
  p.z = clamp(z, -49980, 49980)
  p.yaw = ang
  p.heading = ang
  p.pitch = pitch
  p.wet = false
  p.mode = alt ? 'fly' : 'walk'
  p.landing = !alt
  const shore = bridgeLevel(p.x, p.z) ?? floor(p.x, p.z)
  p.y = Math.max(poolLevel(p.x, p.z, shore), shore) + (alt || 1.72)
  p.v = p.vx = p.vz = p.vy = p.roll = p.bob = p.stepOffset = p.stepSpeed = 0
}
export function submerge(depth = 1.21, resume = false) {
  const at = entryAt(p, resume)
  if (!at) return false
  landAt(at.x, at.z, p.yaw, p.pitch)
  dive(p, at, depth)
  return true
}
export function resurface() {
  const at = returnPoint(p)
  landAt(at.x, at.z, at.yaw, at.pitch)
  p.wet = true
  p.y = 0.55
  p.zoom = 1
  p.splash = p.now
}
export function hire() {
  const before = { ...p }
  if (p.borrow) {
    const msg = unload(p, blocked, tyreSurface, footing, passingBy(p))
    if (p.mode === 'walk') {
      const car = byCar(p)
      startStep(p, before, car, car?.door)
    }
    return msg
  }
  const car = byCar(p)
  if (!car || !boardAuto(p, car, 1.51 + chassis[(car.colour >> 4) & 7][5])) return
  // With this registration detached we can test its actual swept door
  // without colliding with its parked shell or crossing through a wall.
  const side = wrap(before.x - car.x) * car.c + (before.z - car.z) * car.s
  const door = findExit(p, blocked, tyreSurface, footing, passingBy(p), [side < 0 ? -1 : 1])
  if (!door) {
    returnToBay(p)
    Object.assign(p, before)
    return
  }
  startStep(p, before, car, door)
  return 'Driving'
}
export function mode(name) {
  releaseView()
  p.trial?.retire()
  if (leaveCoach(p) && name === 'drive') return
  p.slip = p.carStep = null
  returnToBay(p)
  if (p.aerostat) {
    if (name === 'walk') return landAt(balloonPin.x, balloonPin.z, balloonPin.yaw, balloonPin.pitch)
    if (name === 'fly') {
      p.x += 24
      p.y += 18
    }
    p.aerostat = null
  }
  if (p.streetcar) {
    if (name === 'walk') return leaveCar(p, true)
    if (name === 'fly') p.y += 5.57
    p.streetcar = null
    p.lastJourney = null
  }
  if (p.tram) {
    if (name === 'walk') return leaveTram(p, false)
    if (name === 'fly') {
      p.y += 9
      p.z += 9
    }
    p.tram = null
  }
  if (p.dive) {
    if (name === 'walk') return resurface()
    p.dive = null
    p.wet = false
  }
  endMatch(p)
  if (p.mode === 'bike') leaveCycle(p)
  p.plane = p.pod = p.hiker = p.walkRig = null
  standUp(p)
  leaveDiamond(p)
  leaveScope(p)
  p.climb = p.spill = p.splash = null
  if (p.mode === 'tractor') dismount(p, blocked)
  const match = p.cruise?.train
  p.cruise = null
  if (name === 'walk' && p.mode === 'fly' && atObservatory(p)) return arriveByAir(p)
  if (name === 'fly' && p.deck?.observatory) p.y = Math.max(p.y + 5.16, p.deck.top + 8.11)
  if (name === 'walk' && skyLobby(p)) return landTower(p, skyLobby(p))
  if (name === 'walk' && nearTerrace(p)) return toTerrace(p, nearTerrace(p))
  if (name === 'walk' && nearHelios(p)) return joinHelios(p)
  if (name === 'walk' && nearTerminal(p)) return enterTerminal(p)
  if (name === 'walk' && closeToHall(p)) return enterHall(p)
  if (p.deck && name === 'walk' && p.deck !== helios) return
  if (p.deck === helios && name === 'fly') p.y = Math.max(helios.top + 13, p.y)
  if (p.deck?.railside && name === 'fly') p.y = Math.max(p.y + 18, p.deck.top + 21)
  if ((p.deck === gallery || p.deck === south) && name === 'fly') p.y += p.lift ? 12 : 25
  if (p.deck?.suite && name === 'fly') p.y = Math.max(p.deck.roof + 9, p.y + 10)
  if (p.deck?.atrium && name === 'fly') p.y = Math.max(p.deck.roof + 8, p.y + 10)
  if (name === 'fly' && p.mode === 'walk') {
    const suite = trading()?.current
    if (suite?.inside) p.y = Math.max(p.y, suite.r.v.block.top + 13)
    const hall = activePlot(p)
    if (hall) p.y = Math.max(p.y, hall.roof + 12)
  }
  clearDeck(p)
  p.boat = null
  if (name === p.mode) name = 'walk'
  if (name === 'rail') return board(p, match)
  if (p.mode === 'rail' && name === 'fly') return trackTrain(p)
  p.rail = null
  if (name === 'drive') {
    if (!quayCars.join(p) && !findLane(p) && !pullUp(p) && !joinLocal(p) && !joinCounty(p)) {
      let a = lane(p.x, p.z),
        b = p.z - Z * Math.round(p.z / Z)
      if (Math.abs(a) < Math.abs(b) || Math.abs(p.z) > 49000) {
        p.x -= a
        p.yaw = Math.cos(p.yaw) > 0 ? 0 : Math.PI
        p.x += 2 * Math.cos(p.yaw)
        p.yaw -= Math.atan((shift(p.z + 2) - shift(p.z - 2)) / 4)
      } else {
        p.z -= b
        p.yaw = Math.sin(p.yaw) > 0 ? Math.PI / 2 : -Math.PI / 2
        p.z += 2 * Math.sin(p.yaw)
      }
    }
    p.heading = p.yaw
    p.pitch = p.driveCam === 3 ? -0.148 : -0.089
    p.rig = null
    p.braking = false
    p.switchFoot = p.pressGas = 0
    p.wheelTravel = 0
    p.dents = null
  }
  if (name === 'fly') {
    p.y = Math.max(p.y, Math.max(0, ground(p.x, p.z)) + 17)
    p.pitch = -0.09
  }
  if (name === 'walk') {
    p.pitch = clamp(p.pitch, -0.5, 0.5)
    findOpenSpot()
    p.landing = true
  }
  p.mode = name
  p.dynamics = p.turnQueue = p.assist = null
  p.v = p.vx = p.vz = p.vy = p.roll = p.bob = p.stepOffset = p.stepSpeed = 0
  if (name === 'drive') {
    p.x = wrap(p.x)
    p.wet = false
    p.steer = p.trip = 0
    p.y = Math.max(0, footing(p.x, p.z)) + 1.51 + chassis[p.model][5]
  }
}
export function motorwayTrip(plan, auto = true) {
  const origin = onLine(infrastructure(), plan.legs[0], 0)
  landAt(origin.x, origin.z, origin.heading)
  p.y = origin.y + 1.72
  mode('drive')
  settleInto(p, plan, auto === 'coach' ? 2 : (plan.slot ?? 1))
  placeCar(p, p.cruise)
  if (auto === 'coach') coachBoard(p)
  if (plan.rolling && plan.legs[0].id < 4) {
    p.v = auto === 'coach' ? 21.9 : !auto ? 12.31 : 28.31
    p.braking = false
  }
  p.zoom = 1
  if (!auto) p.cruise = null
}
export function driveTo(schedule) {
  const { x, z } = schedule.origin
  landAt(x, z)
  mode('drive')
  if (schedule.civic) guideCar(p, schedule)
  else startDrive(p, schedule)
  p.zoom = 1
  p.landing = false
  p.y = Math.max(0, footing(p.x, p.z)) + 1.51 + chassis[p.model][5]
}
export function cruise() {
  if (p.trial) {
    p.trial.retire()
    return 'Trial ended'
  }
  if (p.cruise?.passenger) return nextChange(p)
  if (p.aerostat) return winch(p)
  if (p.plane) return trimFlight(p)
  if (p.pod?.gate) return skipPassage(p)
  if (p.pod) return changePath(p)
  if (p.mode === 'walk' || p.mode === 'rail') return
  if (p.cruise) {
    p.cruise = null
    return
  }
  if ((p.mode === 'drive' || p.mode === 'bike') && engageHighway(p)) return
  if (p.mode === 'bike') {
    assist(p)
    return
  }
  if (p.mode === 'tractor') {
    p.cruise = { target: Math.max(4.27, p.v) }
    return
  }
  if (p.mode === 'fly' || p.mode === 'boat' || p.mode === 'dive') {
    p.cruise = { angle: p.yaw }
    return
  }
  const quay = quayCars.engage(p)
  if (quay) return quay
  const joined = engage(p)
  if (joined) return joined
  const local = engageLocal(p)
  if (local) return local
  if (setCourse(p)) return
  // Unsurveyed test grids retain the original cardinal alignment.
  let along = Math.abs(Math.cos(p.heading)) > 0.707
  let dir = Math.sign(along ? -Math.cos(p.heading) : Math.sin(p.heading))
  let index = along ? Math.round((p.x - shift(p.z)) / X) : Math.round(clamp(p.z / Z, -31, 31))
  p.cruise = { along, dir, index }
  if (along) p.x = index * X + shift(p.z) - dir * 2.12
  else p.z = index * Z + dir * 2.12
  p.v = Math.max(0, p.v)
  p.yaw = p.heading = along ? (dir === 1 ? Math.PI : 0) : dir * Math.PI * 0.5
}
const down = (...list) => (list.some((x) => keys.has(x)) ? 1 : 0)
export function look(dx, dy) {
  if (p.carStep || p.slip) return
  if (p.pod?.gate) return freeLook(p.pod.gate, (dx * 0.003) / p.zoom, (dy * 0.003) / p.zoom)
  if (p.pod?.cabin && (dx || dy)) {
    const q = p.pod
    const arc = p.cruise ? 1.326 : 0.376,
      up = p.cruise ? 0.927 : 0.217
    q.headYaw = clamp((q.headYaw || 0) + (dx * 0.003) / p.zoom, -arc, arc)
    q.headPitch = clamp((q.headPitch || 0) - (dy * 0.003) / p.zoom, p.cruise ? -1.223 : -0.29, up)
    q.lastLook = p.now
  }
  if (p.plane && Math.abs(dx) + Math.abs(dy) > 0.01) p.plane.lastLook = p.now
  p.yaw += (dx * 0.003) / p.zoom
  p.pitch = clamp(p.pitch - (dy * 0.003) / p.zoom, -1.539, 1.539)
  if (p.mode === 'bike') {
    if (Math.abs(dx) + Math.abs(dy) > 0.01) p.bike.lastLook = p.now
    p.pitch = clamp(p.pitch, p.bike.view ? -1.162 : -1.25, p.bike.view ? 0.819 : 0.278)
    if (p.bike.view) p.yaw = clamp(p.yaw, p.heading - 1.328, p.heading + 1.328)
  }
  if (p.footView && p.zoom <= 1.44 && canHike(p)) p.pitch = clamp(p.pitch, -1.31, 0.333)
  if (p.mode === 'drive' && p.driveCam === 3) {
    p.pitch = clamp(p.pitch, -1.166, 0.143)
    if (Math.abs(dx) + Math.abs(dy) > 0.014) p.lastLook = p.now
  } else if (p.cruise?.passenger) {
    p.pitch = clamp(p.pitch, -1.264, 1.373)
  } else if (p.mode === 'drive') p.yaw = clamp(p.yaw, p.heading - 1.47, p.heading + 1.47)
  if (p.mode === 'boat') {
    if (p.boat?.view) p.pitch = clamp(p.pitch, -1.29, 0.18)
    else p.yaw = clamp(p.yaw, p.heading - 3.14, p.heading + 3.14)
  }
}
function driveBlock(x, y, z, r) {
  return blocked(wrap(x), y, z, r, false, true)
}
function clearOnFoot(x, z) {
  return p.deck ? onDeck(p.deck, wrap(x), z, p.y) : !blocked(wrap(x), p.y, z, .28)
}
export function move(dt) {
  if (!(dt > 0)) return
  // A low display rate or a batched control edge can span more than
  // one stair. Resolve those contacts in order with the same controls.
  if (dt > .023 && canHike(p) && !p.carStep) {
    const count = Math.ceil(dt / .015)
    for (let i = 0; i < count; i++) move(dt / count)
    return
  }
  p.now += dt
  localTraffic.observe(p)
  branchFleet.observe(p)
  quayCars.observe(p)
  if ((p.mode==='walk'||p.mode==='bike'||p.mode==='tractor') && !p.deck && !p.lift && !p.wet)
    countyRoads.sample(p)
  if (incidents.size && p.mode !== 'drive') roadStep(p, null, dt, driveBlock)
  waterTraffic(p, dt)
  if (harbourShift(p,p.now)) return
  if (advanceStep(p, p.now)) {
    if (p.mode === 'drive') {
      countyRoads.sample(p)
      if (incidents.size) roadStep(p, null, dt, driveBlock)
    }
    return
  }
  if (p.trial && (p.trial.status === 'done' || p.trial.status === 'out')) return
  if (p.pastime) return p.pastime.step(dt)
  if (p.chimes || p.yard) return
  const f = clamp(down('KeyW') - down('KeyS') - touch.y - analog.moveY, -1, 1),
    s = clamp(down('KeyD') - down('KeyA') + touch.x + analog.moveX, -1, 1)
  let boost = down('ShiftLeft', 'ShiftRight') || analog.boost,
    rise = clamp(
      (down('Space', 'KeyE') || Number(analog.jump)) -
        down('ControlLeft', 'ControlRight', 'KeyQ') +
        analog.climb,
      -1,
      1,
    ),
    brake = down('Space') || analog.jump
  if (p.porchMotion) rock(p, dt, brake)
  if (p.match)
    return tennisStep(
      p,
      dt,
      f + down('ArrowUp') - down('ArrowDown'),
      s + down('ArrowRight') - down('ArrowLeft'),
    )
  stepView(look, p, down('ArrowRight') - down('ArrowLeft'), down('ArrowDown') - down('ArrowUp'), analog, dt)
  if (p.aerostat) return liftFlight(p, dt, f, s, rise)
  if (p.plane) return flyFloat(p, dt, f, s, rise, boost)
  if (p.cruise?.passenger) walkAisle(p, f, s, dt)
  if (p.streetcar) return syncRide(p, dt, f, s, boost)
  if (p.tram) return tramStep(p, dt, f, s, rise, boost)
  if (p.pod?.gate) return stepPassage(p, dt)
  if (p.pod) return steerExplorer(p, dt, f, s, rise, boost)
  if (p.dive) {
    if (swim(p, dt, f, s, rise, boost)) resurface()
    return
  }
  if ((p.spill || p.wet) && followCurrent(p, dt)) return
  if (p.derby) return playBall(p, dt, f, s)
  if (p.climb) return ascend(p, dt)
  if (p.cafeSeat) {
    if (f || s || (rise && !(brake && p.cafeSeat.spot.swing))) standUp(p)
    else return sitting(p, dt)
  }
  if (p.scope) {
    if (f || s || rise) leaveScope(p)
    else return
  }
  if (p.mode === 'bike') return pedal(p, dt, f, s, boost, brake, blocked)
  if (p.mode === 'tractor') return cultivate(p, dt, f, s, boost, brake, blocked)
  if (p.mode === 'rail') return ride(p, dt, f, s, boost)
  if (p.mode === 'boat') return sail(p, dt, f, s, boost, brake)
  if (p.lift) return liftStep(p, dt)
  const orbital = p.deck === helios,
    high = orbital || p.deck === gallery || p.deck === south
  if (orbital && (s || f || rise)) p.belt = 0
  let drive = p.mode === 'drive',
    fly = p.mode === 'fly'
  if (!p.cruise?.passenger && (s || f || rise || brake)) p.cruise = null
  const hiking = !p.cruise && canHike(p) ? (p.hiker ?? faceTrail(p)) : null
  let landing = 0
  let vx = 0,
    vz = 0
  if (drive && !p.cruise) {
    throttle(p, dt, f, s, brake, boost)
    animateFeet(p, f, dt)
    recenter(p, dt)
  } else if (drive) {
    p.dynamics = null
    const before = p.heading,
      speed = p.v
    const profile = chassis[p.model]
    let steer = 0
    const city = p.cruise?.urban
    const guided = city || p.cruise?.survey || p.cruise?.guide || p.cruise?.motorway || p.cruise?.local || p.cruise?.canal
    if (guided) {
      p.assist = null
      const next = p.cruise.survey
        ? followCourse(p, dt, countyRoads)
        : p.cruise.canal
        ? quayCars.drive(p, dt, boost)
        : p.cruise.local
          ? roundTrip(p, dt, boost)
          : p.cruise.motorway
            ? highwayDrive(p, dt, boost && !p.cruise.passenger)
            : city
              ? roadTrip(p, dt)
              : driveTrip(p, boost, dt)
      const turn = Math.atan2(Math.sin(next.heading - before), Math.cos(next.heading - before))
      p.heading += turn
      p.yaw += turn
      vx = wrap(next.x - p.x) / dt
      vz = (next.z - p.z) / dt
    } else {
      followRoad(p, boost, dt)
      vx = Math.sin(p.heading) * p.v
      vz = -Math.cos(p.heading) * p.v
    }
    if (p.cruise && !guided) {
      let { along, dir, index } = p.cruise
      if (along) {
        let angle = Math.atan((shift(p.z + 4) - shift(p.z - 4)) / 8)
        let heading = (dir === 1 ? Math.PI : 0) - angle
        p.yaw += heading - p.heading
        p.heading = heading
        vz = dir * p.v * Math.cos(angle)
        vx = wrap(index * X + shift(p.z + vz * dt) - dir * 2.12 - p.x) / dt
        if (p.z * dir > 49900) {
          p.cruise = null
          p.v = 0
          vx = vz = 0
        }
      }
    }
    steer = clamp((p.heading - before) / dt, -0.84, 0.84)
    p.steer = mix(
      p.steer,
      clamp(steer * 1.31, -1, 1),
      1 - Math.exp(-dt * 8.6),
    )
    p.trip += Math.abs(p.v) * dt
    p.wheelTravel = (p.wheelTravel || 0) + p.v * dt
    p.braking = !!(
      (!p.cruise?.passenger && (brake || p.now < p.warnUntil || f * p.v < -0.1)) ||
      (p.cruise && (p.v < 0.12 || p.v < speed - 0.58 * dt))
    )
    animateFeet(p, f, dt)
    if (!p.cruise?.passenger) recenter(p, dt)
    p.roll = mix(p.roll, steer * p.v * 0.0016 * profile[3], 1 - Math.exp(-dt * 5))
  } else if (hiking) {
    pace(p, hiking, f, s, boost, down('ControlLeft', 'ControlRight'), rise > 0, dt)
    vx = hiking.dx / dt
    vz = hiking.dz / dt
  } else {
    let speed = fly
      ? (p.cruise?.speed ?? p.flySpeed * (boost ? 7.5 : 1))
      : p.wet
        ? 2.4
        : boost
          ? 7.8
          : down('KeyQ', 'ControlLeft', 'ControlRight')
            ? 1.5
            : 3.45
    if (p.deck?.suite) speed = boost ? 4.433 : Math.min(speed, 2.377)
    let rate = 1 - Math.exp(-dt * (fly ? 4.6 : orbital && p.y > helios.top + 1.76 ? 0.48 : 13))
    let a = f * (fly ? Math.cos(p.pitch) : 1),
      b = s / Math.max(1, Math.hypot(s, a))
    a /= Math.max(1, Math.hypot(s, a))
    if (!p.cruise) p.vx = mix(p.vx, (Math.sin(p.yaw) * a + Math.cos(p.yaw) * b) * speed, rate)
    if (!p.cruise) p.vz = mix(p.vz, (-Math.cos(p.yaw) * a + Math.sin(p.yaw) * b) * speed, rate)
    if (orbital && p.belt) {
      p.vx = p.belt * 10.5
      p.vz = 0
    }
    if (fly) {
      if (p.cruise) {
        p.vx = mix(p.vx, Math.sin(p.cruise.angle) * speed, rate)
        p.vz = mix(p.vz, -Math.cos(p.cruise.angle) * speed, rate)
        if (Math.abs(p.z) > 49950 && p.z * p.vz > 0) p.cruise = null
      }
      p.vy = mix(p.vy, (rise + f * Math.sin(p.pitch)) * speed, rate)
      p.y = clamp(p.y + p.vy * dt, 0, R - 345)
      p.roll = mix(p.roll, -0.084 * s, rate)
    }
    vx = p.vx
    vz = p.vz
    p.v = Math.hypot(vx, vz, fly ? p.vy : 0)
  }
  const factor = fly || high ? R / (R - p.y) : 1
  const fromX = p.x,
    fromZ = p.z,
    fromY = p.y,
    grounded = p.vy === 0
  let x = wrap(p.x + vx * dt * factor),
    z = clamp(p.z + vz * dt, -49992, 49992)
  const store = !drive && !fly && !p.deck && trading()?.current
  if (store) {
    const guide = approachAssist(store.r, p, x - p.x, z - p.z, dt)
    if (guide) {
      x = p.x + guide[0]
      z = p.z + guide[1]
    }
  }
  if (!drive && !fly && !p.deck) {
    const coach = avoidStock(p, x, z, dt)
    if (coach) {
      if (stepAboard(p, coach)) return
      x = coach.x
      z = coach.z
    }
  }
  let r = drive ? 1 : 0.28
  if (drive && !p.cruise && p.dynamics) rollGround(p, dt, driveBlock, roadStep)
  else if (hiking) glide(p, hiking, wrap(x - p.x), z - p.z, clearOnFoot, wrap)
  else {
    if (p.deck ? onDeck(p.deck, x, p.z, p.y) : fly || p.cruise || !blocked(x, p.y, p.z, r)) p.x = x
    else if (drive) p.v *= 0.1
    if (p.deck ? onDeck(p.deck, p.x, z, p.y) : fly || p.cruise || !blocked(p.x, p.y, z, r)) p.z = z
    else if (drive) p.v *= 0.1
  }
  if (p.deck?.link) p.deck = nextGarden(p.deck, p.x)
  let surface = p.deck?.suite
    ? suiteFloor(p.deck, p.x, p.z, p.y)
    : p.deck?.link
      ? bridgeHeight(p.deck, p.x, p.z)
      : p.deck
        ? info(p.deck).top
        : ((!fly ? tarLevel(p.x, p.z, p.y) : null) ?? bridgeLevel(p.x, p.z, p.y) ?? floor(p.x, p.z))
  const water = poolLevel(p.x, p.z, surface)
  p.wet = surface < water - 0.5 && !fly
  if (fly) {
    p.y = Math.max(p.y, Math.max(water, surface) + 2)
  } else {
    let eye = drive ? 1.51 + chassis[p.model][5] : 1.72
    if (p.wet && drive) {
      mode('walk')
      return
    }
    let low = p.deck
      ? surface + eye
      : p.wet
        ? water + 0.55
        : Math.max(footing(p.x, p.z) + eye, water + 0.55)
    // Keep a planted foot on a descending grade. Over a real drop the
    // character leaves the road and falls as usual.
    if (
      !drive &&
      !p.wet &&
      (!p.deck || p.deck.suite || p.deck.link) &&
      p.vy === 0 &&
      p.y > low &&
      p.y - low < 0.208
    )
      p.y = low
    if (hiking && !p.wet) {
      if (spring(p, hiking, low)) p.vy = 4.495
      const gravity = 9.81 * (R - p.y) / R
      p.y += dt * (p.vy - dt * gravity * .5)
      p.vy -= dt * gravity
      if (p.vy < 0 && !p.deck && (hiking.perched || fromY > low + .018)) {
        const support = sill(p, hiking, fromY, Math.max(p.y, low), blocked)
        if (hiking.perched) low = Math.max(low, support)
      }
      if (p.y <= low) landing = -p.vy
    } else {
      if (!drive && !p.wet && rise > 0 && p.y <= low + 0.03 && p.vy <= 0)
        p.vy = orbital ? 2.24 : high ? 3.32 : 5.1
      p.vy -= dt * (high ? (9.81 * (R - p.y)) / R : 12.7)
      p.y += dt * p.vy
    }
    if (p.y <= low || drive || p.wet) {
      p.y = low
      p.vy = 0
    }
  }
  if (drive && !p.cruise && p.dynamics && p.mode === 'drive') {
    settleGround(p, dt)
    passage.step(p, dt, surface, tyreSurface)
  }
  if (p.deck?.suite && p.vy > 0) {
    const ceil = suiteCeiling(p.deck, p.x, p.z, p.y) - 0.244
    if (p.y > ceil) {
      p.y = ceil
      p.vy = 0
    }
  }
  if (store && p.vy > 0) avoidLintel(store.r, p)
  if (!fly && !drive) advanceHiker(p, fromX, fromZ, dt, landing)
  if (p.trial) tickClock(p, dt)
  p.dist += Math.abs(p.v) * dt
  if (!fly && !drive) {
    const amount = stepAmount(controls.steps)
    if (p.hiker) {
      const ds = Math.hypot(wrap(p.x - fromX), p.z - fromZ)
      const slope = grounded && !p.vy && ds > .002 ? clamp((p.y - fromY) / ds, -.55, .55) : 0
      p.bob = eyeMotion(p, p.hiker, slope, dt, amount)
    } else
      p.bob =
        orbital && (p.belt || p.y > helios.top + 1.76)
          ? 0
          : Math.sin(p.dist * 3.54) * 0.035 * clamp(p.v / 3) * amount
    p.bob += stepMotion(
      p,
      grounded && p.vy === 0 && (!p.deck || p.deck.suite) && !p.wet ? p.y - fromY : 0,
      dt,
    )
  }
}
export function groundPitch() {
  return (
    roadGrade(p) ??
    Math.atan(
      (floor(p.x + Math.sin(p.heading) * 4, p.z - Math.cos(p.heading) * 4) -
        floor(p.x - Math.sin(p.heading) * 4, p.z + Math.cos(p.heading) * 4)) /
        8,
    )
  )
}
