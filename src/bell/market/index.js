import { sectionModel } from '../section/case.js'
import { yardModel } from '../yard/works.js'
import { lounge } from './lounge.js'
import { lucent } from '../lucent/shop.js'
import { belongings } from './luggage.js'
import { bundles } from './bundles.js'
import { instrument } from '../song/upright.js'
import { saucer } from './saucer.js'
import { luna } from './luna.js'
import { sittingArea } from './sitting.js'
import { mariner } from './mariner.js'
import { daily } from './daily.js'
import { orchard, harvest } from './orchard.js'

export function market(stock) {
  const packs = {
    body: stock('counter', { max: 139 }),
    trim: stock('ornament', { max: 97, quick: 0, local: 25 }),
    goods: stock('goods', { max: 92, local: 26 }),
    fine: stock('handiwork', { max: 78, quick: 0, local: 10, cast: false }),
    panes: stock('cabinets', { max: 104, glass: true, cast: false }),
  }
  orchard(packs)
  harvest(stock)
  daily(packs)
  mariner(packs)
  sittingArea(stock, packs)
  luna(stock, packs)
  lucent(stock, packs)
  lounge(stock, packs)
  yardModel(stock, packs)
  sectionModel(stock, packs)
  saucer(stock)
  bundles(stock)
  belongings(stock)
  instrument(stock, packs)
}
