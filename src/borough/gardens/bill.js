import { handLetter } from './taxonomy.js'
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
  northCommon(graph)
  warwick(graph)
  concert(graph)
  handLetter(graph)
  const tx = new CanvasTexture(sheet)
  tx.anisotropy = 4
  tx.name = 'Fairfield playbills'
  uni('playbills', tx)
}

function northCommon({ sheet, type, rect, circle, outline, poly }) {
  for (let i = 0; i < 2; i++)
    sheet(6 + i, i ? '#164550' : '#9a372c', () => {
      const yellow = '#fcd36d',
        letter = '#fff2d0'
      outline(10, 10, 492, 236, 9, letter, 3)
      poly(
        [
          [40, 53],
          [93, 40],
          [147, 53],
          [147, 127],
          [125, 164],
          [93, 188],
          [61, 164],
          [40, 127],
          [40, 53],
        ],
        letter,
        5,
      )
      type(i ? 'W' : 'E', 94, 137, 85, letter, 'Georgia,serif', 700, 83)
      type(i ? 'WEST' : 'EAST', 322, 135, 78, letter, 'Georgia,serif', 500, 291, 6)
      type('NORTH COMMON', 326, 187, 23, yellow, 'Arial', 600, 283, 4)
      for (let j = -1; j <= 1; j++) circle(93 + j * 22, 211, 6, yellow)
    })
  sheet(8, leaf, () => {
    outline(9, 9, 494, 238, 7, white, 3)
    type('NORTH COMMON', 256, 55, 24, yellow, 'Arial', 600, 444, 6)
    type('Penalty kicks', 256, 137, 61, white, 'Georgia,serif', 400, 422)
    type('JOIN AT EITHER END', 256, 201, 24, white, 'Arial', 600, 422, 4)
  })
}

function warwick({ sheet, type, rect, circle, outline, poly }) {
  sheet(9, '#15352e', () => {
    outline(7, 7, 498, 242, 8, '#b89859', 3)
    type('WARWICK   SQUARE', 256, 51, 24, yellow, 'Arial', 600, 421, 5)
    type('Giant Chess', 256, 142, 67, white, 'Georgia,serif', 500, 422)
    type('PLAY AT THE BOARD', 256, 203, 22, white, 'Arial', 600, 405, 5)
    for (let x of [54, 458]) circle(x, 193, 5, yellow)
  })
  for (let j = 0; j < 2; j++)
    sheet(10 + j, '#2d3130', () => {
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 128 + 64,
          y = (i >> 2) * 128 + 64
        outline(x - 54, y - 54, 108, 108, 11, '#b9a26e', 2)
        type((j ? '12345678' : 'ABCDEFGH')[i], x, y + 29, 82, '#e7c78e', 'Georgia,serif', 600, 96)
      }
    })
}

function concert({ sheet, type, rect, circle, outline, poly }) {
  for (let i = 0; i < 2; i++)
    sheet(12 + i, i ? '#61251e' : '#12322c', () => {
      outline(7, 7, 498, 242, 5, '#dfc088', 2)
      outline(15, 15, 482, 226, 3, '#b99767', 1.75)
      type('THE   SUMMER   PLAYERS', 256, 53, 21, yellow, 'Georgia,serif', 600, 387, 5)
      type(i ? 'Parade Ground' : 'Basin Gardens', 256, 131, 58, white, 'Georgia,serif', 400, 431)
      type('B A N D S T A N D', 256, 179, 23, yellow, 'Arial', 700, 378, 7)
      type('LIVE  QUARTET    •    OPEN  PIANO', 256, 215, 17, white, 'Arial', 600, 418, 3.3)
      for (let x of [34, 478]) for (let y of [34, 222]) circle(x, y, 6, yellow)
    })
  sheet(14, '#171b1c', () => {
    outline(6, 7, 500, 242, 18, '#665c41', 3)
    type('C A N T O', 256, 141, 92, '#cbb17c', 'Georgia,serif', 400, 416)
    type('ELECTRIC    •    1972', 256, 195, 26, '#a28d63', 'Arial', 600, 356, 4)
  })
  sheet(15, '#f1dfbd', () => {
    for (let k = 0; k < 4; k++) {
      const y = 26 + 55 * k
      for (let n = 0; n < 5; n++) rect(18, y + 6 * n, 478, 1.4, '#43392f')
      for (let n = 0; n < 18; n++) {
        let x = 31 + n * 26,
          h = y + ((n * 3) % 7) * 5
        circle(x, h, 4.7, '#43392f')
        rect(x + 3, h - 19, 1.6, 19, '#43392f')
        if (n % 5 === 3) rect(x + 10, y, 1.6, 24, '#43392f')
      }
    }
  })
}
