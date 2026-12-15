import { cisterns } from './springs.js'
import { unit } from '../roadside.js'
import { repeat } from '../repeat.js'
import { shader } from '../../render.js'
import { fountain } from './fountain.js'
import { runningWater, waterCourse, waterLight } from './jets.js'

export function installParks(plan, signs) {
  cisterns(plan)
  const { pieces } = plan
  const draw = (key, build, ranges, material = signs.paint, options = {}, name = key) => {
    return repeat(pieces[key], unit(build, ranges), material, 'square-' + name, options)
  }
  draw('flight', fountain, [
    [2, 23, 8, 0, 0],
    [1, 87, 38, 54, 14],
    [0, 610, 338, 233, 84],
  ])
  const moving = shader(waterCourse, waterLight)
  draw(
    'flight',
    runningWater,
    [
      [2, 23, 9, 0, 0],
      [1, 69, 27, 0, 0],
      [0, 366, 179, 0, 0],
    ],
    moving,
    { pad: 1.51, order: 0.284 },
    'jets',
  )
}
