// The bikes are from the same workshop as the Bellwether hire fleet.
// Use the same frame and locks and fit local enamel plates to them.
import { rack, bicycle } from '../borough/hire.js'
import { M } from '../bell/iron.js'
import { S } from '../borough/patina.js'
import { streets } from './lots.js'
const materials = {
  [M.iron]: 7,
  [M.steel]: 1,
  [M.brass]: 1,
  [M.rubber]: 0,
  [M.tyre]: 0,
  [M.bulb]: 3,
  [M.paint]: 50,
  [S.coat]: -50,
  [S.cycle]: -16,
}
function cast(f, draw) {
  const start = f.c.length
  draw(f, f.grade)
  for (let j = start; j < f.c.length; j += 4) {
    const m = f.c[j + 3]
    f.c[j + 3] = materials[m] ?? 0
    if (m === S.cycle) {
      const i = j / 2,
        k = (j / 4) % 4
      f.st[i] = k === 1 || k === 2 ? 1 : 0
      f.st[i + 1] = k > 1 ? 1 : 0
    }
  }
}
export function rentals(add) {
  const { racks, rentals } = streets().fittings
  add('lock', (f) => cast(f, rack), racks, [5.93, 31, 87], [0, 12, 41])
  add('loan', (f) => cast(f, bicycle), rentals, [7.56, 32, 82], [0, 13, 46])
  let last = null
  return (p) => {
    const id = p.bike?.dock
    if (id === last?.id) return
    if (last) last.hidden = false
    last = rentals[id - 9600001] || null
    if (last) last.hidden = true
  }
}
