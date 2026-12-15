import { arid } from './arid.js'
import { orchids } from './orchids.js'
import { castSolid } from '../patina.js'
import { rng } from '../../land.js'
import { tropics, fern } from './tropics.js'
import { aquatic } from './lotus.js'
import { nurseryVertex, nurserySurface } from './venation.js'
const { PI } = Math
export const greenhousePlants = [...tropics, ...aquatic, ...arid, ...orchids]
export function specimens(plan) {
  let count = 0
  for (let house of plan.ranges) {
    const { s, id } = house
    for (let bed of house.crops) {
      const { x, Y, z, species, e, index, i } = bed
      const rand = rng(176282 + index * 127 + id * 736)
      const inwards = -e * PI * 0.5
      const plant = (kind, a, v, yaw = inwards, scale = 1, stretch = 1, dh = 0) => {
        const key = typeof kind === 'string' ? kind : 'bloom' + kind
        const p = s.place(
          key,
          x + a * e,
          Y + dh,
          z + v,
          yaw,
          0,
          x + a * e,
          z + v,
          rand(),
          rand(),
          scale,
          scale * stretch,
          scale,
        )
        count++
        return p
      }
      const random = (a, b) => a + (b - a) * rand()
      const spread = (r = 1) => random(-r, r)
      if (!id) {
        for (let j = 0; j < 3; j++) {
          const solitary = species === 2 && j === 1
          const size = solitary ? 1.068 : species === 0 ? 1.041 + spread(0.19) : 0.786 + spread(0.142)
          const dir = inwards + (species === 0 ? spread(0.421) : spread(j === 1 ? 0.528 : PI))
          const place = plant(
            species,
            spread(0.127) - (j === 1 ? 0.361 : 0.247),
            (j - 1) * 1.435 + spread(0.114),
            dir,
            size,
            random(0.869, 1.128),
          )
          if (j === 1) bed.hero = place
        }
        for (let j = 0; j < 4; j++) {
          const kind = (j + i) % 2 === 0 ? 2 : species === 1 ? 0 : 1
          const s = kind === 2 ? random(0.924, 1.095) : random(0.87, 1.283)
          plant(
            kind,
            0.591 + spread(0.129),
            (j - 1.5) * 1.122 + spread(0.097),
            inwards + spread(0.763),
            s,
            kind === 2 ? random(0.796, 1.08) : random(1, 1.217),
          )
        }
        for (let j = 0; j < 9; j++)
          plant(
            'fern',
            -0.726 + spread(0.121),
            (j - 4) * 0.48 + spread(0.103),
            rand() * PI,
            random(0.676, 1.189),
          )
      }
      if (id === 1) {
        const n = species === 3 ? 5 : 4
        for (let j = 0; j < n; j++) {
          const lotus = species === 4
          const z = (j - (n - 1) * 0.5) * (lotus ? 1.115 : 0.869) + spread(0.053)
          const a = -0.385 + spread(0.19)
          const item = plant(
            species,
            a,
            z,
            inwards + spread(PI),
            lotus ? random(0.711, 0.921) : random(0.88, 1.136),
            random(0.829, 1.132),
          )
          if (j === 2) bed.hero = item
        }
        for (let j = 0; j < 4; j++) {
          const v = -1.729 + 1.042 * j + spread(0.081)
          const kind = species === 3 ? 4 : 5
          plant(
            kind,
            0.432 + spread(0.079),
            v,
            inwards + spread(PI),
            random(0.81, 1.032),
            random(0.821, 1.197),
          )
        }
        if (species === 5)
          for (let j = 0; j < 4; j++) {
            const v = -1.694 + 1.026 * j + spread(0.069)
            plant(3, spread(0.177), v, PI * rand(), 0.734 + spread(0.138))
          }
      }
      if (id === 2) {
        const n = species === 6 ? 4 : 3
        for (let j = 0; j < n; j++) {
          const size =
            species === 6
              ? random(0.695, 0.961)
              : species === 8
                ? random(0.83, 1.086)
                : random(0.678, 0.988)
          const v = ((j - (n - 1) * 0.5) * 4.273) / n + spread(0.104)
          const item = plant(
            species,
            -0.289 + spread(0.103),
            v,
            inwards + spread(0.611),
            size,
            random(0.877, 1.283),
          )
          if (j === 1) bed.hero = item
        }
        for (let j = 0; j < 4; j++) {
          const kind = species === 8 ? 6 : 8
          plant(
            kind,
            0.481 + spread(0.098),
            (j - 1.5) * 1.127 + spread(0.083),
            inwards + spread(0.881),
            random(0.762, 1.079),
            kind === 8 ? random(1, 1.382) : random(1.047, 1.553),
          )
        }
        for (let j = 0; j < 5; j++)
          plant(
            j % 2 === 1 ? 6 : 7,
            -0.732 + spread(0.084),
            (j - 2) * 0.933 + spread(0.1),
            rand() * PI,
            random(0.224, 0.343),
          )
        s.place('scree', x, Y, z, e < 0 ? 0 : PI)
      }
      if (id === 3) {
        for (let row of [0, 1]) {
          for (let j = 0; j < (row ? 5 : 6); j++) {
            const r = rand()
            const width = (row ? 0.92 : 1.066) + spread(0.087)
            const a = row ? 0.438 + spread(0.106) : -0.437 + spread(0.064)
            const v = row ? (j - 2) * 0.861 + spread(0.086) : (j - 2.5) * 0.756 + spread(0.057)
            const kind = row ? 9 + (j % 2 === 0 ? index % 3 : (index + 1) % 3) : species
            const h = row ? 0.133 : 0
            const place = plant(
              kind,
              a,
              v,
              inwards + spread(0.593),
              width,
              random(0.841, 1.18),
              0.292 * width + h,
            )
            s.place(
              row ? 'orchidBowl' : 'clayPot',
              x + e * a,
              Y + h,
              z + v,
              PI * rand(),
              0,
              0,
              0,
              0,
              0,
              width,
              width,
              width,
            )
            if (!row && j === 3) bed.hero = place
          }
        }
        s.place('orchidRack', x + e * 0.462, Y, z)
        if (i === 0) s.place('basketRod', x, 0, 0)
        for (let j of [-1, 1]) {
          const a = spread(0.208),
            v = j * 1.111
          s.place('hangingPot', x + a * e, Y + 1.739, z + v)
          plant(species, a, v, inwards + spread(0.731), 0.891, 0.877, 2.031)
        }
      }
    }
  }
  plan.specimens = count
}
export function flowerDraw(draw, shader) {
  const material = shader(nurseryVertex, nurserySurface, { mask: castSolid })
  for (let [j, f] of greenhousePlants.entries()) {
    const big = j === 2 || j === 1 || j === 5
    draw(
      'bloom' + j,
      f,
      [
        [3, big ? 1.936 : 1.633, 0.742, 0, 0],
        [2, big ? 4.071 : 3.791, 1.741, 0, 0],
        [1, big ? 12.432 : 10.712, 5.488, 6.649, 1.473],
        [0, big ? 87 : 52, big ? 48 : 29, 32, 12],
      ],
      material,
      { pad: 0.107, span: 11 },
    )
  }
  draw(
    'fern',
    fern,
    [
      [3, 1.143, 0, 0, 0],
      [2, 2.567, 0.983, 0, 0],
      [1, 6.361, 2.821, 2.234, 0],
      [0, 43, 15, 8, 3],
    ],
    material,
    { pad: 0.049, span: 11 },
  )
}
