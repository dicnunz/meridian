import { pavementCity } from './footways/setup.js'
import { bell } from '../src/bell/survey.js'
import { surveyDays } from '../src/borough/guides/town.js'
import { inviteToPlay } from '../src/borough/gardens/warwick.js'
import { sitIn } from '../src/borough/gardens/invite.js'
import { rigging } from '../src/borough/gardens/loadmaster.js'
import { playStation } from '../src/borough/gardens/pastimes.js'
import { podiums } from '../src/borough/gardens/basin.js'
function sailHere(p) {
  playStation(
    p.basin,
    0,
    podiums[0][1] + 1.627,
    'Race sailboats',
    'Model regatta',
    'Rowing Basin',
    () => {},
    0,
    { range: 2.791 },
  )
}
import { fixtures } from '../src/borough/gardens/shootout.js'
import { setMarket } from '../src/borough/gardens/picnic.js'
import { goalEnd } from '../src/borough/gardens/penalty.js'
import { opticsAt } from '../src/borough/gardens/relay.js'
import { naturalists } from '../src/borough/gardens/macro.js'
import { shopList } from '../src/borough/stores/directory.js'
import { directoryOfHouses } from '../src/borough/suites/census.js'
import { platforms } from '../src/borough/line.js'
import { step } from '../src/borough/axis.js'
export function surveyWorld(file, cache) {
  const city = pavementCity(file, cache)
  const { places, work, stock, doors } = city
  for (let init of [inviteToPlay, sitIn, rigging, sailHere, opticsAt, naturalists, setMarket]) init(places)
  fixtures({ ends: [goalEnd(places.pitch, -1), goalEnd(places.pitch, 1)] })
  const directory = shopList({ ...work, doors })
  const rooms = directoryOfHouses(stock, directory)
  const stops = platforms.map((stop) => {
    let [x, z] = step(stop.p, stop.v, -8.028, 2.459)
    return { x: bell.x + x, z: bell.z + z, yaw: 0, pitch: 0, stop: stop.index }
  })
  const days = surveyDays({ service: { directory, rooms }, stops, courts: places.fairfield })
  return { ...city, days, rooms, stops, directory }
}
