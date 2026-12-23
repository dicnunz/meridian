import { carInGlass } from './downtown/livery.js'
import { residue } from './motors/silt.js'
import { clearEngines, nearbyEngine } from './motors/earshot.js'
import { countyRoads, finishOf } from './motors/district.js'
import { incidents, claimed, districtKey } from './motors/claims.js'
import { disabledCars } from './motors/disabled.js'
import { axleStation, halfTrack, contactScale, detailAt, lensFactor } from './motors/platform.js'
import { convoy } from './cays/convoy.js'
import { portCompany } from './cays/voices.js'
import { fairCompany } from './peach/ridership.js'
import { streetEdge } from './counties/form.js'
import { bridgeCompany } from './downtown/company.js'
import { afternoon } from './counties/crowd.js'
import { coachLean } from './parkway/windowSeat.js'
import { showRoute } from './parkway/transfers.js'
import { contactPatch, motoring } from './parkway/surface.js'
import { gradient } from './borough/footways/traffic.js'
import { townGuests } from './borough/footways/population.js'
import { streetcarParty } from './borough/lakeside/passengers.js'
import { serveVisitors } from './borough/stores/people.js'
import { gardenGuests } from './borough/dawn/company.js'
import { boulevard } from './borough/fleet.js'
import { inTraffic } from './borough/driving.js'
import { packBags } from './bell/baggage.js'
import { stationGuests } from './bell/footTraffic.js'
import { pianoPlayer } from './bell/song/performance.js'
import { terminalGuests } from './concourse.js'
import { marketGuests } from './marketLife.js'
import { resetFocus, walkDelay } from './neighbours.js'
import { tramPassengers } from './zenith.js'
import { trafficId,bayId } from './motors/issue.js'
import { parkedCars } from './carshare.js'
import { visitors } from './visitors.js'
import { blink } from './directions.js'
import { terraceGuests } from './boardwalk.js'
import { terraces } from './viaduct.js'
import { passengers } from './commute.js'
import { coachHeight } from './transit.js'
import { birds } from './aviary.js'
import { customers } from './roastery.js'
import { pavement, traffic } from './traffic.js'
import { wheelSpray } from './wheelSpray.js'
import { roadModel } from './parkway/depot.js'
import { coachwork, motion, environment } from './motor.js'
import { residents } from './residents.js'
import { X, Z, wrap, ground, shift, hash, floor, homeZ, pavementHeight } from './land.js'
import { Batch, solid, urban } from './objects.js'
import { mesh, camera, U } from './render.js'
import { cityLights } from './lighting.js'
// A shared geometry at each level of detail. Moving traffic reuses a pair
// of meshes per vehicle slot, with a separate pass for the tinted windows.
function motorPool(mat) {
  const cars = []
  let cursor = 0
  function place(
    x,
    z,
    angle,
    y,
    id,
    d,
    travel,
    brake,
    steering = 0,
    lean = 0,
    parked = false,
    onRoad = null,
    build = null,
  ) {
    const range = d * lensFactor(camera.fov)
    const tier = detailAt(range, parked, U.fast.value)
    const type = (id >> 4) & 7
    const shape = build || roadModel(type, tier, parked)
    let obj = cars[cursor]
    if (!obj) {
      obj = mesh(shape.body, mat.body, 1)
      motion(obj)
      cars.push(obj)
    }
    cursor++
    obj.geometry = shape.body
    const spin = travel / (shape.tyre || 0.37)
    obj.userData.rigidRadius = shape.radius || 3.3
    obj.userData.wheels.set(Math.cos(spin), Math.sin(spin), parked ? -1 : brake ? 1 : 0)
    obj.userData.roadColour = id
    obj.userData.wiperModel = !build && tier===2 ? type : null
    obj.userData.wiperPhase = undefined
    obj.userData.colour(id)
    obj.userData.serial = 60000000
    obj.userData.load = null
    obj.userData.passingLoad = null
    obj.userData.dents = null
    obj.userData.warp = 0
    obj.userData.steering = steering
    obj.userData.inCoach = false
    obj.userData.indicator = 0
    obj.userData.gate = null
    obj.visible = true
    const station = build ? 1.44 : axleStation(type)
    const dx = Math.sin(angle) * station,
      dz = Math.cos(angle) * station
    let slope = onRoad
      ? (onRoad.x * dx + onRoad.z * dz) / station
      : (floor(x + dx, z + dz) - floor(x - dx, z - dz)) / (2 * station)
    let roll = onRoad ? Math.atan((onRoad.x * dz - onRoad.z * dx) / station) : 0
    if (!onRoad && range < 68) {
      const track = build?.width ? build.width * 0.39 : halfTrack(type)
      const u = (dz * track) / station,
        v = (-dx * track) / station
      const fl = floor(x + dx + u, z + dz + v)
      const rl = floor(x - dx + u, z - dz + v)
      const fr = floor(x + dx - u, z + dz - v)
      const rr = floor(x - dx - u, z - dz - v)
      slope = (fl + fr - rl - rr) / (4 * station)
      roll = Math.atan((fl + rl - fr - rr) / (4 * track))
      y = (fl + rl + fr + rr) * 0.25
      obj.userData.warp = Math.min(0.071, Math.max(-0.071, (fl + rr - fr - rl) * 0.25))
    }
    obj.position.set(x, y, z)
    obj.rotation.set(-Math.atan(slope), angle, roll + lean, 'YXZ')
    let panes = obj.userData.glass
    if (shape.windows) {
      if (!panes) {
        panes = mesh(shape.windows, mat.windows, 2)
        motion(panes, obj)
        obj.userData.glass = panes
      }
      panes.visible = true
      panes.userData.rigidRadius = obj.userData.rigidRadius
      panes.geometry = shape.windows
      panes.position.copy(obj.position)
      panes.quaternion.copy(obj.quaternion)
    } else if (panes) panes.visible = false
    return obj
  }
  function end() {
    for (let i = cursor; i < cars.length; i++) {
      cars[i].visible = false
      if (cars[i].userData.glass) cars[i].userData.glass.visible = false
    }
    cursor = 0
  }
  return { place, end }
}
// A world-space tower and a rigid rotating assembly. Only the hub transform
// changes in flight, so the blades stay on the GPU and cast moving shadows.
function windmill(mat) {
  const x = -44,
    z = homeZ - 85,
    y = ground(x, z)
  let B = new Batch()
  B.origin(x, y, z, 0.22)
  let metal = 0x696c67
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      B.beam([i * 1.44, -0.43, j * 1.44], [i * 0.32, 13, j * 0.32], 0.117, metal)
      for (let l = 0; l < 4; l++) {
        let a = 1.4 - l * 0.26,
          b = a - 0.26,
          h = l * 3
        B.beam([i * a, h, j * a], [-i * b, h + 3, j * b], 0.063, metal)
        B.beam([i * a, h, j * a], [i * b, h + 3, -j * b], 0.063, metal)
      }
    }
  B.box(0, 12.5, 0, 1.88, 0.19, 1.88, metal)
  B.beam([0, 12.58, 0], [0, 14.63, 0], 0.36, metal)
  B.box(0, 14.45, 0, 0.55, 0.57, 2.6, metal)
  B.box(0, 14.5, -2.73, 0.084, 1.8, 2.65, 0x9e3b29)
  const tower = mesh(B.build(), mat, 1)
  tower.layers.enable(1)
  Object.assign(tower.userData, { kind: 'turbine', fixedShade: 'local' })
  B = new Batch()
  for (let i = 0; i < 18; i++) {
    const t = (i * Math.PI) / 9
    let at = (r, q) => [Math.sin(t + q) * r, Math.cos(t + q) * r, q]
    B.beam(at(0, 0), at(3.16, 0), 0.045, metal)
    B.beam(at(1.57, 0), at(1.57, Math.PI / 9), 0.052, metal)
    B.quad(
      at(1.66, -0.09),
      at(3.16, -0.097),
      at(3.16, 0.13),
      at(1.66, 0.13),
      0xc5c5b6,
      0,
      1,
      1,
      0.876 + Math.sin(t * 13) * 0.056,
    )
    B.quad(at(3.16, -0.097), at(3.34, -0.1), at(3.34, 0.13), at(3.16, 0.13), 0xb4452d)
  }
  B.tube(0, -0.085, 0.021, 0.1, 0.17, metal, 0, 12)
  const wheel = mesh(B.build(), mat, 1)
  wheel.position.set(x + Math.sin(0.22) * 1.44, y + 14.48, z + Math.cos(0.22) * 1.44)
  wheel.layers.enable(1)
  Object.assign(wheel.userData, { kind: 'rotor', rigidRadius: 3.57 })
  return (p, t) => {
    const active = Math.abs(wrap(p.x - x)) < 1000 && Math.abs(p.z - z) < 1000
    tower.visible = wheel.visible = active
    if (active) wheel.rotation.set(0, 0.22, -t * 0.49, 'YXZ')
  }
}
export function life(cast) {
  const mat = solid(),
    cars = motorPool(coachwork()),
    lights = cityLights(),
    spray = wheelSpray(),
    trails = residue(),
    sideStreets = boulevard(cars, lights, spray),
    rotor = windmill(mat),
    people = residents(cast),
    lineGuests = streetcarParty(people),
    gulls = birds()
  return (p, t) => {
    let a = Math.round((p.x - shift(p.z)) / X),
      b = Math.round(p.z / Z)
    resetFocus(p)
    lights.start()
    spray.begin()
    trails(t)
    clearEngines()
    p.pass = null
    p.street = false
    const chase = p.mode === 'drive' && p.driveCam === 3 && !p.carStep
    const motorway = p.mode === 'drive' ? motoring(p) : null
    const rider = p.cruise?.passenger
    let coach = null, driver = null
    if (rider) showRoute(U.transfers.value, rider)
    if (chase || rider) {
      const surface = motorway?.y ?? floor(p.x, p.z)
      const angle = Math.PI - p.heading
      const focus = U.eye.value
      const d = Math.hypot(p.x - focus.x, p.z - focus.z, p.y - focus.y)
      const id = rider?.vehicle ?? p.model * 16 + p.paint
      const body = cars.place(
        p.x,
        p.z,
        angle,
        surface,
        id,
        0,
        p.wheelTravel || 0,
        p.braking,
        p.dynamics?.steering ?? p.steer * 0.376,
        rider ? coachLean(p) : p.dynamics ? 0 : -p.roll * 0.81,
        false,
        motorway ? contactPatch(motorway) : null,
        rider ? roadModel(8, 2, false, true) : null,
      )
      body.userData.serial = rider ? 60000003 : bayId(p.borrow?.id)
      if (rider) coach = body
      else {
        driver = body
        body.userData.load = p.dynamics
        body.userData.wiperPhase = p.bladePhase
        body.userData.wiperRate = p.bladeRate
        body.userData.dents = p.dents
      }
      body.userData.inCoach = rider && p.driveCam === 2
      body.userData.indicator =
        p.cruise?.urban || p.cruise?.motorway || p.cruise?.canal
          ? p.cruise.direction
          : (p.assist?.direction ?? blink(p.cruise?.guide, t))
      lights.vehicle(focus, body, angle, rider ? 8 : p.model, d, p.braking, null, !rider)
      if (p.cruise || !p.dynamics) {
        const paved = motorway || inTraffic(p) || streetEdge(p.x, p.z) < 3.113
        spray.vehicle(p.x, surface, p.z, angle, p.v, d, paved ? -body.rotation.x : null)
      }
    }
    if (incidents.size) disabledCars(p, t, cars, lights, spray)
    sideStreets(p, t)
    convoy(p, t, cars, lights, spray, U)
    if (p.y - ground(p.x, p.z) < 500) {
      visitors(p, t, people)
      bridgeCompany(p, t, people, U.fast.value)
      const activeRoad =
        (p.mode === 'drive' && (!p.cruise || p.cruise.survey)) || p.mode === 'tractor' || incidents.size ||
        ((p.mode === 'walk' || p.mode === 'bike') && !p.deck && !p.lift && !p.wet)
      const pass = activeRoad ? countyRoads.draw : traffic
      pass(p, t, ({ x, z, angle, brake, seed, d: travel, speed, steer, intent, load, swing }, axis, dir, i, j, d) => {
        if (claimed(districtKey(seed))) return
        if (motorway) d = Math.hypot(d, p.y - floor(x, z))
        if (!activeRoad && d < 1.48) return
        if (!p.pass || d < p.pass.d) p.pass = { x: x - p.x, z: z - p.z, d, angle }
        const id = finishOf(seed)
        const h = floor(x, z) + 0.024
        if (d < 141) nearbyEngine(p, districtKey(seed), x, h, z, angle, speed, (id >> 4) & 7)
        const chassis = cars.place(x, z, angle, h, id, Math.hypot(d, p.y - h), travel, brake, steer || 0)
        chassis.userData.serial = trafficId(districtKey(seed))
        chassis.userData.passingLoad = load
        const direction = intent || (Math.abs(swing || 0) > 0.183 ? Math.sign(swing) : 0)
        if (direction && (t + seed * 0.021) % (0.704 + (seed % 7) * 0.016) < 0.364)
          chassis.userData.indicator = direction
        const eye = U.eye.value
        const dist = chase || p.mode === 'bike' || p.footView ? Math.hypot(x - eye.x, z - eye.z) : d
        lights.vehicle(eye, chassis, angle, (id >> 4) & 7, dist, brake)
        spray.vehicle(x, h, z, angle, speed, dist)
      })
      if (urban(a, b) && Math.hypot(p.x - a * X - shift(p.z), p.z - b * Z) < 553) {
        p.street = true
        customers(p, t, people)
        marketGuests(p, t, people, U.fast.value)
        for (let axis of [0, 1])
          for (let side of [-1, 1])
            for (let k = 0; k < 12; k++) {
              let walker = pavement(axis, a, b, side, k, t)
              const pause = walkDelay(walker.seed, t)
              if (pause) {
                walker = pavement(axis, a, b, side, k, t - pause.lag)
                walker.speed *= pause.speed
              }
              const { x, z, angle, speed, id, seed } = walker
              if (hash(seed, 544) < 0.184) continue
              if (Math.hypot(p.x - x, p.z - z) > 105) continue
              const h = pavementHeight(x, z)
              if (h > 3 && p.y - h < 85)
                people.place(p, x, z, t + hash(seed, 414) * 21, id, angle, speed, {
                  seed,
                  walk: true,
                  base: h,
                  grade: Math.abs(x - p.x) + Math.abs(z - p.z) < 27 ? gradient(x, z, angle, pavementHeight) : null,
                  pause: walker.pause,
                })
            }
      }
    }
    U.terminalGuests.value = terminalGuests(p, t, people, U.terminalFeet.value, walkDelay)
    tramPassengers(p, t, people)
    if (p.y > 121 && p.y < 276) gardenGuests(p, t, people)
    if (p.y > 968 && p.y < 1144) terraceGuests(p, t, people, terraces)
    if (p.mode === 'rail') passengers(p, t, people, p.x + wrap(p.rail.head - p.x), coachHeight)
    environment(
      p,
      inTraffic(p) ? 0 : p.street ? Math.hypot(p.x - a * X - shift(p.z), p.z - b * Z) : Infinity,
    )
    lights.end(p, a, b)
    spray.end()
    parkedCars(p, cars, U.fast.value, (d, x, car) => {
      if (U.autoCount.value < 12) {
        contactScale(
          U.roadScale.value[U.autoCount.value],
          (d.colour >> 4) & 7,
          car.position.y - U.eye.value.y,
          -car.rotation.x,
        )
        carInGlass(U, (d.colour >> 4) & 7, d.colour, false, true)
        U.autoPose.value[U.autoCount.value++].set(x - U.eye.value.x, d.z - U.eye.value.z, d.s, -d.c)
      }
    })
    cars.end()
    rotor(p, t)
    lineGuests(p, t, coach)
    stationGuests(p, t, people, U.fast.value)
    serveVisitors(p, t, people)
    pianoPlayer(p, t, people)
    townGuests(p, t, people, U)
    fairCompany(p, t, people, U)
    portCompany(p, t, people, U)
    afternoon(p, t, people, U)
    gulls(p, t, U.fast.value)
    packBags()
    people.end()
    return driver
  }
}
