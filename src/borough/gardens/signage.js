import { pitches, descriptions, names } from './fair.js'
export const art = { flight: 24 }
export function gardenSigns(ctx) {
  const { circle, poly, outline, rect, type, sheet, local } = ctx
  const brass = '#e1bc7c',
    paper = '#f3e8c8',
    green = '#113f40',
    light = '#8ab1a2'
  let cream = '#fbeace',
    ink = '#202f2e'
  for (let j = 0; j < pitches.length; j++) {
    const [name, kind, shade] = pitches[j]
    sheet(32 + j, shade, () => {
      const d = 1 + j
      outline(16, 16, 480, 224, 17, cream, 2)
      if (j % 2) outline(21, 21, 470, 214, 14, cream, 1)
      for (let u of [-1, 1]) {
        for (let i = 0; i < 3; i++) circle(256 + u * (61 + i * 9), 65, 1.6 + i * 0.3, brass)
        const x = 256 + u * 117
        poly(
          [
            [x, 65],
            [x + u * 69, 65],
          ],
          cream,
          2.1,
        )
        poly(
          [
            [x - u * 14, 65],
            [x - u * 7, 60],
            [x, 65],
            [x - u * 7, 70],
          ],
          brass,
        )
      }
      circle(256, 64, 31, brass, 2)
      type(String(d).padStart(2, '0'), 256, 74, 26, cream, 'Georgia,serif', 600, 81, 1.4)
      type(
        name,
        256,
        159,
        70,
        cream,
        j % 3 === 0 ? 'Georgia,serif' : 'Times New Roman,serif',
        j % 2 ? 700 : 500,
        417,
        0.614,
      )
      type(kind, 256, 205, 18, cream, 'Arial', 700, 416, 3.96)
    })
  }
  for (let i = 0; i < 3; i++)
    sheet(44 + i, ink, () => {
      for (let v = 0; v < 2; v++)
        for (let u = 0; u < 4; u++) {
          let id = i * 8 + v * 4 + u
          if (id >= names.length) continue
          const [label, price, measure] = descriptions[names[id]]
          let x = u * 128 + 64,
            y = v * 128
          outline(x - 55, y + 9, 110, 110, 5, brass, 1)
          type(label, x, y + 39, 19, paper, 'Georgia,serif', 600, 98, 0.1)
          poly(
            [
              [x - 42, y + 51],
              [x + 42, y + 51],
            ],
            brass,
            1.4,
          )
          type(price, x, y + 85, 32, cream, 'Arial', 600, 94, 0.1)
          type(measure, x, y + 106, 14, paper, 'Arial', 500, 90, 1.3)
        }
    })
  sheet(
    28,
    '#113831',
    () => {
      outline(18, 18, 988, 220, 21, brass, 2)
      outline(24, 24, 976, 208, 16, light, 1.4)
      const mid = 512
      for (let s of [-1, 1]) {
        const x = mid + s * 417
        for (let offset of [0, 7]) circle(x, 128, 42 + offset, brass, 2.15)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          const point = (r, d) => [x + r * Math.sin(a + d), 128 + r * Math.cos(a + d)]
          poly([point(34, 0), point(20, -0.216), point(12, 0), point(20, 0.216)], paper)
        }
        circle(x, 128, 7, brass)
        for (let y of [60, 196])
          poly(
            [
              [mid + s * 217, y],
              [mid + s * 344, y],
            ],
            brass,
            1.6,
          )
        for (let y of [60, 196]) circle(mid + s * 204, y, 4, paper)
      }
      type('THE    •    NORTH    •    WALK', 512, 68, 22, brass, 'Arial', 600, 367, 4.6)
      type('Glass Market', 512, 161, 104, paper, 'Georgia,serif', 500, 680, 5)
      type('PRODUCE   /   FLOWERS   /   CAFÉ', 512, 204, 18, light, 'Arial', 600, 357, 4.37)
    },
    2,
  )
  sheet(25, '#132f2c', () => {
    local(0, 0, 1, 0.5, () => {
      circle(256, 256, 251, brass)
      circle(256, 256, 242, paper)
      circle(256, 256, 235, ink, 3)
      circle(256, 256, 226, brass, 4)
      circle(256, 256, 156, brass, 2.2)
      circle(256, 256, 148, ink, 1.2)
      const names = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
      for (let j = 0; j < 60; j++) {
        const a = (Math.PI * j) / 30
        const xy = (r) => [256 + r * Math.sin(a), 256 - r * Math.cos(a)]
        poly([xy(223), xy(j % 5 ? 215 : 203)], ink, j % 5 ? 2.2 : 5.2)
        if (j % 5 === 0) {
          const [x, y] = xy(182)
          type(names[j / 5], x, y + 12, 32, ink, 'Georgia,serif', 700, 65)
        }
      }
      type('BELLWETHER', 256, 178, 17, ink, 'Arial', 600, 187, 1.86)
      type('EXCHANGE', 256, 199, 13, ink, 'Arial', 600, 139, 2.06)
      type('Station Time', 256, 348, 21, ink, 'Georgia,serif', 500, 195, 0.721)
      circle(256, 256, 47, brass, 2.2)
    })
  })
  sheet(art.flight, green, () => {
    const ring = (x, y, w, h, c, d) =>
      poly(
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
          [x, y],
        ],
        c,
        d,
      )
    ring(16, 16, 480, 224, brass, 3)
    ring(21, 21, 470, 214, brass, 1)
    for (let i of [29, 483]) for (let j of [29, 227]) circle(i, j, 3.76, brass)
    for (let x of [-1, 1]) {
      poly(
        [
          [256 + x * 32, 60],
          [256 + x * 191, 60],
        ],
        brass,
        2,
      )
      poly(
        [
          [256, 62],
          [256 + x * 27, 42],
          [256 + x * 14, 62],
          [256, 70],
        ],
        brass,
      )
    }
    type('Flight', 256, 136, 64, paper, 'Georgia,serif', 500, 421, 1.4)
    type('THE  NORTH  GATE  FOUNTAIN', 256, 172, 18, brass, 'Arial', 600, 431, 3.8)
    type('BELLWETHER    •    WATER  BOARD', 256, 211, 14, light, 'Arial', 600, 437, 2.84)
  })
}
