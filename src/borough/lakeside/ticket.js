import { drivingCertificate } from './certificate.js'
import { platforms, schedule, circuit } from '../line.js'
import { faceplates } from './plates.js'
import { impressions, punched } from './punch.js'
const { sin, cos, PI } = Math
const contact = 0x123ad
function ownPrint(g, sheet, k, x, y, w, h) {
  g.drawImage(sheet, ...faceplates[k], x, y, w, h)
}
export function souvenir(sheet, card, hour, artwork, driver) {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')
  const w = (canvas.width = 1824),
    h = (canvas.height = 1184)
  const paper = '#f6eacd',
    brown = '#8c3d24',
    ink = '#173e35',
    gold = '#edcd85'
  const complete = impressions(card) === 8
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function copy(
    value,
    x,
    y,
    size,
    c = ink,
    font = 'Georgia',
    weight = '400',
    align = 'left',
    width = 1700,
  ) {
    g.fillStyle = c
    g.textAlign = align
    g.textBaseline = 'middle'
    g.font = weight + ' ' + size + 'px ' + font
    g.fillText(value, x, y, width)
  }
  function mono(value, x, y, size, c = ink, align = 'left', width) {
    copy(value, x, y, size, c, 'monospace', '700', align, width)
  }
  function line(c, stroke, x, y, w, h) {
    g.strokeStyle = c
    g.lineWidth = stroke
    g.strokeRect(x, y, w, h)
  }
  const ring = (x, y, r, c, thick) => {
    g.strokeStyle = c
    g.lineWidth = thick
    g.beginPath()
    g.arc(x, y, r, 0, PI * 2)
    g.stroke()
  }
  rect(0, 0, w, h, paper)
  // Guillocher machine underprint. Vary the rosettes with the punches.
  g.save()
  g.strokeStyle = '#b4996436'
  g.lineWidth = 1.3
  for (let x = 0; x < w + 280; x += 229)
    for (let y = 0; y < h + 125; y += 224) {
      for (let n = 0; n < 17; n++) {
        g.beginPath()
        for (let j = 0; j <= 258; j++) {
          const a = (j * PI) / 129,
            u = 71 + n * 1.431 + 19 * cos(16 * a + 0.077 * n)
          g.lineTo(x + cos(a) * u, y + sin(a) * u)
        }
        g.stroke()
      }
    }
  g.restore()
  line(ink, 6, 23, 23, w - 46, h - 46)
  line(ink, 2, 34, 34, w - 68, h - 68)
  rect(39, 38, w - 78, 136, ink)
  g.save()
  g.beginPath()
  g.arc(125, 106, 52, 0, 2 * PI)
  g.clip()
  ownPrint(g, sheet, 16, 71, 52, 108, 108)
  g.restore()
  copy(driver ? 'Driver’s card' : 'Lakeside Line', 204, 105, 72, paper)
  mono('B E L L W E T H E R    •    M U N I C I P A L   E L E C T R I C', w - 72, 84, 22, gold, 'right')
  const seq = (
    (contact +
      (driver
        ? driver.count * 61 + driver.distance
        : card.rides * 11 + card.off * 17 + (card.on + 220) * 29)) %
    1000000
  )
    .toString()
    .padStart(6, '0')
  const seconds = Math.floor(hour * 60)
  const time =
    String(Math.floor(seconds / 60) % 24).padStart(2, '0') + '.' + String(seconds % 60).padStart(2, '0')
  mono('E L   ' + seq + '    /    A L L   S T O P S    /    ' + time, w - 72, 130, 21, paper, 'right')
  if (driver) {
    drivingCertificate(driver, { g, w, h, copy, mono, line, rect, ring, ink, brown, gold, paper })
    return canvas
  }
  g.drawImage(artwork, 68, 202, 383, 575)
  ownPrint(g, sheet, 21, 478, 201, 1152, 576)
  g.save()
  g.translate(1705, 489)
  g.rotate(-PI / 2)
  mono(complete ? 'F U L L   C I R C U I T' : 'S T A T I O N   P A S S', 0, -15, 30, brown, 'center', 541)
  mono(
    (circuit / 1000).toFixed(3) + ' KM   /   ' + (schedule.period / 60).toFixed(1) + ' MIN',
    0,
    30,
    24,
    ink,
    'center',
  )
  g.restore()
  g.setLineDash([13, 12])
  line('#805e4077', 3, 36, 808, w - 72, 0)
  g.setLineDash([])
  const recent = card.rows[0]
  if (recent) {
    const [from, to, car] = recent
    mono(
      'CAR ' +
        car +
        '    /    ' +
        platforms[from].name.toUpperCase() +
        '   →   ' +
        platforms[to].name.toUpperCase(),
      68,
      856,
      24,
      brown,
      'left',
      845,
    )
  } else copy('Transfers', 68, 856, 38, ink)
  const rides = card.rides + (card.rides === 1 ? ' RIDE' : ' RIDES')
  const text =
    rides +
    '     /     ' +
    (card.metres / 1000).toFixed(2) +
    ' KM BY RAIL     /     ' +
    impressions(card) +
    ' OF 8 STOPS'
  mono(text, w - 77, 857, 24, brown, 'right')
  for (let d of platforms) {
    const x = 174 + 211 * d.index,
      y = 978
    const used = punched(card, d.index)
    const c = used ? brown : '#88786272'
    g.save()
    g.translate(x, y)
    g.rotate(used ? sin(42 * d.index + card.rides) * 0.183 : 0)
    ring(0, 0, 73, c, 4)
    ring(0, 0, 62, c, 2)
    if (used)
      for (let j = 0; j < 32; j++) {
        const a = (j * PI) / 16
        rect(67 * cos(a) - 1.8, 67 * sin(a) - 1.8, 3.6, 3.6, c)
      }
    copy('0' + (d.index + 1), 0, -3, 54, c, 'Georgia', '600', 'center')
    mono(used ? 'B M E' : '—', 0, 34, 15, c, 'center')
    g.restore()
    copy(d.name, x, 1095, 25, ink, 'Georgia', '400', 'center', 197)
  }
  // Punch through the stub so each new print carries the real visits.
  g.globalCompositeOperation = 'destination-out'
  for (let d of platforms)
    if (punched(card, d.index)) {
      const x = 174 + 211 * d.index
      g.beginPath()
      g.arc(x + sin(d.index * 3.81) * 22, 930 + cos(d.index * 4.22) * 6, 10, 0, 2 * PI)
      g.fill()
    }
  for (let x of [0, w]) {
    g.beginPath()
    g.arc(x, 808, 44, 0, PI * 2)
    g.fill()
  }
  return canvas
}
export function keepTicket(sheet, card, hour, artwork, done, driver) {
  souvenir(sheet, card, hour, artwork, driver).toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = driver
      ? 'Lakeside-line-' + driver.count + '-trips.png'
      : 'Lakeside-line-' + impressions(card) + '-stops.png'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 35000)
    done()
  }, 'image/png')
}
