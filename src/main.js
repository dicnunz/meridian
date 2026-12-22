import {preparePlant} from './works/town.js'
import {pumpInterior} from './works/yardstick.js'
import { requestedCard } from './weekend/pass.js'
import { matchingView, stationView } from '../lookouts/locations.js'
import { underCover as dryBoat } from './cays/commute.js'
import { quayCars } from './cays/avenues.js'
import { inArcade } from './cays/voices.js'
import { islands as lightShips } from './cays/display.js'
import { meterPanel } from './frameMeter.js'
import { frameQueue } from './frameQueue.js'
import { countyFair } from './peach/exhibit.js'
import { walkingDog } from './hounds/stroll.js'
import { workingDogs } from './hounds/pack.js'
import { localTraffic } from './counties/flow.js'
import { paintLanding } from './parkway/landfalls.js'
import { raceDay } from './parkway/club/glow.js'
import { rideCamera } from './parkway/windowSeat.js'
import { fleetStock } from './parkway/depot.js'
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
import { cascadeCache, firstView, primeViews, primeStop } from './render.js'
import { workshopStats } from './workshopClient.js'
import { openStream } from './streaming.js'
import { seaWalls } from './catwalks.js'
import { resetFocus } from './neighbours.js'
import { orderDestination } from './errand.js'
import { updateChannel, tv } from './television.js'
import { cueTour, scoreClock, score, firstTour, onScreen } from './score.js'
import { projector } from './projector.js'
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
import { followPose } from './follow.js'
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
import { matinee } from './matinee.js'
import * as classic from './tour.js'
import * as hours from './hours.js'
import { structure } from './structure.js'
import { life } from './life.js'
import { undergrowth } from './undergrowth.js'
import { architecture, sheltered } from './objects.js'
import { harvest, vegetation, meadow, clouds } from './nature.js'
import { U, renderer, scene, camera, lens, draw, landscape, textures, terrain, sky } from './render.js'
import { ground, homeZ, smooth, clamp, mod } from './land.js'
import {
  blocked,
  mode,
  cruise,
  move,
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
import { photoStudio } from './studio.js'
import {
  savePrint,
  landAtActivity,
  introduceActivity,
  resetInputs,
  pollPad,
  hud,
  roadBook,
  input,
  enableSound,
  paused,
  settings,
  places,
  visit,
} from './ui.js'
import { underwater } from './underwater.js'
import { exterior } from './exterior.js'
import { falls } from './ravine.js'
import { cascade } from './cascade.js'
import { outcrop } from './gorge.js'
import { ambience } from './sound.js'
import { signs, trainDisplay } from './lettering.js'
import { gameTick } from './bell/yard/play.js'
import { modelCamera } from './bell/yard/perspective.js'
import { elevator } from './lookout.js'
import { stormLevel } from './swell.js'
import { harbour } from './harbour.js'
import { takeLift } from './decks.js'
import { framePresented } from './firstLight.js'
import { omitEmpty } from './emptyBatches.js'
import { adaptation, movementClock, presentationScale, restPreview } from './quality.js'
import { airCamera } from './winch.js'
import { aerostat } from './aerostat.js'
import { aircraft } from './lark.js'
import { cockpit } from './cockpit.js'
import { precipitation } from './weather.js'
import { cloudDeck } from './vapour.js'
import { followTram } from './zenith.js'
import { aerialTram } from './tram.js'
import { solarAxis } from './axis.js'
const $ = (id) => document.getElementById(id)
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
  const height = landscape()
  const openWorks=preparePlant()
  async function groundPlan() {
    await height
    await showStage('Building the landscape')
    terrain()
    await showStage()
    outcrop()
    cascade()
    sky()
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
    town = architecture(),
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
    explorer = traveller(cast.get('traveller')),
    rider = riding(),
    matches = courtside()
  await showStage()
  const steam = vapor(),
    fibres = suspendedDust(),
    cattle = stock(),
    deer = woodlandDeer(),
    dogs = workingDogs(),
    game = batting(),
    cabin = elevator(),
    ships = harbour(),
    car = cockpit(),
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
    fair = countyFair(),
    islands = lightShips(),
    wheat = harvest()
  omitEmpty(scene, (U.skipEmpty = { value: true }), U)
  await showStage('Preparing the first view')
  input()
  landAt(start.x, start.z, start.yaw, start.pitch)
  let last = 0,
    clock = 0,
    frames = 0,
    scale = 1,
    rapid = false
  const meter = meterPanel($('stats'), $('fps'))
  const params = new URLSearchParams(location.search)
  const { compose, duration, scenes, span } = firstTour ? classic : hours
  if (firstTour) {
    $('featureTitle').textContent = 'An Acre of Sky'
    $('captionTip').hidden = true
  }
  const test = params.has('still')
  if (params.has('stats')) $('stats').checked = true
  const motion = !test && settings.scale === 'auto' && softwareGraphics()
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
  const localRotation = new THREE.Euler(),
    head = new THREE.Quaternion()
  let lastYaw = p.yaw,
    lastPitch = p.pitch,
    lastZoom = p.zoom
  let lastPanel = '',
    stillId = '',
    nextStill = 0,
    holding = false
  // The numbered map links also work in a live, playable session.
  const requested = params.get('site')
  const stop = matchingView(params)
  const card = !stop && requestedCard(params)
  const destination = stop
    ? { name: stop.name, kind: stop.type }
    : card
      ? { name: card.title, kind: card.area }
      : /^\d{1,3}$/.test(requested || '')
        ? places[Number(requested)]
        : null
  const initial = { ...settings }
  let entrance
  arrival.direct(destination)
  // A selection stays live during GPU compilation and even as the first
  // draw is in flight. Only show a frame for the last requested view.
  function arriving() {
    return destination ? 'link' : test && !params.has('start') ? 'proof' : arrival.route.id
  }
  function stand(s) {
    clock = p.now = s.time
    stationView(s, { places, visit, landAt, p, settings })
    $('weather').selectedIndex = settings.weather
    $('tod').value = settings.hour
  }
  function prepareEntry() {
    const next = arriving()
    if (entrance === next) return
    if (touring) finishTour()
    Object.assign(settings, initial)
    entrance = next
    last = clock = p.now = 0
    stillId = lastPanel = ''
    scale = 1
    rapid = false
    resetInputs()
    if (stop) stand(stop)
    else if (card) landAtActivity(card)
    else if (destination) visit(destination)
    else if (next === 'tour') tour()
    else if (next !== 'proof') {
      const route = arrival.route
      visit(route.start || places[route.site])
      settings.hour = route.hour
    }
    lastYaw = p.yaw
    lastPitch = p.pitch
    lastZoom = p.zoom
  }
  function reveal() {
    const sound = arrival.end()
    arrival = null
    if (sound) {
      try {
        enableSound(sound)
      } catch (e) {
        sound.close().catch(() => {})
        console.warn('Audio unavailable', e)
      }
    }
    if (touring) reel.wake()
    else if (card) introduceActivity(card)
    window.ready = true
  }
  function travelling(res) {
    return (
      res < 0.6 ||
      (rapid && settings.scale === 'auto' && res <= 0.7 && !p.pod && !p.dive && !p.pastime?.optical)
    )
  }
  function presentSize(w, h) {
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
  }
  function resize(defer = false) {
    camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
    camera.fov = p.match
      ? Math.min(97, Math.max(59, (2 * Math.atan(0.414 / camera.aspect) * 180) / Math.PI))
      : settings.fov / p.zoom
    camera.updateProjectionMatrix()
    let res = settings.scale === 'auto' ? scale : +settings.scale
    if (p.pastime?.optical && settings.scale === 'auto')
      res = Math.min(
        1.55,
        devicePixelRatio || 1,
        Math.sqrt(2360000 / Math.max(1, innerWidth * innerHeight)),
      )
    res = Math.min(res, Math.sqrt(10485760 / (innerWidth * innerHeight)))
    let w = Math.max(1, Math.round(innerWidth * res)),
      h = Math.max(1, Math.round(innerHeight * res))
    U.motionSize.value.set(w, h)
    if (U.motionResolve.value && travelling(res) && !p.pod && !p.dive && !p.pastime?.optical) {
      const scale = presentationScale(innerWidth, innerHeight, res, true)
      w = Math.max(1, Math.round(innerWidth * scale))
      h = Math.max(1, Math.round(innerHeight * scale))
    }
    if (defer) return () => presentSize(w, h)
    presentSize(w, h)
  }
  const studio = photoStudio(
    p,
    (aim) => world(undefined, aim),
    () => {
      resize()
      world()
      last = performance.now()
      stillId = lastPanel = ''
    },
    savePrint,
    resetInputs,
  )
  let touring = false,
    sequence = 0,
    tourHold = false,
    stillFrame = '',
    seekStamp = 0,
    pre
  const scrub = $('scrub'),
    tourPlay = $('tourPlay')
  const reel = matinee({
    scenes,
    span,
    duration,
    first: firstTour,
    pause: pauseTour,
    seek: seekTour,
    held: () => tourHold,
    here: () => sequence,
  })
  const projection = projector({
    scenes,
    duration,
    first: firstTour,
    here: () => sequence,
    held: () => tourHold,
    pause: pauseTour,
    seek: seekTour,
    exitSheet: () => reel.navigate('Escape'),
  })
  scrub.max = String(duration - 0.01)
  function pauseTour(hold) {
    tourHold = hold
    projection.hold(hold)
    reel.wake()
    if (touring && score.tour) cueTour(sequence, hold)
    tourPlay.classList.toggle('hold', hold)
    const label = hold ? 'Play' : 'Pause'
    tourPlay.setAttribute('aria-label', label)
    tourPlay.title = label + ' (Space)'
    stillFrame = ''
  }
  function progress(index) {
    if ($('shot').textContent !== scenes[index]) {
      $('shot').textContent = scenes[index]
      $('tourCount').textContent = String(index + 1).padStart(2, '0') + ' / ' + scenes.length
    }
    reel.subtitle()
    scrub.value = sequence.toFixed(2)
    scrub.style.setProperty('--progress', (100 * sequence) / duration + '%')
    scrub.setAttribute('aria-valuetext', scenes[index] + ' · ' + Math.round(sequence) + ' s')
  }
  function seekTour(next) {
    reel.wake()
    seekStamp = performance.now()
    sequence = clamp(next, 0, duration - 0.01)
    progress(compose(sequence, settings, p, innerWidth / Math.max(1, innerHeight)))
    clock = p.now = p.takeTime ?? sequence + 4
    projection.seek(sequence)
    cueTour(sequence, tourHold || projection.active)
    stillFrame = ''
  }
  $('tourPrev').onclick = () => seekTour(mod(Math.floor(sequence / span) - 1, scenes.length) * span)
  $('tourNext').onclick = () => seekTour(mod(Math.floor(sequence / span) + 1, scenes.length) * span)
  tourPlay.onclick = () => pauseTour(!tourHold)
  scrub.oninput = () => {
    pauseTour(true)
    seekTour(+scrub.value)
  }
  function finishTour() {
    if (!touring) return
    const at = projection.leave()
    if (at != null) {
      // Reconstruct only the visible frame before returning control.
      // The movie never drives physics, scores, purchases or progress.
      sequence = at
      compose(sequence, settings, p, innerWidth / Math.max(1, innerHeight))
      clock = p.now = p.takeTime ?? sequence + 4
      stillId = lastPanel = ''
      last = 0
    }
    touring = false
    reel.leave()
    cueTour()
    if (p.alightAt) {
      if (p.alightAt === 'porch') hours.porch(p)
      else {
        const [x, z, yaw, pitch, y] = p.alightAt
        landAt(x, z, yaw, pitch)
        if (y != null) p.y = y
      }
    }
    p.alightAt = null
    p.takeTime = undefined
    p.focusPlane = p.filmIris = 0
    if (p.mode !== 'drive') p.driveCam = pre.driveCam
    settings.fov = pre.fov
    settings.cycle = pre.cycle
    $('weather').selectedIndex = settings.weather
    $('tod').value = settings.hour
    $('tourbar').hidden = true
    $('hud').hidden = false
    p.roll = 0
    p.lastLook = p.now
    if (p.bike) p.bike.lastLook = p.now
    if (p.mode === 'walk' && !p.deck) p.landing = true
    if (p.mode === 'drive') p.rig = null
  }
  function tour() {
    if (touring) {
      finishTour()
      return
    }
    p.trial?.retire()
    if (paused()) $('menu').close()
    if (document.pointerLockElement) document.exitPointerLock()
    touring = true
    keys.clear()
    touch.x = touch.y = 0
    playerInput.clear()
    pauseTour(false)
    pre = { ...settings, driveCam: p.driveCam }
    // Return a borrowed car and release shop, deck and game controls
    // before the first cut. Travel itself never overwrites a bookmark.
    landAt(p.x, p.z, p.yaw, p.pitch)
    seekTour(0)
    $('hud').hidden = true
    $('tourbar').hidden = false
    reel.enter()
    projection.begin()
  }
  $('take').onclick = finishTour
  $('tour').onclick = tour
  window.addEventListener(
    'keydown',
    (e) => {
      if (studio.active || p.chimes || p.yard || p.pastime) return
      if (!touring && e.code === 'KeyP' && e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!e.repeat) studio.open()
        return
      }
      if (touring) {
        e.stopImmediatePropagation()
        if (projection.option.open || reel.key(e) || e.code === 'Tab') return
        if (e.code === 'Enter' && e.target.closest?.('#tourbar button')) return
        e.preventDefault()
        if (e.repeat) return
        if (e.code === 'KeyB') $('tourAudio').click()
        else if (e.code === 'ArrowRight') $('tourNext').click()
        else if (e.code === 'ArrowLeft') $('tourPrev').click()
        else if (e.code === 'Space') tourPlay.click()
        else if (e.code === 'Home') seekTour(0)
        else if (e.code === 'End') seekTour(duration - span)
        else finishTour()
      } else if (e.code === 'KeyJ' && !e.repeat) {
        e.preventDefault()
        tour()
      }
    },
    true,
  )
  let stroll
  let fromMotion = false,
    preparingStop = false
  function frame(t, manual, freeze) {
    if (arrival) prepareEntry()
    if (studio.active) {
      meter.hide()
      last = t
      if (!test) requestAnimationFrame(frame)
      return
    }
    if (!arrival && !projection.option.open) pollPad(t, touring, finishTour, reel)
    if (touring && projection.active && !arrival) {
      const state = projection.clock()
      if (state.ended) finishTour()
      else {
        // No hidden WebGL workload behind a running video. The live
        // sound mixer follows the picture and cue sheet at video time.
        meter.hide()
        last = t
        sequence = state.time
        onScreen(sequence, tourHold || state.stalled)
        progress(Math.min(scenes.length - 1, Math.floor(sequence / span)))
        if (!test) requestAnimationFrame(frame)
        return
      }
    }
    if (queue && !queue.ready(t)) {
      requestAnimationFrame(frame)
      return
    }
    let dt = last ? Math.max(0.0001, (t - last) / 1000) : 0.016
    last = t
    if (paused() && !test) {
      meter.hide()
      const id = [innerWidth, innerHeight, JSON.stringify(settings), p.model, p.paint, p.flySpeed].join()
      // Opening an atlas or controls pane does not by itself require
      // a new frame behind the modal. Draw a changed setting once.
      if (id === lastPanel || (!lastPanel && frames > 0)) {
        lastPanel = id
        requestAnimationFrame(frame)
        return
      }
      lastPanel = id
    } else lastPanel = ''
    let elapsed = paused() ? 0 : test || touring ? Math.min(dt, 0.33) : playerInterval(dt)
    if (test && freeze !== undefined) {
      clock = freeze
      elapsed = 0
    }
    if (touring) {
      if (tourHold) {
        meter.hide()
        const key = [innerWidth, innerHeight, sequence, t - seekStamp > 0.28 * 1000].join()
        if (stillFrame === key && !test) {
          requestAnimationFrame(frame)
          return
        }
        stillFrame = key
      } else sequence = scoreClock(sequence, elapsed)
      if (sequence >= duration) finishTour()
      else manual = sequence
    }
    if (manual !== undefined) {
      let sceneIndex = compose(manual, settings, p, innerWidth / Math.max(1, innerHeight))
      clock = p.takeTime ?? manual + 4
      elapsed = 0
      if (touring) progress(sceneIndex)
    }
    p.storm = stormLevel(settings.weather)
    if (elapsed) {
      playerInput.advance(t, elapsed, move)
      roadBook?.travel(elapsed)
      clock += elapsed
      if (!advanceSun(p, settings, elapsed))
        settings.hour = mod(settings.hour + (settings.cycle * elapsed) / 3600, 24)
    }
    p.now = clock
    if (p.streetcar && !elapsed) syncRide(p)
    liveLine(p)
    panorama(p)
    if (p.mode === 'rail') trainDisplay(p, settings.hour)
    stroll = walkingDog(p, clock)
    const moving =
      (stroll && (stroll.route.returning || stroll.d.sit < 0.985)) ||
      p.shopUntil > clock ||
      (p.courier && clock - p.courier.at < 0.8) ||
      (p.delivery && clock - p.delivery.at < 0.8) ||
      p.chimes ||
      p.yard ||
      (p.pastime && !p.pastime.petal?.settled) ||
      p.tasting ||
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
      p.derby ||
      p.match ||
      touring ||
      lastYaw !== p.yaw ||
      lastPitch !== p.pitch ||
      lastZoom !== p.zoom
    lastYaw = p.yaw
    lastPitch = p.pitch
    lastZoom = p.zoom
    // A full-screen optical instrument has a very different draw cost.
    // Keep the street's last performance estimate for the walk back.
    const instrument = p.pastime?.optical
    const pixels = innerWidth * innerHeight
    const budget = instrument ? { scale } : adapt(dt, moving, pixels, holding)
    const automatic = !test && !tv.on && !paused() && settings.scale === 'auto'
    const preview = previewStop(
      t,
      pixels,
      budget,
      moving,
      quickStops && automatic && !arrival && !p.pastime && !p.dive && !p.pod && !p.scope && !touring,
    )
    scale = touring && tourHold && t - seekStamp > 280 ? 1 : preview || budget.scale
    rapid = !!budget.travel || !!preview
    // On very slow devices repeatedly queuing several seconds of unchanged
    // scenery blocks input. Hold a settled image briefly and start the
    // motion path as soon as movement, settings or the camera change.
    if (automatic && budget.slow && budget.resting) {
      // A florist's turntable is a moving instrument only while a
      // bloom unfolds or the lens travels. Let it resolve a sharp
      // portrait and redraw for any change made under reduced motion.
      const petal = p.pastime?.petal
      const id = [
        innerWidth,
        innerHeight,
        p.mode,
        preview,
        petal?.revision,
        petal?.spin,
        petal?.tilt,
        petal?.zoom,
        petal?.single,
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
        $('stats').checked,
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
        meter.hide()
        if (petal) p.pastime.display()
        ambience(clock, settings.weather, U.day.value, U.eye.value)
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
    if (!instrument)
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
      meter.hide()
      ambience(clock, settings.weather, U.day.value, U.eye.value)
      requestAnimationFrame(frame)
      return
    }
    fromMotion = U.fast.value && !p.dive && !p.pod && !instrument
    if (!touring && manual !== undefined) p.takeTime = undefined
    if (stillId) nextStill = performance.now() + budget.interval
    // Watching from the tram or one of the walkable cameras should
    // never stamp the player's city passport or offer a delivery.
    if (!touring) {
      hud(Math.min(0.35, dt))
    }
    if (!arrival && !stillId && !paused() && !(touring && tourHold)) {
      const size = U.motionSize.value
      meter.draw(t, size.x, size.y)
    } else meter.hide()
    ambience(clock, settings.weather, U.day.value, U.eye.value)
    if (!frames++) {
      if (!test) {
        framePresented(renderer).then(() => {
          last = 0
          if (stillId) nextStill = performance.now() + budget.interval
          if (entrance === arriving()) reveal()
          else frames = 0
          requestAnimationFrame(frame)
        })
        return
      }
      reveal()
    }
    if (!test) {
      queue?.sent(t, dt, moving && !paused())
      requestAnimationFrame(frame)
    }
  }
  function world(manual, aim, collect = false, fit = null) {
    if (aim) openStream(p, true)
    let elev = Math.cos(((settings.hour - 12.5) * Math.PI) / 12)
    U.day.value = smooth(-0.24, 0.29, elev)
    U.gold.value = 1 - smooth(0, 0.99, elev)
    U.storm.value = p.storm = stormLevel(settings.weather)
    U.sun.value
      .set(Math.sin(((settings.hour - 12.5) * Math.PI) / 12), Math.max(0.14, elev * 0.76), -0.48)
      .normalize()
    showSwing(U.porchMotion.value, p)
    U.clock.value = clock
    U.civicHour.value = settings.hour
    U.captive.value.w = 0
    paintLanding(motorway, p, U.landfall.value)
    U.eye.value.set(p.x, p.y + p.bob, p.z)
    if (!aim && p.pastime?.optical) return p.pastime.optical(renderer, U)
    if (p.pod || p.dive) {
      // Neither exterior renderer runs the local pedestrian pass. Drop
      // its conversation target so E is available for vertical thrust.
      resetFocus(p)
      p.thunder = null
      U.stormPulse.value.w = 0
    }
    U.aboard.value = p.mode === 'rail' || p.tram ? 1 : 0
    updateChannel(p)
    const chase = p.mode === 'drive' && p.driveCam === 3
    U.car.value.set(
      Math.sin(p.heading),
      -Math.cos(p.heading),
      (p.mode === 'drive' && !chase && !p.cruise?.passenger) || p.mode === 'tractor' ? 1 : 0,
    )
    U.skiff.value.set(0, 0, 0, p.mode === 'boat' ? 1 : 0)
    U.boat.value.set(Math.sin(p.heading), -Math.cos(p.heading), p.mode === 'boat' ? p.v : 0)
    const slope = p.mode === 'tractor' ? tractor.slope : p.mode === 'drive' ? groundPitch() : 0
    if (p.mode === 'drive' || p.mode === 'tractor') {
      camera.rotation.set(slope, -p.heading, p.roll * 0.81, 'YXZ')
      camera.quaternion.multiply(
        head.setFromEuler(localRotation.set(p.pitch, p.heading - p.yaw, p.roll * 0.19, 'YXZ')),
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
      car(p, settings.hour, clock, slope, settings.weather)
      U.fast.value = fast
      town(p)
      cabin(p)
      plants(p, fast)
      cattle(p, clock, fast)
      deer(p, clock, fast)
      if (chase) {
        const rig = followPose(p, camera.fov, camera.aspect, blocked)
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
      if (p.yard) {
        gameTick(p)
        modelCamera(p, U.eye.value, camera, innerWidth, innerHeight)
      }
      if (p.pastime) p.pastime.camera?.(U.eye.value, camera)
      explorer(p, clock, manual !== undefined || !!p.pastime)
      station(p, clock, fast, settings)
      streets(p, clock, fast, settings)
      details.baskets(p, clock, manual !== undefined)
      U.torch.value.set(0, 0, 0, 0)
      rider(p, clock)
      if (
        settings.lamp &&
        !p.yard &&
        !p.pastime &&
        manual === undefined &&
        p.mode === 'walk' &&
        !p.scope &&
        !p.derby &&
        !p.match
      ) {
        const sin = Math.sin(p.yaw),
          cos = Math.cos(p.yaw)
        const pitch = clamp(p.pitch - 0.073, -1.55, 1.55)
        U.torch.value.set(
          p.x - U.eye.value.x + cos * 0.193 + sin * 0.36,
          p.y + p.bob - U.eye.value.y - 0.288,
          p.z - U.eye.value.z + sin * 0.193 - cos * 0.36,
          1.1 - 0.54 * U.day.value,
        )
        U.torchRay.value.set(Math.cos(pitch) * sin, Math.sin(pitch), -Math.cos(pitch) * cos)
      }
      p.sheltered = pumpInterior(p) || insideLaunch(p) || inArcade(p) || dryBoat(p) || sheltered(p)
      fieldwork(p, clock, fast)
      mill(p, clock, fast, settings.weather)
      fair(p, clock)
      islands(p, clock)
      letterBox(p, clock)
      dry(p, clock, fast, U.storm.value)
      insects(p, clock, fast)
      aerial(p, clock, fast)
      game(p, clock)
      weather(p, settings.weather, fast)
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
      lens.uniforms.macroPlane.value = p.pastime?.macroPlane || (manual !== undefined ? p.focusPlane : 0)
      lens.uniforms.macroIris.value = p.pastime?.iris ?? (manual !== undefined ? p.filmIris : 0.019)
      U.volume.value = settings.weather !== 1 && settings.weather !== 4 ? 1 : 0
      cloud.visible = settings.weather === 4
      skyLayer(settings.weather, fast, U.volume.value)
      grass(p, fast)
      turf(p, fast)
      banks(U.eye.value,fast)
      blades(p, fast)
      groundCover(p, fast)
      wheat(p, fast)
      raceDay(motorway, p)
      actors(p, clock)
      dogs(p, clock, fast, stroll)
      matches(p, clock, fast)
      steam(p)
      fibres(fast, underGlass(U.eye.value, 0.75) ? hallAir : null)
      ships(p, clock)
      if (p.mode === 'boat')
        U.skiff.value.set(
          p.x - U.eye.value.x,
          p.z - U.eye.value.z,
          Math.min(1, (p.boat?.path?.length || 0) / 6),
          1,
        )
      rail(p, clock)
      terraces(p, clock)
      tram(p, settings.hour, fast)
      spine(p, clock, fast)
      hall(p, clock, fast)
      terminal(p, clock, fast)
      if (aim) aim()
      if (collect) return firstView(fast)
      if (fit) {
        const job = primeStop()
        if (job) return job
        fit()
      }
      draw(
        fast,
        renderScale < 0.9,
        p.mode === 'drive' && p.driveCam === 0 ? { heading: p.heading, pitch: slope } : null,
      )
    }
  }
  if (test)
    window.check = {
      stand,
      landAtActivity,
      roadBook,
      trading,
      castReady: cast.has('traveller') ? cast.size : 0,
      cascadeStats: cascadeCache.stats,
      workshopStats,
      duration,
      orderDestination,
      tv,
      tour,
      seekTour,
      finishTour,
      blocked,
      compose: (t, opt) => compose(t, opt, p),
      score,
      tractor,
      span,
      landAt,
      p,
      mode,
      cruise,
      motorway,
      fleetStock,
      localTraffic,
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
      takeLift,
      keys,
    }
  prepareEntry()
  const parallel =
    (!test || params.has('prime')) &&
    !params.has('sync') &&
    !p.pod &&
    !p.dive &&
    renderer.extensions.has('KHR_parallel_shader_compile')
  const movingScale = Math.min(0.4, Math.sqrt(110000 / Math.max(1, innerWidth * innerHeight)))
  if (parallel) {
    await showStage('Preparing light and materials', 7)
    prepareEntry()
    const passes = []
    if (motion) {
      scale = movingScale
      resize()
      passes.push(world(undefined, undefined, true))
    }
    scale = 1
    resize()
    passes.push(world(undefined, undefined, true))
    await primeViews(passes)
  }
  // On software WebGL the first actual upload and movement draw can
  // still be costly even if linking has already completed.
  if (motion) {
    await showStage('Preparing movement', 8)
    prepareEntry()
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
