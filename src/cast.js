import {castHull} from './valley/keel/yard.js'
import { receiveHounds } from './hounds/packing.js'
import { receiveVehicles } from './parkway/depot.js'
import { receiveCabin } from './motors/cabin/assembly.js'
import { keepVoices } from './borough/lakeside/resonance.js'
// Build the street wardrobe once beside the loading screen. The player
// can turn into a market without decompressing a head and sewing sleeves
// during that turn. Keep the browser's synchronous fallback for file
// viewers which disable workers entirely.
import { drivers, motorman, cabCostume } from './borough/lakeside/uniform.js'
import { citizen } from './figure.js'
import { unloadCargo } from './cargo.js'
import { BufferAttribute } from 'three'
export const apronTeam = [1, 5, 8, 9, 10, 13, 16, 20, 21, 23]
export const dayPack = { fineHands: true, jacket: 0xc86230, pants: 0x374146, cap: 0x293839 }
const truncate = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x)
function compact(attribute, kind) {
  const v = attribute.array
  if (kind === 'joint') {
    const a = new Uint8Array(v.length)
    for (let i = 0; i < v.length; i++) a[i] = Math.round(v[i])
    return new BufferAttribute(a, 1)
  }
  const position = kind === 'position'
  const limit = position ? 32767 : 127
  const result = position ? new Int16Array(v.length) : new Int8Array(v.length)
  for (let i = 0; i < v.length; i++) {
    const x = v[i]
    if (!Number.isFinite(x) || Math.abs(x) > 1.00001) return attribute
    result[i] = truncate(Math.round(x * limit), -limit, limit)
  }
  return new BufferAttribute(result, attribute.itemSize, true)
}
export function garment(id, lod, apron = false) {
  const g = id === 'traveller' ? citizen(12, 2, false, dayPack) : citizen(id, lod, apron)
  return compactGarment(g)
}
export function compactGarment(g) {
  for (let key of ['normal', 'position', 'joint']) g.setAttribute(key, compact(g.attributes[key], key))
  return g
}
export function wardrobeList() {
  const list = []
  for (let lod = 0; lod < 3; lod++) {
    for (let i = 0; i < 24; i++) list.push([garment(i, lod), null, lod * 100 + i])
    for (let i of drivers)
      list.push([compactGarment(citizen(i, lod, false, motorman())), null, cabCostume + lod * 100 + i])
    for (let i of apronTeam) list.push([garment(i, lod, true), null, lod * 100 + i + 400])
  }
  list.push([garment('traveller'), null, 'traveller'])
  return list
}
export function fittingRoom() {
  if (
    typeof Worker !== 'function' ||
    typeof WORKSHOP_SOURCE !== 'string' ||
    new URLSearchParams(location.search).has('foreground')
  )
    return Promise.resolve(new Map())
  return new Promise((resolve) => {
    let worker,
      timer,
      url,
      done = false
    let delivered = false
    function finish(data) {
      if (done) return
      done = true
      clearTimeout(timer)
      worker?.terminate()
      if (url) URL.revokeObjectURL(url)
      if (!delivered) deliver(data)
    }
    function deliver(data) {
      delivered = true
      const models = new Map()
      if (data) {
        try {
          for (let [g, , key] of unloadCargo(data)) models.set(key, g)
        } catch {}
      }
      resolve(models)
    }
    try {
      url = URL.createObjectURL(new Blob([WORKSHOP_SOURCE], { type: 'text/javascript' }))
      worker = new Worker(url, { name: 'Meridian wardrobe' })
      worker.onmessage = ({ data }) => {
        if (data.ready || data.error) return finish()
        if (data.boats) {
          for (const [raised, docked, key] of unloadCargo(data.boats)) {
            castHull(raised, key)
            if (docked) castHull(docked, key + 5)
          }
          return
        }
        if (data.canines) {
          receiveHounds(unloadCargo(data.canines))
          return
        }
        if (data.interior) {
          receiveCabin(unloadCargo(data.interior))
          return
        }
        if (data.vehicles) {
          try {
            receiveVehicles(unloadCargo(data.vehicles))
          } catch {
            finish()
          }
          return
        }
        keepVoices(data.notation)
        deliver(data.shipment)
      }
      worker.onerror = (e) => {
        e.preventDefault()
        finish()
      }
      timer = setTimeout(() => finish(), 47100)
      worker.postMessage({ landmark: 'residents', headData, wardrobeData, houndData, coachLight, fleet: true, boats: (navigator.deviceMemory || 8) >= 4 })
    } catch {
      finish()
    }
  })
}
