// Build the actual porch, property, mast and gate contact shapes.
// Move the complete footprint of every home car out to its street.
// Also check the side of the car from which a person can enter.
import assert from 'node:assert/strict'
import { reset } from './division.js'
import { survey, prepareRibbon, parcelIndex, driveMaterial } from '../../../src/ribbon/survey.js'
import { subdivision, ribbonWall } from '../../../src/ribbon/town.js'
import { ground, floor as level, roadGap } from '../../../src/land.js'
import { C, cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { streetside } from '../../../src/ribbon/stock.js'
import { Batch, contact } from '../../../src/batch.js'
import { apart, point } from '../../../src/counties/lots.js'
import { facade } from '../../../src/counties/doors.js'
import { departments } from '../../../src/downtown/licenses.js'
import { gate, inTrade } from '../../../src/counties/yards.js'
import { fixture } from '../../../src/counties/fixtures.js'
import { halfLength, halfWidth } from '../../../src/motors/platform.js'
import { findExit } from '../../../src/motors/alight.js'
import { gardenCut, stripAt } from '../../../src/lanes/forecourt.js'
import { houseCar, atHome } from '../../../src/lanes/home.js'
import { pickupSpot, byCar } from '../../../src/carshare.js'
import { roadsideAt, fenceSize } from '../../../src/fences.js'
const { abs, min, max, ceil, floor, hypot } = Math
const net = reset()
prepareRibbon(net)
const d = survey()
const strict = process.argv.includes('--strict')
const all = process.argv.includes('--all')
const stats = {
  sites: 0,
  bays: 0,
  cars: 0,
  visited: 0,
  checks: 0,
  shapes: 0,
  hand: 0,
  swings: 0,
  shoulders: 0,
  closest: 1,
  lip: 1000,
  foot: 0,
  occupied: 0,
  passage: 1000,
}
const errors = {}
function fail(k, ...context) {
  const a = (errors[k] ||= { count: 0, first: [] })
  a.count++
  if (a.count <= 5) a.first.push(context)
}
class Contact extends Batch {
  beam() {}
  tube() {}
  quad() {}
  box() {}
}
const B = new Contact()
const walks = new WeakMap()
function objects(p) {
  let list = walks.get(p)
  if (list) return list
  const map = new Map()
  function add(box, kind, id) {
    const x = box[0],
      z = box[2]
    const r = max(box[3], box[5]) * 1.42 + 0.6
    const item = {
      box,
      kind,
      id,
      x,
      z,
      w: 2 * box[3],
      d: 2 * box[5],
      a: box.length === 8 ? box[6] : 1,
      b: box.length === 8 ? box[7] : 0,
    }
    const left = floor((x - r) / 24),
      right = floor((x + r) / 24)
    const north = floor((z - r) / 24),
      south = floor((z + r) / 24)
    for (let i = left; i <= right; i++)
      for (let j = north; j <= south; j++) {
        const key = i + j * 8192
        if (!map.has(key)) map.set(key, [])
        map.get(key).push(item)
      }
    stats.shapes++
  }
  function send(kind, id) {
    for (const box of B.bounds) add(box, kind, id)
    B.bounds.length = 0
  }
  for (const b of p.plots) {
    add([b.x, b.y, b.z, b.w * 0.5, b.h, b.d * 0.5, b.a, b.b], 'wall', b.id)
    facade(B, b, p, false)
    send('steps', b.id)
    gate(B, b, p, false)
    send('gate', b.id)
    if (b.kind === 'works' || b.kind === 'shops') {
      inTrade(B, b, p, b.kind === 'works' ? 'mill' : departments[b.tenant.genre], false)
      send('display', b.id)
    }
  }
  const stock = streetside(p)
  for (const o of stock.all) {
    fixture(B, o, false)
    send(o.kind, o.lot)
  }
  for (const [x, z, w] of stock.trees) add([x, 0, z, 0.229, 14, 0.229, 1], 'tree', w)
  walks.set(p, map)
  return map
}
function nearby(map, x, z, r) {
  const result = new Set()
  const left = floor((x - r) / 24),
    right = floor((x + r) / 24)
  const north = floor((z - r) / 24),
    south = floor((z + r) / 24)
  for (let i = left; i <= right; i++)
    for (let j = north; j <= south; j++) {
      for (const o of map.get(i + j * 8192) || []) result.add(o)
    }
  return [...result]
}
function streetItems(x, z, r, list) {
  if (!all) return
  const col = floor((x + r) / fenceSize),
    row = floor((z + r) / fenceSize)
  for (let i = floor((x - r) / fenceSize); i <= col; i++)
    for (let j = floor((z - r) / fenceSize); j <= row; j++) {
      for (const o of roadsideAt(i, j)) {
        const { a, b } = o
        const d = hypot(o.dx, o.dz)
        const p = [
          (a.x + b.x) * 0.5,
          a.y,
          (a.z + b.z) * 0.5,
          o.r + d * 0.5,
          o.high,
          o.r,
          d ? o.dx / d : 1,
          d ? -o.dz / d : 0,
        ]
        if (abs(p[0] - x) > r + d * 0.5 || abs(p[2] - z) > r + d * 0.5) continue
        list.push({
          box: p,
          kind: 'barrier' + o.kind,
          id: o.seed,
          x: p[0],
          z: p[2],
          w: 2 * p[3],
          d: 2 * p[5],
          a: p[6],
          b: p[7],
        })
      }
    }
}
const regs = new Set()
function test(p, b) {
  stats.sites++
  const cut = gardenCut(b)
  if (!cut) return
  stats.bays++
  for (let k = 0; k < 8; k++) {
    const q = point(b, cut.u + (k % 2 ? 1 : -1) * (cut.half - 0.09), cut.lo + (cut.space * (k + 0.25)) / 8)
    if (stripAt(d, q.x, q.z) !== b.id || !driveMaterial(q.x, q.z)) fail('material', b.id, k)
  }
  const car = houseCar(b)
  if (!car) return
  stats.cars++
  assert(!regs.has(car.id))
  regs.add(car.id)
  const { x, z, c, s, heading, y } = car
  const model = (car.colour >> 4) & 7
  const span = halfLength(model),
    width = halfWidth(model)
  const u = wrapDelta(x - b.x),
    v = z - b.z
  const along = u * b.b + v * b.a
  const across = u * b.a - v * b.b
  const reach = 2.17 + cut.hi - along
  const q = point(b, cut.u, along + reach * 0.5)
  const list = nearby(objects(p), q.x, q.z, reach * 0.5 + 5.75)
  streetItems(q.x, q.z, reach * 0.5 + 9, list)
  // Test the whole swept rectangle, plus the four corners of the
  // as-parked footprint at its slightly different wheel direction.
  const carShape = { x: b.x + u, z, a: c, b: -s, w: width * 2, d: span * 2 }
  const lead = point(b, cut.u, b.d * 0.5 + b.yard - (b.source === 'lane' ? 1.927 : 2.131))
  const length = along - (b.d * 0.5 + b.yard - (b.source === 'lane' ? 1.927 : 2.131))
  const strip = {
    x: (lead.x + b.x + u) * 0.5,
    z: (lead.z + z) * 0.5,
    w: 2 * width + 0.44,
    d: -length + 2 * span,
    a: b.a,
    b: b.b,
  }
  for (const o of list) {
    stats.checks++
    const edge = apart(carShape, o)
    stats.closest = min(stats.closest, edge)
    if (edge < 0.034) fail('overlap', b.id, o.kind, o.id, edge)
    const gap = apart(strip, o)
    stats.passage = min(stats.passage, gap)
    if (gap < 0.018) fail('blocked', b.id, o.kind, o.id, gap)
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const a = x + side * c * width + end * s * span,
        h = z + side * s * width - end * c * span
      const clear = roadGap(a, h)
      stats.lip = min(stats.lip, clear)
      if (clear < 7.794) fail('walk', b.id, model, clear)
      if (parcelIndex(a, h, 0.1, true) >= 0) fail('wall', b.id, model)
    }
  }
  const blocked = (tx, y, tz, pad) =>
    list.some((o) => contact(o.box, b.x + wrapDelta(tx - b.x), tz, pad)) || ribbonWall(tx, y, tz, pad)
  const pick = pickupSpot(car)
  if (blocked(pick.x, level(pick.x, pick.z) + 1.72, pick.z, 0.33))
    fail(
      'door',
      b.id,
      model,
      b.drive,
      cut.beside,
      cut.space,
      list.find((o) => contact(o.box, b.x + wrapDelta(pick.x - b.x), pick.z, 0.33))?.kind,
    )
  else stats.hand++
  const ride = { x, z, y: y + 1.52, mode: 'drive', heading, v: 0, model }
  const exit = findExit(ride, blocked, level)
  if (!exit) fail('trapped', b.id)
  else {
    stats.swings++
    const door = findExit(ride, blocked, level, level, null, [Math.sign(car.door.u)])
    if (!door) fail('outside', b.id, model, b.drive)
    else stats.foot++
    if (exit.swing < 1) stats.shoulders++
  }
  let seen = 0
  atHome(x - C, z, 0.21, 0.21, (v) => {
    if (v.id === car.id) seen++
  })
  if (seen !== 1) fail('seam', b.id, seen)
  else stats.visited++
  if (all || b.id % 13 === 0) {
    const who = byCar({ ...pick, mode: 'walk', y: level(pick.x, pick.z) + 1.72 })
    if (who?.id !== car.id) fail('key', b.id, car.id, who?.id)
    else stats.occupied++
  }
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const p = subdivision(i, j)
    if (p) for (const b of p.plots) test(p, b)
  }
console.log(JSON.stringify({ stats, errors }))
if (strict) {
  assert(stats.cars > 25000)
  assert.deepEqual(errors, {})
}
