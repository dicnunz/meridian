// Real doorways, seats, moorings and switches. Look up the contact
// afresh when it is used, even if a frame has taken a long time.
import { p, blocked, mode, hire, submerge, resurface } from '../motion.js'
import { ladder, useLadder } from '../loft.js'
import { byTractor, mount } from '../tiller.js'
import { takeSeat, seating } from '../roastery.js'
import { telescope, useScope } from '../scope.js'
import { wrap, piers, jetty } from '../land.js'
import { byCar } from '../carshare.js'
import { still } from '../motors/alight.js'
import { streetAction } from '../borough/cornershop.js'
import { lineAction } from '../borough/lakeside/passage.js'
import { suiteAction } from '../borough/suites/visit.js'
import { storeAction, insideShop } from '../borough/stores/visit.js'
import { startRental } from '../borough/wheels.js'
import { leaveCycle } from '../cycle.js'
import { atTram, boardTram, tramSeat } from '../zenith.js'
import { available } from '../commute.js'
import { sitAboard } from '../transit.js'
import {
  deckAction,
  info,
  takeLift,
  helios,
  nearHelios,
  joinHelios,
  closeToHall,
  enterHall,
} from '../decks.js'
import { control as roomSwitch, toggleLight } from '../residence.js'
import { snapSwitch } from '../sound.js'
import {putIn,takeLine} from './keel/boarding.js'
import {boardAt} from './keel/pontoons.js'
import { launch, moor, clearBoat } from '../sailing.js'
import { berth, tieUp } from '../cays/skiff.js'
import { atFloat, ports } from '../airroute.js'
import { boardFloat } from '../flying.js'
import { atBalloon, balloonPin, startBalloon } from '../winch.js'
import { rackAction } from '../works/admission.js'
import { visit, places } from './links.js'

const task = (label, use, subtle = false) => ({ label, use, subtle })
const range = (spot) => Math.hypot(wrap(p.x - spot.x), p.z - spot.z)
const carDoor = () => hire()
// A prompt for getting out is momentary. The door stays operable.
export function facing(settings) {
  if (p.lift || p.climb || (p.slip && !p.slip.enter)) return null
  if (p.scope) return task('Step back', () => useScope(p, settings.fov), true)
  if (p.cafeSeat) return task('Stand', () => takeSeat(p), true)
  if (p.deck === helios)
    return task(
      p.belt ? 'Step off' : 'Step on',
      () => {
        p.belt = p.belt ? 0 : Math.sin(p.yaw) < 0 ? -1 : 1
        if (p.belt) p.z = 0
      },
      true,
    )
  if (p.plane) {
    const port = ports[p.plane.port]?.pin
    if (port && range(port) < 26 && p.y < 6 && Math.abs(p.v) < 2)
      return task('Step ashore', () => visit(port), true)
    return null
  }
  if (p.aerostat) {
    if (p.aerostat.line < 0.003) return task('Step out', () => visit(balloonPin), true)
    return null
  }
  if (p.tram) return task('Sit', () => tramSeat(p), true)
  if (p.streetcar) {
    const ride = lineAction(p)
    return ride && { ...ride, subtle: ride.label !== 'Step off' }
  }
  if (p.dive) return task('Surface', resurface, true)
  if (p.pod) return task('Dock', () => visit(p.pod.home || places[10]), true)
  if (p.mode === 'drive') {
    if (!still(p)) return null
    return task('Get out', p.borrow ? carDoor : () => mode('walk'), true)
  }
  if (p.mode === 'tractor') return Math.abs(p.v) < 0.9 ? task('Get out', () => mode('walk'), true) : null
  if (p.mode === 'bike') return task('Dismount', () => leaveCycle(p), true)
  if (p.mode === 'rail')
    return available(p) ? task(p.rail.seated ? 'Stand' : 'Sit', () => sitAboard(p), true) : null
  if (p.mode === 'boat') {
    if (Math.abs(p.v) > 2) return null
    const spot = tieUp(p) || moor(p)
    const d=spot&&piers.find(q=>q.name===spot.name)
    if(d){
      const landing=putIn(p,d,clearBoat)
      if(landing)return task('Moor',()=>{
         visit(spot)
         takeLine(p,landing)
      })
      return null
    }
    if (spot && range(spot) < 22) return task('Moor', () => visit(spot))
    return null
  }
  if (nearHelios(p)) return task('Step on', () => joinHelios(p))
  if (closeToHall(p)) return task('Enter', () => enterHall(p))
  if (p.mode === 'fly') return task('Land', () => mode('walk'), true)
  if (p.mode !== 'walk') return null
  const valve = rackAction(p)
  if (valve) return valve
  const car = byCar(p)
  if (car) return task('Get in', carDoor)
  const rung = ladder(p)
  if (rung) return task(rung > 0 ? 'Climb up' : 'Climb down', () => useLadder(p))
  if (byTractor(p)) return task('Get in', () => mount(p))
  if (telescope(p) !== undefined) return task('Look through', () => useScope(p, settings.fov))
  if (p.wet && p.y < 1.1) return task('Dive', submerge, true)
  const suite = suiteAction(p, settings)
  if (suite && (!p.deck || suite.label === 'Down to court')) return suite
  if (seating(p)) return task('Sit', () => takeSeat(p))
  if (p.deck?.suite) return null
  const line = lineAction(p)
  if (line) return line
  if (!insideShop(p)) {
    const shop = storeAction(p, settings)
    if (shop?.use) return shop
  }
  const rental = streetAction(p)
  if (rental?.cycle) return task('Ride', () => startRental(p, rental.cycle, blocked))
  const light = roomSwitch(p)
  if (light)
    return task('Lights', () => {
      const on = toggleLight(light)
      p.lightEvent = (p.lightEvent || 0) + 1
      snapSwitch(on)
    })
  const dock = atTram(p)
  if (dock >= 0) return task('Board tram', () => boardTram(p, dock))
  const lift = deckAction(p)
  if (lift) {
    const stop = info(lift)
    if (range(stop) < 6.8) return task(p.deck ? 'Go down' : 'Take lift', () => takeLift(p))
  }
  const air = atFloat(p)
  if (air && range(air.pin) < 10) return task('Board', () => boardFloat(p, air))
  if (atBalloon(p) && range(balloonPin) < 8) return task('Board', () => startBalloon(p))
  const landing = jetty(p.x, p.z)
  const onPier = landing && (!piers.includes(landing) || boardAt(p,landing))
  if (!p.deck && p.y < 9 && (berth(p) || onPier)) return task('Board skiff', () => launch(p))
  return null
}
