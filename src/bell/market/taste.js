import { palate, recipes, canTaste } from './recipes.js'
import { counters, atCounter } from './address.js'
import { inMarket } from './visit.js'
import { guestSeat } from './seating.js'
import { bell, inGarden } from '../survey.js'
import { clamp } from '../../land.js'

export const menu = [
  ['Milk bread', 'Warm pull-apart loaf with a salted crust'],
  ['Lemon tart', 'The lemon curd is still warm'],
  ['Croissant', 'Flaky almond layers and burnt sugar'],
  ['Spiral bun', 'Cinnamon, ginger and orange zest'],
  ['Orange', 'Ridge navel, picked this morning'],
  ['Pear', 'Red Blush with a hint of rose'],
  ['Apple', 'A sharp green Pippin under red skin'],
  ['Lemon', 'Sweet lemon from the south wall'],
]

// Find the closest tray under the visitor's sight line when they
// face the case. Standing side-on still allows a walk along the menu.
function pick(p, stand, width, near, far, depth, first, spacing) {
  const a = atCounter(p, stand)
  if (Math.abs(a.x) > width || a.z < near || a.z > far) return -1
  const yaw = (p.yaw || 0) + stand[3]
  const sight = Math.cos(yaw)
  const k = sight > 0.43 ? (a.z - depth) / sight : 0
  const x = a.x + clamp(Math.sin(yaw) * k, -1.071, 1.071)
  let slot = clamp(Math.round((x - first) / spacing), 0, 3)
  if (stand === counters.orchard) return slot + 4
  if (x > -0.19) return 0
  // The two shelves run in opposite directions.
  if (a.y + Math.tan(p.pitch || 0) * k > 0.977) slot = 3 - slot
  return slot
}
export function counterSample(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - 1.72) > 1.12) return -1
  if (Math.abs(p.z - bell.z - 7.81) < 2.42 && Math.abs(p.x - bell.x + 6.36) < 1.862)
    return pick(p, counters.orchard, 1.901, 0.62, 2.839, 0.182, -1.179, 0.598)
  if (Math.abs(p.z - bell.z - 22.076) < 4.05 && Math.abs(p.x - bell.x - 18.842) < 1.39)
    return pick(p, counters.luna, 3.958, 2.062, 4.237, 1.691, -3.149, 0.809)
  return -1
}
export function sample(p) {
  const t = p.tasting
  if (t) {
    if (t.biteAt != null || (!p.cafeSeat && guestSeat(p))) return
    if (t.trade) {
      const r = t.trade
      const verb = r.drink ? (t.sips ? 'Finish ' : 'Sip ') : 'Taste '
      return {
        label: verb + r.name.toLowerCase(),
        use() {
          if (t.biteAt != null) return
          t.biteAt = Math.max(t.since + 0.457, p.now)
          if (t.sips) return 'Last sip · ' + r.name
          const notes = palate()
          const count = notes.count + (notes.at[r.index] === null)
          return (
            r.note +
            ' · ' +
            (count === recipes.length ? 'Tasting book complete' : count + ' / ' + recipes.length)
          )
        },
      }
    }
    return {
      label: 'Taste ' + menu[t.kind][0].toLowerCase(),
      use() {
        if (t.biteAt != null) return
        t.biteAt = Math.max(t.since + 0.457, p.now)
        const next = (p.savours || 0) | (1 << t.kind)
        const total = menu.filter((_, i) => next & (1 << i)).length
        return (
          menu[t.kind][1] +
          (next === 255 && p.savours !== 255 ? ' · Full tasting card' : ' · ' + total + ' / 8')
        )
      },
    }
  }
  const kind = counterSample(p)
  if (kind < 0) return
  const name = menu[kind][0]
  return {
    label: 'Try ' + name.toLowerCase(),
    use() {
      p.tasting = { kind, since: p.now, biteAt: null }
      return name + ' · Take a seat or taste it here'
    },
  }
}
export function tasting(p, now) {
  const t = p.tasting
  if (!t) return false

  if (!canTaste(p) || (!t.trade && !inGarden(p.x, p.z, 13)) || now < t.since - 0.03) {
    p.tasting = null
    return false
  }
  if (t.biteAt == null) return true
  const age = now - t.biteAt
  const drink = t.trade?.drink
  if (age >= (drink ? 1.108 : 1.03) && !t.stamped) {
    t.stamped = true
    if (t.trade) palate().mark(t.trade, t.shop)
    else p.savours = (p.savours || 0) | (1 << t.kind)
  }
  if (age >= (drink ? 2.328 : 1.847)) {
    if (drink && !t.sips) {
      t.sips = 1
      t.biteAt = null
    } else {
      p.tasting = null
      return false
    }
  }
  return true
}
