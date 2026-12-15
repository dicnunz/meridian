import { controls } from './controls.js'
import { CarBuilder } from './carBuilder.js'
import { mechanism } from './mechanism.js'
import { flanks } from './coachwork.js'
import { lampHouses } from './lampHouse.js'
import { clerestory } from './clerestory.js'
import { saloon } from './saloon.js'
import { atlas } from '../../transportUV.js'
import { L } from './varnish.js'
import { part } from './carriage.js'
export const bodyBuilders = [flanks, lampHouses, clerestory, saloon, controls, mechanism]
export function assemble(k, glass = false) {
  const b = new CarBuilder(k === 3)
  for (let make of glass ? [flanks, lampHouses, controls] : bodyBuilders) make(b, k, glass)
  b.seal()
  return b
}

export function fleetMeshes() {
  const parts = []
  for (let k = 0; k <= 3; k++) {
    const b = assemble(k)
    if (k === 3) saloonCharts(b)
    parts.push([b.finish(), null, { surface: 'hollis', tier: k }])
  }
  parts.push([assemble(2, true).finish(), null, { surface: 'hollis', tier: 4 }])
  return parts
}

export const salonSheet = { x: 0, y: 0, w: 2048, h: 1472 }
export const emitters = new Set([
  L.lights,
  L.glow,
  L.opal,
  L.brake,
  L.daylight,
  L.whistle,
  L.button,
  L.boarding,
])
const litPart = (id) => id === 0 || id === part.door || id === part.door + 1
export function saloonCharts(b, survey = false) {
  const labels = b.labels()
  return atlas('hollis', [0, 0, 0], [b], {
    ...salonSheet,
    survey,
    density: 0.782,
    clip(x, y, z, m, component, n) {
      return (
        litPart(labels[n * 4]) &&
        !emitters.has(m) &&
        y > 0.587 &&
        y < 3.314 &&
        Math.abs(x) < 1.308 &&
        Math.abs(z) < 6.613
      )
    },
    resolution(x, y, z, m) {
      if (m === L.moquette || m === L.leather) return 48
      if (y < 1.03 && Math.abs(x) < 1.02) return 57
      if (y > 2.916) return 26
      if (Math.abs(z) > 4.987 && Math.abs(x) < 0.903) return 45
      if (m === 2 || m === 18 || m === 3) return 23
      return 38
    },
  })
}
