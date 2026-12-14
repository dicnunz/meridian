import { strict as assert } from 'node:assert'
import { setHeightMap, floor } from '../src/land.js'
import { readFileSync } from 'node:fs'
import { carBlocks, boardAuto, byCar, unload, pickupSpot, returnToBay, atKerb } from '../src/carshare.js'
import { curbFleet } from '../src/borough/parking.js'
import { bell } from '../src/bell/survey.js'
import { cityNetwork } from '../src/borough/network.js'
import { tiles, registerGround } from '../src/borough/feet.js'
import { ridge } from '../src/borough/grade.js'
import { roadworks } from '../src/borough/works.js'
import { chassis } from '../src/powertrain.js'
import { carDistrict, pullUp } from '../src/borough/driving.js'
import { pose } from '../src/borough/dispatch.js'
import { dist } from '../src/borough/axis.js'
setHeightMap(readFileSync(process.argv[2]))
for (let [g] of roadworks(ridge())) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
let cars = curbFleet(),
  bad = 0,
  street = 0,
  blocks = 0,
  reject = 0,
  missed = 0,
  wedged = [],
  cant = [],
  closest = 1e5
for (let d of cars) {
  const q = pickupSpot(d)
  const p = { ...q, mode: 'walk', y: floor(q.x, q.z) + 1.72, driveCam: 0 }
  const nearby = byCar(p)
  if (nearby?.id !== d.id) bad++
  if (carBlocks(p.x, p.y, p.z, 0.29)) blocks++
  const { edge, s, k } = d.slot
  let e = cityNetwork().edges[edge]
  for (let v of [d.slot.k * e.lanes[0], -d.slot.k * e.lanes[0]]) {
    for (let t = -3; t < 3; t += 1.4) {
      let [x, z] = e.line.at(e.begin + s + t, v)
      closest = Math.min(closest, dist([d.x - bell.x, d.z - bell.z], [x, z]))
      if (carBlocks(bell.x + x, d.y + 1.38, bell.z + z, 1)) street++
    }
  }
  if (!boardAuto(p, d, 1.51 + chassis[(d.colour >> 4) & 7][5])) {
    reject++
    continue
  }
  if (atKerb(d)) missed++
  const msg = unload(p, carBlocks)
  if (!msg?.startsWith('Parked')) {
    if (wedged.length < 5) wedged.push([msg, d.id, d.slot])
    cant.push(d.id)
  }
  returnToBay(p)
}
console.log({ cars: cars.length, bad, street, blocks, reject, missed, wedged, cant: cant.length, closest })
let spots = 0,
  collision = 0,
  start = 0,
  unsafe = []
let service = carDistrict()
for (let f of cityNetwork().lots) {
  let p = { mode: 'walk', now: 16.31, yaw: f.index * 0.1731, x: bell.x + f.cx, z: bell.z + f.cz }
  if (!pullUp(p)) continue
  spots++
  for (let d of service.drivers) {
    let q = pose(d, 0)
    let dst = dist(q.p, [p.x - bell.x, p.z - bell.z])
    if (dst < 3.04) {
      collision++
      unsafe.push([f.index, dst])
    }
  }
  if (carBlocks(p.x, floor(p.x, p.z) + 1.48, p.z, 1)) start++
}
console.log({ spots, collision, start, unsafe: unsafe.slice(0, 10) })

assert(cars.length > 1100)
assert.equal(bad + street + blocks + reject + missed + cant.length, 0)
assert.equal(spots, cityNetwork().lots.length)
assert.equal(start + collision, 0)
assert(closest > 2.3)
