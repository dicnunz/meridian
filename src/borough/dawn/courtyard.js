import { wisteria } from './wisteria.js'
import { repeat } from '../repeat.js'
import { unit } from '../roadside.js'
import { placement } from '../placements.js'
import { specimen } from '../planting.js'
import { dawn } from './design.js'
import { lampPosts, seats, orchard, windmill, potted, arches, arcade } from './grove.js'
import { gateArbor, pergola } from './arbor.js'
import { bed, jar, mastBed } from './rims.js'
import { post, vane, cups, lantern, sofa } from './seats.js'
import { hash } from '../../land.js'
const { PI, sin, cos, floor, max } = Math
export function courtyard(signs, cover, install) {
  let h = dawn.top
  const at = (p, y = 0) => [p[0], h + y, p[1]]
  const origin = [0, h, 0]
  let fixed = (name, rows, fn, ranges, pad = 0.11) =>
    repeat(rows, unit(fn, ranges), signs.paint, 'garden-' + name, { pad })
  install(gateArbor, origin, 'arch', 157, 52)
  install(pergola, origin, 'pergola', 212, 88)
  install(mastBed, at(dawn.mast), 'grove', 134, 55)
  install(post, at(windmill), 'wind', 135, 56)
  const spinner = install(cups, at(windmill, 4.137), 'anemometer', 96, 41, true)
  const pointer = install(vane, at(windmill, 3.846), 'vanes', 147, 51, true)
  const lamps = lampPosts.map(([x, z, a]) => placement(x, h, z, a))
  fixed('light', lamps, lantern, [
    [2, 8.7, 4.1, 7, 0],
    [1, 32, 11, 29, 11],
    [0, 114, 57, 53, 27],
  ])
  const benches = seats.map(([x, z, a]) => placement(x, h, z, a))
  fixed('bench', benches, sofa, [
    [2, 9.4, 5.57, 7, 0],
    [1, 41, 21, 23, 13],
    [0, 113, 55, 66, 27],
  ])
  const stone = orchard.map(([x, z, r, type, width, height], k) => {
    const n = hash(k, 183, 271)
    cover.trees.push(specimen([x, z], h + 0.497, type, width, height, n, 0.041, n * 5.414))
    return placement(x, h, z, n * 2, 0, 1, 0, n, 1, r, 1, r)
  })
  fixed('treeBed', stone, bed, [
    [2, 9.6, 5, 0, 0],
    [1, 28, 13, 29, 7],
    [0, 107, 66, 66, 31],
  ])
  const urns = potted.map(([x, z], i) => placement(x, h, z, hash(i, 11, 4) * 5.52))
  fixed('terracotta', urns, jar, [
    [2, 7.1, 3.2, 0, 0],
    [1, 29, 17, 26, 8],
    [0, 67, 37, 41, 17],
  ])
  wisteria(fixed, cover)
  let lastT,
    rotation = 0
  return function weathercocks(p, t) {
    const dt = lastT === undefined ? t : Math.max(0, Math.min(1.1, t - lastT))
    rotation =
      (rotation + (2.592 + 1.215 * sin(t * 0.642) + 0.29 * cos(t * 1.62) + p.storm * 4.448) * dt) % (PI * 2)
    lastT = t
    spinner(...at(windmill, 4.137), rotation)
    pointer(
      ...at(windmill, 3.846),
      0.28 + sin(t * 0.124) * 0.828 + sin(t * 1.082) * 0.228 + 0.083 * cos(t * 3.94),
    )
  }
}
