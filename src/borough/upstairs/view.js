import * as castIron from './castIron.js'
import * as tenants from './tenants.js'
import { repeatLayout } from '../repeat.js'
import { unit } from '../roadside.js'

const shells = { ...castIron, ...tenants }
// Thin, broken objects have a shorter reach than the large landings.
// Each far model retains the outline of its platform and top rail.
const tiers = {
  gallery: [
    [2, 21, 0, 0, 0],
    [1, 66, 32, 41, 17],
    [0, 217, 89, 91, 47],
  ],
  stair: [
    [2, 27, 9, 0, 0],
    [1, 82, 33, 33, 16],
    [0, 217, 89, 91, 47],
  ],
  hoist: [
    [2, 21, 0, 0, 0],
    [1, 74, 41, 32, 18],
  ],
  balcony: [
    [2, 16, 0, 0, 0],
    [1, 47, 21, 29, 14],
    [0, 156, 69, 72, 31],
  ],
  ledge: [
    [2, 15, 0, 0, 0],
    [1, 33, 14, 0, 0],
    [0, 94, 36, 32, 14],
  ],
  pots: [
    [2, 18, 0, 0, 0],
    [1, 42, 19, 0, 0],
    [0, 126, 54, 28, 16],
  ],
  cane: [
    [2, 18, 0, 0, 0],
    [1, 48, 14, 25, 11],
  ],
  clothes: [
    [2, 34, 13, 21, 0],
    [1, 72, 36, 48, 23],
    [0, 143, 93, 73, 34],
  ],
  cooling: [
    [2, 25, 0, 0, 0],
    [1, 51, 19, 0, 0],
    [0, 92, 34, 36, 11],
  ],
  elbows: [
    [2, 22, 0, 0, 0],
    [1, 54, 0, 0, 0],
  ],
  header: [
    [2, 24, 0, 0, 0],
    [1, 72, 0, 0, 0],
  ],
  drain: [
    [2, 15, 0, 0, 0],
    [1, 49, 17, 17, 0],
    [0, 144, 54, 53, 21],
  ],
}
export function installElevations(groups, paint) {
  for (let [name, layout] of Object.entries(groups)) {
    const geometry = unit(shells[name], tiers[name])
    repeatLayout(layout, geometry, paint, 'upper-' + name, { order: 0.132 })
  }
}
