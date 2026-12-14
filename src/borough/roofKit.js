import { hash } from '../land.js'
import { specimen } from './planting.js'
import { step } from './axis.js'
import { unit } from './roadside.js'
import { repeat } from './repeat.js'
import * as models from './utility.js'

const distance = {
  trunk: [
    [2, 22, 0, 0, 0],
    [1, 89, 42, 42, 26],
    [0, 294, 143, 132, 62],
  ],
  rooflight: [
    [1, 75, 36, 38, 0],
    [0, 379, 156, 144, 61],
  ],
  attic: [
    [1, 81, 38, 54, 21],
    [0, 313, 136, 146, 56],
  ],
  cistern: [
    [2, 56, 18, 17, 0],
    [1, 127, 67, 63, 25],
    [0, 829, 402, 203, 83],
  ],
  fan: [
    [2, 23, 8, 0, 0],
    [1, 67, 31, 24, 16],
    [0, 204, 79, 64, 41],
  ],
  condenser: [
    [2, 22, 12, 0, 0],
    [1, 91, 51, 33, 22],
    [0, 373, 160, 116, 67],
  ],
  vent: [
    [2, 23, 0, 0, 0],
    [1, 116, 47, 47, 25],
  ],
  liftRoom: [
    [2, 44, 16, 14, 0],
    [1, 152, 75, 57, 28],
    [0, 652, 298, 207, 86],
  ],
  bus: [
    [2, 28, 0, 0, 0],
    [1, 72, 37, 36, 0],
    [0, 320, 125, 117, 54],
  ],
  banks: [
    [2, 26, 0, 0, 0],
    [1, 74, 36, 38, 0],
    [0, 451, 163, 87, 35],
  ],
  flue: [
    [2, 32, 0, 0, 0],
    [1, 97, 45, 41, 19],
    [0, 436, 218, 137, 71],
  ],
  dishes: [
    [2, 28, 0, 0, 0],
    [1, 176, 72, 93, 36],
  ],
  garden: [
    [2, 22, 0, 0, 0],
    [1, 139, 63, 37, 14],
    [0, 429, 172, 128, 53],
  ],
}
// Reuse the contact channel of the daylight field within private
// footprints. These pixels are entirely under a building at street level.
const width = {
  trunk: 0.987,
  rooflight: 2.447,
  attic: 1.361,
  cistern: 2.407,
  fan: 1.362,
  condenser: 2.157,
  vent: 0.741,
  liftRoom: 2.328,
  bus: 1.676,
  banks: 2.091,
  flue: 0.968,
  dishes: 1.314,
  garden: 2.184,
}
export function installUtility(rows, paint, field) {
  for (let name of Object.keys(distance)) {
    for (let [x, y, z, turn, sx, sy, sz] of rows[name]) {
      field.shade(x, z, width[name] * sx, name === 'banks' ? 0.552 : 0.796)
      if (
        name === 'condenser' ||
        name === 'banks' ||
        name === 'garden' ||
        name === 'liftRoom' ||
        name === 'rooflight'
      ) {
        for (let s of [-1, 1])
          field.shade(
            x + s * 1.487 * sx * Math.cos(turn),
            z - s * 1.487 * sx * Math.sin(turn),
            width[name] * 0.601 * sz,
            0.457,
          )
      }
    }
    repeat(rows[name], unit(models[name], distance[name]), paint, 'roof-' + name, {
      span: 81,
      pad: name === 'banks' ? 0.547 : 0.11,
      order: 0.036,
    })
  }
}
export function pots(rows, trees) {
  for (let [x, y, z, a, sx, sy, sz, code, u, v, w, id] of rows) {
    const axis = [Math.cos(a), -Math.sin(a)]
    for (let i = -2; i <= 2; i++) {
      const seed = hash(id, 271, i)
      const p = step([x, z], axis, 1.173 * i * sx, -0.966 * sz)
      trees.push(
        specimen(
          p,
          y + 0.717 * sy,
          3 + 4 * Math.floor(3 * seed),
          (2.016 + 0.686 * seed) * sx,
          (2.687 + 0.883 * hash(id, i, 476)) * sy,
          seed,
        ),
      )
    }
  }
}
