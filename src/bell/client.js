import { stationMeshes } from './model.js'
import { unloadCargo } from '../cargo.js'

// Keep cutting, unfolding and normal generation out of the first frame.
// An embedded blob worker also works in the standalone offline edition.
export function construct() {
  if (
    typeof Worker !== 'function' ||
    typeof WORKSHOP_SOURCE !== 'string' ||
    new URLSearchParams(location.search).has('foreground')
  )
    return Promise.resolve().then(stationMeshes)
  return new Promise((resolve) => {
    let url,
      worker,
      timer,
      done = false
    const finish = (shipment) => {
      if (done) return
      done = true
      if (url) URL.revokeObjectURL(url)
      worker?.terminate()
      clearTimeout(timer)
      if (shipment) {
        try {
          resolve(unloadCargo(shipment))
          return
        } catch {}
      }
      resolve(Promise.resolve().then(stationMeshes))
    }
    try {
      url = URL.createObjectURL(new Blob([WORKSHOP_SOURCE], { type: 'text/javascript' }))
      worker = new Worker(url, { name: 'Meridian Glass Quarter' })
      worker.onmessage = ({ data }) => finish(data.shipment)
      worker.onerror = (e) => {
        e.preventDefault()
        finish()
      }
      timer = setTimeout(() => finish(), 55000)
      worker.postMessage({ landmark: 'station' })
    } catch {
      finish()
    }
  })
}
