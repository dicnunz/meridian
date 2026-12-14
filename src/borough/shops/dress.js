import { approaches } from './approach.js'
import { assembleSteps, baluster, rail, slab } from './treads.js'
import { registerGround } from '../feet.js'
import { streets } from '../space.js'
import { shader } from '../../render.js'
import { repeat } from '../repeat.js'
import { unit } from '../roadside.js'
import { paintingVertex, paintingSurface } from './coating.js'
import { shops } from './decorate.js'
import { fascia, caseLight, sidePlate, carriageLamp, roundel, blade, flag, numberPlate } from './boards.js'
import { shade, basket, cornice, doorCap, portico } from './canvas.js'
import { castSolid } from '../patina.js'
const bands = [
  [2, 15, 5, 0, 0],
  [1, 55, 24, 23, 6],
  [0, 235, 104, 154, 81],
]
const signs = [
  [2, 13, 5, 0, 0],
  [1, 43, 24, 19, 6],
  [0, 155, 76, 119, 55],
]
const bulbs = [
  [2, 10, 0, 0, 0],
  [1, 29, 14, 17, 0],
  [0, 87, 42, 64, 29],
]
const awnings = [
  [2, 14, 5, 0, 0],
  [1, 54, 26, 32, 8],
  [0, 175, 86, 127, 67],
]
export function fitShops(collection, lighting) {
  const paint = shader(paintingVertex, paintingSurface, { mask: castSolid })
  const ground = shops(collection.stock, lighting.field)
  const doors = approaches(collection.stock, undefined, undefined, collection.stairs)
  delete collection.stairs
  ground.doors = doors
  registerGround(doors.index.surface)
  Object.assign(ground.rows, assembleSteps(doors.records, streets))
  for (let [name, build, tiers] of [
    [
      'slab',
      slab,
      [
        [2, 9, 3, 0, 0],
        [1, 37, 19, 9, 0],
        [0, 128, 61, 91, 46],
      ],
    ],
    ['rail', rail, signs],
    ['baluster', baluster, signs],
    ['shade', shade, awnings],
    ['basket', basket, awnings],
    ['cornice', cornice, awnings],
    ['doorCap', doorCap, awnings],
    ['portico', portico, awnings],
    ['fascia', fascia, bands],
    ['caseLight', caseLight, bands],
    ['sidePlate', sidePlate, bands],
    ['carriageLamp', carriageLamp, bulbs],
    ['roundel', roundel, signs],
    ['blade', blade, signs],
    ['flag', flag, signs],
    [
      'numeral',
      numberPlate,
      [
        [2, 8, 0, 0, 0],
        [1, 29, 15, 12, 0],
        [0, 61, 29, 12, 0],
      ],
    ],
  ]) {
    repeat(ground.rows[name], unit(build, tiers), paint, 'shops-' + name, {
      pad: name === 'flag' ? 0.239 : 0.072,
    })
  }
  return ground
}
