// The same circuit may have several streets in a camera's field of
// view. Retrieve the whole block only once, including at the seam and
// on the long parts of the route shared with arterial traffic.
import { localLanes } from './pavements.js'
import { blocks } from './blocks.js'
import { roadsInBox } from '../roads/range.js'
import { along } from '../roads/chain.js'
import { wrapDelta } from '../roads/frame.js'
const { min, max, abs } = Math
export function blockWindow(d, x, z, r, output = new Set()) {
  output.clear()
  if (!d?.lanes) return output
  let map
  function include(legs, a, b) {
    if (legs)
      for (const leg of legs) {
        if (min(leg.start, leg.end) > b || max(leg.start, leg.end) < a) continue
        output.add(leg.loop)
      }
  }
  const w = r + 16
  localLanes(d.lanes, x, z, w, (e, lo, hi) => {
    map ??= blocks(d)
    const a = e.segments[lo],
      b = e.segments[hi - 1]
    include(map.local[e.id], a.at, b.at + b.length)
  })
  roadsInBox(d.net, x - w, z - w, x + w, z + w, (e, offset, a, b) => {
    if (!d.lanes.crossroads[e.id]) return
    const low = along(e, a),
      high = along(e, b)
    map ??= blocks(d)
    include(map.publicRoad[e.id], low, high)
  })
  return output
}
export function blockScope() {
  const seen = new Set()
  let data, cx, cz, range
  return (d, x, z, r) => {
    if (d !== data || range !== r || abs(wrapDelta(x - cx)) > 18 || abs(z - cz) > 18) {
      cx = x
      cz = z
      data = d
      range = r
      blockWindow(d, x, z, r + 19, seen)
    }
    return seen
  }
}
