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
  uni('caysType', null)
  uni('windowStock', null)
  let active = false,
    set,
    tick
  function start() {
    const port = slips()
    set = port.set
    const add = port.add
    U.lanterns.value = lanternChart()
    U.caysType.value = caysType()
    U.windowStock.value = displays()
    quays(add)
    crossings(add)
    warehouses(add)
    lamplight(add)
    tick = towers(add)
    vespers(add)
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
    if (near) tick(U.civicHour.value)
  }
}
