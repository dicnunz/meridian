import { streets } from '../space.js'
import { unit } from '../roadside.js'
import { repeat } from '../repeat.js'
import { hangLine, registration, copperTape, suspension, dropper } from './ironmongery.js'

export function overhead({ paint, field }) {
  const { rows, wires } = hangLine(streets, field)
  const parts = [
    [
      'pole',
      registration,
      [
        [2, 33, 12, 0, 0],
        [1, 118, 43, 42, 0],
        [0, 471, 242, 193, 95],
      ],
    ],
    ['wire', copperTape, [[0, 223, 118, 95, 0]]],
    ['suspension', suspension, [[0, 161, 70, 0, 0]]],
    [
      'grip',
      dropper,
      [
        [1, 23, 0],
        [0, 67, 26],
      ],
    ],
  ]
  for (const [name, form, tiers] of parts)
    repeat(rows[name], unit(form, tiers), paint, 'lakeside-' + name, { span: 65 })
  return wires
}
