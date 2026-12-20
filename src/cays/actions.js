import { flowerAction } from './flowerShop.js'
import { ferryAction } from './ferryman.js'
import { stepsNear } from './piers.js'
import { bellRope } from './sunken.js'
import { watchAction } from './visitor.js'
import { local, shore, quay, span, beacon, harbour } from './book.js'
import { streets } from './lots.js'
import { citrine } from './crosshall.js'
const { hypot, abs } = Math
export function canalName(p) {
  if (!local(p.x, p.z) || p.y > 516) return null
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  if (hypot(x - beacon.x, z - beacon.z) < 23 && p.y < 110) return 'Watch Light'
  if (p.y < 9) {
    const step = stepsNear(x, z)
    if (step) return step.title + ' · ' + step.name
  }
  const lot = shore(x, z)
  if (lot && p.y < 120) {
    if (abs(x - citrine.x) < 22 && abs(z - citrine.z) < 19.688 && p.y < 22) return 'Citrine Market'
    if (lot.name === 'Plover' || lot.name === 'Netloft') return lot.name + ' Docks'
    const square = streets().gardens.basins.find((b) => b.parcel.o === lot)
    if (square && hypot(x - square.x, z - square.z) < 17.672 && p.y < 23) return square.title + ' Garden'
    return lot.name
  }
  const bridge = span(x, z)
  if (bridge && p.y > 2 && p.y < 23) return (bridge.to || bridge.from).name + ' Bridge'
  if (abs(z + 124.5) < 38 && p.y < 39) return 'Pilot Channel'
  if (abs(x + 82.5) < 41 && p.y < 39) return 'The Reach'
  return 'Lantern Islands'
}
export function portAction(p, settings) {
  if (
    !local(p.x, p.z) ||
    p.mode !== 'walk' ||
    p.cafeSeat ||
    p.pastime ||
    p.deck ||
    p.match ||
    p.climb ||
    p.wet ||
    p.pod ||
    p.yard ||
    p.lift ||
    p.chimes ||
    p.derby ||
    p.tasting ||
    p.dive ||
    p.scope ||
    p.tram ||
    p.streetcar
  )
    return null
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  const ferry = ferryAction(x, p.y, z)
  if (ferry) return ferry
  if (abs(p.y - quay - 1.68) > 0.73) return null
  const lighthouse = watchAction(x, z) || bellRope(p, x, z, settings?.hour ?? 12)
  if (lighthouse) return lighthouse
  const shop = flowerAction(x, z)
  if (shop) return shop
  for (let rack of streets().fittings.racks) {
    const u = x - rack.x,
      v = z - rack.z
    if (abs(u) > 2.32 || abs(v) > 2.32) continue
    if (abs(rack.c * u - rack.s * v) > 1.571) continue
    const out = rack.s * u + rack.c * v
    if (out >= 0.15 && out < 2.251) return { label: 'Borrow bicycle', cycle: rack }
  }
  return null
}
