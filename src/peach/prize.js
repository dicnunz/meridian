import { keepsakes } from './plush.js'
import { award } from './results.js'
import { tau } from './bearings.js'
const { sin, cos, PI } = Math
const navy = '#123b3c',
  ruby = '#931e2e',
  paper = '#ffefcd',
  gold = '#cf8b36',
  dark = '#341d1f'
const serif = 'Georgia,"Times New Roman",serif'
// Vintage ticket art at print scale. All the paths are local inks;
// saving a ribbon never depends on an image service or a server.
function picture(g, id) {
  const oval = (x, y, a, b, c, turn = 0) => {
    g.beginPath()
    g.ellipse(x, y, a, b, turn, 0, tau)
    g.fillStyle = c
    g.fill()
  }
  const path = (d, c, w) => {
    g.lineWidth = w || 1
    if (w) {
      g.strokeStyle = c
      g.stroke(new Path2D(d))
    } else {
      g.fillStyle = c
      g.fill(new Path2D(d))
    }
  }
  const c = ['#c78943', '#fff1d0', '#dda75f', '#2b7190'][id]
  const rim = ['#6a3418', '#c28241', '#623421', '#103957'][id]
  const tie = id === 1 ? '#146968' : ruby
  const bird = id === 3,
    dog = id === 2,
    rabbit = id === 1
  g.save()
  g.scale(0.88, 0.88)
  for (let s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    if (id === 0) {
      oval(87, -71, 51, 52, rim)
      oval(87, -71, 46, 47, c)
      oval(87, -71, 29, 29, rim)
    } else if (rabbit) {
      if (s === 1) {
        oval(102, -129, 43, 83, rim, 0.842)
        oval(102, -129, 39, 78, c, 0.842)
        oval(102, -129, 22, 62, '#ed9a87', 0.842)
      } else {
        oval(54, -132, 41, 91, rim, -0.225)
        oval(54, -132, 37, 87, c, -0.225)
        oval(54, -132, 19, 68, '#f6998b', -0.225)
      }
    } else if (bird) {
      oval(23, -93, 26, 59, rim, 0.526)
      oval(23, -93, 22, 55, c, 0.526)
    }
    g.restore()
  }
  oval(0, 129, 101, 102, rim)
  oval(0, 129, 95, 97, c)
  oval(0, 156, 77, 86, paper)
  oval(0, 5, 124, 115, rim)
  oval(0, 5, 118, 109, c)
  if (dog) {
    oval(-127, 12, 41, 105, dark, 0.36)
    oval(127, 14, 41, 105, '#73321d', -0.36)
    oval(49, -11, 43, 48, '#76321d', -0.42)
  }
  g.save()
  g.globalAlpha = 0.34
  g.setLineDash([4, 7])
  g.beginPath()
  g.ellipse(0, 4, 106, 98, 0, 0, tau)
  g.strokeStyle = rim
  g.lineWidth = 2.5
  g.stroke()
  g.restore()
  for (let s of [-1, 1]) {
    oval(47 * s, -6, 19, 23, dark)
    oval(47 * s - 5, -13, 6, 8, paper)
    oval(47 * s + 7, 1, 2, 3, paper)
    oval(74 * s, 24, 16, 8, '#aa442c44')
    oval(52 * s, 126, 41, 26, rim, -0.232 * s)
    oval(52 * s, 126, 41, 23, tie, -0.232 * s)
    oval(63 * s, 133, 27, 11, '#501c2954', -0.241 * s)
  }
  oval(0, 126, 23, 20, tie)
  oval(0, 127, 12, 11, gold)
  if (!bird) {
    oval(0, 52, 65, 47, paper)
    oval(0, 31, 24, 17, rabbit ? '#c36a63' : dark)
    path('M0 45V61C-11 78 -31 78 -40 60M0 61C9 79 33 78 40 60', dark, 5)
  } else {
    path('M-48 37Q-12 0 15 17L53 41L5 78L-48 37', '#ffa035')
    path('M-47 39L4 45L48 38', dark, 4)
  }
  g.restore()
}
export const prizeName = (star, points) => keepsakes[award(star, points)]?.title || 'Day pass'
export function coupon(canvas, star, score, assisted = false) {
  const g = canvas.getContext('2d')
  canvas.width = 2000
  canvas.height = 850
  const id = award(star, score)
  const shade = star ? ruby : navy
  const face = star ? 'Lucky Star' : 'Ring Toss'
  const number = String(score).padStart(2, '0')
  function starAt(x, y, r, c, n = 5) {
    g.beginPath()
    for (let j = 0; j < n * 2; j++) {
      const a = (j * PI) / n,
        d = r * (j % 2 ? 0.443 : 1)
      g.lineTo(x + d * sin(a), y - d * cos(a))
    }
    g.closePath()
    g.fillStyle = c
    g.fill()
  }
  function label(x, y, s, px, c, type = serif, weight = 700) {
    g.font = weight + ' ' + px + 'px ' + type
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = c
    g.fillText(s, x, y)
  }
  const space = (x, y, s, size, c, tracking = 1) =>
    label(x, y, [...s].join(' '.repeat(tracking)), size, c, 'Arial')
  function line(a, b, x, y, c, w) {
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(x, y)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  function frame(d, c, w) {
    g.beginPath()
    g.roundRect(d, d, 2000 - 2 * d, 850 - 2 * d, 32)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  g.fillStyle = paper
  g.fillRect(0, 0, 2000, 850)
  g.fillStyle = shade
  g.fillRect(1528, 0, 472, 850)
  frame(24, paper, 7)
  frame(25, gold, 6)
  frame(42, gold, 2)
  for (let j of [72, 778]) for (let x of [74, 1925]) starAt(x, j, 19, gold, 8)
  line(1524, 7, 1524, 843, gold, 7)
  for (let j = 0; j < 22; j++) line(1539, 23 + 37 * j, 1539, 39 + 37 * j, paper, 4)
  for (let s of [-1, 1]) {
    const y = 425 + s * 375
    for (let x = 140; x < 1509; x += 48) starAt(x, y, 8, gold, 4)
  }
  // Linocut sunburst with a dark outer rim.
  g.save()
  g.translate(408, 425)
  function circle(r, ink, fill = true, d = 1) {
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    if (fill) {
      g.fillStyle = ink
      g.fill()
    } else {
      g.strokeStyle = ink
      g.lineWidth = d
      g.stroke()
    }
  }
  circle(306, shade)
  circle(293, gold, false, 5)
  circle(276, id >= 0 ? gold : paper)
  for (let j = 0; j < 60; j++) {
    const a = (j * tau) / 60
    g.fillStyle = id < 0 ? '#ffda8a' : '#f1c876'
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(276 * sin(a), 276 * cos(a))
    g.lineTo(276 * sin(a + 0.053), 276 * cos(a + 0.053))
    g.fill()
  }
  circle(259, paper, false, 4)
  if (id >= 0) {
    // Clip at the plate edge, where the body passes under the frame.
    g.beginPath()
    g.arc(0, 0, 250, 0, tau)
    g.clip()
    g.translate(0, 2)
    picture(g, id)
  } else {
    circle(211, shade, false, 12)
    circle(176, shade, false, 4)
    for (let j = 0; j < 22; j++) {
      const a = (j * tau) / 22
      line(0, 0, 211 * sin(a), 211 * cos(a), shade, 3)
      starAt(216 * sin(a), 216 * cos(a), 18, shade, 8)
    }
    circle(72, shade)
    starAt(0, 0, 55, paper, 12)
  }
  g.restore()
  space(1110, 201, 'PEACH OAKS', 46, shade)
  space(1110, 259, 'COUNTY FAIR', 33, ruby)
  for (let s of [-1, 1]) starAt(1110 + 307 * s, 231, 35, gold, 8)
  for (let y of [322, 559]) line(792, y, 1428, y, gold, 4)
  label(1110, 453, prizeName(star, score), id === 1 || id === 0 ? 91 : 114, shade)
  space(1110, 625, id >= 0 ? 'PRIZE TICKET' : 'DAY TICKET', 27, ruby)
  label(1110, 691, 'Meridian   ·   The Glass Quarter', 37, navy, serif, 400)
  label(1760, 173, face, 61, paper)
  starAt(1760, 273, 35, gold, 8)
  label(1757, 458, number, 249, paper)
  space(1760, 605, score === 1 ? 'POINT' : 'POINTS', 33, paper)
  space(1760, 696, assisted ? 'ASSISTED' : 'OPEN', 23, '#ffc875')
  let seed = 47231
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) >>> 8) / 16777216
  for (let i = 0; i < 38893; i++) {
    const x = random() * 2000,
      y = random() * 850,
      w = 0.8 + 1.9 * random()
    g.fillStyle = i % 2 ? '#0e12170a' : '#ffffef16'
    g.fillRect(x, y, w, 1.284 * w)
  }
  g.globalCompositeOperation = 'destination-out'
  for (let j = 0; j <= 34; j++)
    for (let x of [0, 2000]) {
      g.beginPath()
      g.arc(x, j * 25, 8, 0, tau)
      g.fillStyle = paper
      g.fill()
    }
  for (let y of [0, 850]) {
    g.beginPath()
    g.arc(1528, y, 43, 0, tau)
    g.fill()
  }
  g.globalCompositeOperation = 'source-over'
}
export function takeTicket(c, canvas, score, assisted) {
  coupon(canvas, c.star, score, assisted)
  const a = document.createElement('a')
  a.download =
    'Peach Oaks – ' + prizeName(c.star, score) + ' – ' + (c.star ? 'Lucky Star' : 'Ring Toss') + '.png'
  a.href = canvas.toDataURL('image/png')
  a.click()
}
