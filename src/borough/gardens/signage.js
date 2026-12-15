export const art = { flight: 24 }
export function gardenSigns(ctx) {
  const { circle, poly, outline, rect, type, sheet } = ctx
  const brass = '#e1bc7c',
    paper = '#f3e8c8',
    green = '#113f40',
    light = '#8ab1a2'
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
