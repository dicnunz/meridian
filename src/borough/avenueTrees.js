import { PlaneGeometry } from 'three'
import { treeStock } from '../crown.js'
import { shader } from '../render.js'
import { bell } from '../bell/survey.js'
import { districts } from './feet.js'
import { streets } from './space.js'
import { unit } from './roadside.js'
import { repeat } from './repeat.js'
import { treeWalk } from './planting.js'
import { grate, guard, marker } from './grille.js'
import {
  canopyVertex,
  canopySurface,
  canopyMask,
  profileVertex,
  profileSurface,
  profileMask,
} from './foliage.js'

export function plantStands(rows) {
  const stock = treeStock()
  const scope = [0, 0.5, 0, 0.52, 0.514, 0.52]
  const model = shader(canopyVertex, canopySurface, { alphaToCoverage: true, mask: canopyMask })
  const leaf = shader(profileVertex, profileSurface, { alphaToCoverage: true, mask: profileMask })
  const sorted = Array.from({ length: 12 }, () => [])
  for (let item of rows) sorted[item[7]].push(item)
  for (let [i, items] of sorted.entries())
    if (items.length)
      repeat(items, [[stock[i], 42, 17, 41, 18]], model, 'deciduous-' + i, { scope, order: 0.85 })
  const panel = new PlaneGeometry(1, 1, 1, 2)
  for (let i of [2, 3]) panel.attributes.uv.setY(i, 0.124)
  repeat(rows, [[panel, 1324, 665, 214, 105]], leaf, 'boughs', {
    scope,
    start: [29, 9, 41, 18],
    order: 0.86,
  })
}
export function avenueTrees(signs) {
  const cover = treeWalk(
    (x, z, h) => districts(x + bell.x, z + bell.z, h),
    streets,
    signs.survey,
    signs.field,
  )
  repeat(
    cover.grates,
    unit(grate, [
      [2, 10.2, 4.2, 0, 0],
      [1, 29, 17, 0, 0],
      [0, 76, 38, 0, 0],
    ]),
    signs.paint,
    'tree-grates',
  )
  repeat(
    cover.guards,
    unit(guard, [
      [2, 16, 7, 9, 0],
      [1, 38, 13, 21, 0],
      [0, 91, 39, 56, 13],
    ]),
    signs.paint,
    'tree-guards',
  )
  repeat(
    cover.markers,
    unit(marker, [
      [2, 9, 3, 0, 0],
      [1, 40, 18, 25, 11],
    ]),
    signs.paint,
    'tree-plates',
  )
  return cover
}
