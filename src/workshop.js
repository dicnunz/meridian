import { setHeightMap } from './land.js'
import { settlement } from './settlement.js'
import { loadCargo } from './cargo.js'

// This module is bundled as a dedicated worker. A single request in flight
// bounds temporary memory and lets the foreground revise travel priorities.
self.onmessage = ({ data }) => {
  if (data.field) {
    setHeightMap(data.field)
    self.postMessage({ ready: true })
    return
  }
  const { id, i, j, level } = data
  try {
    const t = performance.now()
    const parts = settlement(i, j, level)
    const { shipment, transfer, bytes } = loadCargo(parts)
    self.postMessage({ id, shipment, bytes, elapsed: performance.now() - t }, transfer)
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
