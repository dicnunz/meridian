import { fleetMeshes } from './lakeside/model.js'
import { ridge } from './grade.js'
import { roadworks } from './works.js'
import { unloadCargo } from '../cargo.js'

// Make the immutable base layer while the player chooses a first view.
// No second copy of the global elevation texture is needed on the worker.
export function prepareCity() {
  const profile = ridge()
  if (
    typeof Worker !== 'function' ||
    typeof WORKSHOP_SOURCE !== 'string' ||
    new URLSearchParams(location.search).has('foreground')
  )
    return Promise.resolve().then(() => roadworks(profile).concat(fleetMeshes()))
  return new Promise((resolve, reject) => {
    let link,
      worker,
      timer,
      finished = false
    function complete(shipment) {
      if (finished) return
      finished = true
      if (link) URL.revokeObjectURL(link)
      worker?.terminate()
      clearTimeout(timer)
      if (shipment) {
        try {
          resolve(unloadCargo(shipment))
          return
        } catch {}
      }
      Promise.resolve()
        .then(() => roadworks(profile).concat(fleetMeshes()))
        .then(resolve, reject)
    }
    try {
      link = URL.createObjectURL(new Blob([WORKSHOP_SOURCE], { type: 'text/javascript' }))
      worker = new Worker(link, { name: 'Meridian street survey' })
      worker.onmessage = (e) => complete(e.data.shipment)
      worker.onerror = (e) => {
        e.preventDefault()
        complete()
      }
      timer = setTimeout(() => complete(), 60000)
      worker.postMessage({ landmark: 'streets', profile })
    } catch {
      complete()
    }
  })
}
