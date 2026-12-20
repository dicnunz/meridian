import { admiralty } from './admiralty.js'
import { lanternRoom } from './fresnel.js'
import { ironSteps } from './winding.js'
import { watchHouse } from './keep.js'
import { creepers } from './creepers.js'
import { shindig } from './shindig.js'
import { rentals } from './hire.js'
import { kiosks } from './kiosks.js'
import { orrery } from './orrery.js'
import { bloom } from './bloom.js'
import { bakeryRows } from './bread.js'
import { pantry } from './pantry.js'
import { barrows } from './barrows.js'
import { awning } from './awning.js'
import { oranges } from './mercato.js'
import { drays } from './dray.js'
import { stowage } from './stowage.js'
import { hoists } from './hoists.js'
import { waterlineChart } from './edgewater.js'
import { addresses, enamel } from './placards.js'
import { wet } from './wet.js'
import { vespers } from './vespers.js'
import { towers } from './towers.js'
import { displays } from './showcase.js'
import { uni, U } from '../render.js'
import { harbour } from './book.js'
import { slips } from './slips.js'
import { lanternChart } from './albedo.js'
import { caysType } from './printshop.js'
import { quays } from './quays.js'
import { crossings } from './arches.js'
import { warehouses } from './masonry.js'
import { lamplight } from './lamps.js'
export function islands() {
  uni('lanterns', null)
  uni('enamelStock', null)
  uni('caysType', null)
  uni('windowStock', null)
  const lines = U.canalBoxes && waterlineChart(U)
  let active = false,
    set,
    fleet,
    dock,
    planetarium,
    chime,
    ray,
    tick,
    lift
  function start() {
    const port = slips()
    set = port.set
    const add = port.add
    U.lanterns.value = lanternChart()
    U.enamelStock.value = enamel()
    U.caysType.value = caysType()
    U.windowStock.value = displays()
    quays(add)
    crossings(add)
    warehouses(add)
    lamplight(add)
    tick = towers(add)
    vespers(add)
    fleet = wet(add)
    addresses(add)
    lift = hoists(add)
    stowage(add)
    drays(add)
    oranges(add)
    awning(add)
    barrows(add)
    pantry(add)
    bakeryRows(add)
    bloom(add)
    planetarium = orrery(add)
    kiosks(add)
    dock = rentals(add)
    shindig(add)
    creepers(add)
    watchHouse(add)
    ironSteps(add)
    ray = lanternRoom(add)
    chime = admiralty(add)
    port.link()
  }
  return (p, time) => {
    const x = U.eye.value.x - harbour.x,
      z = U.eye.value.z - harbour.z
    const near = Math.abs(x) < 7380 && Math.abs(z) < 7872 && p.y < 6914
    if (near !== active) {
      if (!set) start()
      active = near
      set(near)
    }
    if (lines) lines(U.eye.value)
    if (near) {
      tick(U.civicHour.value)
      ray(time, U.day.value)
      lift(time)
      dock(p)
      planetarium(time)
      chime(p, time)
      fleet(U.eye.value, time, U.storm.value)
    }
  }
}
