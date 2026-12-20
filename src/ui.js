import { highlights } from './weekend/desk.js'
import { ticket as liveTicket } from './weekend/stops.js'
import { pin as portAurora, local as inPort } from './cays/book.js'
import { landmark as countyFair } from './peach/bearings.js'
import { villageOf } from './mill/plan.js'
import { townName } from './mill/works.js'
import { signature } from './signature.js'
import { controls, fitControls, releaseView, wheelView } from './controls.js'
import { walkAction } from './hounds/stroll.js'
import { highWalks } from './downtown/atlas.js'
import { over } from './downtown/link.js'
import { steeringPreference } from './parkway/steering.js'
import { driverBook, milepost } from './parkway/book.js'
import { playerOnRoad } from './parkway/drives.js'
import { roadLocation } from './parkway/wayfinder.js'
import { closestLane } from './parkway/surface.js'
import { settleInto } from './parkway/pilot.js'
import { roadPhoto, recallRoad } from './parkway/bookmark.js'
import { changeSeat, riseUp, closeSeat, ticket } from './parkway/windowSeat.js'
import { signShop } from './borough/signshop/shop.js'
import { navigation } from './borough/guides/roadScreen.js'
import { cityPair } from './borough/guides/itinerary.js'
import { cityDrive } from './borough/driving.js'
import { stopTime } from './borough/guides/placeNames.js'
import { walks as outingsList, totalDays } from './borough/guides/town.js'
import { fieldGuide, inGallery } from './borough/guides/days.js'
import { galleryGames } from './borough/gardens/pastimes.js'
import { invitations } from './borough/gardens/invitations.js'
import { guidance, release as emptyBasket } from './borough/gardens/picnic.js'
import { cabHUD, clearHandles, installHandles } from './borough/lakeside/duty.js'
import { stopPins, lineMenu, lineHUD } from './borough/lakeside/waybill.js'
import {
  saveRide,
  restoreRide,
  takeSeat as carSeat,
  coachView,
  jumpLine,
} from './borough/lakeside/passage.js'
import { platforms } from './borough/line.js'
import { lensNote } from './filmstock.js'
import { findings } from './borough/stores/found.js'
import { trading } from './borough/stores/visit.js'
import { startRental } from './borough/wheels.js'
import { inBorough, bell as station, exchange } from './bell/survey.js'
import { onRun, deliveryGuide, post as postRound } from './bell/dispatch.js'
import { switches } from './bell/yard/play.js'
import { duet } from './bell/song/duet.js'
let musical, tabletop, outings, photoClub, shotMessage
import { reading } from './bell/market/reading.js'
import { action as bellAction, localName as bellName } from './bell/actions.js'
import { logbook } from './logbook.js'
import { handbook } from './handbook.js'
import { correspondence } from './postcards.js'
import { mail, atPost, lid, collectMail } from './post.js'
import { rainy } from './tempest.js'
import { offering, orderDestination, handOff, inDistrict, shopLabel } from './errand.js'
import { airReading, horizon, headingStrip, guideOptions } from './flightGuide.js'
import { trailhead, trailLocation } from './alder.js'
import { airPins, ports, atFloat, distanceLeft } from './airroute.js'
import { boardFloat, saveFlight, airView } from './flying.js'
import { marketPin, includesMarket } from './market.js'
import { greet, remember, speaker, inReach, thanks } from './neighbours.js'
import { saveBalloon, startBalloon, balloonPin, atBalloon } from './winch.js'
import {
  tramCamera,
  atTram,
  tramPins,
  boardTram,
  leaveTram,
  tramSeat,
  tramRecall,
  totalTime,
  terminal,
  tramTitle,
} from './zenith.js'
import { byCar } from './carshare.js'
import { society } from './bell/lucent/club.js'
import { exhibition, expose, nearestPrint, hangPrint } from './album.js'
import { activePlot, approach, landmarks, nearbyPlot, shopPin } from './cityPlans.js'
import { tv, remote, setChannel } from './television.js'
import { addressAt, control as wallSwitch, light, toggleLight, storey, rise } from './residence.js'
import { nearLake, beamOn } from './dive.js'
import { swimSite } from './seabed.js'
import { indicate, distanceTo } from './directions.js'
import { itinerary } from './network.js'
import { terraces, terracePin } from './viaduct.js'
import { inLab, radio, narrowBand, tuningPosition, consolePin, local as labPoint } from './receiver.js'
import { fairfield, courts, nearestCourt, startMatch, endMatch, changeAim, strike } from './tennis.js'
import { mountCycle, leaveCycle, bikeView } from './cycle.js'
import { garage } from './garage.js'
import { nearDirectory } from './directory.js'
import { south, nearTerminal, insideLaunch, departure, terminalDoor, enterTerminal } from './south.js'
import { departSouth, returnSouth, skipPassage } from './launch.js'
import { exteriorSite, placeExplorer, savePod } from './orbit.js'
import { gamepad, clearSticks } from './controller.js'
import { falls, reserve } from './ravine.js'
import { standUp, nearCafe, takeSeat, seating } from './roastery.js'
import { begin as atPlate, end as leavePark, swing } from './derby.js'
import { suiteBookmark } from './borough/suites/ride.js'
import { canHike, faceTrail } from './hiking.js'
import { installMatch, matchHUD } from './match.js'
import { aim, derbyKeys, derbyHUD } from './atbat.js'
import { park, fieldDoor, battingSpot } from './ballpark.js'
import { ladder, useLadder } from './loft.js'
import { mount, byTractor } from './tiller.js'
import { telescope, useScope, pointScope, opticsTargets } from './scope.js'
import { chart, atlasRelief } from './chart.js'
import { C, L, X, Z, mod, wrap, ground, woods, shift, piers } from './land.js'
import {
  p,
  mode,
  hire,
  submerge,
  resurface,
  driveTo,
  motorwayTrip,
  cruise,
  keys,
  playerInput,
  blocked,
  touch,
  landAt,
  look,
  start,
} from './motion.js'
import { camera, U } from './render.js'
import { setMusic } from './score.js'
import { audio, bell, snapSwitch, toggle, handleParcel, placeStem, lightOrgan } from './sound.js'
import { available } from './commute.js'
import { board, seat, sitAboard, lines } from './transit.js'
import {
  deckAction,
  recallDeck,
  takeLift,
  helios,
  nearHelios,
  joinHelios,
  closeToHall,
  enterHall,
  gallery,
  hallDoor,
} from './decks.js'
import { nearWater, launch, moor } from './sailing.js'
const $ = (id) => document.getElementById(id)
const icons = {
  highway: '<path d="m6 3-4 18M18 3l4 18M12 3v3m0 4v3m0 5v3M3 8h18"/>',
  wheel:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 10q9-5 18 0M12 14v7M3 11l7 1m4 0 7-1"/>',
  coach:
    '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M5 13h14M9 6h6M7 16h2m6 0h2M7 19v2m10-2v2M2 9v3m20-3v3"/>',
  fork: '<path d="M5 21V4m0 14L18 5M11 5h7v7"/>',
  book: '<path d="M3 5q5-2 9 2 4-4 9-2v14q-5-2-9 1-4-3-9-1zM12 7v13M6 9l3 1m-3 3 3 1m9-5-3 1m3 3-3 1"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>',
  logo: signature,
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  sliders:
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  alt: '<path d="M2 19 10 5l8 14zm12-8 2-3 6 11h-4M7 11l2 1 2-1 3 1"/>',
  walk: '<circle cx="13.5" cy="4" r="1.8"/><path d="m6 13 2-4 4-1 3 4 3 1M12 8l-2 7 4 2 1 5M10 15l-1 3-4 3"/>',
  car: '<path d="M3 17v-5l2-2 2-5h10l2 5 2 2v5H3zm2-7h14M6 14h2m8 0h2M5 17v2m14-2v2"/>',
  rail: '<rect x="5" y="2" width="14" height="16" rx="4"/><path d="M5 6h14M5 12h14M8 18l-3 4m11-4 3 4M7 20h10M9 15h.1M15 15h.1"/>',
  plane: '<path d="M10 9V5q2-6 4 0v4l8 5v2l-8-2v4l2 2v1l-4-1-4 1v-1l2-2v-4l-8 2v-2z"/>',
  point: '<path fill="currentColor" d="M12 2 20 21 12 17 4 21Z"/>',
  up: '<path d="m5 14 7-7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  fast: '<path d="M4 6l6 6-6 6m9-12 6 6-6 6"/>',
  fit: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><path d="M8 12h8m-4-4v8"/>',
  locate:
    '<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M2 12h3m14 0h3M12 2v3m0 14v3"/>',
  focus: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5M10.5 7.5v6m-3-3h6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
}
function icon(i) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (i === 'logo' ? '40 40' : '24 24') +
    '">' +
    icons[i] +
    '</svg>'
  )
}
document.querySelectorAll('[data-i]').forEach((e) => (e.outerHTML = icon(e.dataset.i)))
export const settings = { scale: 'auto', hour: 15.5, cycle: 0, weather: 0, fov: 65, lamp: false }
const menu = $('menu'),
  game = $('game'),
  pad = (n) => ('0' + n).slice(-2)
export const paused = () => menu.open
let toastTimer
export function say(str) {
  $('toast').textContent = str
  $('toast').classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3300)
}
export function resetInputs() {
  releaseView()
  clearSticks()
  clearHandles(p)
  playerInput.clear()
  keys.clear()
  touch.x = touch.y = 0
  $('nub').style.transform = ''
}
export let roadBook
// Announce an activity after the loading curtain has actually lifted.
// Do not alter the saved trip just because a link was opened.
let arrivalCard
export function landAtActivity(card) {
  arrivalCard = card
  const dest = liveTicket(card, places)
  if (!dest) return
  enterActivity(dest, card, !dest.pod, true)
}
export function introduceActivity(card) {
  say(card.button + '  ·  ' + card.action + '     /     9  ·  Highlights')
}
function enterActivity(dest, c, light, quiet = false) {
  target = null
  if (light) {
    settings.hour = c.hour
    settings.weather = 0
    $('weather').selectedIndex = 0
    $('tod').value = c.hour
  }
  if (dest.express) return roadBook.fast(dest)
  visit(dest)
  if (!quiet) introduceActivity(c)
}
let showHelp,
  showWeekend,
  showGarage,
  showPhotos,
  showLetters,
  showFound,
  showLine,
  showSupper,
  guideBook,
  showSigns,
  navigatorControl
