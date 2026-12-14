import * as T from 'three'
import { uni } from './render.js'

// Each row has the aspect ratio of the surface it fits. Leave an inset
// around the ink to keep adjacent artwork out of the mip chain.
export function terminalSigns() {
  const canvas = document.createElement('canvas')
  const W = 2048,
    H = 256
  canvas.width = W
  canvas.height = 8 * H
  const g = canvas.getContext('2d', { alpha: false })
  const black = '#102030',
    ocean = '#1b3546',
    white = '#f5eedf',
    grey = '#9fb8bd',
    blue = '#72d6df',
    gold = '#ffb84e',
    smoke = '#395260',
    green = '#96e5ac'
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const label = (text, x, y, h, c = white, bold = 600, align = 'left', spacing = 0) => {
    g.fillStyle = c
    g.textAlign = align
    g.letterSpacing = spacing + 'px'
    g.textBaseline = 'middle'
    g.font = bold + ' ' + h + 'px Arial, sans-serif'
    g.fillText(text, x, y + 0.04 * h)
    g.letterSpacing = '0px'
  }
  const disc = (x, y, r, c, pen = 0) => {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    if (pen) {
      g.strokeStyle = c
      g.lineWidth = pen
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  const line = (path, c = white, pen = 1) => {
    g.beginPath()
    for (const [x, y] of path) g.lineTo(x, y)
    g.lineWidth = pen
    g.strokeStyle = c
    g.stroke()
  }
  const row = (index, w, c = black) => {
    g.setTransform(W / w, 0, 0, H / 100, 0, H * index)
    rect(0, 0, w, 100, c)
  }
  const glyph = (x, y, s, c = gold) => {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    disc(0, 0, 1, c, 0.148)
    line(
      [
        [-0.73, 0.153],
        [0, -0.49],
        [0.719, 0.153],
      ],
      c,
      0.151,
    )
    line(
      [
        [-0.54, 0.55],
        [0, 0.11],
        [0.54, 0.55],
      ],
      c,
      0.15,
    )
    g.restore()
  }
  row(0, 1000)
  glyph(58, 50, 32)
  label('SOUTH TERMINAL', 128, 50, 53, white, 700, 'left', 3.7)
  rect(709, 16, 2, 68, smoke)
  label('DEPARTURES', 747, 35, 21, grey, 600, 'left', 1.812)
  label('ORBITAL', 747, 66, 26, gold, 700, 'left', 3.361)
  for (const i of [0, 1, 2]) {
    const x = 921 + 22 * i
    line(
      [
        [x, 64],
        [x + 16, 48],
        [x, 32],
      ],
      gold,
      6,
    )
  }
  for (let i = 1; i <= 2; i++) {
    row(i, 325)
    rect(0, 0, 325, 23, ocean)
    glyph(13.2, 11.5, 7)
    label(i === 1 ? 'SURVEY  /  03' : 'SOUTH TERMINAL', 27, 12, 10, white, 600, 'left', 1.21)
    label('FLIGHT GUIDE', 312, 12, 6.2, grey, 700, 'right', 0.62)
    rect(0, 89, 325, 11, ocean)
    label(
      i === 1
        ? 'EXTERIOR EXCURSION    /    MANUAL CONTROL AFTER RELEASE'
        : 'BOARD AT THE RAIL    /    SURVEY CRAFT 03',
      11,
      94,
      4.81,
      white,
      600,
      'left',
      0.76,
    )
    disc(279, 94, 2.174, green)
    label('READY', 287, 94, 5.3, green, 700, 'left', 0.61)
  }
  rowInfo()
  function rowInfo() {
    g.setTransform(W / 325, 0, 0, H / 100, 0, H)
    // Departure against a side elevation of the cylindrical habitat.
    for (let x = 12; x < 164; x += 5.1) rect(x, 31, 1, 46, smoke)
    rect(10, 34, 159, 41, ocean)
    rect(10, 31, 161, 1.5, grey)
    rect(10, 75, 161, 1.5, grey)
    rect(169, 31, 2, 46, grey)
    line(
      [
        [12, 53.962],
        [171, 53.962],
      ],
      gold,
      0.846,
    )
    for (let j = 0; j < 5; j++) rect(j * 32 + 20, 32, 1.41, 43, smoke)
    for (let j = 0; j < 7; j++) rect(j * 21.9 + 14, 52.1, 3.81, 3.864, gold)
    line(
      [
        [163, 67],
        [190, 67],
        [218, 39],
        [271, 39],
      ],
      blue,
      1.812,
    )
    line(
      [
        [262, 34],
        [271, 39],
        [262, 44],
      ],
      blue,
      2,
    )
    disc(163, 67, 4.128, black)
    disc(163, 67, 2.662, gold)
    disc(190, 67, 2.361, white)
    label('Meridian', 28, 42, 8.6, white)
    label('100 km', 28, 65, 6.271, grey)
    label('S. Terminal', 149, 82, 5.523, gold, 500, 'right')
    label('Release', 199, 72, 5.124, grey)
    label('Orbit', 279, 39, 9.337, white)
    label('Assisted return', 238, 62, 7.826, white)
    label('Select Dock to return here', 238, 74, 5.95, grey, 400)
    g.setTransform(W / 325, 0, 0, H / 100, 0, 2 * H)
    rect(14, 28, 107, 56, ocean)
    rect(14, 28, 107, 56, '#254659')
    rect(58, 55, 19, 29, black)
    for (let s of [-1, 1]) {
      for (let q of [
        [21, 43],
        [38, 38],
        [35, 64],
      ]) {
        rect(67 + s * q[0] - 6.1, q[1], 12.2, 2.4, grey)
      }
      rect(67 + s * 46, 50, 3.03, 10.64, blue)
      rect(60 + s * 31, 77, 14.72, 4.24, smoke)
    }
    for (let y = 31; y < 54; y += 3) rect(66.6, y, 0.836, 1.61, gold)
    disc(67, 54, 3.419, gold)
    disc(67, 29, 2.367, green)
    line(
      [
        [67, 59.12],
        [61, 72.54],
        [66, 70.12],
        [67, 73.72],
        [68, 70.12],
        [73, 72.54],
        [67, 59.12],
      ],
      white,
      1.099,
    )
    for (let i = 0; i < 3; i++) {
      const y = 36 + 20 * i
      disc(139, y, 2.953, [green, gold, blue][i])
      label(['Ground lift', 'Boarding rail', 'Flight guide'][i], 147, y, 9.331, white)
      label(
        ['Surface · 4,498 m below', 'Launch and return', 'Route and seating'][i],
        221,
        y,
        7.354,
        grey,
        400,
      )
    }
  }
  row(3, 532)
  line(
    [
      [50, 81],
      [50, 19],
      [20, 49],
    ],
    gold,
    9,
  )
  line(
    [
      [50, 19],
      [80, 49],
    ],
    gold,
    9,
  )
  label('Ground lift', 114, 50, 62, white, 600)
  rect(445, 10, 67, 80, gold)
  for (const x of [461, 478, 495]) {
    disc(x, 29, 5.31, black)
    rect(x - 5.51, 39, 11.02, 18, black)
    rect(x - 4.625, 51, 3.31, 21, black)
    rect(x + 1.315, 51, 3.31, 21, black)
  }
  row(4, 360, '#e8e3d5')
  rect(0, 0, 22, 100, '#e46f20')
  label('03', 44, 51, 84, black, 900)
  rect(168, 14, 3, 72, '#395260')
  label('SURVEY', 187, 35, 30, black, 800, 'left', 2.414)
  label('MERIDIAN', 189, 69, 20, smoke, 700, 'left', 2.19)
  row(5, 565)
  glyph(54, 50, 30)
  label('South Terminal', 109, 34, 43, white, 600)
  label('LAUNCH HALL     /     4,560 m', 111, 74, 19, gold, 600, 'left', 1.93)
  line(
    [
      [504, 81],
      [504, 19],
      [472, 51],
    ],
    gold,
    8,
  )
  line(
    [
      [504, 19],
      [536, 51],
    ],
    gold,
    8,
  )
  row(6, 1010)
  glyph(61, 50, 31)
  label('SURVEY OPERATIONS', 136, 50, 55, white, 600, 'left', 5.55)
  rect(888, 20, 85, 60, gold)
  label('03', 930, 52, 44, black, 900, 'center')
  row(7, 185)
  rect(0, 0, 185, 24, ocean)
  glyph(13.851, 12, 7.073)
  label('SURVEY CRAFT', 28, 12, 10.251, white, 700, 'left', 0.95)
  label('03', 170, 12, 12, gold, 700, 'right')
  disc(14, 39, 3.66, green)
  label('Ready for boarding', 23, 39, 11.27, green, 600)
  label('Orbital survey', 11, 62, 17.11, white)
  label('Depart from the rail', 12, 83, 9.7, grey, 400)
  g.setTransform(1, 0, 0, 1, 0, 0)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  uni('flightBoards', texture)
}
