import { sections, count } from './stops.js'

const ink = '#122f36',
  cream = '#fcf5df',
  red = '#b4452e',
  flax = '#f3c875'
const fonts = { head: 'Georgia, "Times New Roman", serif', text: 'Arial, sans-serif', tik: 'monospace' }
const number = (i) => String(i).padStart(2, '0')
const clock = (t) => number(Math.floor(t)) + ':' + number(Math.floor(t * 60) % 60)
const collection = (c) => sections[Math.floor(c.id / count)]
const tau = Math.PI * 2

// Lettering stays in vector coordinates until the last stroke. In
// particular the date ring remains sharp even on a large print.
function meter(g, x, y, r, c) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.184)
  g.lineWidth = 4
  g.strokeStyle = g.fillStyle = red
  g.textAlign = 'center'
  for (const a of [1, 0.935, 0.648]) {
    g.beginPath()
    g.arc(0, 0, a * r, 0, tau)
    g.stroke()
  }
  const letters = (s, sign) => {
    g.save()
    g.font = 'bold ' + r * 0.154 + 'px ' + fonts.text
    const arc = sign * 2.41
    g.rotate(-arc * 0.5)
    for (const t of s) {
      g.fillText(t, 0, -sign * 0.787 * r + 0.057 * r)
      g.rotate(arc / (s.length - 1))
    }
    g.restore()
  }
  letters('M E R I D I A N', 1)
  letters('S T A T I O N', -1)
  for (const v of [-1, 1]) {
    g.beginPath()
    g.arc(r * v * 0.789, 0, 6, 0, tau)
    g.fill()
  }
  g.save()
  g.translate(0, -r * 0.16)
  g.scale(r * 0.0154, r * 0.0154)
  g.translate(-20, -20)
  g.lineWidth = 1.5
  g.beginPath()
  g.arc(20, 20, 16, 0, tau)
  g.moveTo(27.18, 25.42)
  g.ellipse(20, 20, 9, 16, 0.646, 0, tau)
  g.moveTo(4, 26)
  g.bezierCurveTo(-6, 39, 21, 24, 33, 15)
  g.quadraticCurveTo(43, 7, 35, 9)
  g.moveTo(9, 20)
  g.quadraticCurveTo(22, 20, 31, 8)
  g.stroke()
  g.restore()
  g.font = 'bold ' + r * 0.184 + 'px ' + fonts.tik
  g.fillText('N° ' + number(c.id + 1), 0, r * 0.375)
  g.restore()
}

