import { bunch, lawnPieces, turfVertex, turfSurface } from './turf.js'
import { installTread } from '../../footfall.js'
import { parkFooting } from './grove.js'
import { nursery } from './herbarium.js'
import { boxwood, petals, spires } from './annuals.js'
import { shader } from '../../render.js'
import { repeat } from '../repeat.js'
import { unit } from '../roadside.js'
import { castSolid } from '../patina.js'
import { datePalm } from './palms.js'
import { plantVertex, plantSurface } from './botany.js'

export function plantBeds(plots, signs) {
  installTread(parkFooting(plots))
  const lawn = lawnPieces(plots)
  repeat(
    lawn,
    [
      [bunch(2), 6.11, 3.171, 0, 0],
      [bunch(1), 11.42, 5.921, 0, 0],
      [bunch(0), 22.92, 11.93, 0, 0],
    ],
    shader(turfVertex, turfSurface),
    'park-lawn',
    { scope: [0, 0.125, 0, 1.52, 0.353, 1.52], span: 16, order: 0.384 },
  )
  const beds = nursery(plots, signs.field)
  const greenery = shader(plantVertex, plantSurface, { mask: castSolid })
  for (let [type, plant] of Object.entries({ shrub: boxwood, petals, spires })) {
    const bush = type === 'shrub'
    repeat(
      beds[type],
      unit(plant, [
        [3, 5.83, 1.97, 0, 0],
        [2, 13.61, 4.877, 7.65, 1.212],
        [1, 33.428, 13.142, 16.41, 6.444],
        [0, bush ? 199 : 104, bush ? 98 : 56, bush ? 73 : 36, 26],
      ]),
      greenery,
      'border-' + type,
      { pad: 0.113, span: 33 },
    )
  }
  repeat(
    plots.palms,
    unit(datePalm, [
      [2, 18, 6, 0, 0],
      [1, 69, 29, 44, 13],
      [0, 524, 302, 163, 66],
    ]),
    greenery,
    'date-palms',
    { pad: 0.983 },
  )
}