function show(id, local = null) {
  tabletop?.exit()
  outings?.leave()
  musical?.leave()
  if (document.pointerLockElement) document.exitPointerLock()
  resetInputs()
  if (menu.open) {
    menu.close()
    return
  }
  for (let e of menu.children) e.hidden = e.id !== id
  if (id === 'help') showHelp(p)
  if (id === 'atlas') openMap(local)
  if (id === 'settings') $('tod').value = settings.hour
  menu.showModal()
  if (id === 'weekend') {
    showWeekend(arrivalCard)
    arrivalCard = undefined
  }
  if (id === 'garage') showGarage()
  if (id === 'album') showPhotos(local)
  if (id === 'club') photoClub.show()
  if (id === 'found') showFound(local)
  if (id === 'letters') showLetters()
  if (id === 'lineGuide') showLine(local)
  if (id === 'days') guideBook.open(local)
  if (id === 'signs') showSigns(local)
  if (id === 'roadBook') roadBook.open(local)
  if (id === 'tableBook') showSupper(local)
  menu.scrollTop = 0
  if (id === 'atlas') $('destinations').querySelector('.chosen')?.scrollIntoView({ block: 'nearest' })
}
const formatTime = (h) => pad(Math.floor(h)) + ':' + pad(Math.floor(h * 60) % 60)
export function enableSound(context) {
  if (!audio.on) soundBtn(undefined, context)
}
function soundBtn(event, context) {
  toggle(context)
  $('audio').innerHTML = icon(audio.on ? 'sound' : 'mute')
  $('audio').setAttribute('aria-pressed', String(audio.on))
  $('tourAudio').innerHTML = icon(audio.on ? 'sound' : 'mute')
  $('tourAudio').setAttribute('aria-pressed', String(audio.on))
  $('sound').checked = audio.on
}
export function savePrint(source, angles, subject) {
  const climate =
    subject?.weatherName || $('climate').textContent || $('weather').options[settings.weather].text
  const spot = bookmark()
  if (subject?.name) spot.name = subject.name
  if (angles && (p.mode === 'walk' || p.mode === 'fly') && !p.scope && !p.pod && !p.cafeSeat && !p.deck) {
    spot.yaw = angles.yaw
    spot.pitch = angles.pitch
  }
  p.photoCount = (p.photoCount || 0) + 1
  shotMessage = null
  return expose(
    source,
    spot,
    formatTime(settings.hour),
    climate,
    (item) => {
      shotMessage = photoClub?.record(item)
      if (shotMessage) say(shotMessage)
    },
    subject?.label || (angles ? lensNote(angles) : ''),
  )
}
function photo() {
  let a = document.createElement('a')
  a.href = game.toDataURL('image/jpeg', 0.96)
  a.download = 'Meridian-' + Date.now() + '.jpg'
  a.click()
  const index = savePrint(game)
  if (!shotMessage) say('Photograph 0' + index + ' · Lightwell Gallery · I to view')
}
function travelMode(m) {
  if (p.pod) {
    visit(p.pod.home || places[10])
    if (m === 'walk' || (m === 'fly' && p.mode === 'fly')) {
      say('Returned to the habitat')
      return
    }
  }
  mode(m)
  if (p.cruise?.train) {
    say('Following ' + lines[p.cruise.train.line] + ' · Move to fly freely · Rail to reboard')
    return
  }
  if (matchMedia('(pointer:coarse)').matches) {
    say(
      {
        drive: 'Stick to steer · ↑ to brake · Cruise to follow the road',
        walk: 'Stick to move · ↑ to jump · » to run',
        fly: 'Swipe to look · ↑ ↓ altitude · » boost',
        rail: 'Swipe to look · Stick to walk · Change view to switch seats',
      }[p.mode],
    )
    return
  }
  say(
    {
      drive: 'Drive · W / S accelerate and reverse · A / D steer · Space brake',
      walk: 'Walk · WASD move · C view · Shift run · Space jump',
      fly: 'Fly · W forward · E / Q altitude · Shift boost',
      rail: 'Rail · WASD walk · X take a seat · R change view · F fly alongside',
    }[p.mode],
  )
}
const bindings = [
  ['Highlights · Visit & save places', '9'],
  ['Move', 'W A S D'],
  ['Look', '↑ ← ↓ →'],
  ['Stroll on foot', 'Q'],
  ['Run or boost', 'Shift'],
  ['Jump or brake', 'Space'],
  ['Streetcar stops & travel pass', '2'],
  ['Lakeside Line · Wait, board, pull the cord or step off', 'X'],
  ['Streetcar · Sit or stand, change view, skip to stop', 'Space, C, R'],
  ['Ascend or descend', 'E Q'],
  ['Walk · Drive · Rail · Fly', 'G V N F'],
  ['Cruise or change rail view', 'R'],
  ['Garage', 'Y'],
  ['City guide · ' + totalDays + ' outings & passport', '5'],
  ['Ghost Signs · Restore a wall and print it', '6'],
  ['Road book · Scenic drives, bridges and coaches', '7'],
  ['Coach · Change seat, stand, skip ahead', 'C, X, R'],
  ['Street and motorway directions', '8'],
  ['Motorway · Change lanes or hold right for an exit', 'A D'],
  ['Bellwether shops & cabinet', '1'],
  ['Gantry shift · Use the controls at either freight crane', 'X'],
  ['Steer trolley · Lower onto green pad · Change view', 'WASD · Space · V'],
  ['Saturday Table · Market invitations & prints', '4'],
  ['In the market · Pack a picnic or sit at a table', 'X'],
  ['Return the picnic basket', 'Backspace'],
  ['Bicycle · E bell · C view', 'L'],
  ['Change view, telescope or sofa TV', 'C'],
  ['Nearby action or step away', 'X'],
  ['Say hello · Pin a suggestion', 'E'],
  ['At Grove Market · Collect for Orbit café', 'X'],
  ['Cancel café delivery', 'Backspace'],
  ['At the plate · Aim with WASD, swing on gold', 'Space'],
  ['Tennis · A D aim, W drive, S lob, hit on gold', 'Space'],
  ['Launch skiff or return to pier · C view', 'K'],
  ['Dive · E rise · Q descend · X surface', 'U'],
  ['Exterior survey flight · R orbit · C view', 'O'],
  ['Zoom', 'Wheel'],
  ['Map', 'M'],
  ['Environment', 'T'],
  ['Flashlight or dive lamp', 'Z'],
  ['Sound', 'B'],
  ['Hide interface', 'H'],
  ['Save photograph', 'P'],
  ['Photo mode / 360°', 'Shift + P / O'],
  ['Lightwell Gallery', 'I'],
  ['Fair rides & games · Choose 40 on the map', 'M'],
  ['At an attraction · Play or ride', 'X'],
  ['Lantern Islands · Choose 41 on the map', 'M'],
  ['Board a ferry or climb Watch Light', 'X'],
  ['At Citrine Market · Arrange flowers', 'X'],
  ['Florist · Letters, rotate, choose ring', 'G · Drag · Q/E'],
  ['On board · Stops, view, whistle & go ashore', 'G · V · F · X'],
  ['Guided tour', 'J'],
  ['Controls', '?'],
]
export let pollPad
export function input() {
  const preview = new URLSearchParams(location.search).has('still')
  fitControls(document, !preview, !preview && matchMedia('(prefers-reduced-motion: reduce)').matches, say)
  if (!places.some((q) => q.plot))
    places.push(
      ...landmarks(),
      ...tramPins,
      marketPin,
      ...airPins,
      trailhead,
      terminalDoor,
      balloonPin,
      exchange,
      ...highWalks(),
      countyFair(),
      portAurora(),
    )
  photoClub = society({
    p,
    camera,
    U,
    say,
    hangPrint,
    go: (spot) => {
      target = null
      visit(spot)
    },
  })
  $('photoWalks').onclick = () => {
    menu.close()
    show('club')
  }
  showFound = findings({
    p,
    U,
    settings,
    service: trading(),
    say,
    pin: (site) => {
      menu.close()
      target = site
      pin()
      say('Pinned · ' + site.name + ' · ' + site.kind)
    },
    go: (site) => {
      menu.close()
      target = null
      visit(site)
      say(
        site.name +
          (site.guildId != null
            ? site.deck
              ? ' · Floor ' + site.floor
              : ' · Take the lift upstairs'
            : ' · Walk in to browse'),
      )
    },
  })
  showLine = lineMenu({
    p,
    U,
    settings,
    say,
    go: (site) => {
      target = null
      visit(site)
      say('Lakeside Line · ' + site.name)
    },
    pin: (site) => {
      target = site
      pin()
      say('Pinned · ' + site.name)
    },
  })
  showSigns = signShop({
    go: (v) => {
      target = null
      visit(v)
      say(v.name + '   ·   X to ride the lift')
    },
    set: (v) => {
      if (p.cruise?.guide) p.cruise = null
      if (p.pod) visit(p.pod.home || places[10])
      target = v
      pin()
      if (target) say('Pinned · ' + v.name)
    },
    press: (id) => show('signs', { id, printing: true }),
    days: () => show('days'),
  })
  guideBook = fieldGuide({
    p,
    wrap,
    ground,
    say,
    service: trading(),
    stops: stopPins,
    courts: fairfield,
    go: (v) => {
      target = null
      visit(v)
    },
    set: (v) => {
      if (p.cruise?.guide) p.cruise = null
      if (p.pod) visit(p.pod.home || places[10])
      target = v
      pin()
      if (target) say('Pinned · ' + v.name)
    },
    map: (v) =>
      show('atlas', { ...v, zoom: Math.hypot(v.x - station.x, v.z - station.z) < 62 ? 301 : 129 }),
  })
  $('gsOpen').onclick = $('gsShelves').onclick = () => {
    menu.close()
    show('signs')
  }
  roadBook = driverBook({
    p,
    settings,
    menu,
    say,
    relief: () => atlasRelief(U),
    walk: () => travelMode('walk'),
    show: (opts) => show('roadBook', opts),
    move: (spot) => {
      target = null
      visit(spot)
    },
    atlas: () => show('atlas'),
    depart: (plan, how, same) => {
      target = null
      p.trial?.retire()
      const q = same && p.mode === 'drive' && !p.cruise?.passenger && playerOnRoad(p)
      if (q && how !== 'coach') {
        const slot = q.r.closed ? closestLane(q.v) : 1
        p.highwayGoal = plan.to
        p.cruise = null
        if (how) {
          p.v = Math.max(0, p.v)
          settleInto(p, plan, slot)
        }
      } else motorwayTrip(plan, how)
    },
  })
  $('roadBtn').onclick = () => show('roadBook')
  $('roadMap').onclick = () => {
    const opts = choice?.express
      ? { span: choice.span, portal: choice.portal, dir: choice.roadway.v < 0 ? -1 : 1 }
      : null
    menu.close()
    show('roadBook', opts)
  }
  $('rbHelp').onclick = () => {
    menu.close()
    show('roadBook')
  }
  $('cityBtn').onclick = () => show('days')
  $('cityMap').onclick = () => {
    menu.close()
    show('days', choice?.outing)
  }
  $('dayBtn').onclick = () => {
    menu.close()
    show('days')
  }
  showSupper = invitations({
    p,
    game,
    say,
    go: (site) => {
      target = null
      visit(site)
    },
    pin: (site) => {
      target = site
      pin()
    },
  })
  $('supperBtn').onclick = () => {
    menu.close()
    show('tableBook')
  }
  const toMenu = () => {
    if ($('errand').classList.contains('supper')) show('tableBook')
  }
  $('orderLine').onclick = toMenu
  $('orderLine').onkeydown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && $('errand').classList.contains('supper')) {
      e.preventDefault()
      e.stopPropagation()
      toMenu()
    }
  }
  $('lineQ').onclick = () => show('lineGuide')
  $('lakesideBtn').onclick = () => {
    menu.close()
    show('lineGuide')
  }
  $('foundBtn').onclick = () => {
    menu.close()
    show('found', 'guide')
  }
  function byHand(site, now, line) {
    target = now ? null : site
    if (now) visit(site)
    say(line || site.name + ' · Follow the path')
  }
  outings = galleryGames(p, resetInputs, savePrint, {
    settings,
    lightOrgan,
    guide: byHand,
    stemSound: placeStem,
    paper: handleParcel,
  })
  tabletop = switches(p, camera, U, resetInputs)
  musical = duet(p, resetInputs)
  pollPad = gamepad({ p, open: show, toast: say, swing, musical, tabletop })
  derbyKeys(p)
  installMatch(p)
  showHelp = handbook(places, bindings, icon, show)
  showWeekend = highlights({
    places,
    plates: files['weekend.webp'],
    close: () => menu.close(),
    go: enterActivity,
    bearing: (dest, c) => {
      if (p.cruise?.guide) p.cruise = null
      if (p.pod) visit(p.pod.home || places[10])
      target = { ...dest, name: c.title }
      pin()
      if (target) say('Pinned · ' + c.title)
    },
  })
  $('wkHelp').onclick =
    $('wkOpen').onclick =
    $('wkSettings').onclick =
      () => {
        if (menu.open) menu.close()
        show('weekend')
      }
  for (let b of document.querySelectorAll('[data-close]')) b.onclick = () => menu.close()
  menu.onclick = (e) => {
    if (e.target === menu) menu.close()
  }
  const turnPage = reading(
    () => U.letterpress.value.image,
    (site) => {
      menu.close()
      target = site
      pin()
      if (target) say('Pinned · ' + site.name)
    },
  )
  showLetters = correspondence(places, (site, travel) => {
    menu.close()
    if (travel) {
      target = null
      visit(site)
      say(site.name)
    } else {
      target = site
      pin()
      say('Pinned · ' + site.name)
    }
  })
  showPhotos = exhibition(
    places,
    (spot) => {
      menu.close()
      target = null
      visit(spot)
      say(spot.name)
    },
    say,
  )
  $('albumBtn').onclick = () => {
    menu.close()
    show('album')
  }
  function tuneTV(h) {
    const on = setChannel(h)
    if (p.cafeSeat?.spot.sofa && on && p.cafeSeat.t > 0.91) {
      p.yaw = p.cafeSeat.spot.yaw
      p.pitch = -0.027
    }
    p.lightEvent = (p.lightEvent || 0) + 1
    snapSwitch(on)
    say(on ? (audio.on ? 'Habitat channel' : 'Habitat channel · Sound off') : 'Television off')
  }
  $('overboard').onclick = () => diveTrip()
  $('cockpit').onclick = () => {
    if (p.mode === 'boat' && p.boat) {
      p.boat.view = !p.boat.view
      p.yaw = p.heading
      p.pitch = p.boat.view ? -0.246 : -0.046
      p.zoom = 1
      return say(p.boat.view ? 'Outside view · Drag to orbit' : 'At the helm · Look down for the chart')
    }
    if (p.aerostat) {
      p.aerostat.outside = !p.aerostat.outside
      p.zoom = 1
      if (p.aerostat.outside) p.pitch = -0.067
      return say(
        p.aerostat.outside ? 'Outside view · Drag to orbit' : 'Inside the basket · Drag to look around',
      )
    }
    if (p.plane) return say(airView(p) ? 'Outside view · Drag to orbit' : 'Cockpit · Drag to look around')
    if (p.streetcar) {
      const v = coachView(p)
      if (v !== undefined)
        say(['Passenger view', 'Cab view · Drag to look around', 'Outside view · Drag to orbit'][v])
      return
    }
    if (p.tram) return say(tramCamera(p) ? 'Outside view · Drag to orbit' : 'Inside the cabin')
    if (p.cafeSeat?.spot.sofa) {
      const h = remote(p)
      if (h) tuneTV(h)
      return
    }
    if (p.dive) {
      p.dive.lamp = !beamOn(p, U.day.value)
      say(p.dive.lamp ? 'Dive lamp on' : 'Dive lamp off')
      return
    }
    if (nearLake(p)) return diveTrip()
    if (p.pod) {
      p.pod.cabin = !p.pod.cabin
      p.zoom = 1
      say(p.pod.cabin ? 'Survey cabin' : 'Clear view')
      return
    }
    if (p.derby) {
      $('followBall').click()
      return
    }
    if (p.scope) {
      pointScope(p, (p.scope.index + 1) % opticsTargets.length, settings.fov)
      say(p.scope.label || opticsTargets[p.scope.index])
      return
    }
    if (p.mode === 'bike') {
      say(bikeView(p) ? 'Handlebar view' : 'Follow bicycle')
      return
    }
    if (p.mode === 'tractor') {
      const behind = Math.cos(p.yaw - p.heading) < -0.2
      p.yaw = p.heading + (behind ? 0 : Math.PI)
      p.pitch = behind ? -0.184 : -0.218
      p.zoom = 1
      say(behind ? 'Looking ahead' : 'Looking back')
      return
    }
    if (canHike(p)) {
      p.footView = !p.footView
      p.walkRig = null
      if (!p.hiker) faceTrail(p)
      p.pitch = p.footView ? -0.151 : 0.015
      p.zoom = 1
      say(p.footView ? 'Third person · Drag to orbit' : 'First person')
      return
    }
    if (p.mode !== 'drive') return
    if (p.cruise?.passenger) return say(changeSeat(p))
    p.driveCam = (p.driveCam + 1) % 4
    p.rig = null
    p.yaw = p.heading
    p.pitch = [-0.046, 0.018, 0.018, -0.148][p.driveCam]
    p.zoom = 1
    say(['Driver’s seat', 'Hood view', 'Open road', 'Chase camera · Drag to orbit'][p.driveCam])
  }
  installHandles(p, say)
  $('tramSeat').onclick = () => {
    const note = carSeat(p)
    if (note && !p.streetcar?.training?.active) say(note)
  }
  $('cruise').onclick = () => {
    if (p.cruise?.passenger && p.cruise.finished) return travelMode('walk')
    if (p.pod?.gate) {
      skipPassage(p)
      return say(p.pod ? 'Manual flight · X to dock' : 'Docked at South Terminal')
    }
    if (p.streetcar) return say('Arrived at ' + jumpLine(p))
    if (p.tram) return say('Arrived at ' + leaveTram(p))
    if (p.mode === 'rail') {
      say(seat(p))
      return
    }
    const note = cruise()
    if (typeof note === 'string') return say(note)
    if (p.aerostat)
      return say(
        p.aerostat.auto === 1
          ? 'Paying out line · R to stop'
          : p.aerostat.auto === -1
            ? 'Reeling in · R to stop'
            : 'Holding height · W / S to move',
      )
    if (p.plane)
      return say(
        p.cruise?.circuit
          ? 'Sightseeing flight · Look around freely · Steer to take over'
          : p.cruise
            ? 'Altitude hold · Steer to take over'
            : 'Manual flight · E / Q altitude · W / S power',
      )
    if (p.dive) return say(p.cruise ? 'Holding course and depth · Move to resume control' : 'Glide off')
    if (p.pod) return say(p.cruise ? 'Inspection orbit · Move to resume control' : 'Manual thrust')
    if (p.mode === 'bike')
      return say(
        p.cruise?.path
          ? 'Following the road · Steer to take over · Brake to release'
          : p.cruise
            ? 'Pedal assist · Keep steering · Brake to release'
            : 'Pedal assist off',
      )
    if (p.mode === 'tractor')
      return say(p.cruise ? 'Throttle set · Keep steering · Brake to cancel' : 'Throttle released')
    say(p.cruise ? 'Cruise on · Look around freely · Steer to resume control' : 'Cruise off')
  }
  $('helpBtn').onclick = () => show('help')
  function orbitalTrip() {
    if (menu.open) menu.close()
    if (p.pod) {
      visit(p.pod.home || places[10])
      say('Returned to the habitat')
    } else {
      visit(exteriorSite)
      say(
        matchMedia('(pointer:coarse)').matches
          ? 'Survey · Stick to fly · Orbit for automatic flight'
          : 'WASD fly · E / Q altitude · R orbit · C view · X return',
      )
    }
  }
  $('orbiter').onclick = orbitalTrip
  function boatTrip() {
    if (menu.open) menu.close()
    if (p.mode === 'boat') {
      const d = moor(p)
      visit(d)
      say(d.name)
      return
    }
    standUp(p)
    launch(p)
    say(
      matchMedia('(pointer:coarse)').matches
        ? 'Skiff · Stick to steer · View to change camera'
        : 'Skiff · WASD steer · C view · R cruise · U dive · K pier',
    )
  }
  $('skiff').onclick = boatTrip
  function diveTrip() {
    if (menu.open) menu.close()
    if (p.dive) {
      resurface()
      say('At the surface · K for a skiff')
      return
    }
    if (nearLake(p)) {
      if (!submerge()) return say('Find deeper water to dive here')
    } else visit(swimSite)
    if (p.dive) say(diveHint())
  }
  $('diving').onclick = diveTrip
  function rideBike(rack = null) {
    if (menu.open) menu.close()
    if (p.mode === 'bike') {
      leaveCycle(p)
      say('Back on foot')
      return
    }
    if (!(rack?.type === 'rack' ? startRental(p, rack, blocked) : mountCycle(p, blocked))) {
      say(canHike(p) ? 'Find open ground for the bicycle' : 'Walk onto dry ground to ride')
      return
    }
    say(
      matchMedia('(pointer:coarse)').matches
        ? 'Bicycle · Stick to steer · ↑ to brake · » to sprint'
        : 'Bicycle · W pedal · A / D steer · Space brake · X dismount',
    )
  }
  $('bicycle').onclick = rideBike
  $('bikeGauge').onclick = () => {
    if (!bell()) say('Enable sound to hear the bell')
  }
  $('hello').onclick = () => {
    if ($('hello').hidden || $('hello').disabled) return
    if (inReach()) {
      const response = greet(p, places, settings.hour, settings.weather)
      if (response) {
        p.talkingUntil = response.until
        conversationHUD()
      }
    } else if (speaker()) {
      const place = remember()
      if (place) {
        target = place
        pin()
        conversationHUD()
      }
    }
  }
  $('cancelOrder').onclick = () => {
    if (onRun(p)) {
      $('errand').hidden = true
      return say(postRound(p, 'cancel'))
    }
    if (photoClub.direction()) {
      $('errand').hidden = true
      return photoClub.pause()
    }
    if ($('errand').classList.contains('supper') || (!p.errand && (p.picnic || p.picnicGoal != null))) {
      emptyBasket(p)
      orderHUD()
      return say('Basket returned to the market')
    }
    if (!p.errand) return
    p.errand = null
    $('errand').hidden = true
    say('Delivery cancelled')
  }
  $('airTaxi').onclick = () => {
    if (menu.open) menu.close()
    const pier = ports[p.plane?.port ?? (p.z > 0 ? 1 : 0)]
    visit(pier.pin)
    say(pier.pin.name + ' · Board near the yellow plane')
  }
  $('elevator').onclick = () => {
    if (p.cruise?.passenger) return say(riseUp(p))
    if (p.pastime) return outings.leave()
    if (p.yard) return tabletop.leave()
    if (p.chimes) return musical.leave()
    if (!onRun(p) && photoClub.ready()) return savePrint(game)
    const local = bellAction(p, settings)
    if (local) {
      if (local.sound && !audio.on) soundBtn()
      if (local.picnic) return show('tableBook', local.picnic)
      if (local.wares) return show('found', local.wares())
      if (local.pin) return byHand(local.pin, false)
      if (local.cycle) return rideBike(local.cycle)
      if (local.pastime) return outings.join(local.pastime)
      if (local.yard) return tabletop.join()
      if (local.keys) return musical.join()
      if (local.club) return show('club')
      if (local.print != null) return show('album', local.print)
      if (local.page) {
        turnPage(local.page)
        show('reading')
        return
      }
      const message = local.use()
      if (local.crate) {
        handleParcel(false)
        orderHUD()
      }
      if (message) say(message)
      return
    }
    if (departure(p)) {
      departSouth(p)
      return say(
        matchMedia('(pointer:coarse)').matches
          ? 'Swipe to look around · Skip to take control'
          : 'Departure · C clear view · R skip to manual flight',
      )
    }
    if (p.pod?.terminal) {
      if (p.pod.gate) {
        enterTerminal(p)
        return say('Back at South Terminal')
      }
      returnSouth(p)
      return say('Returning to South Terminal · R skips docking')
    }
    if (nearTerminal(p)) {
      enterTerminal(p)
      return say('South Terminal · X to launch')
    }
    if (p.aerostat) {
      visit(balloonPin)
      return say('Back on the meadow')
    }
    if (atBalloon(p)) {
      startBalloon(p)
      return say(
        matchMedia('(pointer:coarse)').matches
          ? 'Stop to hold height · ↑ ↓ winch · View for outside'
          : 'R to stop · W / S height · C view · X return',
      )
    }
    if (p.plane) {
      const pier = ports[p.plane.port]
      visit(pier.pin)
      return say('Back at ' + pier.pin.name)
    }
    const port = atFloat(p)
    if (port) {
      boardFloat(p, port)
      return say(
        matchMedia('(pointer:coarse)').matches
          ? 'Circuit to fly automatically · Stick for power and steering · ↑ ↓ altitude'
          : 'R sightseeing flight · W / S power · A / D steer · E / Q altitude',
      )
    }
    if (p.tram) return say(tramSeat(p) >= 0 ? 'Window seat · Move to stand' : 'Standing')
    const dock = atTram(p)
    if (dock >= 0) {
      boardTram(p, dock)
      return say('To ' + terminal(1 - dock) + ' · Walk around or take a seat')
    }
    if (p.dive) return diveTrip()
    if (p.pod) return orbitalTrip()
    if (p.mode === 'rail') {
      if (sitAboard(p) && p.rail.seated)
        say('Seat ' + String(p.rail.seatNumber + 1).padStart(2, '0') + ' · Move to stand')
      return
    }
    if (p.mode === 'bike') return rideBike()
    const rental = hire()
    if (rental) {
      snapSwitch(p.mode === 'drive')
      return say(rental)
    }
    if (tuningPosition(p)) {
      const source = narrowBand(p)
      if (!audio.on) soundBtn()
      say('Receiver 0' + (radio.index + 1) + ' · ' + source.name)
      return
    }
    if (endMatch(p) || startMatch(p)) return
    const sign = nearDirectory(p)
    if (sign) return show('atlas', sign.focus)
    if (p.derby) {
      leavePark(p)
      return
    }
    if (!p.cafeSeat) {
      const h = remote(p)
      if (h) return tuneTV(h)
    }
    if (atPost(p)) {
      if (lid(true, p.now)) {
        snapSwitch(true)
        return
      }
      collectMail(p.now)
      handleParcel(false)
      return show('letters')
    }
    const print = nearestPrint(p)
    if (print >= 0) return show('album', print)
    const lamp = wallSwitch(p)
    if (lamp) {
      const on = toggleLight(lamp)
      p.lightEvent = (p.lightEvent || 0) + 1
      snapSwitch(on)
      say(on ? 'Room lights on' : 'Room lights off')
      return
    }
    const order = offering(p)
    if (order) {
      const answer = handOff(p, order)
      handleParcel(order.serve)
      orderHUD()
      if (order.serve) thanks(p, answer, marketPin)
      else if (answer) say(answer)
      return
    }
    if (takeSeat(p)) {
      if (p.cafeSeat?.spot.terrace != null && p.picnic?.list.length === 3) {
        handleParcel(true)
        say('Picnic for the table · Look down to see your choices')
      } else if (p.cafeSeat?.spot.swing)
        say(
          matchMedia('(pointer:coarse)').matches
            ? 'Hold ↑ to swing · Move to stand'
            : 'Hold Space to swing · Move to stand',
        )
      else if (p.cafeSeat) say('Seated · Look around · Move to stand')
      return
    }
    if (nearCafe(p, 1.7)) return
    if (atPlate(p)) return
    if (useLadder(p)) return
    if (p.mode === 'tractor') {
      mode('walk')
      say('Tractor parked')
      return
    }
    if (mount(p)) {
      say(
        matchMedia('(pointer:coarse)').matches
          ? 'Tractor · Stick to steer · ↑ to brake'
          : 'Tractor · WASD drive · C look back · Space brake · X park',
      )
      return
    }
    if (p.mode === 'boat' || nearWater(p)) return boatTrip()
    if (p.scope || telescope(p) !== undefined) {
      if (useScope(p, settings.fov))
        say(
          p.scope.rail
            ? 'Train scope · C to switch track · Move to leave'
            : 'Telescope · C next view · Move to step away',
        )
      return
    }
    if (closeToHall(p)) {
      enterHall(p)
      say('Cassini Hall · North observation gallery')
      return
    }
    if (nearHelios(p)) {
      joinHelios(p)
      say('Helios Walk · Low gravity · Jump to drift')
      return
    }
    if (p.deck === helios) {
      p.belt = p.belt ? 0 : Math.sin(p.yaw) < 0 ? -1 : 1
      if (p.belt) p.z = 0
      say(p.belt ? 'Moving walkway · Move to step off' : 'Walkway disengaged')
      return
    }
    if (!deckAction(p)) {
      const dog = walkAction(p)
      if (dog) say(dog.use())
      return
    }
    const on = p.deck,
      skip = p.lift
    takeLift(p)
    if (skip) return
    if (p.deck?.observatory) {
      say(
        p.lift
          ? on
            ? 'Returning to the street · X to skip'
            : 'Dawn express · Look west over the Exchange · X to skip'
          : 'Dawn Garden · Panoramic terrace',
      )
      return
    }
    if (p.deck === south)
      return say(on ? 'Descending to ground level' : 'South Terminal · Walk forward to the launch rail')
    if (p.deck?.atrium) {
      say(
        on
          ? 'Descending to the lobby'
          : p.lift
            ? p.deck.link
              ? 'Garden lift · Bridge to the next tower'
              : 'Garden lift · Look around during the ascent'
            : p.deck.link
              ? p.deck.link.name + ' · X to use the nearest lift'
              : 'Roof garden',
      )
      return
    }
    if (p.deck?.railside) {
      say(on ? 'Descending to ground' : p.lift ? 'Rail lift · X to skip' : p.deck.name)
      return
    }
    say(on ? 'Descending to street level' : 'Glass lift · Look around during the ascent')
  }
  showGarage = garage(p, (label) => {
    if (p.trial && p.model !== p.trial.model) p.trial.retire()
    if (p.trial) p.trial.paint = p.paint
    p.driveCam = 3
    if (p.mode !== 'drive') travelMode('drive')
    p.yaw = p.heading
    p.pitch = -0.148
    p.rig = null
    p.zoom = 1
    say(label + ' · C to change view')
  })
  $('garageBtn').onclick = () => {
    menu.close()
    show('garage')
  }
  $('tune').onclick = () => show('settings')
  $('atlasBtn').onclick = () => show('atlas')
  $('audio').onclick = soundBtn
  $('sound').onchange = soundBtn
  $('tourAudio').onclick = soundBtn
  const music = () => {
    const volume = +$('musicVolume').value
    $('musicAmt').textContent = volume + '%'
    if (!audio.on && volume && $('music').value === 'all') soundBtn()
    setMusic($('music').value, volume / 100)
  }
  $('music').onchange = music
  $('musicVolume').oninput = music
  document.addEventListener('scoremissing', () =>
    say('Music could not be decoded. Ambient sound is still available.'),
  )
  $('torch').onchange = () => {
    settings.lamp = $('torch').checked
  }
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      say('Fullscreen unavailable in this browser view')
    }
  }
  $('reset').onclick = () => {
    reset()
    menu.close()
  }
  $('photo').onclick = () => {
    menu.close()
    photo()
  }
  guideOptions($('instruments'), settings)
  steeringPreference(p, $('laneAssist'))
  navigatorControl = navigation({ node: $('streetDial'), select: $('navigation'), p, say })
  $('streetDial').onclick = () => show('atlas')
  $('flySpeed').oninput = (e) => (p.flySpeed = +e.target.value)
  $('quality').onchange = (e) => (settings.scale = e.target.value)
  $('weather').onchange = (e) => (settings.weather = e.target.selectedIndex)
  $('cycle').onchange = (e) => (settings.cycle = +e.target.value)
  $('tod').oninput = (e) => (settings.hour = +e.target.value)
  $('fov').oninput = (e) => (settings.fov = +e.target.value)
  for (let m of ['walk', 'drive', 'rail', 'fly']) $(m).onclick = () => travelMode(m)
  let drag,
    lastX,
    lastY,
    dist = 0
  game.onpointerdown = (e) => {
    if (p.match && e.pointerType === 'mouse') {
      strike(p.match)
      return
    }
    if (p.derby && e.pointerType === 'mouse') {
      swing(p)
      return
    }
    if (!document.pointerLockElement) {
      drag = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      dist = 0
      game.setPointerCapture(drag)
    }
  }
  game.onpointermove = (e) => {
    if (document.pointerLockElement || drag === e.pointerId) {
      let dx = document.pointerLockElement ? e.movementX : e.clientX - lastX
      let dy = document.pointerLockElement ? e.movementY : e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      dist += Math.abs(dx) + Math.abs(dy)
      if (p.match) changeAim(p.match, p.match.aim + dx * 0.009, p.match.intent - dy * 0.008)
      else if (p.derby) aim(p.derby, dx, dy)
      else look((dx * controls.look) / 100, (dy * controls.look) / (controls.inverted ? -100 : 100))
    }
  }
  game.onpointerup = (e) => {
    if (p.match) {
      if (drag === e.pointerId && dist < 6) strike(p.match)
      drag = null
      return
    }
    if (p.derby) {
      if (drag === e.pointerId && dist < 6) swing(p)
      drag = null
      return
    }
    if (drag === e.pointerId && dist < 4 && e.pointerType === 'mouse' && game.requestPointerLock) {
      try {
        game.requestPointerLock()?.catch(() => say('Drag to look around'))
      } catch {}
    }
    drag = null
  }
  game.onpointercancel = () => (drag = null)
  game.onwheel = (e) => {
    if (p.derby || p.match) return
    wheelView(p, e.deltaY, e.deltaMode, innerHeight)
  }
  document.onpointerlockchange = () => {
    drag = null
    if (document.pointerLockElement) say('Mouse captured · Esc to release')
  }
  let greetingPress = false
  window.addEventListener('keydown', (e) => {
    if ($('studio').open) return
    if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlLeft')) return
    if (outings.type(e)) return
    if (tabletop.type(e)) return
    if (musical.type(e)) return
    if (!menu.open && e.code === 'Space' && e.target.tagName === 'BUTTON') e.target.blur()
    if (
      e.code === 'Digit2' ||
      (e.code === 'KeyQ' && (!$('lineOptions').hidden || (menu.open && !$('lineGuide').hidden)))
    ) {
      e.preventDefault()
      if (!e.repeat && !p.streetcar?.transfer) show('lineGuide')
      return
    }
    if (['KeyM', 'Slash', 'KeyT', 'KeyY', 'KeyI'].includes(e.code) && !e.repeat) {
      e.preventDefault()
      show({ KeyM: 'atlas', Slash: 'help', KeyT: 'settings', KeyY: 'garage', KeyI: 'album' }[e.code])
      return
    }
    if (menu.open) return
    if (e.code === 'KeyE' && (!e.repeat ? !$('hello').hidden : greetingPress)) {
      e.preventDefault()
      greetingPress = true
      if (!e.repeat) $('hello').click()
      return
    }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
    if (e.repeat) return
    if (p.streetcar && e.code === 'Space') {
      $('tramSeat').click()
      return
    }
    if (p.match && e.code === 'Space') {
      strike(p.match)
      return
    }
    if (p.match && ['KeyO', 'KeyK', 'KeyL'].includes(e.code)) endMatch(p)
    if (p.derby && e.code === 'Space') {
      swing(p)
      return
    }
    playerInput.press(e.code, e.timeStamp)
    switch (e.code) {
      case 'Digit9':
        show('weekend')
        break
      case 'Digit8':
        navigatorControl.toggle(roadBook.cue.visible())
        break
      case 'Digit7':
        show('roadBook')
        break
      case 'Digit6':
        show('signs')
        break
      case 'Digit5':
        show('days')
        break
      case 'Digit4':
        show('tableBook')
        break
      case 'Digit3':
        if (p.streetcar && !p.streetcar.transfer && !p.streetcar.sit) {
          e.preventDefault()
          $('takeCar').click()
        }
        break
      case 'Digit1':
        show('found')
        break
      case 'KeyH':
        $('hud').hidden = !$('hud').hidden
        break
      case 'KeyU':
        diveTrip()
        break
      case 'KeyZ':
        if (p.dive) {
          $('cockpit').click()
          break
        }
        $('torch').click()
        say(settings.lamp ? 'Flashlight on · On foot' : 'Flashlight off')
        break
      case 'KeyB':
        soundBtn()
        break
      case 'KeyP':
        photo()
        break
      case 'KeyF':
        travelMode('fly')
        break
      case 'KeyC':
        $('cockpit').click()
        break
      case 'KeyV':
        travelMode('drive')
        break
      case 'KeyN':
        travelMode('rail')
        break
      case 'KeyL':
        rideBike()
        break
      case 'KeyE':
        if (p.mode === 'bike') $('bikeGauge').click()
        break
      case 'Backspace':
        if (roadBook?.club.restart()) {
          e.preventDefault()
          break
        }
        if (p.errand || onRun(p) || photoClub.direction() || p.picnic || p.picnicGoal != null) {
          e.preventDefault()
          $('cancelOrder').click()
        }
        break
      case 'KeyX':
        if (e.repeat) break
        if (p.mode === 'drive' && !$('roadCue').hidden && !$('rcJoin').hidden) $('rcJoin').click()
        else $('elevator').click()
        break
      case 'KeyO':
        orbitalTrip()
        break
      case 'KeyK':
        boatTrip()
        break
      case 'KeyR':
        if (p.mode !== 'walk') $('cruise').click()
        break
      case 'KeyG':
        travelMode('walk')
        break
    }
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyE') greetingPress = false
    playerInput.lift(e.code, e.timeStamp)
  })
  window.addEventListener('blur', resetInputs)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetInputs()
  })
  game.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    $('loading').hidden = false
    $('loadmsg').textContent = 'Reconnecting graphics…'
  })
  game.addEventListener('webglcontextrestored', () => {
    if (window.ready) $('loading').hidden = true
  })
  document.addEventListener('fullscreenchange', () => {
    $('full').title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
  })

  let stick = $('stick')
  function push(e) {
    let b = stick.getBoundingClientRect(),
      dx = e.clientX - b.left - b.width / 2,
      dy = e.clientY - b.top - b.height / 2
    let d = Math.max(32, Math.hypot(dx, dy))
    playerInput.point(dx / d, dy / d, e.timeStamp)
    $('nub').style.transform = 'translate(' + touch.x * 29 + 'px,' + touch.y * 29 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    push(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) push(e)
  }
  stick.onlostpointercapture = (e) => {
    playerInput.point(0, 0, e.timeStamp)
    $('nub').style.transform = ''
  }
  for (let [i, k] of [
    ['up', 'Space'],
    ['down', 'KeyQ'],
    ['fast', 'ShiftLeft'],
  ]) {
    $(i).onpointerdown = (e) => {
      $(i).setPointerCapture(e.pointerId)
      keys.add(k)
      playerInput.press(k, e.timeStamp)
    }
    $(i).onlostpointercapture = (e) => playerInput.lift(k, e.timeStamp)
  }
}
function reset() {
  target = null
  landAt(start.x, start.z, start.yaw, start.pitch)
  p.zoom = 1
}
function dest(name, kind, i, j, alt = 0, yaw = 0) {
  let z = j * Z
  return {
    name,
    kind,
    x: i * X + shift(z),
    z,
    yaw,
    alt,
    pitch:
      name === 'North Aperture'
        ? 0.39
        : name === 'Kestrel Heights'
          ? 0.0
          : alt
            ? -0.27
            : name === 'Glasswater'
              ? 0.19
              : name === 'Solstice'
                ? 0.26
                : 0.135,
  }
}
export const places = [
  { name: 'Haven Ridge', kind: 'Farmstead', ...start },
  dest('Port Aurora', 'Waterfront', -15, 19, 0, 1.57),
  dest('Glasswater', 'Causeway', 4, -13, 0, Math.PI / 2),
  dest('Kestrel Heights', 'Radio array', -24, 6, 28, 0.7),
  dest('Verdant Reach', 'Forest', -12, -25, 0, 0.73),
  dest('Solstice', 'Twin towers', 26, 3, 0, 3.14),
  dest('Crown Array', 'Aerial', 11, 22, 6700, Math.PI),
  dest('North Aperture', 'Endcap', 0, -28, 9850, -0.28),
  { name: 'Marigold Downs', kind: 'Harvest', x: 14722, z: -28204, yaw: 0.09, pitch: 0.065 },
  { name: 'Helios Walk', kind: 'Low gravity', x: 1630, z: 0, deck: 'helios', yaw: 1.414, pitch: 0.158 },
  { name: gallery.name, kind: 'Observatory', deck: gallery.id, ...hallDoor },
  { name: park.name, kind: 'Ballpark', ...fieldDoor },
  {
    name: falls.name,
    kind: 'Waterfall',
    x: falls.x + 9.57,
    z: falls.z + falls.bridge,
    yaw: -2.953,
    pitch: 0.203,
  },
  exteriorSite,
  courts,
  { ...consolePin, name: 'Signal room', kind: 'Radio receiver' },
  ...terraces.map((d) => ({ ...terracePin(d), kind: 'Rail lookout' })),
  swimSite,
  { name: 'Laurel Lane', kind: 'Houses', x: 62.826, z: -24907.063, yaw: Math.PI * 0.5, pitch: 0.053 },
]
let choice, target
const locations = logbook()
$('bearing').onclick = () => {
  if (p.cruise?.guide) p.cruise = null
  target = null
  $('bearing').hidden = true
  say('Bearing cleared')
}
function pin() {
  const guide = p.cruise?.guide
  const node = $('bearing')
  const routing = !!(guide && target && !guide.parked)
  document.body.classList.toggle('routing', routing)
  if (routing) {
    node.hidden = false
    node.classList.remove('onPavement')
    return indicate(node, guide, target.name)
  }
  if (node.dataset.route) {
    delete node.dataset.route
    node.classList.remove('streetRoute')
    node.setAttribute('aria-label', 'Clear bearing')
  }
  if (guide?.parked && !guide.announced) {
    guide.announced = true
    say('Parked · Switch to Walk for the last stretch')
  }
  if (!target || p.pod) {
    $('bearing').hidden = true
    return
  }
  let dx = wrap(target.x - p.x),
    dz = target.z - p.z,
    dist = Math.hypot(dx, dz)
  let angle = mod(Math.atan2(dx, -dz) - p.yaw + Math.PI, Math.PI * 2) - Math.PI
  if (target.deck === 'helios' || target.deck === gallery.id || target.deck === south.id) {
    dx *= Math.max(345, 15000 - p.y) / 15000
    dist = Math.hypot(
      dx,
      dz,
      (target.deck === south.id
        ? south.top + 1.72
        : target.deck === gallery.id
          ? gallery.top + 1.72
          : 14461.72) - p.y,
    )
    angle = mod(Math.atan2(dx, -dz) - p.yaw + Math.PI, Math.PI * 2) - Math.PI
  }
  const upper = inGallery(p)
  const wrongFloor = target.upper ? !upper : upper && Math.abs(dx) < 54 && Math.abs(dz) < 108
  if (wrongFloor && dist < 24)
    dist = Math.hypot(dist, station.top + (target.upper ? station.gallery : 0) + 1.72 - p.y)
  if (!wrongFloor && dist < (target.walkup ?? (target.canal ? 1.352 : target.stop != null ? 4.82 : 18))) {
    target = null
    node.hidden = true
    navigatorControl?.draw(null)
    say('Destination reached')
    return
  }
  const walk = navigatorControl?.bearing(target)
  const floor = wrongFloor && dist < 110 ? (target.upper ? ' · Upper Gallery' : ' · Ground floor') : ''
  const detail = (target.name || 'Waypoint') + floor + ' · ' + distanceTo(walk?.remaining ?? dist) + ' ×'
  if (!node.querySelector('.wayArrow')) {
    node.innerHTML = '<span class="wayArrow">' + icon('point') + '</span><span class="wayLabel"></span>'
  }
  const label = node.lastElementChild
  if (label.textContent !== detail) label.textContent = detail
  node.classList.toggle('onPavement', !!walk)
  node.firstElementChild.style.transform = 'rotate(' + (walk?.angle ?? angle) + 'rad)'
  node.hidden = false
}
function diveHint() {
  return matchMedia('(pointer:coarse)').matches
    ? 'Swim · ↑ rise · ↓ descend · » boost · Lamp for light'
    : 'Swim with WASD · E / Q rise and dive · Z lamp · X surface'
}
function bookmark() {
  if (p.pod?.gate) return { ...terminalDoor, alt: 0 }
  return {
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    alt: p.mode === 'fly' ? Math.max(1, p.y - Math.max(0, ground(p.x, p.z))) : 0,
    rail: p.mode === 'rail' ? { ...p.rail } : null,
    aerostat: saveBalloon(p),
    roadway: roadPhoto(p),
    tram: tramRecall(p),
    streetcar: saveRide(p),
    plane: p.plane ? saveFlight(p) : null,
    boat: p.mode === 'boat',
    dive: p.dive ? -p.y : null,
    storey: storey(p),
    pod: p.pod ? savePod(p) : null,
    deck: p.deck?.id,
    upper: inGallery(p) || undefined,
    ...suiteBookmark(p),
    name: nearby().label,
    ...p.scope?.back,
    ...p.cafeSeat?.from,
  }
}
function boardingPoint() {
  if (p.pod) return p.pod.home || places[10]
  return {
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    boat: p.mode === 'boat',
    dive: p.dive ? -p.y : null,
    storey: storey(p),
    rail: p.mode === 'rail' ? { ...p.rail } : null,
    aerostat: saveBalloon(p),
    roadway: roadPhoto(p),
    tram: tramRecall(p),
    streetcar: saveRide(p),
    plane: p.plane ? saveFlight(p) : null,
    deck: p.deck?.id,
    upper: inGallery(p) || undefined,
    ...suiteBookmark(p),
    alt: p.mode === 'fly' ? Math.max(0.2, p.y - Math.max(0, ground(p.x, p.z))) : 0,
    ...p.scope?.back,
    ...p.cafeSeat?.from,
  }
}
export function visit(v) {
  const back = v.pod ? boardingPoint() : null
  if (v.x === consolePin.x && v.z === consolePin.z && innerWidth < innerHeight) {
    const at = labPoint(0, 1.27)
    landAt(at.x, at.z, v.yaw, -0.112)
  } else landAt(v.x, v.z, v.yaw, v.pitch, v.alt)
  if (v.roadway && recallRoad(p, v.roadway, () => mode('drive'), blocked)) {
    p.zoom = 1
    return
  }
  if (v.upper) p.y = station.top + station.gallery + 1.72
  if (v.pod) {
    placeExplorer(p, v.pod, v.pod.terminal ? terminalDoor : back)
    if (v.pod.terminal) p.pod.terminal = true
    return
  }
  if (v.aerostat) startBalloon(p, v.aerostat)
  else if (v.plane && ports[v.plane.port]) boardFloat(p, ports[v.plane.port], v.plane)
  else if (v.streetcar) restoreRide(p, v.streetcar)
  else if (v.tram) boardTram(p, v.tram.from, v.tram)
  else if (v.rail) board(p, v.rail)
  else if (v.deck) recallDeck(p, v.deck, v.loft)
  else if (v.boat) launch(p, true)
  else if (v.dive && Number.isFinite(v.dive)) submerge(v.dive, true)
  else if (v.storey && p.mode === 'walk') p.y += rise + 0.51
  p.zoom = 1
}
function openMap(local = null) {
  let control, schedule
  const host = $('destinations')
  host.replaceChildren()
  for (let [i, v] of places.entries()) {
    const b = document.createElement('button')
    b.innerHTML =
      '<span>' +
      pad(i + 1) +
      '</span><img alt="" width="64" height="36" draggable="false"><div>' +
      v.name +
      '<small>' +
      v.kind +
      '</small></div>'
    b.querySelector('img').src = landmarkData[i]
    b.onclick = () => control.choose(v, true)
    host.append(b)
  }
  function selected(v) {
    choice = v
    for (const [i, q] of places.entries()) {
      const b = host.children[i]
      b.classList.toggle('chosen', v === q)
      b.setAttribute('aria-pressed', String(v === q))
    }
    let d = Math.hypot(wrap(v.x - p.x), v.z - p.z)
    let name = v.name || 'Custom drop'
    let dist = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'
    text('selected', v.pod ? name + ' · Exterior' : name + ' · ' + dist)
    let terrain = ground(v.x, v.z)
    let level =
      v.deck === 'helios'
        ? '14,460 m'
        : v.deck === south.id
          ? '4,560 m'
          : v.deck === gallery.id
            ? '9,380 m'
            : terraces.some((d) => d.id === v.deck)
              ? '1,056 m'
              : terrain < 0
                ? 'Lake'
                : Math.round(terrain).toLocaleString('en-US') + ' m'
    if (v.dive) level = 'Dive · ' + v.dive.toFixed(1) + ' m'
    if (v.vehicle != null) level = 'Beside the door · X to drive'
    if (v === balloonPin) level = '612 m line · X to board'
    if (v.air != null)
      level =
        (distanceLeft(v.air) / 1000).toFixed(1) +
        ' km circuit' +
        (p.plane?.port === v.air ? ' · Home dock' : ' · X to board')
    if (v.zenith != null) level = 'To ' + terminal(1 - v.zenith) + ' · 34.5 km · X to board'
    if (v === exchange) level = 'Glass Quarter · ' + totalDays + ' outings'
    if (v.trade != null && v.civic) level = v.kind + ' · ' + v.address
    if (v.guildId != null) level = 'Guild Rooms · X for the lift'
    if (v.stop != null) level = stopTime(p, v.stop)
    if (v.outing != null) level = outingsList()[v.outing]?.area || v.kind
    if (v.hike) level = 'Woodland · 2.12 km circuit'
    if (v.shopWindow) level = 'Shop window · Street view'
    if (v.hamlet) level = v.kind + ' · Street view'
    if (v.fair) level = v.local ? 'X at the attraction' : 'Fair entrance · Select a ride on the map'
    if (v.canal) level = v.hint || (v.local ? v.kind : 'Port Aurora  ·  32 islands')
    if (v.granary) level = v.kind + ' · ' + v.town
    if (v.plot) level = v.roof ? 'Entrance + roof garden' : 'Street entrance'
    if (v.skywalk) level = 'Roof walk · ' + Math.round(v.spanLength) + ' m · X for lobby'
    let alt = v.alt ? ' · Fly +' + v.alt + ' m' : ''
    if (v.express || v.roadway) level = 'Motorway · ' + (v.span != null ? 'Bridge' : 'On the deck')
    schedule =
      v.skywalk ||
      v.express ||
      v.roadway ||
      v.zenith != null ||
      p.tram ||
      p.streetcar ||
      (p.plane && v.air != null)
        ? null
        : cityPair(p, v)
          ? cityDrive(p, v)
          : itinerary(p, v)
    $('roadTrip').disabled = !schedule && !v.express
    text('roadTrip', v.express ? 'Cruise' : 'Drive')
    $('roadTrip').title = v.express
      ? 'Start the car here'
      : schedule
        ? 'Automatic drive · ' +
          distanceTo(schedule.total) +
          ' by road, ' +
          distanceTo(schedule.walk) +
          ' from drop-off'
        : 'Select a surface destination farther away'
    const road = schedule ? ' · ' + distanceTo(schedule.total) + ' by road' : ''
    text('survey', v.pod ? 'Survey craft · R to orbit' : level + (schedule ? road : alt))
    text('target', v.pod ? 'Cabin view' : 'Set bearing')
    text('travel', v.express ? 'Walk here' : v.dive ? 'Dive here' : v.pod ? 'Free flight' : 'Travel here')
    $('findChoice').title = 'Zoom to ' + name
    return schedule
  }
  let home =
    p.dive && Math.hypot(p.x - swimSite.x, p.z - swimSite.z) < 225
      ? swimSite
      : p.pod
        ? exteriorSite
        : p.deck === helios
          ? places[9]
          : p.deck === gallery
            ? places[10]
            : p.deck === south
              ? terminalDoor
              : places.find(
                  (v) =>
                    (!v.skywalk || p.deck?.link?.id === v.skywalk) &&
                    v.deck !== 'helios' &&
                    Math.hypot(wrap(p.x - v.x), p.z - v.z) < 750,
                )
  if (p.plane || atFloat(p)) home = ports[p.plane?.port ?? atFloat(p).index].pin
  else if (p.aerostat || atBalloon(p)) home = balloonPin
  else if (p.tram) home = tramPins[1 - p.tram.from]
  else if (atTram(p) >= 0) home = tramPins[atTram(p)]
  if (p.mode === 'walk' && !p.deck && Math.hypot(p.x - places[21].x, p.z - places[21].z) < 65)
    home = places[21]
  if (p.mode === 'walk' && !p.deck && trailLocation(p.x, p.z)) home = trailhead
  const street = p.deck?.atrium ? p.deck : p.mode === 'walk' && !p.deck ? nearbyPlot(p.x, p.z) : null
  if (
    street &&
    Math.abs(p.z - street.b) < street.depth + 12 &&
    Math.abs(p.x - street.a) < street.width + 4
  ) {
    home = places.find((q) => q.plot === street.id) || shopPin(street, p.z > street.b ? 1 : -1)
  }
  const own = {
    name: 'Here',
    aerostat: saveBalloon(p),
    roadway: roadPhoto(p),
    tram: tramRecall(p),
    streetcar: saveRide(p),
    plane: p.plane ? saveFlight(p) : null,
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    dive: p.dive ? -p.y : null,
    alt: p.mode === 'fly' ? Math.max(1, p.y - Math.max(0, ground(p.x, p.z))) : 0,
    deck: p.deck?.id,
    upper: inGallery(p) || undefined,
    ...suiteBookmark(p),
  }
  const borough = inBorough(p.x, p.z)
  if (borough && p.y < 591 && !p.pod && !p.rail && !p.tram && !p.plane) home = own
  if (inPort(p.x, p.z) && p.y < 730 && !p.pod && !p.rail && !p.tram && !p.plane)
    home = places.find((q) => q.canal)
  const initial = local?.outing != null ? local : local ? home || own : target || home || own
  const view =
    local ||
    (!p.pod && inBorough(initial.x, initial.z) && !initial.deck
      ? {
          x: initial.x,
          z: initial.z,
          pinned: initial === target,
          zoom: initial.shopId != null || initial.guildId != null ? 249 : 108,
        }
      : null)
  control = chart({
    U,
    p,
    places,
    initial,
    selected,
    local: view,
  })
  $('roadTrip').onclick = () => {
    if (choice.express) return roadBook.fast(choice)
    if (!schedule) return
    target = choice
    driveTo(schedule)
    menu.close()
    say(
      schedule.civic
        ? 'City route · Steer or brake to take over'
        : 'Auto drive · Steer or brake to take over',
    )
  }
  $('target').onclick = () => {
    if (p.cruise?.guide) p.cruise = null
    if (choice.pod) {
      target = null
      visit(choice)
      p.pod.cabin = true
      menu.close()
      say('Survey cabin · R orbit · C view · X return')
      return
    }
    if (p.pod) visit(p.pod.home || places[10])
    target = choice
    menu.close()
    say(
      navigatorControl?.bearing(target)
        ? 'Follow the dotted line · Select the bearing to clear'
        : 'Bearing set · Select the marker to clear',
    )
  }
  const selector = $('saveName')
  const updateRecall = () => {
    text('recall', locations.items.length > 1 ? 'Recall ' + pad(locations.index + 1) : 'Recall')
    $('recall').disabled = !locations.current
    selector.selectedIndex = locations.index
    selector.title = locations.current ? 'Recall ' + locations.current.name : 'Choose a saved position'
  }
  function savedStatus() {
    selector.hidden = !locations.current
    selector.replaceChildren()
    for (const [i, place] of locations.items.entries()) {
      const distance = Math.hypot(wrap(place.x - p.x), place.z - p.z)
      const level = place.dive ? -place.dive : place.aerostat?.line || place.alt
      const where = place.pod
        ? 'Orbit'
        : place.roadway
          ? place.roadway.ticket
            ? 'Coach'
            : 'Motorway'
          : level
            ? Math.round(level) + ' m'
            : distanceTo(distance)
      const prefix = locations.durable ? 'Saved ' : 'Session '
      selector.add(new Option(prefix + pad(i + 1) + ' · ' + place.name + ' · ' + where, String(i)))
    }
    updateRecall()
  }
  selector.onchange = () => {
    locations.pick(selector.selectedIndex)
    updateRecall()
  }
  $('save').onclick = () => {
    locations.add(bookmark())
    savedStatus()
  }
  $('recall').onclick = () => {
    const saved = locations.current
    if (saved) {
      target = null
      visit(saved)
      menu.close()
      say('Returned to ' + saved.name)
    }
  }
  savedStatus()
  $('travel').onclick = () => {
    target = null
    visit(choice)
    menu.close()
    say(
      p.deck === south
        ? 'South Terminal · X at the rail to launch'
        : p.dive
          ? diveHint()
          : choice.pod
            ? 'Survey craft · Orbit for automatic flight · Return to come back'
            : choice.name || 'Aerial view · G to land',
    )
  }
}
let tapeWidth = -1,
  tapeYaw = -15,
  tapeHeading = null
