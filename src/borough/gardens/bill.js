// A smaller sheet for outdoor scores, event bills and plant cards.
// Unit tile on the illustrator's table is 512 × 256.
import { CanvasTexture } from 'three'
import { remap } from '../../bell/iron.js'
import { graphics } from '../engraving.js'
import { S } from '../patina.js'
const { floor } = Math
export function bill(b, i, x, y, z, w, h) {
  const l = x - w / 2,
    r = x + w / 2,
    d = y - h / 2,
    t = y + h / 2
  b.quad([l, d, z], [r, d, z], [r, t, z], [l, t, z], 0xffffff, S.playbill, w, h)
  const u = (i % 4) * 0.25,
    v = 1 - floor(i / 4) * 0.125
  const a = u + 0.003,
    c = u + 0.247,
    e = v - 0.122,
    f = v - 0.003
  remap(b, a, e, c, e, c, f, a, f)
}
const white = '#efebd4',
  yellow = '#f1cc69',
  leaf = '#184239',
  maroon = '#873722',
  black = '#0f2227'
export function lawnTennis({ g, sheet, type, rect, circle, outline, local, poly }) {
  for (let i = 0; i < 2; i++) {
    let base = i ? maroon : leaf
    sheet(i, base, () => {
      outline(9, 9, 494, 238, 8, white, 3)
      type('FAIRFIELD  LAWN', 256, 52, 26, yellow, 'Arial', 600, 440, 7)
      type(i ? 'Clay court' : 'Grass court', 256, 144, 72, white, 'Georgia,serif', 400, 428)
      type('F I R S T    T O    F I V E', 256, 212, 22, white, 'Arial', 600, 411, 2)
      for (let x of [43, 469]) circle(x, 205, 6, yellow)
    })
    sheet(2 + i, base, () => {
      outline(8, 8, 496, 240, 7, white, 5)
      type('FAIRFIELD', 256, 53, 29, yellow, 'Arial', 600, 462, 5)
      for (let x of [143, 369]) {
        rect(x - 77, 68, 154, 119, black)
        outline(x - 80, 66, 160, 124, 5, '#b89752', 2)
        type(x === 143 ? 'SOUTH' : 'NORTH', x, 225, 22, white, 'Arial', 600, 199, 4)
      }
      circle(256, 116, 5, white)
      circle(256, 146, 5, white)
    })
  }
  sheet(4, '#123d37', () => {
    const racket = (a) =>
      local(
        256,
        130,
        1,
        1,
        () => {
          poly(
            [
              [0, -25],
              [0, 108],
            ],
            white,
            13,
          )
          poly(
            [
              [0, 25],
              [-28, -34],
              [28, -34],
              [0, 25],
            ],
            white,
            5,
          )
          circle(0, -59, 35, white, 8)
          for (let j = -3; j <= 3; j++) {
            const d = Math.sqrt(35 * 35 - j * j * 81)
            poly(
              [
                [j * 9, -59 - d],
                [j * 9, -59 + d],
              ],
              white,
              1.5,
            )
            poly(
              [
                [-d, -59 + j * 9],
                [d, -59 + j * 9],
              ],
              white,
              1.5,
            )
          }
        },
        a,
      )
    racket(0.706)
    racket(-0.706)
    circle(256, 59, 17, yellow)
    type('FAIR', 96, 145, 47, white, 'Georgia,serif', 600, 153, 1)
    type('FIELD', 416, 145, 47, white, 'Georgia,serif', 600, 153, 1)
  })
  sheet(5, black, () => {
    for (let i = 0; i < 10; i++) {
      const x = (i % 5) * 102.4 + 51.2,
        y = floor(i / 5) * 128
      type(String(i), x, y + 103, 107, white, 'Arial', 700, 86)
    }
  })
}
export function townBills(uni) {
  const sheet = document.createElement('canvas')
  sheet.width = 1536
  sheet.height = 1536
  const g = sheet.getContext('2d', { alpha: false })
  g.scale(0.75, 0.75)
  const graph = graphics(g)
  graph.rect(0, 0, 2048, 2048, black)
  lawnTennis(graph)
  const tx = new CanvasTexture(sheet)
  tx.anisotropy = 4
  tx.name = 'Fairfield playbills'
  uni('playbills', tx)
}
