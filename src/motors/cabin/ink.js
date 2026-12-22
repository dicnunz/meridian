// Printwork is local to the instruments. Generate one small atlas once
// per chosen vehicle; the needles are separate meshes in front of it.
import { fleet } from '../tuning.js'
import { kmRange, rpmRange, arc } from './instruments.js'
import { spec, face, legend, bone, sin, cos, min, PI, tau } from './trim.js'
export const symbols = [
  'VOL',
  'TUNE',
  'MEDIA',
  'HOME',
  'BACK',
  'MAP',
  'AUX',
  'MENU',
  'A/C',
  'AUTO',
  'SYNC',
  'OFF',
  'TEMP',
  'MODE',
  'MAX',
  'REAR',
  '+',
  '−',
  'SET',
  'RES',
  'LIM',
  'OK',
  'SRC',
  'MUTE',
  'R',
  'N',
  'D',
  'P',
  '1',
  '2',
  '3',
  '4',
  'L',
  'R',
  'LOCK',
  'UNLOCK',
  'START',
  'ENGINE',
  '12 V',
  'USB',
  'badge',
  'edition',
  'SRS',
  'AIRBAG',
  'POWER',
  'RADIO',
  'SPORT',
  'DRIVE',
  'hazard',
  'up',
  'down',
  'left',
  'right',
  'fan',
  'heat',
  'defrost',
  'light',
  'horn',
  'mute',
  'phone',
  'window',
  'line',
  'seat',
  'bell',
]
export function imprint(B, p, w, h, text, col = bone) {
  const i = symbols.indexOf(text)
  if (i < 0) throw Error('Missing car switch ' + text)
  const x = (i % 8) * 0.125,
    y = 0.5 - (1 + Math.floor(i / 8)) * 0.0625
  face(B, p, w, h, 0.227, col, legend, 1, [x + 0.00073, y + 0.00073, 0.12354, 0.06104])
}
const hex = (v) => '#' + v.toString(16).padStart(6, '0')
const text = (g, str, x, y, size, color, weight = 500, family = 'Arial') => {
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.font = weight + ' ' + size + 'px ' + family + ',sans-serif'
  g.fillText(str, x, y)
}
function polygon(g, line, col, w = 0, closed = false) {
  g.beginPath()
  for (const [i, d] of line.entries()) i ? g.lineTo(...d) : g.moveTo(...d)
  if (closed) g.closePath()
  if (w) {
    g.strokeStyle = col
    g.lineWidth = w
    g.stroke()
  } else {
    g.fillStyle = col
    g.fill()
  }
}
function circle(g, x, y, r, col, w = 0, a = 0, b = tau) {
  g.beginPath()
  g.arc(x, y, r, a, b)
  if (w) {
    g.strokeStyle = col
    g.lineWidth = w
    g.stroke()
  } else {
    g.fillStyle = col
    g.fill()
  }
}
function stampDial(g, o, id, side) {
  const top = side ? kmRange(id) : rpmRange(id)
  const n = top / (side ? 20 : top === 8500 || top === 7500 ? 500 : 1000)
  const small = n > 12 ? 4 : 5
  const pearl = o.lux || o.estate
  const paper = o.lux || id === 4
  const pulse = id === 7 || o.small
  const white = paper ? (o.lux ? '#231e1a' : '#162b2f') : pearl ? '#f7ecd7' : '#f8f7f2'
  const highlight = paper ? (o.lux ? '#6c432c' : '#323835') : hex(o.lit)
  const tint = paper ? '#635440' : o.gt ? '#b9c7cc' : o.high ? '#bbc2b8' : '#a1b6bd'
  const type = pearl ? 'Georgia, "Times New Roman"' : o.utility ? '"Arial Narrow",Arial' : 'Arial'
  g.save()
  g.beginPath()
  g.rect(side * 512, 0, 512, 512)
  g.clip()
  g.translate(side * 512 + 256, 256)
  g.lineCap = 'butt'
  const wash = g.createRadialGradient(-31, -73, 0, 0, 0, 262)
  wash.addColorStop(
    0,
    paper ? (o.lux ? '#f7eacd' : '#ede9d9') : o.gt ? '#212326' : o.utility ? '#2e322d' : '#35373a',
  )
  wash.addColorStop(0.47, paper ? (o.lux ? '#e9d7ac' : '#e0decb') : hex(o.ink))
  wash.addColorStop(0.817, paper ? (o.lux ? '#e9dabd' : '#c9c5b4') : hex(o.ink))
  wash.addColorStop(1, paper ? '#6e604d' : '#03080b')
  g.fillStyle = wash
  g.fillRect(-256, -256, 512, 512)
  const xy = (a, r) => [cos(a) * r, sin(a) * r]
  const start = -arc(0),
    end = -arc(1)
  const redline = fleet[id].limit / rpmRange(id)
  if (pearl) {
    // Ivory lacquer and a sunburst directly under the spindle.
    for (let i = 0; i < 212; i++) {
      const a = (i * tau) / 212
      polygon(g, [xy(a, 37), xy(a, 130)], paper ? '#83602820' : '#9ccad718', 0.94)
    }
    circle(g, 0, 0, 132, tint, 1.52)
    circle(g, 0, 0, 128, tint, 0.79)
    circle(g, 0, 0, 222, tint, 1.27)
    circle(g, 0, 0, 236, white, 1.89)
  } else if (o.utility) {
    // An engraved relief of the watershed on both truck gauges.
    for (let n = 0; n < 18; n++) {
      const points = []
      for (let i = 0; i <= 108; i++) {
        let a = (i * tau) / 108
        const r =
          8 * n + 13 + sin(3 * a + n * 0.25 + sin(a * 4.7)) * (n * 0.862) + 9 * cos(2 * a + n * 0.136)
        points.push(xy(a, r))
      }
      polygon(g, points, '#d8d5c71b', 1.57, true)
    }
  } else if (o.gt || o.small) {
    for (let i = 10; i < 185; i += 3) circle(g, 0, 0, i, '#ccdcec0b', 1.24)
    for (let i = 0; i < 52; i++) {
      const start = -arc(i / 52)
      circle(
        g,
        0,
        0,
        214,
        side || i / 52 < redline ? (pulse ? '#385561' : '#a092841e') : '#c53621',
        pulse ? 18 : 24,
        start,
        start + 0.071,
      )
    }
    if (!pulse) circle(g, 0, 0, 192, highlight, 3, start, end)
  } else {
    for (let i = 20; i < 205; i += 2.7) circle(g, 0, 0, i, '#e0ccb00c', 1)
  }
  circle(g, 0, 0, 232, tint, pulse ? 4.1 : 2.3, start, end)
  circle(g, 0, 0, 225, tint, 0.9, start, end)
  circle(g, 0, 0, 241, paper ? '#6b5232' : '#141d1e', 4, start, end)
  if (!side)
    circle(g, 0, 0, 213, paper ? '#a7331b' : '#d34427', pulse ? 14 : pearl ? 6 : 22, -arc(redline), end)
  if (o.utility) circle(g, 0, 0, 219, highlight, 3, start, end)
  for (let i = 0; i <= n * small; i++) {
    const t = i / (n * small),
      a = -arc(t)
    const major = i % small === 0,
      bold = i % (small * (n > 12 ? 2 : 1)) === 0
    let length = bold ? 34 : major ? 22 : 10
    const thickness = bold ? (o.utility ? 8.77 : pulse ? 5.7 : 4.4) : major ? 3.8 : 2.3
    const tick = major ? white : tint
    polygon(g, [xy(a, 227 - length), xy(a, 226)], tick, thickness)
    if (!bold) continue
    const v = side ? Math.round(top * t) : Math.round((top * t) / 1000)
    const [x, y] = xy(a, side ? 160 : 162)
    const value = !side && t > redline ? (paper ? '#962919' : '#ff7056') : white
    text(g, v, x, y, side ? 31 : 38, value, o.high ? 700 : pearl ? 500 : 600, type)
    if (o.lux) circle(g, ...xy(a, 211), 2.61, '#b39464')
  }
  text(g, side ? (o.high ? 'KM/H' : 'km/h') : 'rpm × 1000', 0, 78, 21, white, 500, type)
  text(g, side ? 'M E R I D I A N' : o.badge, 0, -77, o.high ? 22 : 19, highlight, pearl ? 500 : 600, type)
  circle(g, 0, 0, 39, '#171819')
  circle(g, 0, 0, 42, tint, 2.1)
  if (!pulse) {
    for (let x of [-56, 56]) {
      circle(g, x, 186, 5.8, '#0e0e0e')
      circle(g, x, 186, 4.22, '#636465')
      polygon(
        g,
        [
          [x - 3, 185],
          [x + 3, 187],
        ],
        '#161918',
        1.9,
      )
    }
  }
  if (pearl) {
    text(g, side ? 'K M' : 'R P M', 0, 175, 17, tint, 500, type)
    circle(g, 0, 0, 201, tint, 1.6, 0.384 * PI, 0.616 * PI)
  } else {
    text(
      g,
      side ? (pulse ? 'S' : 'K M') : o.high ? 'T D' : o.gt ? 'GT' : o.small ? 'S' : 'A',
      0,
      176,
      25,
      tint,
      700,
    )
    for (let i = -3; i <= 3; i++)
      polygon(
        g,
        [
          [i * 8 - 1, 149],
          [i * 8 + 3, 149],
        ],
        highlight,
        4,
      )
  }
  g.restore()
}
const C = '#ffffff'
function keycap(g, txt, o) {
  const line = (points, w = 4, closed = false) => polygon(g, points, C, w, closed)
  if (txt === 'hazard') {
    line(
      [
        [0, -21],
        [26, 21],
        [-26, 21],
      ],
      4,
      true,
    )
    line(
      [
        [0, -8],
        [0, 5],
      ],
      4,
    )
    circle(g, 0, 12, 1.95, C)
  } else if (['left', 'right', 'up', 'down'].includes(txt)) {
    const a = { left: -1, right: 1, up: 0, down: 2 }[txt]
    g.rotate(PI * a * 0.5)
    line(
      [
        [-15, 8],
        [0, -7],
        [15, 8],
      ],
      5,
    )
  } else if (txt === 'fan') {
    circle(g, 0, 0, 4.8, C)
    for (let k = 0; k < 4; k++) {
      line(
        [
          [2, -6],
          [1, -13],
          [5, -19],
          [14, -18],
          [12, -13],
          [8, -8],
        ],
        3,
      )
      g.rotate(PI * 0.5)
    }
  } else if (txt === 'heat' || txt === 'defrost') {
    if (txt === 'defrost')
      line(
        [
          [-25, 17],
          [-32, -13],
          [-16, -19],
          [0, -21],
          [16, -19],
          [32, -13],
          [25, 17],
        ],
        3,
        true,
      )
    for (let k = -1; k < 2; k++) {
      let x = k * 13
      line(
        [
          [x, 11],
          [x + 2, 6],
          [x - 2, 0],
          [x, -6],
        ],
        3,
      )
      line(
        [
          [x - 3, -5],
          [x, -10],
          [x + 4, -5],
        ],
        2.5,
      )
    }
  } else if (txt === 'light') {
    line(
      [
        [-3, 13],
        [-3, -13],
        [12, -14],
        [23, -9],
        [25, 1],
        [21, 10],
        [13, 14],
      ],
      3.6,
      true,
    )
    for (let y of [-8, 0, 8])
      line(
        [
          [-12, y - 1],
          [-28, y + 2],
        ],
        3,
      )
  } else if (txt === 'horn') {
    line(
      [
        [-24, -6],
        [-9, -6],
        [5, -17],
        [5, 17],
        [-9, 6],
        [-24, 6],
      ],
      3,
      true,
    )
    for (let r of [13, 22]) circle(g, 2, 0, r, C, 3.1, -0.72, 0.72)
  } else if (txt === 'window') {
    line(
      [
        [-25, 12],
        [-21, -4],
        [-9, -13],
        [25, -13],
        [25, 12],
      ],
      4,
      true,
    )
  } else if (txt === 'line') {
    line(
      [
        [-33, 0],
        [33, 0],
      ],
      5,
    )
  } else if (txt === 'phone') {
    line(
      [
        [-13, -16],
        [-5, -5],
        [-9, 0],
        [4, 11],
        [9, 7],
        [21, 15],
        [16, 21],
        [6, 21],
        [-13, 6],
        [-19, -5],
        [-19, -11],
      ],
      3,
      true,
    )
  } else {
    const label = txt === 'badge' ? o.badge : txt === 'edition' ? 'M E R I D I A N' : txt
    text(
      g,
      label,
      0,
      1,
      min(49, Math.floor(183 / (label.length + 0.35))),
      C,
      txt === 'badge' ? 600 : 650,
      txt === 'badge' && o.lux ? 'Georgia' : 'Arial',
    )
  }
}
export function printGlass(g, id) {
  const o = spec(id)
  for (let i of [0, 1]) stampDial(g, o, id, i)
  g.fillStyle = '#000'
  g.fillRect(0, 512, 1024, 512)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const [i, label] of symbols.entries()) {
    g.save()
    g.translate((i % 8) * 128 + 64, 512 + Math.floor(i / 8) * 64 + 32)
    keycap(g, label, o)
    g.restore()
  }
}
export function digital(g, id, date, kph, gear, trip, heading, turn) {
  const o = spec(id),
    highlight = hex(o.lit)
  const fg = o.lux ? '#ffedce' : '#f6faf8'
  const cool = o.lux ? '#b7afa3' : '#95a7ad'
  g.fillStyle = '#090d11'
  g.fillRect(0, 0, 896, 320)
  g.save()
  // Leave the rest of the top row black. Keeping texel aspect near
  // the visible aspect stops the narrower speed display choosing a
  // much blurrier mipmap level than the adjacent analog instruments.
  const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  text(g, date, 62, 32, 30, fg, 600)
  text(g, compass[Math.round(heading / 45) % 8], 194, 32, 24, highlight, 600)
  polygon(
    g,
    [
      [16, 56],
      [240, 56],
    ],
    '#3a4247',
    2,
  )
  text(
    g,
    kph,
    128,
    124,
    kph > 99 ? 102 : 111,
    fg,
    o.high ? 700 : 600,
    o.lux ? 'Georgia, "Times New Roman"' : 'Arial',
  )
  text(g, 'km/h', 128, 199, 26, cool)
  if (turn) {
    polygon(
      g,
      [
        [128 + turn * 78, 181],
        [128 + turn * 106, 198],
        [128 + turn * 78, 215],
      ],
      '#8bedb1',
    )
  }
  polygon(
    g,
    [
      [16, 223],
      [240, 223],
    ],
    '#3a4247',
    2,
  )
  text(g, gear, 51, 266, 41, highlight, 600)
  text(g, trip + ' km', 166, 267, trip.length > 5 ? 22 : 27, fg, 500)
  g.restore()
}
