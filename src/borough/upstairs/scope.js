import { layoutRows } from '../placements.js'
import { upperFloors } from './landings.js'
// Single bounding volume per model, including moving fabric. The worker
// builds and sorts all the lots. Its three typed buffers go to the draw
// list without reconstructing body instances on the foreground thread.
export const bounds = {
  gallery: [0, 0.14, 0.71, 3.22, 0.993, 0.886],
  stair: [0, 2.113, 1.047, 1.983, 2.331, 0.429],
  hoist: [-2.527, -0.48, 1.537, 0.446, 1.475, 0.197],
  ledge: [0, 0.191, 0.28, 1.117, 0.487, 0.348],
  balcony: [0, 0.143, 0.456, 1.463, 1.107, 0.634],
  pots: [0, 0.19, 0.918, 0.85, 0.457, 0.367],
  cane: [0, 0.47, 0.454, 1.14, 0.521, 0.497],
  clothes: [0, -0.714, 0, 4.161, 1.122, 0.561],
  elbows: [0, -0.073, 0.066, 0.134, 0.174, 0.232],
  drain: [0, 0.5, 0.116, 0.126, 0.502, 0.166],
  header: [0, -0.133, 0.116, 0.172, 0.198, 0.186],
  cooling: [0, -0.131, 0.201, 0.603, 0.52, 0.341],
}
export function streetElevations(blocks) {
  const rows = upperFloors(blocks)
  const groups = {}
  for (let [tag, extent] of Object.entries(bounds)) {
    const places = rows[tag]
    if (places.length) groups[tag] = layoutRows(places, extent, 56)
  }
  return groups
}
