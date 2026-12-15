import { butterflyBeds } from './lepidoptera.js'
import { specimens } from './stocking.js'
import { houseSite } from './conservatory.js'
import { bandstand } from './bandstand.js'
import { chessSite } from './chessmen.js'
import { footballGround } from './grounds.js'
import { lawnClub } from './fairfield.js'
import { rotundaSite } from './rotunda.js'
import { sightline } from './glass.js'
import { dialStation } from './planetWalk.js'
import { basinSite } from './basin.js'
import { clubSite } from './club.js'
import { millSite } from './smock.js'
import { generator } from './faraday.js'
import { derrick } from './gantry.js'
import { workshop } from './works.js'
import { arbor } from './wisteria.js'
import { victory } from './victory.js'
import { selene } from './selene.js'
import { civicSites } from './council.js'
import { arrangeTerraces } from './terrace.js'
import { pitchMarket } from './marketHall.js'
import { standClock } from './horloge.js'
import { booths } from './booths.js'
import { sitePlan } from './sites.js'
import { tau } from '../axis.js'

function flight(s) {
  const size = s.w / 12.3
  const time = s.p.id * 0.493
  s.place('flight', 0, 0, 0, 0, 0, time, 0, 0, 0, size, size, size)
  s.post(0, 0, 5.97 * size, 0.8 * size)
  s.post(0, 0, 2.216 * size, 2.168 * size)
  s.post(0, 0, 1.212 * size, 6.962 * size)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36,
      x = Math.sin(a) * size,
      z = Math.cos(a) * size
    s.shade(x * 5.806, z * 5.806, 0.724, 0.452)
    if (i % 9 === 0) s.light(x * 4.612, 1.31, z * 4.612, 0.674)
  }
}
export function makePlaces(layout, kit, field) {
  const plan = sitePlan(layout, field)
  for (let s of plan.sites) {
    if (s.type === 'glasshouse') houseSite(plan, s)
    if (s.type === 'market') pitchMarket(s)
    if (s.type === 'clock') standClock(s)
    if (s.type === 'arbour' || s.type === 'pergola') arbor(s)
    if (s.type === 'observatory') {
      rotundaSite(plan, s)
      sightline(s)
    }
    if (s.type === 'planet') dialStation(s)
    if (s.type === 'court') lawnClub(plan, s)
    if (s.type === 'music') bandstand(plan, s)
    if (s.type === 'game') chessSite(plan, s)
    if (s.type === 'athletics') footballGround(plan, s)
    if (s.type === 'sailing') basinSite(plan, s)
    if (s.type === 'boathouse') clubSite(s)
    if (s.type === 'mill') millSite(s)
    if (s.type === 'turbine') generator(s)
    if (s.type === 'derrick') derrick(plan, s)
    if (s.type === 'depot') workshop(plan, s)
    if (s.type === 'arch') victory(s)
    if (s.type === 'steps') selene(s)
    if (s.type === 'fountain' || s.type === 'basin') flight(s)
  }
  specimens(plan)
  butterflyBeds(plan)
  civicSites(plan)
  booths(plan)
  arrangeTerraces(plan)
  return plan
}