function line(g, x, y, w, t = 2, color = ink) {
  g.fillStyle = color
  g.fillRect(x, y, w, t)
}
function text(g, str, x, y, size, max, font = fonts.text, color = ink, bold = false, end = false) {
  g.font = (bold ? 'bold ' : '') + size + 'px ' + font
  g.textAlign = end ? 'right' : 'left'
  g.fillStyle = color
  g.fillText(str, x, y, max)
}
function picture(g, atlas, c, x, y, w, h) {
  const a = atlas.naturalWidth / count,
    b = atlas.naturalHeight / sections.length
  const scale = Math.min(a / w, b / h)
  const sw = scale * w,
    sh = scale * h
  g.drawImage(
    atlas,
    (c.id % count) * a + (a - sw) / 2,
    Math.floor(c.id / count) * b + (b - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h,
  )
}
function single(g, atlas, c) {
  const { width: w, height: h } = g.canvas
  g.fillStyle = cream
  g.fillRect(0, 0, w, h)
  picture(g, atlas, c, 64, 64, w - 128, 1296)
  text(
    g,
    'M E R I D I A N    /    ' + collection(c).toUpperCase() + '     ·     ' + c.area.toUpperCase(),
    77,
    1448,
    37,
    1793,
    fonts.text,
    red,
    true,
  )
  text(g, c.title, 70, 1590, 130, 1754, fonts.head)
  g.font = '46px ' + fonts.text
  const words = c.story.split(' ')
  let row = '',
    y = 1670
  for (const word of words) {
    const s = row ? row + ' ' + word : word
    if (g.measureText(s).width > 1746) {
      g.fillText(row, 76, y)
      row = word
      y += 56
    } else row = s
  }
  g.fillText(row, 76, y)
  meter(g, w - 291, 1600, 173, c)
  line(g, 76, h - 138, w - 152, 3)
  text(g, c.button + '   /   ' + c.action, 76, h - 60, 44, 1250, fonts.text, ink, true)
  text(
    g,
    'HIGHLIGHTS    9     ·     ' + (c.key === 'orbit' ? 'ORBIT' : clock(c.hour)),
    w - 76,
    h - 60,
    38,
    811,
    fonts.tik,
    red,
    true,
    true,
  )
}

function itinerary(g, atlas, group, cols, step, w, h) {
  const gutter = 42,
    margin = 68,
    cell = (w - 2 * margin - (cols - 1) * gutter) / cols
  g.fillStyle = cream
  g.fillRect(0, 0, w, h)
  g.fillStyle = ink
  g.fillRect(0, 0, w, 262)
  text(g, 'M E R I D I A N    /    S T A T I O N', margin, 82, 37, w - 670, fonts.text, flax, true)
  text(g, 'Places to go', margin - 5, 213, 119, w - 796, fonts.head, cream)
  text(
    g,
    number(group.length) + (group.length === 1 ? '   STOP' : '   STOPS'),
    w - margin,
    137,
    54,
    538,
    fonts.tik,
    cream,
    true,
    true,
  )
  text(g, 'HIGHLIGHTS    /    9', w - margin, 206, 35, 561, fonts.text, flax, true, true)
  for (let i = 0; i < group.length; i++) {
    const c = group[i],
      x = margin + (i % cols) * (cell + gutter),
      y = 320 + Math.floor(i / cols) * step
    const ch = step - 235
    picture(g, atlas, c, x, y, cell, ch)
    g.fillStyle = ink
    g.fillRect(x, y, 107, 77)
    text(g, number(i + 1), x + 23, y + 56, 48, 71, fonts.tik, cream, true)
    text(g, c.area.toUpperCase(), x, y + ch + 50, 30, cell - 168, fonts.text, red, true)
    text(
      g,
      c.key === 'orbit' ? 'ORBIT' : clock(c.hour),
      x + cell,
      y + ch + 50,
      30,
      153,
      fonts.tik,
      red,
      true,
      true,
    )
    text(g, c.title, x - 2, y + ch + 115, cols > 2 ? 55 : 62, cell, fonts.head)
    text(g, c.button + '   /   ' + c.action, x, y + ch + 171, 35, cell, fonts.text, ink, true)
    line(g, x, y + ch + 195, cell, 2, '#9075557f')
  }
  text(
    g,
    'Select Saved in Highlights to visit these places in Meridian.',
    margin,
    h - 67,
    41,
    w - 2 * margin - 493,
    fonts.text,
    ink,
  )
  text(g, '⋆    ⋆    ⋆', w - margin, h - 62, 48, 411, fonts.head, red, false, true)
}

export async function postcard(group, plates, multi) {
  const atlas = new Image()
  atlas.src = plates
  await atlas.decode()
  const cols = group.length < 2 ? 1 : group.length < 7 ? 2 : 3
  const step = [0, 1190, 792, 608][cols]
  const canvas = document.createElement('canvas')
  const width = 2432,
    height = multi ? 420 + Math.ceil(group.length / cols) * step : 1952
  // A full collection can exceed the 16 Mpx canvas budget on a phone.
  // Reduce the resolution of the long trip card without losing a row.
  const scale = Math.min(1, Math.sqrt(15.2e6 / (width * height)))
  canvas.width = Math.floor(width * scale)
  canvas.height = Math.floor(height * scale)
  const g = canvas.getContext('2d', { alpha: false })
  if (!g) throw Error('Canvas unavailable')
  g.imageSmoothingQuality = 'high'
  g.scale(canvas.width / width, canvas.height / height)
  if (multi) itinerary(g, atlas, group, cols, step, width, height)
  else single(g, atlas, group[0])
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Export failed')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Meridian-' + (multi ? 'places-to-go' : group[0].key) + '.png'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
