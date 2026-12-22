// An arterial may bend through multiple districts. Pin each building
// to a point on that road, then index it in both the terrain grid and
// the settlement grid. Keep grade, roofing and tenant data out of the
// packing loop. Only clients needing a building compute its survey.
import { permits } from '../lanes/permits.js'
import { stripAt } from '../lanes/forecourt.js'
import { lanePacket } from '../lanes/table.js'
import { readLanes } from '../lanes/plan.js'
import { nearestLane } from '../lanes/near.js'
import { walkPlan, walkway } from './curb.js'
import { library } from '../archive.js'
import { ribbonPacket } from './table.js'
import { stride, recover } from './parcel.js'
import { nodeKey, X, Z, cell, cellX, cellZ, wrapDelta } from '../roads/frame.js'
const { abs, min, max, round } = Math
const size = 7,
  padding = 7.5
let current, previous
function unpack(net, packet, extra, license) {
  const raw = library(packet),
    count = raw.length / stride
  if (!Number.isInteger(count)) throw Error('Incomplete frontage survey')
  // Transposition keeps adjacent lots on the same road together.
  const lanes = readLanes(extra),
    total = count + (lanes?.count || 0)
  const data = new Uint8Array(total * stride)
  if (lanes) {
    data.set(lanes.data, raw.length)
    lanes.data = null
  }
  for (let j = 0; j < stride; j++) for (let i = 0; i < count; i++) data[i * stride + j] = raw[j * count + i]
  const drives = lanes && license ? library(license) : null
  if (drives && drives.length !== total) throw Error('Property and driveway data differ')
  const map = new Map(),
    regions = [],
    cells = new Float32Array(total * size),
    serials = new Uint16Array(total)
  let commercial = 0,
    works = 0
  const b = {}
  const walk = walkPlan(net)
  for (let i = 0, k = 0; i < total; i++, k += size) {
    recover(i < count ? net : lanes, data, stride * i, i, b)
    if (i < count) walk.submit(b)
    if (b.kind === 'shops') serials[i] = commercial++
    else if (b.kind === 'works') serials[i] = works++
    const { x, z, a, b: q, w, d, yard } = b
    cells[k] = x
    cells[k + 1] = z
    cells[k + 2] = a
    cells[k + 3] = q
    cells[k + 4] = w * 0.5
    cells[k + 5] = d * 0.5
    cells[k + 6] = yard
    const ix = round(x / X),
      iz = round(z / Z)
    ;(regions[nodeKey(ix, iz)] ??= []).push(i)
    // The garden extends five metres behind the property.
    const u = 0.5 * w + 2.35 + padding,
      v = 0.5 * d + 5.85 + padding,
      r = yard - 4.72 - 5.85
    const dx = abs(a) * u + abs(q) * v,
      dz = abs(q) * u + abs(a) * v
    const x0 = cellX(x + min(0, r * q) - dx),
      x1 = cellX(x + max(0, r * q) + dx)
    const z0 = cellZ(z + min(0, r * a) - dz),
      z1 = cellZ(z + max(0, r * a) + dz)
    for (let col = x0; col <= x1; col++)
      for (let row = z0; row <= z1; row++) {
        const id = cell(col, row)
        let list = map.get(id)
        if (!list) map.set(id, (list = []))
        list.push(i)
      }
  }
  walk.finish()
  return {
    walk,
    net,
    packet,
    data,
    cells,
    serials,
    count,
    total,
    lanes,
    extra,
    regions,
    map,
    drives,
    license,
  }
}
export function prepareRibbon(net, packet = ribbonPacket, extra = lanePacket, license = permits) {
  if (!net || !packet) current = null
  else if (
    previous?.net === net &&
    previous.packet === packet &&
    previous.extra === extra &&
    previous.license === license
  )
    current = previous
  else previous = current = unpack(net, packet, extra, license)
  if (current) current.cache = new Map()
}
export const survey = () => current
export const region = (i, j) => current?.regions[nodeKey(i, j)]
export function parcelAt(d, id) {
  const p = recover(id < d.count ? d.net : d.lanes, d.data, id * stride, id)
  p.drive = d.drives?.[id] || 0
  return p
}
function hit(cells, list, x, z, pad, wall) {
  if (list)
    for (let i = 0; i < list.length; i++) {
      const id = list[i],
        k = id * size,
        dx = wrapDelta(x - cells[k]),
        dz = z - cells[k + 1],
        a = cells[k + 2],
        b = cells[k + 3]
      if (abs(dx * a - dz * b) > cells[k + 4] + pad + (wall ? 0 : 2.3)) continue
      const v = dx * b + dz * a,
        half = cells[k + 5] + pad
      if (wall ? abs(v) < half : v > -half - 5.8 && v < half + cells[k + 6] - 4.8) return id
    }
  return -1
}
export function parcelIndex(x, z, pad = 0, wall = false) {
  if (!current) return -1
  const { cells, map } = current
  if (pad <= padding) return hit(cells, map.get(cell(cellX(x), cellZ(z))), x, z, pad, wall)
  const r = 1.42 * (pad - padding)
  const hi = cellX(x + r),
    end = cellZ(z + r)
  for (let i = cellX(x - r); i <= hi; i++)
    for (let j = cellZ(z - r); j <= end; j++) {
      const found = hit(cells, map.get(cell(i, j)), x, z, pad, wall)
      if (found >= 0) return found
    }
  return -1
}
export const ribbonClearance = (x, z, pad = 0) =>
  parcelIndex(x, z, pad) >= 0 || stripAt(current, x, z, pad, true) >= 0
export function driveMaterial(x, z) {
  const id = stripAt(current, x, z)
  if (id < 0) return null
  return ['tile', 'road', 'tile', 'gravel'][(current.drives[id] >> 3) & 3]
}
export function ribbonPaving(x, z, pad = 0) {
  if (!current) return false
  if (walkway(current.walk, x, z, pad)) return true
  const edge = 6.356 + pad
  if (!current.lanes) return false
  const d = nearestLane(current.lanes.grid, x, z, edge)
  return d < edge && d > 3.255 - pad
}

// Distance from the narrower local street centreline. Report a
// common verge datum to callers measuring pasture, grip or planting.
export function branchGap(x, z, limit = 36) {
  const grid = current?.lanes?.grid
  return grid ? nearestLane(grid, x, z, limit) : limit
}
