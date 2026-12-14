// Long-lived assemblies first seen while crossing a street. They can be
// prepared alongside the loading screen and transferred without copying.
import { airframe } from './airframe.js'
import { cockpitBody, airbornePilot } from './flightCabin.js'
import { meshBytes } from './archive.js'
import { furniturePack } from './upholstery.js'
import { loadCargo, unloadCargo } from './cargo.js'
export function prepare(payload, deliver) {
  const furniture = furniturePack(meshBytes(payload))
  const parts = []
  for (const list of furniture)
    for (const { data, st, index } of list) parts.push(data.buffer, st.buffer, index.buffer)
  deliver({ key: 'furniture', payload: furniture }, parts)
  const far = airframe(true),
    full = airframe()
  const { shipment, transfer } = loadCargo([
    [far.outer, far.glass],
    [full.outer, full.glass],
    [cockpitBody(), airbornePilot()],
  ])
  deliver({ key: 'lark', payload: shipment }, transfer)
}
const depot = new Map()
const used = new Set()
export function receive(key, payload) {
  if (!used.has(key)) depot.set(key, payload)
}
export function prepared(key) {
  const data = depot.get(key)
  depot.delete(key)
  used.add(key)
  if (!data) return null
  if (key === 'lark') {
    const [[lo, gl], [hi, gh], [body, pilot]] = unloadCargo(data)
    return [{ outer: lo, glass: gl }, { outer: hi, glass: gh }, body, pilot]
  }
  return data
}
