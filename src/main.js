import { service } from './roads/pulse.js'
import { streets as streetPlan } from './roads/state.js'
import { physicalTraffic } from './motors/physical.js'
import { preparePlant } from './works/town.js'
import { pumpInterior } from './works/yardstick.js'
import { matchingView, stationView } from '../lookouts/locations.js'
import { underCover as dryBoat } from './cays/commute.js'
import { quayCars } from './cays/avenues.js'
import { inArcade } from './cays/voices.js'
import { islands as lightShips } from './cays/display.js'
import { frameQueue } from './frameQueue.js'
import { workingDogs } from './hounds/pack.js'
import { localTraffic } from './counties/flow.js'
import { paintLanding } from './parkway/landfalls.js'
import { raceDay } from './parkway/club/glow.js'
import { rideCamera } from './parkway/windowSeat.js'
import { fleetStock, roadModel } from './parkway/depot.js'
import { interiorCount } from './motors/cabin/assembly.js'
import { between } from './parkway/itinerary.js'
import { motoring } from './parkway/surface.js'
import { pose } from './parkway/tape.js'
import { skipAhead } from './parkway/pilot.js'
import { parkways } from './parkway/viaducts.js'
import { streetcarCamera, syncRide } from './borough/lakeside/passage.js'
import { trading } from './borough/stores/visit.js'
import { advanceSun } from './borough/dawn/hours.js'
import { panorama } from './borough/dawn/panorama.js'
import { prepareCity } from './borough/contract.js'
import { placeCity } from './borough/display.js'
import { fittingRoom } from './cast.js'
import { construct } from './bell/client.js'
import { exchangeHall } from './bell/station.js'
import { hallAir, underGlass } from './bell/survey.js'
import { suspendedDust } from './motes.js'
import { cascadeCache, firstView, primeViews, primeStop, prepareHorizon, anticipate } from './render.js'
import { workshopStats } from './workshopClient.js'
import { openStream } from './streaming.js'
import { seaWalls } from './catwalks.js'
import { resetFocus } from './neighbours.js'
import { orderDestination } from './errand.js'
import { updateChannel, tv } from './television.js'
import { railTerraces } from './timetable.js'
import { liveLine } from './boardwalk.js'
import { inLab, radio } from './receiver.js'
import { receiving } from './observing.js'
import { insectLife } from './pollinators.js'
import { laundry } from './drying.js'
import { pumping } from './wind.js'
import { courtside } from './players.js'
import { riding } from './riding.js'
import { traveller } from './traveller.js'
import { advanceStep, noteRig, stepView } from './motors/step.js'
import { chaseLens, followPose } from './follow.js'
import { analog } from './controller.js'
import { vapor } from './steam.js'
import { animatePost } from './post.js'
import { showSwing } from './veranda.js'
import { ruralPost } from './postbox.js'
import { sward } from './sward.js'
import { wetland } from './valley/brink.js'
import { verge } from './verge.js'
import { batting } from './batting.js'
import { woodlandDeer } from './roe.js'
import { stock } from './herd.js'
import { shoeMarks } from './footfall.js'
import { farming } from './tractor.js'
import { tractor } from './tiller.js'
import { decorations } from './props.js'
import { southTerminal } from './terminal.js'
import { insideLaunch } from './south.js'
import { observatory } from './gallery.js'
import * as THREE from 'three'
import { structure } from './structure.js'
import { life } from './life.js'
import { undergrowth } from './undergrowth.js'
import { architecture, sheltered, solid } from './objects.js'
import { harvest, vegetation, meadow, clouds } from './nature.js'
import { U, renderer, scene, camera, lens, draw, landscape, textures, terrain, sky } from './render.js'
import { handheld } from './valley/handheld.js'
import { handLamp } from './valley/people/reach.js'
import { projectLights } from './valley/projection.js'
import { ground, homeZ, smooth, mod } from './land.js'
import {
  blocked,
  mode,
  cruise,
  move,
  look,
  p,
  groundPitch,
  motorwayTrip,
  landAt,
  start,
  keys,
  playerInput,
  touch,
  settle,
} from './motion.js'
import { settings, paused, input, play, resetInputs, pollPad, nearby } from './valley/play.js'
import { places, preparePlaces, visit } from './valley/links.js'
import { underwater } from './underwater.js'
import { exterior } from './exterior.js'
import { falls } from './ravine.js'
import { cascade } from './cascade.js'
import { outcrop } from './gorge.js'
import { ambience } from './sound.js'
import { signs, trainDisplay } from './lettering.js'
import { elevator } from './lookout.js'
import { front } from './valley/front.js'
import { harbour } from './harbour.js'
import { takeLift } from './decks.js'
import { framePresented, bindScene } from './firstLight.js'
import { omitEmpty } from './emptyBatches.js'
import { adaptation, movementClock, presentationScale, restPreview } from './quality.js'
import { airCamera } from './winch.js'
import { aerostat } from './aerostat.js'
import { aircraft } from './lark.js'
import { controls, stepAmount } from './controls.js'
import { driverView } from './motors/occupant.js'
import { cockpit } from './cockpit.js'
import { precipitation } from './weather.js'
import { cloudDeck } from './vapour.js'
import { followTram } from './zenith.js'
import { aerialTram } from './tram.js'
import { solarAxis } from './axis.js'
async function init() {
  let arrival = window.meridianArrival
  let lastYield = performance.now()
  const showStage = async (label, stage) => {
    if (!label && performance.now() - lastYield < 38) return
    if (label) arrival.stage(label, stage)
    // Give the browser a paint and input opportunity while we assemble
    // geometry. A second callback is necessary when already in a rAF.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    lastYield = performance.now()
  }
  const params = new URLSearchParams(location.search)
  const test = params.has('still')
  const motion = !test && settings.scale === 'auto' && softwareGraphics()
  const parallelLink =
    (!test || params.has('prime')) &&
    !params.has('sync') &&
    renderer.extensions.has('KHR_parallel_shader_compile')
  const defaultEntry = !params.has('site') && (!params.has('look') || params.get('look') === 'intake')
  let walls
  const height = landscape()
  const openWorks = preparePlant()
  async function groundPlan() {
    await height
    await showStage('Building the landscape')
    terrain()
    await showStage()
    // Assemble the junction clocks before the first moving frame.
    service(streetPlan())
    await showStage()
    sky()
    if (parallelLink && defaultEntry) {
      walls = solid()
      prepareHorizon(walls)
    }
    outcrop()
    cascade()
    seaWalls()
  }
  const [workshop, cast, baseCity] = await Promise.all([
    construct(),
    fittingRoom(),
    height.then(prepareCity),
    textures().then(signs),
    groundPlan(),
  ])
  await openWorks()
  await showStage('Preparing streets and transport')
  const motorway = parkways(),
    cloud = clouds(),
    plants = vegetation(),
    grass = meadow(),
    turf = sward(),
    banks = wetland(),
    blades = verge(),
    groundCover = undergrowth(),
    town = architecture(walls),
    station = exchangeHall(workshop),
    streets = await placeCity(baseCity, showStage),
    letterBox = ruralPost(),
    details = decorations(),
    fieldwork = farming(),
    mill = pumping(),
    aerial = receiving(),
    dry = laundry(),
    insects = insectLife(),
    actors = life(cast),
    explorer = traveller(cast.get('traveller'), cast.get('fieldkit')),
    rider = riding(),
    matches = courtside()
  await showStage()
  let upcoming = parallelLink && !params.has('coldentry') ? anticipate() : null
  const steam = vapor(),
    fibres = suspendedDust(),
    cattle = stock(),
    deer = woodlandDeer(),
    dogs = workingDogs(),
    game = batting(),
    cabin = elevator(),
    ships = harbour(upcoming?.offer),
    car = cockpit(upcoming?.offer),
    balloon = aerostat(),
    planes = aircraft(),
    weather = precipitation(),
    skyLayer = cloudDeck(),
    tram = aerialTram(),
    spine = solarAxis(),
    hall = observatory(),
    terminal = southTerminal(),
    rail = structure(),
    terraces = railTerraces(),
    islands = lightShips(),
    wheat = harvest()
  omitEmpty(scene, (U.skipEmpty = { value: true }), U)
  await showStage('Preparing the first view')
  preparePlaces()
  input()
  landAt(start.x, start.z, start.yaw, start.pitch)
  let last = 0,
    clock = 0,
    frames = 0,
    scale = 1,
    rapid = false
  const queue =
    test || params.get('queue') === 'full'
      ? null
      : frameQueue(renderer.getContext(), motion, params.get('queue') === 'one')
  const adapt = adaptation(motion),
    previewStop = restPreview(),
    quickStops = !test && !params.has('instantstop') && !params.has('coldstop'),
    playerInterval = movementClock()
  document.addEventListener('visibilitychange', () => {
    last = 0
    if (!document.hidden) {
      stillId = lastPanel = ''
    }
  })
  const sight = {},
    quietDrive = matchMedia('(prefers-reduced-motion: reduce)'),
    localRotation = new THREE.Euler(),
    head = new THREE.Quaternion()
  let lastYaw = p.yaw,
    lastPitch = p.pitch,
    lastZoom = p.zoom
  let lastPanel = '',
    stillId = '',
    nextStill = 0,
    holding = false
  // Existing shared location links still land at their old survey pins.
  // A normal visit opens directly on the photographed floor of the works.
  function stand(s) {
    clock = p.now = s.time
    stationView(s, { places, visit, landAt, p, settings })
  }
  function prepareEntry() {
    const site = params.get('site')
    const destination = /^\d{1,3}$/.test(site || '') && places[Number(site)]
    const stop = matchingView(params)
    resetInputs()
    if (stop) stand(stop)
    else if (destination) visit(destination)
    else if (!test || params.has('start')) {
      stand(matchingView(new URLSearchParams('look=intake')))
    }
    lastYaw = p.yaw
    lastPitch = p.pitch
    lastZoom = p.zoom
  }
  function reveal() {
    const curtain = arrival
    arrival = null
    curtain.end((e) => {
      play(e)
      last = 0
    })
    window.ready = true
  }
  function travelling(res) {
    return res < 0.6 || (rapid && settings.scale === 'auto' && res <= 0.7 && !p.pod && !p.dive)
  }
  function presentSize(w, h) {
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
  }
  function resize(defer = false) {
    camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
    camera.fov = (settings.fov + chaseLens(p)) / p.zoom
    camera.updateProjectionMatrix()
    let res = settings.scale === 'auto' ? scale : +settings.scale
    res = Math.min(res, Math.sqrt(10485760 / (innerWidth * innerHeight)))
    let w = Math.max(1, Math.round(innerWidth * res)),
      h = Math.max(1, Math.round(innerHeight * res))
    U.motionSize.value.set(w, h)
    if (U.motionResolve.value && travelling(res) && !p.pod && !p.dive) {
      const scale = presentationScale(innerWidth, innerHeight, res, true)
      w = Math.max(1, Math.round(innerWidth * scale))
      h = Math.max(1, Math.round(innerHeight * scale))
    }
    if (defer) return () => presentSize(w, h)
    presentSize(w, h)
  }
  let fromMotion = false,
    preparingStop = false
  function climate(t) {
    front(p, p.x, p.z, t, settings.hour, settings.weather, !test || !!settings.front)
    p.rainLevel *= 1 - smooth(1550, 2500, p.y)
    p.snow = ground(p.x,p.z) > 415
  }
  function frame(t, manual, freeze) {
    if (!arrival) pollPad(t)
    if (queue && !queue.ready(t)) {
      requestAnimationFrame(frame)
      return
    }
    let dt = last ? Math.max(0.0001, (t - last) / 1000) : 0.016
    last = t
    if (paused() && !test) {
      const id = [innerWidth, innerHeight].join()
      if (frames && (!lastPanel || lastPanel === id)) {
        lastPanel = id
        requestAnimationFrame(frame)
        return
      }
      lastPanel = id
    } else lastPanel = ''
    let elapsed = paused() ? 0 : test ? Math.min(dt, 0.33) : playerInterval(dt)
    if (test && freeze !== undefined) {
      clock = freeze
      elapsed = 0
    }
    climate(clock + elapsed)
    if (elapsed) {
      playerInput.advance(t, elapsed, move)
      clock += elapsed
      if (!advanceSun(p, settings, elapsed))
        settings.hour = mod(settings.hour + (settings.cycle * elapsed) / 3600, 24)
    }
    p.now = clock
    const carStep = advanceStep(p, clock)
    if (p.streetcar && !elapsed) syncRide(p)
    liveLine(p)
    panorama(p)
    if (p.mode === 'rail') trainDisplay(p, settings.hour)
    const moving =
      !!carStep || !!p.slip || p.boat?.outlook?.end > clock ||
      p.shopUntil > clock ||
      p.valveUntil > clock ||
      (p.courier && clock - p.courier.at < 0.8) ||
      (p.delivery && clock - p.delivery.at < 0.8) ||
      animatePost(p) ||
      (p.porchMotion && Math.abs(p.porchMotion.angle) + Math.abs(p.porchMotion.angular) > 0.008) ||
      p.talkingUntil > clock ||
      p.aerostat?.line > 0.001 ||
      p.aerostat?.auto ||
      p.plane ||
      p.tram ||
      p.streetcar ||
      p.dive ||
      p.pod ||
      p.scope?.rail ||
      p.scope?.tracking ||
      p.sunSweep ||
      p.suiteLife?.moving ||
      (p.deck?.railside && !p.lift && p.z - p.deck.z > 30) ||
      (inLab(p) && clock - radio.time < 4.85) ||
      keys.size ||
      analog.active ||
      touch.x ||
      touch.y ||
      Math.abs(p.v) > 0.3 ||
      Math.abs(p.vy) > 0.1 ||
      p.cruise ||
      p.lift ||
      p.climb ||
      (p.cafeSeat && p.cafeSeat.t < 1) ||
      lastYaw !== p.yaw ||
      lastPitch !== p.pitch ||
      lastZoom !== p.zoom
    lastYaw = p.yaw
    lastPitch = p.pitch
    lastZoom = p.zoom
    const pixels = innerWidth * innerHeight
    const budget = adapt(dt, moving, pixels, holding)
    const automatic = !test && !tv.on && !paused() && settings.scale === 'auto'
    const preview = previewStop(
      t,
      pixels,
      budget,
      moving,
      quickStops && automatic && !arrival && !p.dive && !p.pod && !p.scope,
    )
    scale = preview || budget.scale
    rapid = !!budget.travel || !!preview
    // On very slow devices repeatedly queuing several seconds of unchanged
    // scenery blocks input. Hold a settled image briefly and start the
    // motion path as soon as movement, settings or the camera change.
    if (automatic && budget.slow && budget.resting) {
      const id = [
        innerWidth,
        innerHeight,
        p.mode,
        preview,
        p.x.toFixed(2),
        p.y.toFixed(2),
        p.z.toFixed(2),
        p.yaw,
        p.pitch,
        p.zoom,
        p.driveCam,
        p.bike?.view,
        p.footView,
        radio.index,
        radio.active,
        p.lightEvent,
        settings.lamp,
        p.model,
        p.paint,
        settings.weather,
        settings.fov,
        Math.floor(settings.hour * 60),
      ].join()
      // A slow submit can outlast the whole pause. Start its quiet
      // period when the GPU queue first lets the next frame through.
      // A fresh pose always has priority, as does a completed preflight.
      if (stillId === id && !holding) nextStill = Math.max(nextStill, t + budget.interval)
      if (
        (preparingStop || (stillId === id && (preview || t < nextStill))) &&
        !renderer.getContext().isContextLost()
      ) {
        holding = true
        ambience(clock, p.weatherCode, U.day.value, U.eye.value)
        requestAnimationFrame(frame)
        return
      }
      stillId = id
    } else stillId = ''
    holding = false
    // Keep the last submitted view on screen until new programs for
    // a full-detail stop are available. Resizing here would clear it.
    const fit = resize(
      !preview && !!stillId && fromMotion && parallel && !params.has('coldstop') && !moving,
    )
    openStream(
      p,
      manual !== undefined || freeze !== undefined || paused(),
      travelling(settings.scale === 'auto' ? scale : +settings.scale),
    )
    const warming = world(manual, undefined, false, fit)
    if (fit && warming) {
      preparingStop = true
      fromMotion = false
      nextStill = 0
      holding = true
      warming
        .catch((err) => console.warn('Deferred preparation unavailable', err))
        .finally(() => {
          preparingStop = false
        })
      ambience(clock, p.weatherCode, U.day.value, U.eye.value)
      requestAnimationFrame(frame)
      return
    }
    fromMotion = U.fast.value && !p.dive && !p.pod
    if (stillId) nextStill = performance.now() + budget.interval
    if (!arrival && !paused()) nearby()
    ambience(clock, p.weatherCode, U.day.value, U.eye.value)
    if (!frames++) {
      if (!test) {
        framePresented(renderer).then(() => {
          last = 0
          if (stillId) nextStill = performance.now() + budget.interval
          reveal()
          requestAnimationFrame(frame)
        })
        return
      }
      reveal()
    }
    if (upcoming && !arrival && !p.dive && !p.pod) {
      try {
        upcoming.submit(U.fast.value, U.volume.value > 0 || U.motionResolve.value)
      } catch (err) {
        upcoming = null
        console.warn('Early material linking unavailable', err)
      }
    }
    if (!test) {
      queue?.sent(t, dt, moving && !paused())
      requestAnimationFrame(frame)
    }
  }
  function world(manual, aim, collect = null, fit = null) {
    const carStep = p.carStep
    if (aim) openStream(p, true)
    let elev = Math.cos(((settings.hour - 12.5) * Math.PI) / 12)
    U.day.value = smooth(-0.24, 0.29, elev)
    U.gold.value = 1 - smooth(0, 0.99, elev)
    // Initial compilation and the first still can run outside frame().
    if (p.weatherCode === undefined || aim || collect) climate(clock)
    U.storm.value = p.storm
    U.rainAir.value.set(p.rainLevel, p.roadWater, p.prism, p.showers)
    U.sun.value
      .set(Math.sin(((settings.hour - 12.5) * Math.PI) / 12), Math.max(0.14, elev * 0.76), -0.48)
      .normalize()
    showSwing(U.porchMotion.value, p)
    U.clock.value = clock
    U.civicHour.value = settings.hour
    U.captive.value.w = 0
    paintLanding(motorway, p, U.landfall.value)
    U.eye.value.set(p.x, p.y + p.bob, p.z)
    if (p.pod || p.dive) {
      // Leave pedestrian contact behind at the waterline or the airlock.
      resetFocus(p)
      p.thunder = null
      U.stormPulse.value.w = 0
    }
    U.aboard.value = p.mode === 'rail' || p.tram ? 1 : 0
    updateChannel(p)
    U.lampPower.value.set(0, 0, 0, 0)
    const chase = p.mode === 'drive' && p.driveCam === 3
    U.lampShape.value.set(0, 0, 0, 0)
    U.lampTail.value.set(0, 0, 0)
    U.skiff.value.set(0, 0, 0, 0)
    U.boat.value.set(Math.sin(p.heading), -Math.cos(p.heading), p.mode === 'boat' ? p.v : 0)
    const slope = p.mode === 'tractor' ? tractor.slope : p.mode === 'drive' ? groundPitch() : 0
    const load = p.mode === 'drive' ? p.dynamics : null
    const suspension = load?.bodyPitch || 0
    driverView(sight, p, quietDrive.matches ? 0 : stepAmount(controls.steps))
    if (p.mode === 'drive' || p.mode === 'tractor') {
      camera.rotation.set(slope + suspension * 0.731, -p.heading, p.roll * 0.81, 'YXZ')
      camera.quaternion.multiply(
        head.setFromEuler(
          localRotation.set(p.pitch + sight.nod, p.heading - p.yaw - sight.lead, p.roll * 0.19 + sight.roll, 'YXZ'),
        ),
      )
    } else camera.rotation.set(p.pitch, -p.yaw, p.roll, 'YXZ')
    const fast = !aim && travelling(settings.scale === 'auto' ? scale : +settings.scale)
    const renderScale = aim ? 1 : settings.scale === 'auto' ? scale : +settings.scale
    if (p.pod) {
      explorer(p, clock, true)
      rider(p, clock)
      if (aim) aim()
      exterior(p, clock, fast, renderScale < 0.9)
    } else if (p.dive) {
      explorer(p, clock, true)
      rider(p, clock)
      if (aim) aim()
      underwater(p, clock, fast, renderScale < 0.9)
    } else {
      if (carStep) {
        if (chase) {
          carStep.rig = followPose(p, camera.fov, camera.aspect, blocked)
          noteRig(p, carStep.rig)
        }
        stepView(carStep, p, U.eye.value, camera)
      }
      const dashboard = car(p, settings.hour, clock, slope + suspension, p.weatherCode, sight)
      U.fast.value = fast
      town(p)
      cabin(p)
      plants(p, fast)
      cattle(p, clock, fast)
      deer(p, clock, fast)
      if (chase && !carStep) {
        const rig = followPose(p, camera.fov, camera.aspect, blocked)
        noteRig(p, rig)
        U.eye.value.set(rig.x, rig.y, rig.z)
        camera.rotation.set(rig.pitch, -rig.yaw, rig.roll, 'YXZ')
      }
      if (p.cruise?.passenger) rideCamera(p, U.eye.value, camera, head, localRotation)
      if (p.streetcar) streetcarCamera(p, U.eye.value, camera, head, localRotation, blocked)
      if (p.tram?.outside) {
        const view = followTram(p, camera.aspect)
        U.eye.value.set(view.x, view.y, view.z)
        camera.rotation.set(view.pitch, -view.yaw, 0, 'YXZ')
      }
      if (p.aerostat?.outside) {
        const view = airCamera(p)
        U.eye.value.set(view.x, view.y, view.z)
        camera.rotation.set(view.pitch, -view.yaw, 0, 'YXZ')
      }
      balloon(p, clock, fast)
      planes(p, clock)
      details(p, fast)
      if (settle()) {
        town(p)
        plants(p, fast)
        U.eye.value.set(p.x, p.y + p.bob, p.z)
      }
      if (manual === undefined && !carStep && p.mode === 'walk' && p.hiker && !p.footView && !p.scope) {
        const { sway = 0, bank = 0, nod = 0 } = p.hiker
        const weight = 1 / Math.max(1, p.zoom || 1)
        U.eye.value.x += weight * sway * Math.cos(p.yaw)
        U.eye.value.z += weight * sway * Math.sin(p.yaw)
        camera.rotation.set(p.pitch + weight * nod, -p.yaw, p.roll + weight * bank, 'YXZ')
      }
      const lamp = settings.lamp && !carStep && !p.slip && manual === undefined && p.mode === 'walk' &&
        !p.scope && !p.derby && !p.match
      const firstPerson = explorer(p, clock, manual !== undefined, lamp)
      station(p, clock, fast, settings)
      streets(p, clock, fast, settings)
      details.baskets(p, clock, manual !== undefined)
      U.torch.value.set(0, 0, 0, 0)
      rider(p, clock)
      if (lamp || firstPerson?.torch) {
        handheld(U, p, clock)
        if (firstPerson?.torch)
          handLamp(U, p, firstPerson.joints, clock, blocked, lamp, camera.aspect)
      }
      projectLights(U, p, slope)
      p.sheltered = pumpInterior(p) || insideLaunch(p) || inArcade(p) || dryBoat(p) || sheltered(p)
      if (firstPerson) U.fieldGear.value.z = p.sheltered ? 1 : 0
      fieldwork(p, clock, fast)
      mill(p, clock, fast, p.weatherCode)
      islands(p, clock)
      letterBox(p, clock)
      dry(p, clock, fast, U.storm.value)
      insects(p, clock, fast)
      aerial(p, clock, fast)
      game(p, clock)
      weather(p, p.weatherCode, fast)
      U.walker.value.set(
        p.x - U.eye.value.x,
        p.z - U.eye.value.z,
        p.hiker?.heading ?? p.yaw,
        manual === undefined && p.mode === 'walk' && p.hiker && !p.sheltered ? 1 - p.hiker.air * 0.92 : 0,
      )
      U.shoeCount.value =
        manual === undefined && p.y < 1300
          ? shoeMarks(U.eye.value, clock, U.shoeData.value, U.shoeBox.value, fast)
          : 0
      const drench = p.splash == null ? 0 : Math.max(0, 1 - (p.now - p.splash) / 0.631)
      const span = Math.max(0, Math.abs(p.x - falls.x) - 10)
      const nearSpray = Math.max(
        0,
        1 - Math.hypot(span, p.z - falls.z + 13.46, Math.max(0, p.y - 4.3)) / 19.4,
      )
      const droplets = p.spill ? 0.51 : Math.min(1, nearSpray * 0.92 + drench)
      lens.uniforms.spray.value.set(clock, droplets, drench)
      lens.uniforms.accommodate.value = p.mode === 'walk' && !p.scope
      lens.uniforms.macroPlane.value = manual !== undefined ? p.focusPlane : 0
      lens.uniforms.macroIris.value = manual !== undefined ? p.filmIris : 0.019
      U.volume.value = settings.weather !== 1 && settings.weather !== 4 ? 1 : 0
      cloud.visible = settings.weather === 4
      skyLayer(settings.weather, fast, U.volume.value)
      grass(p, fast)
      turf(p, fast)
      banks(U.eye.value, fast)
      blades(p, fast)
      groundCover(p, fast)
      wheat(p, fast)
      raceDay(motorway, p)
      lens.track(actors(p, clock) || dashboard, p.model)
      dogs(p, clock, fast)
      matches(p, clock, fast)
      steam(p)
      fibres(fast, underGlass(U.eye.value, 0.75) ? hallAir : null)
      ships(p, clock)
      rail(p, clock)
      terraces(p, clock)
      tram(p, settings.hour, fast)
      spine(p, clock, fast)
      hall(p, clock, fast)
      terminal(p, clock, fast)
      if (aim) aim()
      if (collect) return firstView(fast, collect)
      if (fit) {
        const job = primeStop()
        if (job) return job
        fit()
      }
      draw(
        fast,
        renderScale < 0.9,
        carStep
          ? carStep.outside
            ? null
            : { heading: carStep.car.heading, pitch: carStep.pitch }
          : p.mode === 'drive' && p.driveCam === 0
            ? { heading: p.heading, pitch: slope }
            : null,
      )
    }
  }
  if (test)
    window.check = {
      stand,
      trading,
      castReady: cast.has('traveller') ? cast.size : 0,
      cascadeStats: cascadeCache.stats,
      workshopStats,
      orderDestination,
      tv,
      blocked,
      rigStep: () => followPose(p, (settings.fov + chaseLens(p)) / p.zoom, camera.aspect, blocked),
      tractor,
      landAt,
      p,
      nearby,
      paused,
      mode,
      cruise,
      motorway,
      fleetStock,
      interiorCount,
      roadModel,
      localTraffic,
      physicalTraffic,
      quayCars,
      motoring,
      motorwayTrip,
      pose,
      between,
      skipAhead,
      groundPitch,
      ground,
      frame,
      settings,
      visit,
      places,
      renderer,
      scene,
      camera,
      U,
      lens,
      move,
      look,
      analog,
      takeLift,
      keys,
    }
  prepareEntry()
  const parallel = parallelLink && !p.pod && !p.dive
  const movingScale = Math.min(0.4, Math.sqrt(110000 / Math.max(1, innerWidth * innerHeight)))
  if (parallel) {
    await showStage('Preparing light and materials', 7)
    const passes = []
    const geometry = new Set()
    if (motion) {
      scale = movingScale
      resize()
      passes.push(world(undefined, undefined, geometry))
    }
    scale = 1
    resize()
    passes.push(world(undefined, undefined, geometry))
    await primeViews(passes)
    upcoming?.prepare()
    bindScene(renderer, camera, geometry)
  }
  // On software WebGL the first actual upload and movement draw can
  // still be costly even if linking has already completed.
  if (motion) {
    await showStage('Preparing movement', 8)
    scale = movingScale
    resize()
    world()
    await framePresented(renderer)
    scale = 1
  }
  if (!test || parallel) await showStage('Lighting the first view', 9)
  requestAnimationFrame(frame)
}
function softwareGraphics() {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  if (!info) return false
  return /swiftshader|llvmpipe|softpipe|software rasterizer|software renderer|microsoft basic render/i.test(
    String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)),
  )
}
init().catch((err) => {
  console.error(err)
  window.meridianArrival?.error(err.message)
})
