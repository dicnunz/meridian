import { archive } from './encode.js'
import { meshBytes } from '../src/archive.js'
import { prepare, receive, prepared } from '../src/preparation.js'
import { furniturePack } from '../src/upholstery.js'
import { airframe } from '../src/airframe.js'
import { airbornePilot, cockpitBody } from '../src/flightCabin.js'
import { loadCargo } from '../src/cargo.js'
import assert from 'node:assert/strict'
const contents = archive('furnishings')
let bytes = 0
prepare(contents, ({ key, payload }, transfer) => {
  for (const entry of transfer) bytes += entry.byteLength
  const data = structuredClone(payload, { transfer })
  for (const entry of transfer) assert.equal(entry.byteLength, 0)
  receive(key, data)
})
const furniture = prepared('furniture')
assert.deepEqual(furniture, furniturePack(meshBytes(contents)))
assert(!prepared('furniture'))
const [low, high, body, pilot] = prepared('lark')
const assemble = (a, b, c, d) =>
  loadCargo([
    [a.outer, a.glass],
    [b.outer, b.glass],
    [c, d],
  ]).shipment
assert.deepEqual(
  assemble(low, high, body, pilot),
  assemble(airframe(true), airframe(), cockpitBody(), airbornePilot()),
)
assert(!prepared('lark'))
console.log('One-time assemblies transferred byte for byte', bytes)
