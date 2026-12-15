import { bell } from '../bell/survey.js'
import { districts } from './feet.js'
import { streets } from './space.js'
import { repeat } from './repeat.js'
import { unit } from './roadside.js'
import { streetKit } from './easement.js'
import { bench, hydrant, bin, press, postal, meter } from './promFixtures.js'
import { rack, bicycle } from './hire.js'
import { planter } from './tub.js'

export function installStreetKit(signs, cover, plots) {
  const kit = streetKit((x, z, h) => districts(x + bell.x, z + bell.z, h), streets, signs.field, cover)
  plots.equip(kit, cover, signs.field)
  // Register parked bicycles with the same anchors as their docks. A
  // second instance stream lets a player take a single bike off display.
  kit.rows.cycle = kit.rows.rack.map((row) => {
    let v = row.slice()
    v[7] = -2
    return v
  })
  for (let [name, build, ranges] of [
    [
      'bench',
      bench,
      [
        [2, 14, 5, 0, 0],
        [1, 48, 23, 22, 6],
        [0, 159, 73, 111, 47],
      ],
    ],
    [
      'hydrant',
      hydrant,
      [
        [2, 13, 6, 0, 0],
        [1, 34, 19, 21, 9],
        [0, 118, 54, 72, 39],
      ],
    ],
    [
      'bin',
      bin,
      [
        [2, 11, 4, 0, 0],
        [1, 33, 14, 15, 6],
        [0, 126, 58, 83, 40],
      ],
    ],
    [
      'postal',
      postal,
      [
        [2, 18, 8, 0, 0],
        [1, 59, 27, 25, 11],
        [0, 165, 86, 146, 70],
      ],
    ],
    [
      'press',
      press,
      [
        [2, 16, 7, 0, 0],
        [1, 57, 29, 17, 5],
        [0, 156, 69, 121, 62],
      ],
    ],
    [
      'meter',
      meter,
      [
        [2, 10, 5, 0, 0],
        [1, 41, 21, 15, 6],
        [0, 98, 49, 65, 33],
      ],
    ],
    [
      'rack',
      rack,
      [
        [2, 15, 7, 0, 0],
        [1, 64, 38, 39, 18],
        [0, 107, 51, 72, 41],
      ],
    ],
    [
      'cycle',
      bicycle,
      [
        [2, 12, 4, 7, 0],
        [1, 29, 16, 19, 0],
        [0, 121, 62, 85, 46],
      ],
    ],
    [
      'planter',
      planter,
      [
        [2, 16, 6, 0, 0],
        [1, 47, 22, 21, 8],
        [0, 119, 61, 106, 51],
      ],
    ],
  ]) {
    repeat(kit.rows[name], unit(build, ranges), signs.paint, name, { pad: 0.167 })
  }
  return kit
}
