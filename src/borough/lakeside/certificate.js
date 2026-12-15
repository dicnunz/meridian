// Linework for a second page in the municipal ticket book. This is the
// street side elevation of the same seven-window car in the simulation.
import { platforms } from '../line.js'
import { qualified } from './practice.js'
const { sin, cos, PI } = Math
export function drivingCertificate(book, press) {
  const { g, w, copy, mono, line, rect, ring, ink, brown, gold, paper } = press
  const n = qualified(book),
    full = n === 8,
    car = book.car ?? 151
  const black = '#162927',
    light = '#ffefc2',
    shell = '#1d4c40',
    rust = '#814226',
    brass = '#d69a4f'
  const print = (s, x, y, size, color, limit) =>
    copy(s, x, y, size, color, 'Georgia', '600', 'center', limit)
  function disk(x, y, r, c) {
    g.fillStyle = c
    g.beginPath()
    g.arc(x, y, r, 0, 2 * PI)
    g.fill()
  }
  function stroke(points, c, width = 1) {
    g.beginPath()
    for (let [x, y] of points) g.lineTo(x, y)
    g.lineWidth = width
    g.strokeStyle = c
    g.stroke()
  }
  function panel(x, y, w, h, r, c) {
    g.fillStyle = c
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  // The registration board and copperplate.
  line(ink, 2, 70, 205, 1050, 566)
  rect(74, 209, 1042, 558, '#f8edcdaf')
  mono('H O L L I S    /    C A R    ' + car, 99, 241, 19, brown)
  mono('B . M . E .     0 1', 1086, 241, 19, ink, 'right')
  for (let x of [91, 1099]) for (let y of [221, 755]) disk(x, y, 3, brass)
  for (let y = 297; y < 668; y += 7.75) rect(95, y, 997, 1, '#70572922')
  g.save()
  g.translate(594, 373)
  // Live conductor, carbon runner, collector, insulators and vanes.
  rect(-497, -79, 994, 2, rust)
  stroke(
    [
      [-105, 20],
      [113, 20],
      [69, -28],
      [5, -76],
      [-52, -76],
      [-110, -27],
      [-59, 21],
      [68, 21],
      [113, -27],
      [46, -75],
    ],
    black,
    5,
  )
  stroke(
    [
      [-111, -27],
      [68, -27],
      [-8, 19],
      [-55, -72],
      [57, -73],
      [113, -27],
    ],
    rust,
    2,
  )
  for (let y of [-77, -70]) rect(-64, y, 134, 4, black)
  for (let x of [-98, -74, 79, 102]) {
    for (let j = 0; j < 4; j++) rect(x - 6, 3 * j + 9, 12, 2, black)
  }
  for (let k of [-1, 1]) {
    g.save()
    g.scale(k, 1)
    panel(122, 12, 176, 18, 6, black)
    for (let j = 0; j < 17; j++) rect(128 + j * 10, 14, 3, 11, gold)
    for (let j = 0; j < 2; j++) {
      panel(323 + j * 48, 16, 34, 12, 4, black)
      rect(328 + j * 48, 13, 24, 4, ink)
    }
    g.restore()
  }
  // Spoked truck wheels and brake links. The same transverse and
  // longitudinal lines carry through the whole engraving.
  rect(-355, 233, 710, 33, black)
  for (let j = -118; j < 120; j += 21) rect(j, 261, 17, 21, ink)
  for (let side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    panel(143, 255, 202, 19, 5, black)
    for (let x of [185, 303]) {
      disk(x, 276, 29, black)
      ring(x, 276, 21, gold, 1.7)
      for (let j = 0; j < 16; j++) {
        let a = (PI * j) / 8
        stroke(
          [
            [x, 276],
            [x + 19 * cos(a), 276 + 19 * sin(a)],
          ],
          gold,
          1.4,
        )
      }
      disk(x, 276, 11, rust)
      ring(x, 276, 8, light, 2)
    }
    panel(398, 243, 62, 28, 6, black)
    panel(422, 259, 69, 13, 3, black)
    rect(474, 256, 9, 27, ink)
    rect(188, 271, 113, 7, rust)
    rect(188, 273, 113, 2, brass)
    panel(222, 256, 49, 28, 8, black)
    for (let j = 0; j < 6; j++) rect(229, 258 + 4 * j, 35, 2, gold)
    for (let x = 149; x < 350; x += 13) disk(x, 262, 1.8, brass)
    g.restore()
  }
  panel(-470, 25, 940, 226, 23, black)
  panel(-466, 29, 932, 216, 19, shell)
  panel(-464, 33, 928, 133, 9, gold)
  panel(-473, 24, 946, 19, 9, ink)
  panel(-476, 32, 952, 5, 2, brass)
  rect(-464, 41, 928, 3, black)
  for (let j = 0; j < 151; j++) rect(-451 + j * 6, 25, 1.5, 6, '#efd48b80')
  function windowBay(x, width) {
    panel(x, 61, width, 96, 3, rust)
    panel(x + 3, 64, width - 6, 90, 2, black)
    rect(x + 6, 68, width - 12, 82, '#52786a')
    stroke(
      [
        [x + 8, 126],
        [x + width - 8, 77],
      ],
      '#9dbaa1',
      5,
    )
    stroke(
      [
        [x + 8, 134],
        [x + width - 8, 85],
      ],
      '#9dbaa1',
      2,
    )
    rect(x + 6, 80, width - 12, 3, black)
    rect(x + 6, 81, width - 12, 1, brass)
    rect(x + 5, 130, width - 10, 4, ink)
    rect(x + 5, 131, width - 10, 1, light)
    rect(x + 6, 145, width - 12, 5, '#345345')
  }
  for (let j = -3; j <= 3; j++) windowBay(81 * j - 37, 74)
  for (let side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    windowBay(295, 74)
    windowBay(382, 72)
    line(rust, 3, 290, 48, 84, 112)
    rect(292, 165, 80, 78, black)
    for (let j = 0; j < 5; j++) rect(297, 182 + j * 13, 70, 4, brass)
    for (let j = 0; j < 6; j++) rect(291 + j * 16, 165, 2, 70, rust)
    for (let x of [385, 438]) {
      line(brass, 2, x, 181, 15, 39)
      line(brass, 1, x + 3, 184, 9, 33)
    }
    for (let x of [286, 376]) {
      rect(x, 54, 3, 173, black)
      rect(x + 1, 49, 1.4, 174, light)
    }
    for (let y of [165, 229, 234]) {
      rect(0, y, 288, 2.3, gold)
      rect(377, y, 84, 2.3, gold)
    }
    disk(168, 200, 19, black)
    for (let r of [12, 17]) ring(168, 200, r, brass, 1.3)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      disk(168 + 8 * cos(a), 200 + 8 * sin(a), 1.6, gold)
    }
    rect(466, 173, 5, 32, gold)
    for (let x = 3; x < 284; x += 14) disk(x, 239, 1.3, brass)
    g.restore()
  }
  line(brass, 2, -135, 174, 270, 49)
  line(brass, 1, -131, 178, 262, 41)
  print('B E L L W E T H E R', 0, 192, 17, light)
  mono('MUNICIPAL ELECTRIC', 0, 209, 11, gold, 'center')
  for (let side of [-1, 1]) {
    print(car, 237 * side, 201, 25, light)
    mono('1  /  LAKESIDE', 236 * side, 52, 12, black, 'center')
  }
  rect(-497, 305, 994, 5, black)
  for (let x = -471; x <= 485; x += 47) rect(x, 310, 30, 6, black)
  g.restore()
  mono(
    'L A K E S I D E    /    T R U C K S    I    &    I I    /    L I N E    1',
    595,
    730,
    18,
    ink,
    'center',
    974,
  )
  const cx = 1454
  mono('B E L L W E T H E R   •   0 1', cx, 240, 23, brown, 'center')
  copy(full ? 'Line qualification' : 'Apprentice record', cx, 310, 64, ink, 'Georgia', '400', 'center', 601)
  line(brown, 1.5, 1168, 360, 569, 0)
  print('Lakeside Line', cx, 413, 36, ink)
  mono('STOPS QUALIFIED    ' + n + ' / 8', cx, 473, 25, ink, 'center')
  mono('DISTANCE     ' + (book.distance / 1000).toFixed(2) + ' KM', cx, 511, 24, ink, 'center')
  mono('TRIPS COMPLETED     ' + book.count, cx, 547, 24, ink, 'center')
  // A double register in the colour of the conductor's rubber stamp.
  g.save()
  g.translate(cx, 661)
  g.rotate(-0.067)
  const imprint = full ? ink : brown
  for (let a of [0, 7]) line(imprint, 4 - a * 0.29, -245 + a, -60 + a, 490 - 2 * a, 120 - 2 * a)
  mono('M U N I C I P A L   E L E C T R I C', 0, -27, 17, imprint, 'center')
  print(full ? 'QUALIFIED' : 'SUPERVISED', 0, 14, 49, imprint)
  g.restore()
  rect(55, 807, w - 110, 66, ink)
  mono('D R I V E R ’ S    B E S T    M A R K S', 82, 840, 23, paper)
  mono('PASS    80 / 100        •        EIGHT STOPS', w - 80, 840, 22, gold, 'right')
  for (let d of platforms) {
    let i = d.index,
      x = 174 + i * 211,
      y = 977
    const points = book.best[i]
    const color = points >= 80 ? ink : points ? brown : '#795e4280'
    g.save()
    g.translate(x, y)
    g.rotate(sin(41 + 16 * i) * 0.074)
    disk(0, 0, 75, '#f9eed4cc')
    for (let r of [62, 71]) ring(0, 0, r, color, r === 62 ? 2 : 3)
    for (let j = 0; j < 40; j++) {
      const a = j * 0.05 * PI
      disk(66.5 * cos(a), 66.5 * sin(a), 1.6, color)
    }
    print(points || '—', 0, -6, points > 99 ? 42 : 48, color)
    mono(points >= 80 ? 'PASSED' : points ? 'RETRY' : '—', 0, 34, 15, color, 'center')
    g.restore()
    copy(d.name, x, 1096, 27, ink, 'Georgia', '400', 'center', 199)
  }
}
