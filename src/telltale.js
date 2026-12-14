import * as T from 'three'
import { alignCar, terminal, totalTime } from './zenith.js'
import { clamp } from './land.js'

const sea = '#76e1da',
  gold = '#ffd188',
  bone = '#f5f6ea',
  quiet = '#a9c1c5',
  line = '#527077'
const pad = (n) => String(n).padStart(2, '0')
const duration = (t) => Math.floor(t / 60) + ':' + pad(t % 60)

// One square texture fits the display and the long strips above each
// door. Passing the current car pose keeps seeking and boarding in sync.
export function telltale() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  const tx = new T.CanvasTexture(canvas)
  tx.anisotropy = 4
  const box = (x, y, w, h, ink) => {
    c.fillStyle = ink
    c.fillRect(x, y, w, h)
  }
  const label = (s, x, y, size, ink = bone, weight = 600, mono = false, align = 'left') => {
    c.fillStyle = ink
    c.textAlign = align
    c.font = weight + ' ' + size + 'px ' + (mono ? 'monospace' : 'sans-serif')
    c.fillText(s, x, y)
  }
  const spot = (x, y, r, ink) => {
    c.fillStyle = ink
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  const poly = (points, width, color, closed = false) => {
    c.beginPath()
    c.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i])
    if (closed) c.closePath()
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function mark(x, y, r, color) {
    c.save()
    c.translate(x, y)
    c.strokeStyle = color
    c.lineWidth = 0.077 * r
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
    c.rotate(-0.573)
    for (let t of [-0.291, 0, 0.291]) box(-r * 1.157, r * t - 0.033 * r, r * 2.314, 0.066 * r, color)
    c.restore()
  }
  // Station profile with a linear distance axis and height above floor.
  const path = []
  for (let i = 0; i <= 120; i++) path.push([146 + (829 * i) / 120, 319 - alignCar(i / 120).y * 0.0132])
  let last = ''
  function update(state, hour) {
    const pose = state.pose,
      k = Math.floor((state.age || 0) * 7)
    const key = [k, state.from, !!state.station, Math.floor(hour * 60)].join()
    if (last === key) return
    last = key
    const here = terminal(state.from).toUpperCase(),
      there = terminal(1 - state.from).toUpperCase()
    const speed = Math.round(pose.speed * 3.6)
    const t = Math.ceil(totalTime - state.age)
    const clock = pad(Math.floor(hour)) + ':' + pad(Math.floor(hour * 60) % 60)
    const km = (pose.distance * 0.001).toFixed(2)
    const sub = state.station
      ? 'READY TO BOARD'
      : state.age < 4
        ? 'DEPARTING'
        : t < 7
          ? 'ARRIVING'
          : duration(t) + '  TO ARRIVAL'
    box(0, 0, 1024, 1024, '#0d242c')
    box(0, 0, 1024, 93, '#16363d')
    mark(52, 47, 23, sea)
    label('Z E N I T H', 95, 59, 32)
    label('CABIN 02', 310, 55, 23, quiet, 500, true)
    label(clock, 978, 60, 37, sea, 700, true, 'right')
    for (let j = 0; j < 4; j++) {
      const y = 319 - 52.8 * j
      box(145, y, 830, 1, line)
      label(j * 4 + ' km', 117, y + 7, 20, quiet, 400, true, 'right')
    }
    for (let i = 0; i <= 6; i++) box(146 + 138.1667 * i, 160, 1, 158, line)
    poly(path, 5, '#819499')
    const index = clamp(pose.progress * 120, 0, 120)
    const ix = Math.floor(index)
    const point = [146 + 829 * pose.progress, 319 - pose.y * 0.0132]
    if (ix > 0) poly([...path.slice(0, ix + 1), point], 6, sea)
    box(point[0] - 1, point[1], 2, 319 - point[1], gold)
    spot(...point, 16, '#17353d')
    spot(...point, 10, gold)
    label(here, 146, 355, 25, sea, 700, true)
    label(there, 975, 355, 25, sea, 700, true, 'right')
    label(sub, 557, 351, 25, gold, 700, true, 'center')
    box(32, 378, 960, 2, line)
    const info = [
      ['SPEED', speed, 'km/h'],
      ['HEIGHT', Math.round(pose.y).toLocaleString('en-US'), 'm'],
      ['GRAVITY', pose.gravity.toFixed(2), 'g'],
      ['DISTANCE', km, 'km'],
    ]
    for (let i = 0; i < 4; i++) {
      let x = 43 + i * 246
      const [name, n, unit] = info[i]
      label(name, x, 417, 22, quiet, 600, true)
      label(n, x, 475, 43, bone, 600, true)
      label(unit, x + 27 * String(n).length + 5, 472, 22, sea, 500, true)
    }
    box(0, 514, 1024, 164, '#142c30')
    mark(84, 596, 47, gold)
    label(there, 169, 628, 91)
    label(
      state.station ? 'BOARDING' : duration(t),
      960,
      620,
      state.station ? 54 : 73,
      sea,
      700,
      true,
      'right',
    )
    box(0, 681, 1024, 164, '#173536')
    label(
      pose.open > 0.61 ? 'DOORS OPEN' : 'MIND THE DOORS',
      512,
      794,
      88,
      pose.open > 0.61 ? sea : gold,
      650,
      true,
      'center',
    )
    box(0, 850, 1024, 174, '#15444c')
    label('ZENITH', 48, 968, 91, bone, 700)
    label('TO  ' + there, 980, 960, 65, gold, 700, true, 'right')
    tx.needsUpdate = true
  }
  return { tx, update }
}
