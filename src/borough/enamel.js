import { CanvasTexture } from 'three'
import { streetNames } from './streetPlan.js'
const cream = '#f4f0d9',
  green = '#15504d',
  tea = '#a5542b',
  night = '#182735',
  yellow = '#ffbe48'
const tau = Math.PI * 2
export function makeLegends() {
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = 2048
  const g = cvs.getContext('2d', { alpha: false })
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const text = (str, x, y, r, col, font = '700', width = 500, face = 'Arial') => {
    g.fillStyle = col
    g.font = font + ' ' + r + 'px ' + face
    g.textAlign = 'center'
    g.fillText(str, x, y, width)
  }
  const circle = (x, y, r, col, line = 0) => {
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    if (line) {
      g.strokeStyle = col
      g.lineWidth = line
      g.stroke()
    } else {
      g.fillStyle = col
      g.fill()
    }
  }
  const path = (points, col, size = 0, close = false) => {
    g.beginPath()
    g.moveTo(...points[0])
    for (let p of points.slice(1)) g.lineTo(...p)
    if (close) g.closePath()
    if (size) {
      g.strokeStyle = col
      g.lineWidth = size
      g.stroke()
    } else {
      g.fillStyle = col
      g.fill()
    }
  }
  const seal = (x, y, r, c) => {
    g.save()
    g.translate(x, y)
    g.scale(r / 36, r / 36)
    circle(0, 0, 35, c, 2.7)
    for (let j of [-1, 1]) {
      g.beginPath()
      g.ellipse(0, 0, 14.4, 35, -0.64 * j, 0, tau)
      g.strokeStyle = c
      g.lineWidth = 2.71
      g.stroke()
    }
    path(
      [
        [-43, 9],
        [43, -9],
      ],
      c,
      2.4,
    )
    circle(26, -5, 4.67, c)
    g.restore()
  }
  function border(x, y, w, h, r, col, sz) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.lineWidth = sz
    g.strokeStyle = col
    g.stroke()
  }
  rect(0, 0, 2048, 2048, night)
  const names = streetNames()
  for (let i = 0; i < names.length; i++) {
    g.save()
    g.translate(512 * (i % 4), 128 * Math.floor(i / 4))
    const c = names[i].includes('Highway') ? '#213f62' : names[i].includes('Esplanade') ? '#125467' : green
    rect(0, 0, 512, 128, c)
    border(13, 12, 486, 104, 12, cream, 3.9)
    seal(61, 64, 28, cream)
    rect(102, 26, 2, 76, '#b9c9b9')
    text(names[i], 295, 86, 64, cream, '600', 351)
    for (let x of [22, 490]) circle(x, 64, 3, '#ced6ca')
    g.restore()
  }
  function tile(i, fill) {
    g.save()
    g.translate((i % 8) * 256, 1152 + Math.floor(i / 8) * 256)
    if (i >= 24) g.scale(1, 0.5)
    rect(0, 0, 256, 256, fill)
  }
  const white = '#ffffff',
    black = '#000000'
  g.lineJoin = 'round'
  g.lineCap = 'round'
  tile(0, black)
  circle(146, 41, 23, white)
  path(
    [
      [110, 84],
      [141, 85],
      [139, 137],
      [113, 154],
      [98, 140],
    ],
    white,
  )
  path(
    [
      [144, 87],
      [175, 119],
      [204, 125],
    ],
    white,
    17,
  )
  path(
    [
      [119, 84],
      [81, 101],
      [67, 134],
    ],
    white,
    17,
  )
  path(
    [
      [116, 139],
      [98, 184],
      [68, 221],
    ],
    white,
    24,
  )
  path(
    [
      [121, 134],
      [157, 171],
      [174, 221],
    ],
    white,
    24,
  )
  g.restore()
  tile(1, black)
  path(
    [
      [85, 140],
      [85, 53],
      [87, 170],
      [108, 140],
      [108, 36],
      [111, 143],
      [134, 126],
      [134, 28],
      [135, 139],
      [159, 146],
      [159, 48],
      [160, 159],
    ],
    white,
    19,
  )
  path(
    [
      [75, 119],
      [68, 146],
      [97, 204],
      [99, 223],
      [155, 223],
      [159, 204],
      [206, 136],
      [202, 122],
      [193, 121],
      [167, 144],
      [167, 95],
      [85, 107],
    ],
    white,
  )
  path(
    [
      [95, 155],
      [59, 110],
      [53, 105],
    ],
    white,
    23,
  )
  g.restore()
  const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
  for (let i = 0; i < 10; i++) {
    tile(2 + i, black)
    let j = 0
    for (let [x, y, w, h] of [
      [77, 22, 102, 18],
      [181, 41, 18, 79],
      [181, 138, 18, 79],
      [77, 218, 102, 18],
      [57, 138, 18, 79],
      [57, 41, 18, 79],
      [77, 120, 102, 18],
    ])
      if (segments[i].includes('abcdefg'[j++])) rect(x, y, w, h, white)
    g.restore()
  }
  for (let [i, speed] of [25, 35, 45, 50, 60].entries()) {
    tile(12 + i, '#efefdf')
    border(14, 14, 228, 228, 12, night, 5)
    text('SPEED LIMIT', 128, 53, 34, night, '700', 192)
    text(String(speed), 128, 181, 147, night, '700', 199)
    text('km/h', 128, 221, 36, night)
    g.restore()
  }
  tile(17, yellow)
  border(17, 17, 222, 222, 9, night, 6)
  path(
    [
      [71, 120],
      [71, 64],
      [93, 53],
      [163, 53],
      [185, 64],
      [185, 145],
      [71, 145],
    ],
    night,
  )
  for (let k of [-1, 1]) {
    rect(k < 0 ? 83 : 133, 70, 40, 37, cream)
    circle(128 + k * 33, 125, 8, cream)
    path(
      [
        [128 + k * 32, 145],
        [128 + k * 47, 165],
      ],
      night,
      8,
    )
  }
  path(
    [
      [122, 51],
      [106, 39],
      [141, 39],
      [128, 52],
    ],
    night,
    4,
  )
  text('TRAM', 128, 217, 54, night, '700', 184)
  g.restore()
  tile(18, cream)
  border(12, 12, 232, 232, 9, night, 4)
  text('PUSH', 128, 76, 67, night)
  text('TO CROSS', 128, 124, 47, night, '700', 214)
  path(
    [
      [128, 219],
      [59, 163],
      [101, 163],
      [101, 139],
      [155, 139],
      [155, 163],
      [197, 163],
    ],
    night,
  )
  g.restore()
  // Four cloth standards. Compress the vertical design on the atlas and
  // unfold on the pole. Vary the artwork by street, not by object.
  for (let i = 0; i < 4; i++) {
    const [bg, bright, accent, label] = [
      ['#19444d', '#f0d8a1', '#d46f3f', 'GLASS EXCHANGE'],
      ['#872f23', '#ffdfab', '#202c42', 'GLASS MARKET'],
      ['#144767', '#c8e5dc', '#da9344', 'LAKESIDE LINE'],
      ['#daaa54', '#0f3938', '#f9eebf', 'BOTANIC WALK'],
    ][i]
    tile(19 + i, bg)
    g.translate(0, 8)
    g.scale(1, 1 / 2.8)
    let cy = 252
    rect(0, 217, 256, 171, accent)
    for (let j = 6; j >= 0; j--) {
      if (i === 0 || i === 1) {
        let r = j * 18 + 41
        path(
          [
            [128 - r, 464],
            [128 - r, cy],
            [128 + r, cy],
            [128 + r, 464],
          ],
          bg,
        )
        circle(128, cy, r, bg)
        g.beginPath()
        g.arc(128, cy, r, Math.PI, tau)
        g.lineTo(128 + r, 464)
        g.moveTo(128 - r, cy)
        g.lineTo(128 - r, 464)
        g.strokeStyle = j % 3 === 1 ? accent : bright
        g.lineWidth = 5
        g.stroke()
      } else {
        for (let s of [-1, 1]) {
          g.save()
          g.translate(128, cy + j * 28)
          g.rotate(-0.83 * s)
          g.beginPath()
          g.ellipse(0, -72, 21, 69, 0, 0, tau)
          g.fillStyle = j % 2 === 0 ? bg : bright
          g.fill()
          g.restore()
        }
      }
    }
    rect(0, 438, 256, 57, bg)
    seal(128, 232, 31, bright)
    text(label, 128, 518, 51, bright, '700', 207)
    rect(23, 538, 210, 3, bright)
    text('B E L L W E T H E R', 128, 584, 24, bright, '700', 202)
    text('M  ·  0' + (i + 1), 128, 631, 27, bright)
    g.restore()
  }
  tile(23, '#dfca8e')
  border(13, 13, 230, 230, 10, green, 5)
  seal(128, 97, 61, green)
  text('CIVIC LIGHT', 128, 202, 43, green, '700', 204)
  text('1886', 128, 229, 20, green)
  g.restore()
  for (let i = 0; i < 2; i++) {
    tile(24 + i, green)
    border(12, 13, 232, 230, 14, cream, 4)
    // The last row holds landscape plates in a 2:1 frame.
    g.scale(1, 2)
    text('C I T Y   F O R E S T R Y', 128, 33, 17, '#e6c589', '600', 188)
    text(i ? 'Common linden' : 'London plane', 128, 73, 36, cream, '600', 205, 'Georgia')
    text(i ? 'Tilia × europaea' : 'Platanus × acerifolia', 128, 102, 20, cream, 'italic', 207, 'Georgia')
    g.restore()
  }
  const labels = [
    [night, 'THE GARDEN TRUST', 'P U B L I C   S E A T I N G', '#efbf6b'],
    ['#f1ebd7', 'COLLECTIONS', '07 · 11 · 16 · 20', night],
    ['#1d5966', 'RIDE', 'C Y C L E   S H A R E', '#e8f6ee'],
    ['#1b4438', 'RECYCLE', 'G L A S S    /    T I N', cream],
    ['#172f53', 'P    2 h', 'M A X I M U M', cream],
    ['#f2d681', 'MERIDIAN', 'P O S T', '#7a2221'],
  ]
  for (let [i, [bg, title, legend, c]] of labels.entries()) {
    tile(26 + i, bg)
    g.scale(1, 2)
    border(11, 7, 234, 114, 6, c, 2.5)
    text(
      title,
      128,
      68,
      i === 2 || i === 4 ? 61 : 43,
      c,
      '700',
      211,
      i === 0 || i === 5 ? 'Georgia' : 'Arial',
    )
    text(legend, 128, 102, 24, c, '600', 201)
    g.restore()
  }
  const atlas = new CanvasTexture(cvs)
  atlas.anisotropy = 4
  atlas.name = 'Bellwether street enamel'
  return atlas
}
