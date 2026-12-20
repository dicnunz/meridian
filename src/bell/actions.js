import { canalName, portAction } from '../cays/actions.js'
import { rideAction } from '../peach/ticket.js'
import { grounds } from '../peach/bearings.js'
import { nearestGame } from '../borough/gardens/pastimes.js'
import { activity } from '../borough/gardens/picnic.js'
import { lineAction } from '../borough/lakeside/passage.js'
import { suiteAction } from '../borough/suites/visit.js'
import { storeAction, insideShop } from '../borough/stores/visit.js'
import { springAction } from '../borough/dawn/reeds.js'
import { sunReader } from '../borough/dawn/hours.js'
import { streetAction } from '../borough/cornershop.js'
import { crossingAction } from '../borough/walkCall.js'
import { streetName } from '../borough/addresses.js'
import { barrel } from './section/bearing.js'
import { nearYard } from './yard/track.js'
import { atDesk as atReadingDesk } from './salon.js'
import { atLucent } from './lucent/walks.js'
import { dispatch } from './dispatch.js'
import { atPerformance } from './song/venue.js'
import { sample } from './market/taste.js'
import { trade } from './market/visit.js'
import { byWheel, actuation, turnWheel } from './pressure.js'
import { bell, inBorough, inGarden } from './survey.js'

export function localName(p) {
  const cay = canalName(p)
  if (cay) return cay
  if (grounds(p.x, p.z) && p.y < 254) return 'Peach Oaks Fair'
  if (p.streetcar) return 'Lakeside Line'
  if (p.deck?.suite) return p.deck.name
  if (p.deck?.observatory) return p.lift ? 'Dawn express' : 'Dawn Garden'
  if (!inBorough(p.x, p.z) || p.y > bell.top + 179) return null
  if (inGarden(p.x, p.z)) {
    if (p.y > bell.top + 22) return 'Bellwether Central'
    if (p.x - bell.x > 10.01 && p.y > bell.top + 5.87) return 'Upper Gallery'
    if (p.x - bell.x < -15.1) return 'Lakeside Line'
    return 'Palm Court'
  }
  return insideShop(p)?.v.name || streetName(p)
}
export function action(p, settings) {
  if (p.tasting) return sample(p) || null
  if (!inBorough(p.x, p.z)) return rideAction(p) || portAction(p, settings)
  if (p.deck?.suite) return suiteAction(p, settings) || null
  if (p.deck?.observatory) return sunReader(p, settings) || springAction(p)
  // The ticket punch is inside the boarding zone. On an active
  // delivery, let the guard take the parcel before offering a ride.
  const sending = dispatch(p)
  if (sending && p.courier) return sending
  const line = lineAction(p)
  if (line) return line
  if (sending) return sending
  if (byWheel(p)) {
    const open = actuation(p.now).active
    return {
      label: open ? 'Close valve' : 'Wind fountain',
      use: () => (turnWheel(p.now) ? 'The orrery starts to turn' : 'The fountain is winding down'),
    }
  }
  return (
    suiteAction(p, settings) ||
    nearestGame(p) ||
    activity(p) ||
    storeAction(p, settings) ||
    crossingAction(p) ||
    streetAction(p) ||
    trade(p) ||
    atLucent(p) ||
    atReadingDesk(p) ||
    nearYard(p) ||
    barrel.action(p) ||
    sample(p) ||
    atPerformance(p)
  )
}