function compass(guide) {
  const tape = $('tape')
  const width = Math.min(360, Math.floor(innerWidth * 0.34))
  // A stationary compass should not upload a new canvas every frame.
  if (tapeWidth === width && Math.abs(tapeYaw - p.yaw) < 0.00024 && tapeHeading === guide?.hdg) return
  tapeWidth = width
  tapeYaw = p.yaw
  tapeHeading = guide?.hdg
  if (tape.width !== width * 2) tape.width = width * 2
  const c = tape.getContext('2d')
  c.setTransform(1, 0, 0, 1, width - 360, 0)
  c.clearRect(0, 0, 720, 90)
  c.font = 'bold 22px Arial'
  c.textAlign = 'center'
  let a = mod((p.yaw * 180) / Math.PI, 360)
  for (let i = Math.floor((a - 65) / 5) * 5; i <= a + 65; i += 5) {
    let x = 360 + (i - a) * 5.5
    c.fillStyle = '#ffffffbb'
    c.fillRect(x, 12, 2, i % 15 === 0 ? 16 : 8)
    if (i % 15 === 0) {
      c.fillStyle = '#fff'
      c.fillText(
        i % 45 === 0 ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][mod(i / 45, 8)] : mod(i, 360),
        x,
        59,
      )
    }
  }
  c.fillStyle = '#ffd07c'
  c.beginPath()
  c.moveTo(350, 85)
  c.lineTo(370, 85)
  c.lineTo(360, 69)
  c.fill()
  headingStrip(c, guide)
}
const text = (id, s) => {
  if ($(id).textContent !== String(s)) $(id).textContent = s
}
function orderHUD() {
  const show =
    !!p.errand &&
    inDistrict(p) &&
    !p.deck &&
    (p.mode === 'walk' || p.mode === 'bike') &&
    !p.match &&
    !p.derby
  const node = $('errand')
  const dispatch = deliveryGuide(p)
  const plate = !dispatch && photoClub?.direction()
  const before = node.classList.contains('onroll')
  const meal = !plate && !dispatch && !show && guidance(p)
  const wasPicnic = node.classList.contains('supper')
  if (before !== !!plate || wasPicnic !== !!meal) {
    node.classList.toggle('onroll', !!plate)
    const cancel = $('cancelOrder')
    node.classList.toggle('supper', !!meal)
    const title = $('orderLine')
    title.classList.toggle('openList', !!meal)
    if (meal) {
      title.tabIndex = 0
      title.setAttribute('role', 'button')
      title.setAttribute('aria-label', 'View picnic invitations')
      title.title = 'View picnic invitations (4)'
    } else {
      for (let attr of ['tabindex', 'role', 'aria-label', 'title']) title.removeAttribute(attr)
    }
    cancel.setAttribute(
      'aria-label',
      meal ? 'Return basket' : plate ? 'Pause photo walk' : 'Cancel delivery',
    )
    cancel.title = cancel.getAttribute('aria-label') + ' (Backspace)'
  }
  node.classList.toggle('focused', !!plate?.aligned)
  node.hidden = !show && !dispatch && !plate && !meal
  if (meal) {
    node.classList.remove('postal')
    text('errandFrom', meal.kind)
    text('errandCount', meal.count + ' / 3')
    text('errandName', meal.title)
    text('errandDistance', ' · ' + Math.round(meal.d) + ' m')
    $('errandArrow').style.transform = 'rotate(' + meal.angle + 'rad)'
    return
  }
  if (plate) {
    node.classList.remove('postal')
    text('errandFrom', 'Lucent')
    text('errandName', plate.name)
    text('errandCount', plate.count + ' / 4')
    text('errandDistance', ' · ' + (plate.clue || Math.round(plate.d) + ' m'))
    $('errandArrow').style.transform = 'rotate(' + plate.angle + 'rad)'
    return
  }
  if (node.hidden) return
  const q = dispatch || orderDestination(p)
  const label = dispatch ? dispatch.name : q.model ? shopLabel(q.model) + ' · ' + q.title : q.title
  node.classList.toggle('postal', !!dispatch)
  text('errandFrom', dispatch ? dispatch.sender || 'Daily Arc' : 'Orbit café')
  text('errandName', label)
  text('errandCount', dispatch ? dispatch.count + ' / ' + dispatch.pieces : p.errand.count + ' / 3')
  text('errandDistance', ' · ' + Math.round(q.d) + ' m')
  $('errandArrow').style.transform = 'rotate(' + q.angle + 'rad)'
}
function conversationHUD() {
  const d = speaker()
  const prompt = inReach() || !!d
  $('encounter').hidden = !prompt
  $('hello').hidden = !prompt
  if (!prompt) {
    $('neighbour').hidden = $('reply').hidden = true
    $('encounter').classList.remove('showing')
    text('neighbour', '')
    text('reply', '')
    return
  }
  $('encounter').classList.toggle('showing', !!d)
  $('hello').disabled = !!d?.pinned
  $('hello').firstElementChild.hidden = !!d?.pinned
  text('greeting', d ? (d.pinned ? 'Pinned · ' : 'Pin ') + d.place.name : 'Say hello')
  $('neighbour').hidden = $('reply').hidden = !d
  if (d) {
    text('neighbour', d.name)
    text('reply', d.words)
  }
}
// Resolve the location from the player, even if a second map action
// runs before the frame after a jump. Photos, saves and the HUD agree.
function nearby() {
  let h = ground(p.x, p.z)
  let v = reserve(p.x, p.z)
    ? places[12]
    : places.find(
        (v) =>
          !v.plot &&
          !v.skywalk &&
          (v.deck !== 'helios' || p.y > 13400) &&
          Math.hypot(wrap(v.x - p.x), v.z - p.z) < 720,
      )
  if (Math.abs(p.z - places[21].z) < 99 && Math.abs(p.x - places[21].x) < 131) v = places[21]
  let i = Math.floor((p.x / C + 0.5) * 16),
    j = Math.floor((p.z / L + 0.5) * 16)
  let name =
    v?.name ||
    [
      'Aspen',
      'Grey',
      'Arden',
      'Calder',
      'Ash',
      'Star',
      'Coral',
      'Cedar',
      'Vista',
      'Amber',
      'Eden',
      'Hale',
      'Juno',
      'Laurel',
      'Quartz',
      'Nova',
    ][i] + (h < 1 ? ' Basin' : h > 220 ? ' Range' : woods(p.x, p.z) > 0.58 ? ' Grove' : ' Valley')
  const pier = piers.find((d) => Math.hypot(p.x - d.x, p.z - d.z) < 113)
  const cafe = nearCafe(p),
    home = addressAt(p),
    airDock = atFloat(p),
    onLawn = atBalloon(p)
  const road = playerOnRoad(p)
  const site = () => {
    if (road) return roadLocation(road)
    if (p.plane) return ports[p.plane.port].field + ' Air'
    if (p.tram) return tramTitle
    if (p.aerostat) return 'Observation balloon'
    if (p.dive)
      return Math.hypot(p.x - swimSite.x, p.z - swimSite.z) < 225
        ? swimSite.name
        : p.y < -52
          ? 'Deep water'
          : pier?.name || name
    const neighborhood = bellName(p)
    if (neighborhood) return neighborhood
    if (insideLaunch(p)) return south.name
    if (p.pod) {
      const gate = p.pod.gate
      return gate?.inbound ? south.name : gate?.tube > 0.05 ? 'Launch 03' : 'Meridian orbit'
    }
    if (onLawn) return balloonPin.name
    if (airDock) return airDock.pin.name
    if (p.deck?.link && !p.lift && over(p.deck.link, p.x, p.z)) return p.deck.link.name
    if (p.deck?.atrium) return p.lift ? 'Garden lift' : 'Roof garden'
    const hall = activePlot(p) || approach(p)
    if (hall) return hall.name
    if (home) return home.name
    if (includesMarket(p, 3.8)) return marketPin.name
    if (p.mode === 'walk' && !p.deck) {
      const trail = trailLocation(p.x, p.z)
      if (trail) return trail
    }
    if (inLab(p)) return 'Signal room'
    if (cafe) return cafe.name
    if (p.mode === 'rail') return lines[p.rail.line]
    if (p.deck === helios || p.deck === gallery || p.deck === south || p.deck?.railside) return p.deck.name
    if (p.y < h + 519) {
      const village = villageOf(p.x, p.z)
      if (village) return townName(village)
    }
    return p.y > 13200 ? 'Solar spine' : pier?.name || name
  }
  return { i, j, home, airDock, onLawn, label: site(), road }
}
const metresHUD = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export function hud(dt) {
  guideBook?.watch(dt)
  navigatorControl?.draw(target)
  if (p.pastime || p.yard) roadBook?.cue.hide()
  if (p.pastime) return p.pastime.display?.()
  if (tabletop?.open()) {
    tabletop.display()
    if (p.yard) return
  }
  if (p.chimes) musical?.display()
  orderHUD()
  conversationHUD()
  derbyHUD(p)
  matchHUD(p)
  const guide = airReading(p, settings)
  compass(guide)
  horizon($('horizon'), guide)
  pin()
  const { i, j, home, airDock, onLawn, label, road } = nearby()
  roadBook?.draw(road)
  const cityLabel = label !== 'Bellwether' && p.y < 221 && inBorough(p.x, p.z)
  text(
    'sector',
    road
      ? milepost(road)
      : guide
        ? guide.height
        : (cityLabel ? 'Bellwether · ' : 'Sector ') + String.fromCharCode(65 + i) + ' ' + pad(j + 1),
  )
  text('place', label)
  const order = offering(p)
  const refreshment = seating(p),
    sign = nearDirectory(p),
    chair = available(p)
  const deep = !!p.dive,
    canDive = nearLake(p)
  const cycling = p.mode === 'bike'
  let towing = p.mode === 'tractor',
    farm = byTractor(p)
  let view = nearCafe(p, 1.7) ? null : deckAction(p),
    boat = p.mode === 'boat',
    launchable = nearWater(p)
  const lamp = home && wallSwitch(p)
  const set = home && remote(p)
  const watching = set && p.cafeSeat
  const nearSet = set && !p.cafeSeat
  const print = nearestPrint(p)
  const rental = byCar(p) || (p.mode === 'drive' && p.borrow && Math.abs(p.v) < 1.251 && !p.cruise)
  const scopeDesk = tuningPosition(p)
  const court = nearestCourt(p)
  const rung = ladder(p),
    plate = battingSpot(p)
  const dock = atTram(p)
  const plane = p.plane
  const letter = atPost(p)
  const balloon = p.aerostat
  const local = !onRun(p) && photoClub?.ready() ? { label: 'Take photo' } : bellAction(p, settings)
  const onCoach = p.cruise?.passenger
  const dog = walkAction(p)
  $('elevator').hidden =
    !dog &&
    !onCoach &&
    !local &&
    !balloon &&
    !onLawn &&
    !letter &&
    !plane &&
    !airDock &&
    !order &&
    !p.tram &&
    dock < 0 &&
    !rental &&
    print < 0 &&
    !nearSet &&
    !lamp &&
    !deep &&
    !scopeDesk &&
    !chair &&
    !court &&
    !cycling &&
    !p.pod &&
    !view &&
    !p.scope &&
    telescope(p) === undefined &&
    !boat &&
    !launchable &&
    !farm &&
    !rung &&
    !plate &&
    !refreshment &&
    !sign
  if (onCoach) text('liftlabel', onCoach.standing ? 'Sit ' + ticket(closeSeat(onCoach)) : 'Aisle')
  else if (local) text('liftlabel', local.label)
  else if (departure(p)) text('liftlabel', 'Launch')
  else if (p.pod?.terminal) text('liftlabel', p.pod.gate ? 'Return' : 'Dock')
  else if (view === south && refreshment) text('liftlabel', p.cafeSeat ? 'Stand up' : 'Sit')
  else if (view === south)
    text(
      'liftlabel',
      p.lift ? 'Skip ride' : p.deck ? 'Ground lift' : p.mode === 'fly' ? 'Land here' : 'Terminal lift',
    )
  else if (balloon || onLawn)
    text('liftlabel', balloon ? (balloon.line > 0.03 ? 'Return' : 'Step out') : 'Balloon')
  else if (plane || airDock) text('liftlabel', plane ? 'Return' : 'Floatplane')
  else if (p.tram) text('liftlabel', p.tram.seat >= 0 ? 'Stand up' : 'Sit')
  else if (dock >= 0) text('liftlabel', 'Board tram')
  else if (deep) text('liftlabel', 'Surface')
  else if (rental) text('liftlabel', p.mode === 'drive' ? 'Park car' : 'Get in')
  else if (letter) text('liftlabel', mail.open ? 'Read mail' : 'Open mail')
  else if (print >= 0) text('liftlabel', 'View print')
  else if (nearSet) text('liftlabel', tv.on ? 'TV off' : 'TV on')
  else if (lamp) text('liftlabel', light(lamp) ? 'Lights off' : 'Lights on')
  else if (scopeDesk) text('liftlabel', radio.active ? 'Next signal' : 'Listen')
  else if (chair)
    text('liftlabel', p.rail.seated ? 'Stand up' : 'Sit · ' + String(chair.number + 1).padStart(2, '0'))
  else if (court) text('liftlabel', p.match ? 'Leave game' : 'Play tennis')
  else if (cycling) text('liftlabel', 'Dismount')
  else if (p.pod) text('liftlabel', 'Return')
  else if (sign) text('liftlabel', 'Local map')
  else if (order) text('liftlabel', order.text)
  else if (refreshment)
    text(
      'liftlabel',
      p.cafeSeat
        ? 'Stand up'
        : refreshment.spot.quayside
          ? refreshment.spot.quayside
          : refreshment.spot.swing
            ? 'Porch swing'
            : refreshment.spot.suite
              ? refreshment.spot.index === 3
                ? 'Sit in armchair'
                : 'Sit on sofa'
              : refreshment.spot.terrace != null && p.picnic?.list.length === 3
                ? 'Serve picnic'
                : refreshment.spot.market
                  ? 'Take a seat'
                  : refreshment.spot.sofa
                    ? 'Sit on sofa'
                    : refreshment.spot.rail || refreshment.spot.trail
                      ? 'Sit on bench'
                      : refreshment.spot.bar
                        ? 'Sit at bar'
                        : 'Window seat',
    )
  else if (plate) text('liftlabel', 'Batting practice')
  else if (rung) text('liftlabel', rung === 2 ? 'Skip climb' : rung > 0 ? 'Climb to loft' : 'Climb down')
  else if (farm) text('liftlabel', towing ? 'Park' : 'Drive tractor')
  else if (boat || launchable) text('liftlabel', boat ? 'Return to pier' : 'Launch skiff')
  else if (p.scope || telescope(p) !== undefined)
    text(
      'liftlabel',
      p.scope
        ? 'Step away'
        : p.deck?.railside
          ? 'Watch trains'
          : p.deck?.observatory
            ? 'Field glass'
            : 'Telescope',
    )
  else if (view?.observatory)
    text(
      'liftlabel',
      p.lift ? 'Skip ride' : p.deck ? 'Street lift' : p.mode === 'fly' ? 'Land in garden' : 'Dawn express',
    )
  else if (view?.atrium)
    text(
      'liftlabel',
      p.lift
        ? 'Skip ride'
        : p.deck
          ? 'Lobby'
          : p.mode === 'fly'
            ? view.link && over(view.link, p.x, p.z)
              ? 'Land on bridge'
              : 'Land on roof'
            : view.link
              ? 'Bridge lift'
              : 'Roof garden',
    )
  else if (view?.railside)
    text(
      'liftlabel',
      p.lift ? 'Skip ride' : p.deck ? 'Ground lift' : p.mode === 'fly' ? 'Land on terrace' : 'Rail lift',
    )
  else if (view === gallery)
    text(
      'liftlabel',
      p.lift ? 'Skip ride' : p.deck ? 'Ground lift' : p.mode === 'fly' ? 'Land in hall' : 'Cassini lift',
    )
  else if (view === helios)
    text('liftlabel', p.mode === 'fly' ? 'Land on ring' : p.belt ? 'Step off' : 'Glide')
  else if (view)
    text(
      'liftlabel',
      p.lift
        ? 'Skip ride'
        : p.deck
          ? 'Street level'
          : view === undefined
            ? 'Lift'
            : view.id === 'solstice'
              ? 'Skybridge lift'
              : 'Observation lift',
    )
  else if (dog) text('liftlabel', dog.label)
  text('orbiter', p.pod ? 'Return to habitat' : 'Survey flight')
  text('diving', deep ? 'Surface' : canDive ? 'Dive here' : 'Sunfish Shoal')
  text('skiff', boat ? 'Return to pier' : 'Lake skiff')
  text('bicycle', cycling ? 'Dismount' : 'Bicycle')
  document.body.classList.toggle('pedalling', cycling)
  document.body.classList.toggle('freeFlight', p.mode === 'fly' && !p.pod)
  document.body.classList.toggle('approaching', p.mode === 'fly' && !p.pod && !$('elevator').hidden)
  document.body.classList.toggle('hired', p.mode === 'drive' && !!p.borrow)
  document.body.classList.toggle('onrail', p.mode === 'rail')
  document.body.classList.toggle('ontram', !!p.tram || !!p.streetcar)
  document.body.classList.toggle('electric', !!p.streetcar)
  document.body.classList.toggle('inflight', !!plane || !!balloon)
  document.body.classList.toggle('pilot', !!(plane && !plane.outside))
  document.body.classList.toggle('inlift', !!p.lift)
  document.body.classList.toggle('ontrail', canHike(p) || !!p.deck)
  document.body.classList.toggle('atsea', boat || towing)
  document.body.classList.toggle('diver', deep || canDive)
  document.body.classList.toggle('helming', boat)
  $('overboard').hidden = !boat
  text('alt', metresHUD.format(Math.round(p.y) || 0) + ' m')
  text(
    'coords',
    (Math.abs(p.x) / 1000).toFixed(2) +
      (p.x >= 0 ? ' E' : ' W') +
      '  ' +
      (Math.abs(p.z) / 1000).toFixed(2) +
      (p.z <= 0 ? ' N' : ' S'),
  )
  text(
    'climate',
    rainy(settings.weather) && U.snowfall.value > 0.61
      ? 'Snow'
      : $('weather').options[settings.weather].text,
  )
  if (p.pod) {
    const q = p.pod
    text('sector', 'EXTERIOR   /   SURVEY')
    text('alt', q.clearance.toFixed(q.clearance < 10 ? 2 : 1) + ' km clear')
    text('coords', Math.hypot(q.x, q.y, q.z).toFixed(1) + ' km from centre')
    text('climate', 'Orbit')
    if (q.gate) {
      const g = q.gate
      text(
        'sector',
        g.stage.toUpperCase() + '  /  ' + Math.floor(g.seconds / 60) + ':' + pad(g.seconds % 60),
      )

      text('alt', Math.round(g.speed) + ' m/s')
      text(
        'coords',
        g.distance < 1000 ? Math.round(g.distance) + ' m' : (g.distance / 1000).toFixed(2) + ' km',
      )
      text('climate', g.inbound ? 'Arrival' : 'Departure')
    }
  }
  if (insideLaunch(p)) {
    text('sector', departure(p) ? 'SURVEY CRAFT   /   03' : 'SOUTH   /   DEPARTURES')

    text('climate', '0.70 g')
  }
  if (deep) {
    text(
      'sector',
      (innerHeight <= 540 ? (-p.y).toFixed(1) + ' m' : 'DIVE') +
        '   /   ' +
        Math.floor(p.dive.time / 60) +
        ':' +
        pad(Math.floor(p.dive.time % 60)),
    )

    text('alt', (-p.y).toFixed(1) + ' m deep')
    text('coords', p.dive.clearance.toFixed(1) + ' m clear')
    text('climate', Math.round(p.dive.metres) + ' m swum')
  }
  if (balloon) {
    const q = balloon
    const move =
      q.rate > 0.11 ? 'Ascending' : q.rate < -0.11 ? 'Descending' : q.line < 0.01 ? 'Moored' : 'Holding'
    text('sector', 'HAVEN   /   ' + move.toUpperCase())

    text('alt', Math.round(q.pose.height) + ' m up')
    text('coords', Math.abs(q.rate).toFixed(1) + ' m/s')
    text('climate', Math.round(q.line) + ' m of line')
    if (q.arrival) {
      say(q.arrival === 'top' ? 'At the top · R to descend' : 'Moored · X to step out')
      delete q.arrival
    }
  }
  lineHUD(p, text)
  $('tramSeat').hidden = !p.streetcar
  if (p.streetcar) {
    const q = p.streetcar,
      e = q.event
    text('seatWord', q.training?.active ? 'Bell' : q.seat >= 0 ? 'Stand' : 'Sit')
    $('tramSeat').disabled = !!(q.transfer || q.sit)
    const s = Math.ceil(e.dwell ? e.departure : e.eta)
    const tim = Math.floor(s / 60) + ':' + pad(s % 60)
    text('sector', 'LINE 1  /  CAR ' + (151 + q.id))
    text('place', e.dwell ? e.here.name : e.next.name)
    text('alt', (e.dwell ? 'Leaving in ' : 'Arriving in ') + tim)
    text('coords', q.seat >= 0 ? 'Seat ' + (1 + q.seat) : ['Saloon', 'Cab view', 'Outside'][q.view])
    text(
      'climate',
      q.ticket != null
        ? 'Stop · ' + platforms[q.ticket].name
        : e.dwell
          ? 'To ' + e.next.name
          : 'From ' + e.here.name,
    )
  }
  cabHUD(p, text)
  if (p.tram) {
    const q = p.tram,
      t = Math.max(0, Math.ceil(totalTime - q.age))
    text(
      'sector',
      'TO ' + terminal(1 - q.from).toUpperCase() + '  /  ' + Math.floor(t / 60) + ':' + pad(t % 60),
    )

    text('coords', (q.pose.distance / 1000).toFixed(1) + ' km')
    text('climate', q.pose.gravity.toFixed(2) + ' g')
  }
  let moored = false
  if (plane) {
    const pier = ports[plane.port],
      speed = Math.round(p.v * 1.94384)
    const km = Math.hypot(wrap(p.x - pier.x), p.z - pier.z) / 1000
    moored = km < 0.0023 && p.v < 1.3 && !plane.air
    const distance = plane.course === null ? km : distanceLeft(plane.port, plane.course) / 1000
    text(
      'sector',
      'LARK 08   /   ' +
        (plane.protect
          ? plane.protect
          : plane.course !== null
            ? 'Circuit'
            : p.cruise
              ? 'Cruise'
              : moored
                ? 'At dock'
                : plane.air
                  ? 'Flight'
                  : 'Taxi'),
    )

    text('alt', Math.round(plane.h) + ' m')
    text('coords', speed + ' kt · ' + Math.round(plane.power * 100) + '%')
    text('climate', distance.toFixed(1) + ' km ' + (plane.course === null ? 'to dock' : 'left'))
    if (plane.arrived != null) {
      delete plane.arrived
      say('Welcome back to ' + pier.field + ' · Return to step out')
    }
  }
  text('time', formatTime(settings.hour))
  text('hour', formatTime(settings.hour))
  text('rate', p.flySpeed + ' m/s')
  text('angle', settings.fov + '°')
  if (hud.mode !== p.mode)
    for (let m of ['walk', 'drive', 'rail', 'fly']) {
      $(m).classList.toggle('active', p.mode === m)
      $(m).setAttribute('aria-pressed', String(p.mode === m))
    }
  hud.mode = p.mode
  let driving = p.mode === 'drive'
  document.body.classList.toggle('driving', cycling || driving || towing || !!p.pod)
  document.body.classList.toggle('exterior', !!p.pod)
  document.body.classList.toggle('inpod', !!p.pod?.cabin)
  document.body.classList.toggle('incar', driving && p.driveCam === 0)
  $('cockpit').hidden =
    !balloon &&
    !plane &&
    !p.tram &&
    !p.streetcar &&
    !watching &&
    !deep &&
    !canDive &&
    !cycling &&
    !p.pod &&
    !driving &&
    !p.scope &&
    !towing &&
    !canHike(p)
  text(
    'changeview',
    p.cruise?.passenger
      ? 'Seat'
      : balloon
        ? balloon.outside
          ? 'Basket'
          : 'View'
        : plane
          ? plane.outside
            ? 'Cabin'
            : 'View'
          : p.streetcar
            ? ['Cab', 'View', p.streetcar.training?.active ? 'Cab' : 'Cabin'][p.streetcar.view]
            : p.tram
              ? p.tram.outside
                ? 'Cabin'
                : 'View'
              : watching
                ? tv.on
                  ? 'TV off'
                  : 'TV on'
                : deep
                  ? 'Lamp'
                  : boat
                    ? p.boat?.view
                      ? 'Helm'
                      : 'View'
                    : canDive
                      ? 'Dive'
                      : p.pod
                        ? p.pod.cabin
                          ? 'Clear'
                          : 'Cabin'
                        : p.scope?.rail
                          ? 'Next track'
                          : p.scope
                            ? 'Next view'
                            : towing
                              ? Math.cos(p.yaw - p.heading) < -0.2
                                ? 'Forward'
                                : 'Look back'
                              : 'View',
  )
  $('cockpit').style.color = deep && beamOn(p, U.day.value) ? 'var(--amber)' : ''
  const cameraName = p.cruise?.passenger
    ? 'Change coach seat or follow outside'
    : balloon
      ? balloon.outside
        ? 'Return to basket'
        : 'Show balloon exterior'
      : plane
        ? plane.outside
          ? 'Return to cockpit'
          : 'Show aircraft exterior'
        : p.streetcar
          ? [
              'Look over the controls',
              'Show car exterior',
              p.streetcar.training?.active ? 'Return to cab' : 'Return to your place',
            ][p.streetcar.view]
          : p.tram
            ? p.tram.outside
              ? 'Return to tram cabin'
              : 'Show tram exterior'
            : watching
              ? 'Switch television'
              : deep
                ? 'Toggle dive lamp'
                : boat
                  ? p.boat?.view
                    ? 'Return to helm'
                    : 'Show skiff exterior'
                  : canDive
                    ? 'Dive here'
                    : cycling
                      ? 'Change bicycle view'
                      : canHike(p)
                        ? p.footView
                          ? 'First-person view'
                          : 'Third-person view'
                        : p.scope
                          ? 'Change telescope target'
                          : p.pod
                            ? 'Toggle survey cabin'
                            : towing
                              ? 'Look behind the tractor'
                              : 'Change driving camera'
  if ($('cockpit').ariaLabel !== cameraName) $('cockpit').ariaLabel = cameraName
  $('ocular').hidden = !p.scope
  if (p.scope)
    text(
      'focal',
      p.scope.dawn
        ? p.scope.label + '   /   ' + p.scope.range + ' m'
        : p.scope.rail
          ? p.scope.label
          : opticsTargets[p.scope.index] + '    /    ' + (settings.fov / p.zoom).toFixed(1) + '°',
    )
  document.body.classList.toggle('scope', !!p.scope)
  $('bikeGauge').hidden = !cycling
  if (cycling) {
    text('bikeSpeed', Math.round(p.v * 3.6))
    text('gearNo', 'G' + (p.bike.gear + 1))
    text(
      'bikeTrip',
      p.bike.distance < 1000
        ? Math.floor(p.bike.distance) + ' m'
        : (p.bike.distance / 1000).toFixed(2) + ' km',
    )
  }
  $('speed').hidden =
    !p.streetcar &&
    !p.tram &&
    (cycling ||
      !!p.pod?.cabin ||
      (p.mode !== 'fly' &&
        p.mode !== 'rail' &&
        !boat &&
        !towing &&
        !(driving && (p.driveCam !== 0 || innerWidth <= 550))))
  const guidance = p.pod?.gate
  const speed = guidance
    ? Math.round(guidance.speed)
    : p.pod
      ? (p.v / 1000).toFixed(2)
      : Math.round(Math.abs(p.v) * 3.6)
  if ($('speed').firstElementChild.textContent !== String(speed))
    $('speed').firstElementChild.textContent = speed
  text('unit', guidance ? 'M/S' : p.pod ? 'KM/S' : 'KM/H')
  $('cruise').hidden = p.mode === 'walk'
  $('cruise').style.color = p.cruise || balloon?.auto ? 'var(--amber)' : ''
  text(
    'cruiselabel',
    p.trial
      ? 'End trial'
      : p.cruise?.passenger
        ? p.cruise.finished
          ? 'Alight'
          : 'Skip'
        : balloon
          ? balloon.auto
            ? 'Stop'
            : balloon.resume > 0
              ? 'Ascend'
              : 'Descend'
          : p.pod?.gate
            ? 'Skip'
            : plane
              ? p.cruise
                ? 'Manual'
                : moored
                  ? 'Circuit'
                  : 'Cruise'
              : p.streetcar
                ? p.streetcar.training?.active
                  ? 'End & skip'
                  : p.streetcar.ticket != null
                    ? 'Skip ride'
                    : 'Next stop'
                : p.tram
                  ? 'Skip ride'
                  : deep
                    ? p.cruise
                      ? 'Release'
                      : 'Glide'
                    : p.pod
                      ? p.cruise
                        ? 'Manual'
                        : 'Orbit'
                      : cycling
                        ? p.cruise?.path && p.cruise.wait
                          ? 'Waiting'
                          : p.cruise
                            ? 'Release'
                            : 'Assist'
                        : towing
                          ? p.cruise
                            ? 'Release'
                            : 'Hold speed'
                          : p.mode === 'rail'
                            ? 'Change view'
                            : p.cruise?.train
                              ? 'Release'
                              : p.cruise?.guide?.parked
                                ? 'Parked'
                                : p.cruise?.wait
                                  ? 'Waiting'
                                  : p.cruise?.guide
                                    ? 'Manual'
                                    : p.cruise
                                      ? 'Cruising'
                                      : 'Cruise',
  )
  $('up').hidden = !!p.streetcar || p.mode === 'rail'
  $('down').hidden = !balloon && !plane && !deep && p.mode !== 'fly'
}
