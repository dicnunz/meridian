import { rollingStock } from './cars.js'
import { streets } from '../space.js'
import { unit } from '../roadside.js'
import { repeat } from '../repeat.js'
import { hangLine, registration, copperTape, suspension, dropper } from './ironmongery.js'
import { shader, uni } from '../../render.js'
import { Vector4 } from 'three'
import { depotVertex, solidLine, lineGlass } from './varnish.js'
import { castSolid } from '../patina.js'
import { depotSurvey, shelter, shelterGlazing, centralDisplay } from './stop.js'
import { nextService, platforms } from '../line.js'
import { serviceClock } from '../timing.js'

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

export function electric(signs, wires, parts) {
  const { islands, hall } = depotSurvey(streets, signs.field)
  const coaches = rollingStock(wires, parts)
  const timers = platforms.map(() => new Vector4())
  uni('lakesideInfo', timers)
  const opaque = shader(depotVertex, solidLine, { mask: castSolid })
  const glass = shader(depotVertex, lineGlass, {
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  repeat(
    islands,
    unit(shelter, [
      [2, 34, 14, 0, 0],
      [1, 112, 54, 35, 0],
      [0, 547, 238, 201, 87],
    ]),
    opaque,
    'electric',
  )
  repeat(islands, unit(shelterGlazing, [[1, 147, 62]]), glass, 'electric-glass', { order: 2.17 })
  repeat(
    hall,
    unit(centralDisplay, [
      [2, 41, 21],
      [1, 132, 52, 27, 15],
    ]),
    opaque,
    'electric-hall',
  )
  return function runLine(p, t, fast, settings) {
    const now = serviceClock(t)
    coaches(p, now, fast)
    for (let d of platforms) {
      const { id, seconds, departure } = nextService(now, d)
      timers[d.index].set(seconds, departure, id, 0)
    }
  }
}
