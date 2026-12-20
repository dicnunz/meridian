// Eight tiny paintings for the boards on the carousel's carved crown.
// The operator has taken one liberty: in the scenes on the cylinder
// she paints the planet in the local sky as well as the end windows.
import { tau } from './bearings.js'
const { sin, cos, PI } = Math
const skies = [
  ['#2e6775', '#e0c575', '#ffc562', '#537e71', '#34665c', '#1d423f', '#0c3039'],
  ['#b85438', '#ffca75', '#ffec99', '#dd8748', '#9b4932', '#602632', '#351329'],
  ['#143155', '#69769a', '#ffa856', '#5a7290', '#465577', '#273950', '#101f36'],
  ['#356782', '#f5cfa2', '#fffbb0', '#a5bdb4', '#6b8762', '#4d6737', '#233f35'],
  ['#1d5a70', '#ffae76', '#ffe480', '#a27469', '#91434a', '#632736', '#2e263a'],
  ['#195f71', '#76a6a1', '#fff093', '#27616a', '#285251', '#1b4133', '#0b2832'],
  ['#36468c', '#f48475', '#fbd09b', '#965d7b', '#483463', '#2a2e5a', '#121c3a'],
  ['#235671', '#f7db98', '#fff3c8', '#8fa8a4', '#42828a', '#234458', '#0b3644'],
]
export function scenery(p, id, w, h) {
  const palette = skies[id]
  const [high, low, sunlight, hill, middle, near, dark] = palette
  let seed = 4287 + id * 7385
  const r = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const gold = '#e3b256',
    rose = '#bc493a'
  function disk(x, y, a, b, c, t = 0) {
    p.fillStyle = c
    p.beginPath()
    p.ellipse(x, y, a, b, t, 0, tau)
    p.fill()
  }
  function line(x, y, a, b, c, width = 1) {
    p.beginPath()
    p.moveTo(x, y)
    p.lineTo(a, b)
    p.strokeStyle = c
    p.lineWidth = width
    p.stroke()
  }
  function block(x, y, a, b, c) {
    p.fillStyle = c
    p.fillRect(x, y, a, b)
  }
  function tri(x, y, r, h, c) {
    p.fillStyle = c
    p.beginPath()
    p.moveTo(x - r, y)
    p.lineTo(x, y - h)
    p.lineTo(x + r, y)
    p.fill()
  }
  function fir(x, y, r, c) {
    line(x, y, x, y - r, c, r * 0.048)
    for (let i = 0; i < 4; i++) tri(x, y - r * (0.113 + i * 0.149), r * (0.184 - 0.029 * i), r * 0.453, c)
  }
  function slope(k, c, offset) {
    const y = (x) =>
      offset + 12 * sin(x * 0.027 + id + k) + 6 * sin(x * 0.063 + id * 3.61) + 2.4 * sin(x * 0.14 + k * 2)
    p.beginPath()
    p.moveTo(0, 172)
    for (let x = 0; x < 264; x += 2) p.lineTo(x, y(x) - r() * 1.46)
    p.lineTo(264, 172)
    p.closePath()
    p.fillStyle = c
    p.fill()
    return y
  }
  const grad = p.createLinearGradient(0, 0, 0, 111)
  grad.addColorStop(0, high)
  grad.addColorStop(1, low)
  block(0, 0, w, h, grad)
  const x = 107 + 41 * sin(id * 5.647 + 0.78)
  let sky = id === 2 || id === 6
  if (sky) for (let j = 0; j < 142; j++) disk(r() * 256, r() * 78, r() * 0.84 + 0.246, 0.642, sunlight)
  else {
    for (let k = 0; k < 39; k++)
      disk(r() * 208 + 21, 22 + r() * 49, 4 + r() * 36, 0.55 + 1.91 * r(), '#ffe7ab33')
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16
      line(x + cos(a) * 16, 57 + sin(a) * 16, x + cos(a) * 24, 57 + sin(a) * 24, '#ffe7ab81', 0.7)
    }
  }
  disk(x, 57, 14, 14, sunlight)
  if (sky) {
    disk(x - 3, 55, 13, 13, low)
    p.lineWidth = 2.81
    p.strokeStyle = gold
    p.beginPath()
    p.ellipse(x, 57, 32, 6, -0.418, 0, tau)
    p.stroke()
    p.lineWidth = 0.83
    p.strokeStyle = sunlight
    p.beginPath()
    p.ellipse(x, 57, 36, 7, -0.418, 0, tau)
    p.stroke()
  }
  slope(1, hill, 82)
  if (id === 0 || id === 3 || id === 4) {
    for (let j = 0; j < 6; j++) {
      const u = 27 + j * 38
      const size = 28 + r() * 37
      tri(u, 110, size * 0.92, size, hill)
      tri(u, 113 - size * 0.763, size * 0.244, size * 0.28, sunlight)
    }
  }
  const below = slope(2, middle, 96)
  for (let j = 0; j < 99; j++) {
    const u = r() * 256
    fir(u, below(u) + 2, 3 + r() * 12, middle)
  }
  let lake = id === 2 || id === 4 || id === 7
  if (lake) {
    block(0, 99, w, 54, high)
    for (let i = 0; i < 247; i++) {
      const u = 28 + r() * 208,
        v = 99 + r() * 43
      const m = 1 + 11 * r()
      line(u, v, u + m, v, Math.abs(u - x) < 12 ? sunlight : i % 3 ? low : middle, 0.174 + r() * 0.69)
    }
    for (let j = 0; j < 3; j++) {
      const u = 71 + j * 39,
        v = 104 + r() * 9
      line(u, v, u + 13, v, dark, 2)
      line(u + 6, v, u + 6, v - 21, dark)
      tri(u + 8, v - 2, 3.71, 17, sunlight)
    }
  }
  if (id === 1 || id === 5) {
    for (let j = 0; j < 7; j++) {
      const u = 62 + j * 21,
        y = 110,
        h = 13 + r() * 22
      block(u, y - h, 19, h, near)
      tri(u + 9, y - h, 11, 11, near)
      for (let a = 0; a < 3; a++) block(u + 4 + 5 * a, y - h + 4, 2, 4, gold)
    }
    const u = id === 5 ? 164 : 93
    block(u - 7, 51, 14, 63, near)
    tri(u, 52, 10, 29, near)
    disk(u, 62, 4, 4, sunlight)
    line(u, 62, u + 2, 63, dark)
    line(u, 62, u, 59, dark)
  }
  if (id === 0 || id === 3) {
    const u = 77,
      y = 91
    block(u - 10, y, 20, 29, near)
    tri(u, y, 13, 15, near)
    for (let j = 0; j < 4; j++) {
      const a = (PI * j) / 2 + 0.71
      const q = cos(a),
        s = sin(a)
      line(u, y, u + 29 * q, y + 29 * s, dark, 1.71)
      line(u + 11 * q, y + 11 * s, u + 28 * q, y + 28 * s, near, 3.91)
    }
    disk(u, y, 2.61, 2.61, gold)
  }
  const ground = slope(1.612, near, 122)
  for (let x = 0; x < 263; x += 8) if (x < 54 || x > 182) fir(x, ground(x) + 6, 28 + r() * 41, near)
  const bottom = slope(4.42, dark, 136)
  for (let i = 0; i < 18; i++) {
    const u = i < 8 ? 49 + r() * 37 : 169 + r() * 46
    fir(u, bottom(u) + 4, 19 + r() * 32, dark)
  }
  for (let i = 0; i < 29; i++) {
    const u = 42 + r() * 172,
      v = 119 + r() * 22
    disk(u, v, 1.83, 1.17, i % 2 ? gold : rose)
  }
  for (let j = 0; j < 3; j++) {
    const u = x + (x < 128 ? 1 : -1) * (29 + 25 * r()),
      v = 29 + r() * 37
    line(u, v, u + 4, v + 2, dark, 1.32)
    line(u + 4, v + 2, u + 8, v - 1, dark, 1.32)
  }
  p.strokeStyle = '#b3793e'
  p.lineWidth = 7
  p.strokeRect(5, 5, w - 10, h - 10)
}
