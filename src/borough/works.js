import { gardens, pave } from './gardens/plate.js'
import { cityShell } from './builders.js'
import { groundworks } from './courts.js'
import { pavingGrid, tiles } from './feet.js'
import { pavement } from './avenue.js'
import { grade, setGrade } from './grade.js'
import { railDeck } from './embedded.js'
import { subdivide } from './matrix.js'

export function roadworks(field) {
  setGrade(field)
  const { slab, kerb } = pavement()
  const parts = []
  function job(g, kind, reach, quick, floor = false, pitch = 54) {
    subdivide(g, pitch)
    if (floor) g.userData.steps = pavingGrid(g)
    parts.push([g, null, { surface: 'street', kind, reach, quick, order: 0.081 + parts.length * 0.002 }])
    if (floor) return tiles(g, g.userData.steps)
  }
  const paved = job(slab, 'slab', 3220, 1540, true, 83)
  job(kerb, 'cornice', 378, 201, false, 49)
  const { track, iron } = railDeck(paved)
  const railway = job(track, 'rails', 843, 440, true)
  job(iron, 'flange', 128, 81, false, 36)
  const plan = gardens()
  const fabric = groundworks(plan.city, plan)
  fabric.userData.civic = pave(plan)
  const open = job(fabric, 'courtyard', 3220, 1540, true, 91)
  const surface = (x, z) => open(x, z, railway(x, z, paved(x, z, grade(x, z))))
  return parts.concat(cityShell(surface))
}
