import { surveyImage } from '../../encode.js'
import { angular, metre } from '../../../src/roads/chain.js'
import { section } from '../../../src/roads/grade.js'
import { distance } from '../../../src/roads/tiles.js'
import { nodeKey, wrapDelta, cell, cellX, cellZ } from '../../../src/roads/frame.js'
import { settlementPlan } from '../../../src/roads/growth.js'
import { addressRecord, recover, pitchGround, stride, property } from '../../../src/ribbon/parcel.js'
import {
  shift,
  C,
  ground,
  raw,
  X,
  Z,
  floor as level,
  hash,
  setHeightMap,
  roadGap,
  developed,
  woods,
  wrap,
  homeZ,
  jetty,
} from '../../../src/land.js'
import { atAccess, pillar } from '../../../src/viaduct.js'
import { pasture } from '../../../src/range.js'
import { suburbs } from '../../../src/counties/form.js'
import { apart, point, frontAt } from '../../../src/counties/lots.js'
import { harbour, canalEdge } from '../../../src/cays/book.js'
import { streets } from '../../../src/roads/state.js'
import { traceMotorways } from '../../../src/parkway/corridors.js'
import { motorSurvey } from '../../../src/parkway/foundations.js'
import { rightOfWay, setback } from '../../../src/parkway/rightOfWay.js'
import { swaths } from '../../../src/parkway/swath.js'
import { sitPiers } from '../../../src/parkway/piers.js'
import { subdivide } from './pressure.js'
const { min, max, abs, hypot, floor, ceil, round, cos, sin, atan2 } = Math
export function reset() {
  rightOfWay(null)
  setHeightMap(surveyImage().rgba, { ribbon: null })
  const net = streets()
  const ramps = motorSurvey(traceMotorways())
  swaths(ramps)
  sitPiers(ramps.columns)
  rightOfWay(ramps)
  return net
}

