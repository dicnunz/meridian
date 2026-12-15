import { photos, fillPhoto } from './plates.js'
import { typeOfSpan } from './drives.js'
import { compass } from './guideposts.js'
const { PI, sin, cos, min, max, round, floor } = Math
const tau = PI * 2
const W = 2400,
  H = 1584
const number = (n) => String(n).padStart(2, '0')
const palettes = [
  ['#f6eed9', '#142d3b', '#ba4a29', '#2c6268'],
  ['#f5ebcb', '#122f39', '#bb381f', '#196260'],
  ['#c8dde0', '#10334d', '#30486e', '#2c596b'],
]
function seed(id) {
  let r = Math.imul(37961, id + 241) >>> 0
  return () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296
}
function triplex(g, x, y, w, h, id, tint) {
  // Three ink screen for the print. Find a luminance level and
  // interpolate to the next one, then break up the screens with a
  // fine fibre texture. The source is always the actual game view.
  const random = seed(id + 1883)
  const image = g.getImageData(x, y, w, h)
  const data = image.data
  const colors =
    tint === 1
      ? [
          [13, 35, 40],
          [34, 67, 68],
          [53, 109, 106],
          [123, 154, 133],
          [222, 197, 139],
          [239, 217, 162],
          [255, 241, 205],
        ]
      : [
          [7, 26, 43],
          [14, 50, 80],
          [28, 83, 117],
          [53, 110, 145],
          [100, 147, 173],
          [147, 183, 198],
          [223, 233, 224],
        ]
  const curves = new Float32Array(256 * 3)
  for (let k = 0; k < 256; k++) {
    const value = max(0, min(5.9999, ((k - 12) / 218) * 6.17))
    const lo = Math.floor(value),
      b = value - lo
    const f = Math.max(0, Math.min(1, (b - 0.445) * 5)) * 0.51 + 0.49 * b
    for (let j = 0; j < 3; j++) curves[k * 3 + j] = colors[lo][j] * (1 - f) + colors[lo + 1][j] * f
  }
  let n = 0
  const dots = Array.from({ length: 20 }, (_, j) =>
    Array.from(
      { length: 20 },
      (_, i) => 1.83 * sin(tau * (0.1 * i + 0.2 * j)) + 0.76 * cos(tau * (0.15 * j - 0.15 * i)),
    ),
  )
  for (let j = 0; j < h; j++) {
    let variation = (random() - 0.5) * 2.75
    for (let i = 0; i < w; i++) {
      const L = 0.204 * data[n] + 0.699 * data[n + 1] + 0.097 * data[n + 2]
      const noise = random() - 0.5
      const grit = noise * 13 + (tint ? dots[j % 20][i % 20] * 1.837 : 0) + variation
      if (tint === 0) {
        data[n] = data[n] * 1.034 + grit
        data[n + 1] = data[n + 1] * 1.008 + grit
        data[n + 2] = data[n + 2] * 0.957 + grit
      } else {
        const highlight = tint === 1 ? max(0, min(1, (data[n] - data[n + 1] - 12) / 49)) : 0
        const k = 3 * max(0, min(255, round(L + grit * 0.337)))
        data[n] = curves[k] + grit + 113 * highlight
        data[n + 1] = curves[k + 1] + grit - 27 * highlight
        data[n + 2] = curves[k + 2] + grit - 48 * highlight
      }
      n += 4
    }
  }
  g.putImageData(image, x, y)
}

