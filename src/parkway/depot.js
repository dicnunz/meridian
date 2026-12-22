// Bind the machining work to the end of the wardrobe worker. Materials
// and WebGL objects stay in the main view. Only typed geometry crosses.
import { commercial } from './freight.js'
import { makeAuto } from '../vehicles.js'
import { operate } from '../motors/panel.js'

function vehicle(type, tier, parked) {
  const shell = makeAuto(type, tier, parked, true)
  return parked && tier === 2 ? operate(shell, type) : shell
}
const stock = new Map()
export const fleetStock = () => stock.size
const key = (v, tier, parked, inside) => v * 3 + tier + (parked && tier === 2 ? 36 : 0) + (inside ? 72 : 0)
export function roadModel(v, tier, parked = false, inside = false) {
  const id = key(v, tier, parked, inside)
  let shape = stock.get(id)
  if (!shape) {
    shape = v < 8 ? vehicle(v, tier, parked) : commercial(v, tier, inside)
    stock.set(id, shape)
  }
  return shape
}
export function receiveVehicles(packages) {
  for (let [body, windows, d] of packages)
    if (!stock.has(d.id)) {
      stock.set(d.id, { body, windows, radius: d.radius, tyre: d.tyre })
    }
}
export function* vehicleParts() {
  function build(type, tier, parked = false, inside = false) {
    const { body, windows, tyre, radius } =
      type < 8 ? vehicle(type, tier, parked) : commercial(type, tier, inside)
    return [body, windows, { id: key(type, tier, parked, inside), tyre, radius }]
  }
  for (let tier of [0, 1]) yield Array.from({ length: 12 }, (_, v) => build(v, tier))
  for (let type of [6, 0, 1, 2, 3, 4, 5, 7]) yield [build(type, 2), build(type, 2, true)]
  for (let type of [11, 9, 10, 8]) yield [build(type, 2)]
  yield [build(8, 2, false, true)]
}