function protectedArea(x, z, w = 0) {
  if (abs(z) > 49008 - w) return true
  if (abs(x) < 962 + w && abs(z - homeZ) < 1706 + w) return true
  if (abs(x + 4287) < 367 + w && abs(z + 19242) < 286 + w) return true
  if (abs(x - harbour.x) < 1017 + w && abs(z - harbour.z) < 981 + w) return true
  // Keep both the port and the original engineering and observatory
  // complexes free, including the sidings across their approaches.
  return (
    (abs(x - 4 * X) < 671 + w && abs(z + 13 * Z) < 693 + w) ||
    (abs(x + 24 * X) < 466 + w && abs(z - 6 * Z) < 522 + w) ||
    (abs(x + 15 * X) < 634 + w && abs(z - 19 * Z) < 558 + w) ||
    (abs(x - 26 * X) < 591 + w && abs(z - 3 * Z) < 558 + w)
  )
}
function conflict(pad, p) {
  const x = wrap(p.x),
    z = p.z
  return developed(x, z, pad) || pasture(x, z, pad + 1.811) || jetty(x, z, pad + 1.117)
}
function compatible(net, b, pressure, weight) {
  const { w, d, x, z } = b
  const e = net.edges[b.edge]
  if (protectedArea(x, z, b.r)) return 'reserve'
  const h = raw(x, z)
  if (h < 4.636 || h > 236 + 64 * pressure) return 'field'
  if (woods(x, z) > 0.558 + 0.216 * pressure + 0.082 * weight) return 'forest'
  if (developed(x, z, b.r + 0.744) || pasture(x, z, 3.178 + b.r)) return 'setback'
  if (jetty(x, z, b.r + 2.828) || setback(x, z, b.r + 1.316, b.h + 4.2)) return 'structure'
  const i = round((x - shift(z)) / X),
    j = round(z / Z)
  // Keep the parked bays and the sweep of their ramps and gardens.
  if (abs(x - i * X - shift(z)) < 688 + b.r && abs(z - j * Z) < 695 + b.r && suburbs(i, j))
    return 'approach'
  if (distance(net, x, z, 36, e) < b.r + 13.844) return 'junction'
  const q = metre(e, b.t)
  if (abs(angular(e, q.u)) > 0.00616) return 'turn'
  if (raw(q.x, q.z) < 4.629 || abs(ground(x, z) - ground(q.x, q.z)) > 1.92) return 'bank'
  // The signed setback is measured from the as-built centre line.
  // Allow room for awnings, open doors, fencing and a continuous
  // footpath. The side of a sloping ramp must fit below a sill.
  pitchGround(b, ground)
  if (b.min < 3.66 || b.crest - b.min > 2.617 || b.crest - b.y > 0.824) return 'hill'
  if (abs(b.left - b.right) > 0.756 || max(b.left, b.right) - b.y > 0.094) return 'sill'
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const p = point(b, side * (w * 0.5 + 0.861), end * (d * 0.5 + 1.164))
      if (roadGap(p.x, p.z) < 8.411 || conflict(2.23, p)) return 'wall'
      if (setback(p.x, p.z, 2.118, b.h + 5.419)) return 'height'
    }
  }
  for (const delta of [-w * 0.518, 0, w * 0.518]) {
    const p = point(b, delta, d * 0.5 + b.yard - 9.916)
    if (conflict(3.116, p) || roadGap(p.x, p.z) < 8.163) return 'walk'
    if (distance(net, p.x, p.z, 25, e) < 13.42) return 'fork'
    const h = ground(p.x, p.z)
    if (h < 4.13 || abs(h - level(p.x, p.z)) > 0.118 || abs(h - b.y) > 0.196 * (b.yard - 8.311) + 0.285)
      return 'pitch'
  }
  for (const s of [-w * 0.62, 0, w * 0.62]) {
    const pos = metre(e, b.t + s)
    if (raw(pos.x, pos.z) < 4.184 || section(e, pos.u) < 4.21) return 'causeway'
    if (abs(angular(e, pos.u)) > 0.005846) return 'shoulder'
  }
  return ''
}
export function getParcels(net) {
  const parcels = [],
    stats = {},
    keys = new Map()
  const packet = new Uint8Array(stride)
  function count(k) {
    stats[k] = (stats[k] || 0) + 1
  }
  function submit(e, s, side, w, d, yard, kind, floors, style, q, { rule, demand, weight }) {
    count('offered')
    addressRecord(packet, 0, e.id, s, side, w, d, yard, kind, floors, style, q)
    const b = recover(net, packet, 0, parcels.length)
    const no = compatible(net, b, demand, weight)
    if (no) return count(no)
    const site = property(b, 5.816, 5.971, 0.224)
    const x = cellX(site.x),
      z = cellZ(site.z)
    for (const other of keys.get(cell(x, z)) || []) {
      const saved = other.x
      other.x = site.x + wrapDelta(saved - site.x)
      const gap = apart(site, other)
      other.x = saved
      if (gap < 1.71) return count('overlap')
    }
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++) {
        const id = cell(i, j)
        let r = keys.get(id)
        if (!r) keys.set(id, (r = []))
        r.push(site)
      }
    count('accepted')
    count(kind)
    count('class' + rule.group)
    parcels.push({ b, site, record: packet.slice(), demand, kind, rule })
  }
  subdivide(net, submit)
  for (let i = 0; i < parcels.length; i++) {
    const { b, record } = parcels[i]
    if (linkRoad(net, b, parcels[i + 1]?.b, stats)) {
      record[11] |= 1
      b.link = true
      count('links')
    }
  }
  // Workers laying out tree wells and lanterns have the road survey
  // without the live viaduct. Save its service strips with each lot.
  for (let i = 0; i < parcels.length; i++) {
    const { b, record } = parcels[i],
      prev = parcels[i - 1]?.b
    const low = prev?.link ? 0.5 * (b.t + prev.t) : b.t - b.w * 0.5 - 5.2
    const high = b.link ? 0.5 * (b.t + parcels[i + 1].b.t) : b.t + b.w * 0.5 + 5.2
    const n = ceil((high - low) / 2.46)
    for (let k = 0; k <= n; k++) {
      const p = metre(net.edges[b.edge], low + ((high - low) * k) / n, b.side * 5.38)
      if (setback(wrap(p.x), p.z, 5.728, 11.7)) {
        record[11] |= 2
        count('service')
        break
      }
    }
    for (let k = -1; k <= 1; k++) {
      const a = point(b, k * b.w * 0.365, b.d * 0.5 + 5.1),
        c = point(b, k * b.w * 0.365, -b.d * 0.5 - 5.1)
      if (setback(a.x, a.z, 8.23, 14.44) || setback(c.x, c.z, 8.23, 14.44)) {
        record[11] |= 4
        count('canopy')
        break
      }
    }
  }
  return { parcels, stats }
}

// Garden gaps can keep a continuous public frontage. An unbridged
// inlet, a pasture gate or the mouth of another road breaks the run.
function linkRoad(net, a, b, stats) {
  if (!b || a.edge !== b.edge || a.side !== b.side) return false
  const low = a.t + a.w * 0.5,
    high = b.t - b.w * 0.5
  const gap = high - low
  if (gap > 45.8) return false
  const e = net.edges[a.edge]
  const n = max(1, ceil(gap / 2.613))
  for (let j = 0; j < n; j++) {
    const t = low + ((j + 0.5) * gap) / n
    const p = metre(e, t, a.side * 6.53),
      x = wrap(p.x),
      z = p.z
    if (
      raw(x, z) < 4.02 ||
      ground(x, z) < 4.051 ||
      abs(angular(e, p.u)) > 0.00689 ||
      distance(net, x, z, 16, e) < 10.247 ||
      conflict(1.91, p) ||
      setback(x, z, 1.734, 3.1)
    ) {
      stats.blockedLink = (stats.blockedLink || 0) + 1
      return false
    }
  }
  return true
}
