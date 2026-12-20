// A shop window is a layered room. Paint the stock once on a plate
// and project it onto a shelf *behind* the glass. Light and sight-line
// movement are independent of the rear walls, lamps and shop front.
import { CanvasTexture } from 'three'
import { toss } from './book.js'
import { signs } from './printshop.js'
const { PI, sin, cos, floor, min } = Math
const hues = [
  '#5d241b',
  '#c04a28',
  '#143e39',
  '#98612c',
  '#da9938',
  '#394a65',
  '#652e3b',
  '#6b7136',
  '#165e64',
  '#9e964b',
  '#98a68b',
  '#3c2019',
  '#be884c',
]
const canvas = '#ffe4ad',
  dark = '#201412',
  gold = '#e4a048'
export function displays() {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d')
  let spin = toss(1)
  const pick = (a) => a[floor(spin() * a.length)]
  function rec(x, y, w, h, m, r = 0) {
    g.fillStyle = m
    if (r) {
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    } else g.fillRect(x, y, w, h)
  }
  function dot(x, y, r, a, m, t = 0) {
    g.fillStyle = m
    g.beginPath()
    g.ellipse(x, y, r, a, t, 0, PI * 2)
    g.fill()
  }
  function line(x, y, a, b, w, c) {
    g.lineWidth = w
    g.strokeStyle = c
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(a, b)
    g.stroke()
  }
  function arc(x, y, r, w, c, a = 0, b = PI * 2) {
    g.beginPath()
    g.lineWidth = w
    g.strokeStyle = c
    g.arc(x, y, r, a, b)
    g.stroke()
  }
  function words(title, x, y, size, face = canvas, font = 'Georgia,serif') {
    g.fillStyle = face
    g.font = 'bold ' + size + 'px ' + font
    g.textAlign = 'center'
    g.fillText(title, x, y)
  }
  function bevel(x, y, w, h, col, r = 0) {
    rec(x, y, w, h, col, r)
    const d = g.createLinearGradient(x, y, x + w, y)
    d.addColorStop(0, '#0d0806a1')
    d.addColorStop(0.19, '#ffcc7c23')
    d.addColorStop(0.437, '#fffcd545')
    d.addColorStop(0.79, '#62230a19')
    d.addColorStop(1, '#000000a4')
    rec(x, y, w, h, d, r)
  }
  function shelf(y, a, b) {
    rec(a, y, b - a, 6, dark)
    rec(a, y, b - a, 0.91, canvas)
    rec(a, y + 1, b - a, 1.68, '#946136')
    for (const x of [a + 5, b - 5]) line(x, y + 10, x + (x < 126 ? 9 : -9), y + 5, 2, '#45271a')
  }
  function pendulum(x, y, h, r) {
    line(x, y, x, y + h, 1.68, dark)
    bevel(x - r, y + h, r * 2, r * 0.82, '#dd9844', 5)
    rec(x - r - 1, y + h + r * 0.68, r * 2 + 2, 1.5, '#6b4e22')
    dot(x, y + h + r * 0.88, r * 0.921, 2.3, '#fff6c3')
    const a = g.createRadialGradient(x, y + h + r, 0, x, y + h + r, r * 3.2)
    a.addColorStop(0, '#ffcd7388')
    a.addColorStop(1, '#ffd98000')
    rec(x - r * 3.2, y + h - r * 2.2, r * 6.4, r * 6.4, a)
  }
  function bag(x, y, w, h) {
    const r = spin() * w * 0.21 + w * 0.177
    arc(x, y - h + 2, r, 2, '#513726', PI, 2 * PI)
    const ink = pick(hues)
    bevel(x - w * 0.5, y - h, w, h, ink, 2)
    rec(x - w * 0.474, y - h + 1, w * 0.941, 4, '#522f1c64', 1)
    for (const k of [-1, 1]) {
      const a = x + k * w * 0.288
      rec(a - 0.862, y - h, 1.723, h, '#321f1a')
      rec(a - 1.419, y - h * 0.67, 3.1, 3.1, gold)
      dot(a, y - h * 0.97, 1.214, 1.214, gold)
    }
    rec(x - 1.884, y - h + 3.7, 3.88, 2.186, gold, 1)
  }
  function bottles(a, b, y, h, round = false) {
    let x = a
    while (x < b - 9) {
      const w = round ? 10 + spin() * 9 : 6.5 + spin() * 4.78
      const height = h * (0.641 + 0.344 * spin()),
        u = round ? 0.94 : 0.661
      if (x + w > b) break
      const shade = pick(hues)
      bevel(x, y - height * u, w, height * u, shade, w * 0.327)
      if (!round) bevel(x + w * 0.31, y - height, w * 0.387, height * 0.481, shade, 0.82)
      rec(
        x + w * (round ? 0.082 : 0.281),
        y - height,
        w * (round ? 0.841 : 0.46),
        3.1,
        pick([gold, canvas, '#e24721']),
        0.68,
      )
      rec(x + 0.81, y - height * 0.411, w - 1.62, h * 0.216, spin() > 0.331 ? canvas : gold, 0.64)
      dot(x + w * 0.5, y - height * 0.322, 1.8, 1.78, pick(hues))
      rec(x + w * 0.086, y - height * u + 4, 1.43, height * u * 0.417, '#ffedce7a', 1)
      dot(x + w * 0.547, y - 0.381, w * 0.57, 1, '#140e0aa1')
      x += w + 1.52 + spin() * 1.73
    }
  }
  function plant(x, y, h) {
    const k = pick(['#a94121', '#a6602f', '#9c5729', '#614a3d', '#2c605d'])
    const leaf = pick(['#809233', '#5f7b3b', '#375c3e', '#515c29'])
    for (let i = 0; i < 13; i++) {
      const dx = (spin() - 0.5) * 0.784 * h,
        top = y - h * (0.381 + 0.617 * spin())
      line(x, y - 0.173 * h, x + dx, top, h * 0.029, leaf)
      dot(x + dx, top, h * 0.07, h * 0.188, leaf, Math.atan(dx / (y - top)))
      dot(x + dx + 0.031 * h, top, 0.021 * h, 0.127 * h, '#e4de7655', Math.atan(dx / (y - top)))
    }
    bevel(x - h * 0.172, y - h * 0.271, h * 0.347, h * 0.271, k, 3)
    bevel(x - h * 0.2, y - h * 0.331, h * 0.409, h * 0.081, k, 1.4)
  }
  function books(x, end, y, h) {
    for (; x < end - 3;) {
      const w = 4.56 + spin() * 6.7,
        b = h * (0.67 + spin() * 0.29)
      bevel(x, y - b, w - 0.436, b, pick(hues), 1)
      for (const top of [y - 3, y - b + 3]) rec(x + 0.491, top, w - 1.46, 1, gold)
      if (w > 6) {
        rec(x + w * 0.41, y - b + 6, 1.04, b * 0.434, canvas)
        dot(x + w * 0.491, y - 7, 1.81, 1.82, '#bb8a47')
      }
      x += w
    }
  }
  function porcelain(x, y, h, r) {
    const v = pick(['#f7cd88', '#eca854', '#99c7c6', '#cfdda3', '#f8ede3'])
    dot(x, y - h * 0.361, r, h * 0.374, v)
    bevel(x - r * 0.36, y - h, r * 0.72, h * 0.493, v, 1.7)
    dot(x, y - h, r * 0.561, 2.104, '#b78342')
    dot(x, y - h, r * 0.483, 1.344, dark)
    for (let k = 0; k < 5; k++)
      dot(x + r * (k - 2) * 0.407, y - h * 0.386 + 2 * cos(k * 2.71), 1.865, 2.78, '#245776')
    dot(x - r * 0.42, y - h * 0.55, r * 0.197, h * 0.146, '#fff9c3')
  }
  function painting(x, y, w, h) {
    rec(x - w * 0.5, y, w, h, dark)
    const shade = g.createLinearGradient(x, y, x, y + h)
    shade.addColorStop(0.13, '#75a4b6')
    shade.addColorStop(0.65, '#fadd9a')
    shade.addColorStop(1, '#446667')
    rec(x - w * 0.5 + 2, y + 2, w - 4, h - 4, gold)
    rec(x - w * 0.5 + 4, y + 4, w - 8, h - 8, shade)
    dot(x + w * 0.164, y + h * 0.381, w * 0.091, w * 0.091, canvas)
    for (let k = 0; k < 3; k++) {
      const a = pick(hues)
      for (let j = 0; j < w - 9; j++) {
        let h0 = h * (0.57 + k * 0.101 + 0.071 * sin(j * 0.34 + sin(j * 0.047) + k * 3))
        rec(x - w * 0.5 + j + 4, y + h0, 1, h - h0 - 4, a)
      }
    }
  }
  function dial(x, y, r) {
    dot(x, y, r + 3, r + 3, dark)
    arc(x, y, r + 1, 2.41, gold)
    dot(x, y, r, r, canvas)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      line(
        x + 0.8 * r * sin(a),
        y - 0.8 * r * cos(a),
        x + 0.922 * r * sin(a),
        y - 0.922 * r * cos(a),
        1.43,
        dark,
      )
    }
    line(x, y, x + r * 0.374, y - r * 0.438, 2, dark)
    line(x, y, x - r * 0.7, y + 0.329 * r, 1.27, dark)
  }
  function bread(x, y, w) {
    dot(x, y, w, w * 0.516, '#8b411b')
    dot(x, y - w * 0.134, w, w * 0.516, '#d88b38')
    for (let k = -1; k <= 1; k++)
      dot(x + k * w * 0.429, y - w * 0.3, w * 0.107, w * 0.259, '#facd7b', -0.67)
  }
  function still(j) {
    const [name, label] = signs[j]
    const kind = [
      5, 6, 1, 2, 6, 2, 0, 6, 0, 6, 3, 4, 0, 5, 4, 0, 4, 1, 2, 6, 6, 5, 6, 1, 5, 7, 1, 2, 4, 3, 7, 6, 6, 5,
      6, 1, 2, 6, 3, 3, 1, 7, 3, 2, 4, 0, 5, 6, 2, 7, 1, 1, 3, 4, 1, 7, 6, 4, 5, 2, 1, 5, 7, 6,
    ][j]
    const wood = pick(['#a45e25', '#6b3222', '#846142', '#485548', '#235759'])
    const top = 62 + spin() * 17
    for (let x of [28, 228]) bevel(x - 4, top, 8, 203 - top, wood)
    for (const y of [118, 162, 207]) {
      const h = y === 118 ? 118 - top : 39
      const shelfType = y === 207 && j % 4 === 2 ? 0 : kind
      if (shelfType === 0 || shelfType === 7) bottles(32, 222, y, h, shelfType === 0 && j % 3 > 0)
      if (shelfType === 3) books(34, 218, y, h)
      if (shelfType === 1 || shelfType === 2)
        for (let k = 0; k < 5; k++) {
          const x = 48 + 38 * k
          if (shelfType === 1 && k === 3) dial(x, y - 18, 14)
          else bag(x, y, 24 + spin() * 11, 15 + spin() * 11)
        }
      if (shelfType === 4)
        for (let k = 0; k < 4; k++) {
          if (k === 0 || k === 2) dial(53 + 48 * k, y - 21, 14)
          else painting(53 + 48 * k, y - 37, 39, 35)
        }
      if (shelfType === 5)
        for (let i = 0; i < 5; i++) {
          const x = 48 + i * 39 + spin() * 3
          if (spin() > 0.5) plant(x, y, 27 + spin() * 8)
          else porcelain(x, y, 26 + spin() * 8, 10 + spin() * 5)
        }
      if (shelfType === 6)
        for (let k = 0; k < 5; k++) {
          const x = 50 + 39 * k
          for (let n of [-1, 1]) bread(x + n * 7, y - 16, 9.44)
          bread(x, y - 24.31, 10.3)
          bevel(x - 18, y - 14, 36, 14, wood, 2)
          rec(x - 18, y - 13, 36, 2, gold)
          rec(x - 6, y - 10, 12, 8, canvas)
          words('Nº ' + (13 + k), x, y - 4, 4, dark)
        }
      shelf(y, 24, 232)
      for (let x = 39; x < 230; x += 44) {
        rec(x - 8, y + 0.91, 16, 7.45, canvas, 1)
        words(1 + floor(spin() * 8) + '.' + pick(['25', '50', '75']), x, y + 6.4, 5.21, dark)
      }
    }
    for (const x of [42, 213]) pendulum(x, 0, 42 + spin() * 13, 13)
    const logo = pick(hues)
    rec(68, 12, 120, 52, dark, 1)
    rec(70, 14, 116, 48, gold, 1)
    rec(72, 16, 112, 44, logo, 1)
    words(name, 128, 37, min(16, 137 / name.length))
    words(label, 128, 52, min(9, 134 / label.length), canvas, 'serif')
    bevel(16, 219, 224, 37, wood)
    rec(10, 215, 236, 6, '#643217')
    rec(11, 215, 234, 2.29, canvas)
    for (const x of [40, 96, 152, 208]) bevel(x - 24, 227, 48, 28, wood, 2)
    if (j % 4 !== 1) plant(j % 2 === 0 ? 26 : 230, 215, 55 + spin() * 33)
  }
  for (let j = 0; j < 64; j++) {
    spin = toss(j + 66)
    g.save()
    g.translate((j % 8) * 256, (j >> 3) * 256)
    g.beginPath()
    g.rect(2, 2, 252, 252)
    g.clip()
    still(j)
    g.restore()
  }
  const map = new CanvasTexture(c)
  map.anisotropy = 4
  map.premultiplyAlpha = true
  return map
}
