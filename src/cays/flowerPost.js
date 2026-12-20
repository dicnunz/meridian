import { petals, glazes, vases, stems, letters, flowerScore, tau } from './floristry.js'
import { hex } from './seedPackets.js'
// Folded note on cotton stock. The planting chart is cut directly
// from the player's nineteen stems. No external type or images.
const ink = '#17362f',
  ruby = '#923545',
  cream = '#f7edd7'
const { min, max, round } = Math
function pressed(g, x, y, r, kind) {
  const q = petals[kind]
  const m = [6, 14, 16, 8, 14, 6, 8, 12][q.form]
  g.save()
  g.translate(x, y)
  g.scale(r, r)
  g.fillStyle = ink
  g.beginPath()
  g.arc(0, 0, 0.434, 0, tau)
  g.fill()
  g.fillStyle = hex(q.ink)
  g.strokeStyle = '#3c262350'
  g.lineWidth = 0.021
  for (let layer = 0; layer < (q.form === 3 || q.form === 4 ? 2 : 1); layer++) {
    for (let j = 0; j < m; j++) {
      g.rotate(tau / m)
      g.beginPath()
      g.moveTo(-0.065, 0)
      const w = 3.83 / m
      g.bezierCurveTo(-w, -0.824, -w, -0.936, 0.0, -1.01)
      g.bezierCurveTo(w, -0.967, w, -0.7, 0.061, 0)
      g.closePath()
      g.fill()
      g.stroke()
    }
    g.scale(0.647, 0.647)
    g.rotate(0.321)
  }
  g.beginPath()
  g.fillStyle = q.form === 5 || q.form === 1 || q.form === 7 ? ink : '#e4a21f'
  g.arc(0, 0, q.form === 1 ? 0.364 : 0.24, 0, tau)
  g.fill()
  g.restore()
}
export function postFace(m, photo, hour, lens) {
  const page = document.createElement('canvas')
  page.width = 3000
  page.height = 2100
  const g = page.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.fillStyle = cream
  g.fillRect(0, 0, 3000, 2100)
  g.strokeStyle = ink
  g.lineWidth = 2
  g.strokeRect(36, 36, 2928, 2028)
  g.strokeRect(49, 49, 2902, 2002)
  const { q } = m
  const title = m.counter ? m.counter.name : letters[m.lawn.i].garden
  const sub = m.counter ? 'CITRINE MARKET' : letters[m.lawn.i].island.toUpperCase()
  const match = m.lawn && flowerScore(q, m.lawn.i) === 2
  const pad = (n) => String(n).padStart(2, '0')
  const time = round(hour * 60)
  const text = (s, x, y, font, colour = ink, align = 'left', width = 895) => {
    g.textAlign = align
    g.fillStyle = colour
    g.font = font
    g.fillText(s, x, y, width)
  }
  const rule = (x, y, w) => {
    g.fillStyle = '#204b3c88'
    g.fillRect(x, y, w, 2)
  }
  // The live lens is off centre to leave space for the tray.
  // Offset the print by the same fraction, even on a tall phone.
  const w = 1752,
    h = 1900,
    left = 104,
    top = 100
  const fit = min(photo.width / w, photo.height / h)
  const sw = w * fit,
    sh = h * fit
  const sy = max(0, min(photo.height - sh, (lens?.centre ?? 0.5) * photo.height - sh * 0.5))
  g.fillStyle = '#e1d7c1'
  g.fillRect(left - 13, top - 13, w + 26, h + 26)
  g.drawImage(photo, (photo.width - sw) * 0.5, sy, sw, sh, left, top, w, h)
  g.strokeStyle = '#fffbdf'
  g.lineWidth = 8
  g.strokeRect(left - 4, top - 4, w + 8, h + 8)
  text('MERIDIAN     /     LANTERN ISLANDS', 1960, 196, 'bold 33px Arial', ruby)
  text(title, 1956, 348, 'italic 133px Georgia,serif')
  text(
    sub + '      •      ' + pad(Math.floor(time / 60) % 24) + ':' + pad(time % 60),
    1962,
    428,
    'bold 37px Arial',
  )
  rule(1960, 484, 895)
  let ix = 0
  for (const k of stems) pressed(g, 2408 + k.x * 1116, 920 + k.z * 1116, k.size * 1049, q.flowers[ix++])
  text('NINETEEN STEMS', 2408, 1361, 'bold 34px Arial', ruby, 'center')
  let present = [...new Set(q.flowers)]
  let words = [],
    row = []
  for (const i of present) {
    row.push(petals[i].name)
    if (row.length === 3) {
      words.push(row.join('   ·   '))
      row = []
    }
  }
  if (row.length) words.push(row.join('   ·   '))
  for (let j = 0; j < words.length; j++)
    text(words[j], 2408, 1447 + j * 55, 'italic 43px Georgia,serif', ink, 'center')
  rule(1960, 1683, 895)
  text(glazes[q.glaze][0] + '   ·   ' + vases[q.vase], 1960, 1790, '49px Georgia,serif', ink, 'left', 618)
  text(
    m.lawn ? 'For ' + letters[m.lawn.i].who : 'A note from ' + m.counter.owner,
    1960,
    1926,
    'italic 57px Georgia,serif',
    ruby,
    'left',
    617,
  )
  g.save()
  g.translate(2721, 1842)
  g.rotate(-0.251)
  g.strokeStyle = ruby
  g.lineWidth = 4
  for (let rad of [124, 134]) {
    g.beginPath()
    g.arc(0, 0, rad, 0, tau)
    g.stroke()
  }
  pressed(g, 0, -21, 62, q.flowers[0])
  text(match ? 'IN BLOOM' : 'PORT  41', 0, 78, 'bold 27px Arial', ruby, 'center', 174)
  g.restore()
  return page
}
export function sendCard(m, photo, hour, lens) {
  const canvas = postFace(m, photo, hour, lens)
  const a = document.createElement('a')
  a.download = 'Meridian — ' + (m.counter ? m.counter.name : letters[m.lawn.i].garden) + '.png'
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }, 'image/png')
}