function layout(g, net, c, visit, img, tint) {
  const [cream, ink, red, olive] = palettes[tint]
  const r = net.roads[c.route],
    road = r.course
  const label = compass(r, c.s, visit.side)
  const rand = seed(visit.when)
  function rect(x, y, w, h, color) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function frame(x, y, w, h, color, t) {
    g.strokeStyle = color
    g.lineWidth = t
    g.strokeRect(x, y, w, h)
  }
  function curve(points, color, t, close = false) {
    g.beginPath()
    for (let [x, y] of points) g.lineTo(x, y)
    if (close) {
      g.closePath()
      g.fillStyle = color
      g.fill()
    } else {
      g.strokeStyle = color
      g.lineWidth = t
      g.stroke()
    }
  }
  function dot(x, y, r, color, line) {
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    if (line) {
      g.lineWidth = line
      g.strokeStyle = color
      g.stroke()
    } else {
      g.fillStyle = color
      g.fill()
    }
  }
  function labelAt(text, x, y, style, color = ink, align = 'left', limit = 2300) {
    g.fillStyle = color
    g.font = style
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(text, x, y, limit)
  }
  function wheel(x, y, radius) {
    dot(x, y, radius, ink, 5)
    dot(x, y, radius - 8, ink, 1.7)
    dot(x, y, 8, ink)
    for (let k = 0; k < 8; k++) {
      const s = sin((k * tau) / 8),
        b = cos((k * tau) / 8)
      curve(
        [
          [x + s * 8, y + b * 8],
          [x + s * (radius - 9), y + b * (radius - 9)],
        ],
        ink,
        3,
      )
    }
    for (let s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const x0 = x + s * (radius + 5),
          x1 = x0 + s * (76 - k * 16)
        curve(
          [
            [x0, y - 16 + k * 10],
            [x1, y - 16 + k * 10],
          ],
          ink,
          5,
        )
      }
  }
  rect(0, 0, W, H, cream)
  frame(30, 30, W - 60, H - 60, ink, 3.6)
  frame(44, 44, W - 88, H - 88, ink, 1.9)
  const plateY = 161,
    plateH = 955
  wheel(W * 0.5, 101, 39)
  labelAt('M E R I D I A N    /    M O T O R   C L U B', 86, 105, 'bold 34px Arial')
  labelAt(
    'B R I D G E S     ·     ' + number(c.id + 1) + '   /   25',
    W - 86,
    105,
    'bold 34px Arial',
    ink,
    'right',
  )
  frame(76, plateY - 8, W - 152, plateH + 16, ink, 3.2)
  fillPhoto(g, img, c.id, 84, plateY, W - 168, plateH)
  triplex(g, 84, plateY, W - 168, plateH, c.id, tint)
  // Pier elevations follow the actual tower and approach proportions.
  const a = 89,
    b = 1024,
    k = (b - a) / (c.span + c.wing * 2)
  const x = 0.5 * (a + b),
    y = 1441,
    w = c.span * 0.5 * k
  const height = min(c.rise * k, 96)
  function line(x, y, u, v, l = 2.4, color = olive) {
    curve(
      [
        [x, y],
        [u, v],
      ],
      color,
      l,
    )
  }
  for (let i of [-1, 1]) {
    const u = x + w * i
    rect(u - 6, y, 12, 32, olive)
    rect(u - 14, y + 29, 28, 5, olive)
    if (c.style !== 'bow') {
      rect(u - 4.4, y - height, 8.8, height, olive)
      rect(u - 7, y - height - 3, 14, 6, olive)
    }
    if (c.style === 'harp') {
      for (let j = 1; j <= 9; j++) {
        const h = j / 9
        line(u, y - height * (0.36 + 0.64 * h), u + w * i * h * 0.934, y, 1.6)
        line(u, y - height * (0.36 + 0.64 * h), u - w * i * h * 0.934, y, 1.6)
      }
    }
  }
  if (c.style === 'hang') {
    const wave = (u) => y - height * (0.225 + 0.763 * u * u)
    const cable = []
    for (let i = -30; i <= 30; i++) {
      const t = i / 30,
        X = x + t * w,
        Y = wave(t)
      cable.push([X, Y])
      if (i % 2 === 0) line(X, Y, X, y, 1.3)
    }
    curve(cable, olive, 3.4)
    for (let i of [-1, 1]) {
      line(x + w * i, y - height, x + (b - a) * 0.5 * i, y, 3)
      for (let j = 1; j < 10; j++) {
        const u = (1 - j / 10) * w + (j / 10) * (b - a) * 0.5
        line(x + u * i, y - height * (1 - j / 10), x + u * i, y, 1.5)
      }
    }
  }
  if (c.style === 'bow') {
    for (let j = -1; j <= 1; j++) {
      const center = x + 2 * w * j
      const cable = []
      for (let n = -24; n <= 24; n++) {
        const t = n / 24,
          u = center + t * w
        const z = y - height * (1 - t * t)
        cable.push([u, z])
        if (n % 3 === 0) line(u, z, u, y, 1.5)
      }
      curve(cable, olive, 4.3)
    }
  }
  line(a, y, b, y, 7)
  for (let i = 0; i < 3; i++) line(a, 1483 + i * 6, b, 1483 + i * 6, 1.4)
  labelAt(c.name, 84, 1246, '141px Georgia,serif', ink, 'left', 1731)
  const info = typeOfSpan(c) + '  /  ' + c.span + ' m main span'
  labelAt(info, 1106, 1397, 'bold 43px Arial', ink, 'left', 792)
  labelAt(
    road.code + '   ·   ' + road.name + '   ·   ' + label,
    1106,
    1469,
    '43px Georgia,serif',
    olive,
    'left',
    769,
  )
  // The time and method in the datestamp belong to the first
  // physical crossing, even if a later drive ran the other way.
  const hour = visit.hour
  g.save()
  g.translate(2111, 1319)
  g.rotate(-0.152)
  const clock = number(floor(hour)) + ':' + number(floor(hour * 60) % 60)
  dot(0, 0, 164, red, 7)
  dot(0, 0, 151, red, 2)
  dot(0, 0, 111, red, 3.4)
  for (let i = 0; i < 55; i++) {
    const theta = (tau * i) / 55
    line(148 * sin(theta), 148 * cos(theta), 139 * sin(theta), 139 * cos(theta), 2.6, red)
  }
  rect(-184, -53, 368, 106, cream)
  line(-182, -50, 182, -50, 6, red)
  line(-182, 50, 182, 50, 6, red)
  labelAt('CROSSED', 0, 5, 'bold 61px Arial', red, 'center', 321)
  labelAt(visit.mode.toUpperCase(), 0, -82, 'bold 32px Arial', red, 'center', 129)
  labelAt(clock, 0, 84, 'bold 37px monospace', red, 'center')
  g.restore()
  for (let j = 0; j < 125000; j++) {
    const x = W * rand(),
      y = H * rand()
    if (y < plateY + plateH && y > plateY) continue
    rect(x, y, 0.6 + rand() * 4.1, rand() * 2.3, j % 2 ? '#c0813217' : '#2a303a0e')
  }
}
export function souvenir(root, net) {
  const title = document.getElementById('rbProofTitle'),
    canvas = document.getElementById('rbCard')
  const back = document.getElementById('rbBack'),
    save = document.getElementById('rbExport')
  const choices = [...root.querySelectorAll('[data-rb-ink]')]
  let generation = 0,
    current,
    color = 0
  async function paint() {
    const id = ++generation
    save.disabled = true
    for (let [i, el] of choices.entries()) el.setAttribute('aria-pressed', String(i === color))
    const img = await photos(false)
    if (id !== generation) return
    const { c, entry } = current
    canvas.width = W
    canvas.height = H
    layout(canvas.getContext('2d', { willReadFrequently: true }), net, c, entry, img, color)
    save.disabled = false
  }
  function close() {
    generation++
    root.hidden = true
    const book = root.parentElement
    for (let row of book.children) if (row !== root) row.inert = false
    document.getElementById('rbPrint').focus({ preventScroll: true })
  }
  for (let [i, b] of choices.entries())
    b.onclick = () => {
      color = i
      paint()
    }
  back.onclick = close
  root.closest('dialog').addEventListener('cancel', (e) => {
    if (!root.hidden && !root.parentElement.hidden) {
      e.preventDefault()
      close()
    }
  })
  save.onclick = async () => {
    const topic = current.c.name
    save.disabled = true
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'))
    if (!blob) {
      save.disabled = false
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'Meridian - ' + topic + '.png'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    save.disabled = false
  }
  return {
    close,
    show(c, entry) {
      if (!entry) return
      root.hidden = false
      for (let row of root.parentElement.children) if (row !== root) row.inert = true
      current = { c, entry }
      title.textContent = c.name
      back.focus()
      paint()
    },
  }
}
