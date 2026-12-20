// Each stamp uses one original engraved design on screen and in print.
import { dayNumber, sections } from './town.js'
const ring = (x, y, r) => 'M' + (x + r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 0 .001z'
export const dies = [
  ring(12, 6, 4) + 'M5 21h14M8 18h8M4 15q8 5 16 0H4M12 10v5M3 12q2-6 7 2m11-2q-2-6-7 2',
  'M7 7h10v6H7zM12 7v6M5 15h14M7 18l-2 4m12-4 2 4M7 21h10M7 5q5-2 10 0q2 0 2 3v8q0 2-2 2H7q-2 0-2-2V8q0-3 2-3M10 2h4M8 16h1m6 0h1',
  'M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7M8 9q4-4 8 0M7 18v-3m10 3v-3',
  'M3 11h18l-2 9H5zM7 11q5-16 10 0M4 14h16M5 17h14M9 11l1 9m5-9-1 9',
  'M3 9q11-8 14 3Q14 23 3 15l5-3zM17 12l5-4v8zM10 11h.01m2-4q3-5 6-3l-3 5m-3 8q3 5 6 3l-3-5M8 12q2 1 1 3',
  'M5 16h14v-6h-8V4H5zM4 4h8M7 7h2m6 2V6h3v3M3 21h18m-2-7 3 5h-3' + ring(8, 17, 2.5) + ring(15, 18, 1.5),
  'M2 16h20l-4 5H6zM12 3L5 14h7zm2 3v8h6zM12 2v14',
  'M5 21h14l-1-3H6zM8 18l1-7h6l1 7M9 11L5 5l5 2 2-4 2 4 5-2-4 6M8 14h8',
  ring(12, 12, 9) +
    'M12 7l4 3-2 5h-4l-2-5zM12 3v4M4 8l4 2m8 0 4-2M7 19l3-4m4 0 3 4M6 6l5-2m3 0 4 2m3 5-1 5m-17-5 1 4m6 5h4',
  'M4 21l5-6m-2-3 2 3 3 1M10 7l7 6M14 4l5 5M10 12l7-7M5 21l4-5M18 4c9 6-4 16-9 10S12 0 18 4z' +
    ring(18.5, 18.5, 2.5),
  'M2 15h20M5 15L8 4h8l3 11M6 10h12M12 4v6M3 12h18M3 11v3m18-3v3M15 20q-2-4-5-2M4 20h16',
  'M4 21h7M6 21V4h3v17M3 7h18l-2-3H9M6 9l3 3-3 3 3 3M17 7v7m-2 0q2 4 4 0zM14 17h6v4h-6z',
  'M4 9h16M4 12h16M6 6v9m4-11v14m4-14v16m4-15v12M7 2h10',
  'M3 6h18v13H3zM7 14v5m5-13v13m5-5v5M6 6h2v8H6zm10 0h2v8h-2z',
  'M9 17V6l10-3v12M9 9l10-3' + ring(6, 18, 2.75) + ring(16, 15.5, 2.75),
  'M3 7h5l1-3h6l1 3h5v13H3zM18 10h1' + ring(12, 13, 4.5) + ring(12, 13, 2),
  'M3 6h15v12q0 2 2 2H5q-2 0-2-2V6M18 10h4v8q0 2-2 2M6 9h9M6 12h4v4H6zM13 12h2m-2 4h2',
  'M3 5q7-1 9 3 2-4 9-3v13q-7-1-9 3-2-4-9-3zM12 8v13M6 9l3 1m-3 3 3 1m9-5-3 1m3 3-3 1',
  'M12 12C2-4-1 10 7 13c-7 4 3 12 5 1 2 11 12 3 5-1 8-3 5-17-5-1Zm0 3V9l-2-5M12 9l2-5M6 9l3 3m9-3-3 3',
  ring(12, 12, 5) + 'M8 10Q11 0 15 4q5 4-1 13t-6-7M3 14q0-5 11-7t6 4q-6 7-16 5z' + ring(7, 9, 1.5),
  'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M8 5l8 4v4',
  'M3 9h15v4q0 6-7 6h-1q-7 0-7-6zM18 10q7-1 3 4l-4 1M4 21h16M7 6Q9 5 7 3m4 3q2-1 0-3m4 3q2-1 0-3',
  ring(12, 12, 8) + 'M12 4q-9 8 0 16 9-8 0-16M6 7q6 4 12 0M4 12h16M6 17q6-4 12 0M12 2v2m0 16v2',
  'M5 21h14M7 21l2-10 3-4 3 4 2 10M11 21v-5h2v5M12 10l-8-3 2-3zM12 10l4-8 3 2zM12 10l8 4 2-3zM12 10l-8 4 1 3z',
  // Outdoors. A paw, a ball in flight, the shepherd, roller, arch and moon.
  'M6 15c2-2 3-5 6-5s4 3 6 5c3 4 0 7-3 6q-3-1-6 0c-3 1-6-2-3-6z' +
    ring(4, 10, 1.72) +
    ring(9.12, 5.63, 2) +
    ring(15, 5.63, 2) +
    ring(20, 10, 1.72),
  ring(15.7, 9, 5.8) + 'M10 8q5 3 5-4M17 14q-3-6 4-6M2 13l5-5m-4 10 6-6M5 21l6-6m-1 6 4-4',
  'M4 4l5 4q3-1 6 0l5-4-1 9-3 5-4 3-4-3-3-5zM8 11l1 1m7-1-1 1M8 18l4-6 4 6m-5-1 1 1 1-1z',
  'M3 4h15v7H3zM18 7h3v6l-10 2v2m-2 0h4v4H9zM5 7v1m2-4v1m6 6V9m3 2v-1',
  'M2 5h20v3H2zM4 5V3h16v2M3 8v13h5v-6a4 4 0 0 1 8 0v6h5V8M3 18h5m8 0h5M3 13h3q6-8 12 0h3',
  'M5 21h14m-12-3h10m-5-3v3M14 3q-6 7 4 9a6.4 6.4 0 1 1-4-9M18 3v5m-2-3h4M2 12l2-2',
]
export const inkpot = ['#a03828', '#0e6c63', '#98422b', '#305682', '#526628']
export const seal = (i) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + dies[i] + '"/></svg>'
export const dateLabel = (v) => {
  const date = new Date(v)
  return (
    date.getDate() +
    ' ' +
    ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][date.getMonth()] +
    ' ' +
    String(date.getFullYear()).slice(-2)
  )
}
const circle = Math.PI * 2
export async function passportPrint(sheet, book, map) {
  const page = document.createElement('canvas')
  const photo = new Image()
  photo.src = sheet
  await photo.decode()
  const w = (page.width = 3718),
    h = (page.height = 532 + sections.length * 475)
  const ctx = page.getContext('2d', { alpha: false })
  const green = '#123c37',
    muted = '#5b6550',
    brass = '#a57442',
    cream = '#fcf6e6'
  const box = (x, y, u, v, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, u, v)
  }
  const type = (s, x, y, font, fill = green, align = 'left') => {
    ctx.fillStyle = fill
    ctx.font = font
    ctx.textAlign = align
    ctx.fillText(s, x, y, 525)
  }
  const line = (a, b, c, d, ink, weight = 2) => {
    ctx.strokeStyle = ink
    ctx.lineWidth = weight
    ctx.beginPath()
    ctx.moveTo(a, b)
    ctx.lineTo(c, d)
    ctx.stroke()
  }
  box(0, 0, w, h, green)
  box(26, 26, w - 52, h - 52, '#dcc9a2')
  box(30, 30, w - 60, h - 60, green)
  box(56, 56, w - 112, h - 112, cream)
  ctx.save()
  ctx.beginPath()
  ctx.rect(56, 56, w - 112, 227)
  ctx.clip()
  for (let i = 0; i < 76; i++) {
    ctx.strokeStyle = '#ccc49030'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(940, 144, 785 + i * 18, 32 + i * 1.32, 0.039, 0, circle)
    ctx.stroke()
  }
  ctx.restore()
  ctx.fillStyle = green
  ctx.font = '104px Georgia,serif'
  ctx.fillText('Days in Bellwether', 131, 220)
  type('M E R I D I A N    /    T H E    G L A S S    Q U A R T E R', 139, 120, '600 21px Arial', muted)
  const census = map.filter(Boolean).length
  type('VISITOR’S PASSPORT', w - 133, 138, '600 30px Arial', brass, 'right')
  type(census + ' of ' + book.length + ' stamps', w - 133, 220, 'italic 64px Georgia,serif', green, 'right')
  line(134, 288, w - 134, 288, brass, 4)
  line(134, 298, w - 134, 298, brass, 1)
  for (const [row, heading] of sections.entries()) {
    const y = 366 + row * 475
    const color = inkpot[row]
    box(134, y - 22, 35, 5, color)
    ctx.font = 'bold 26px Arial'
    const text = heading.toUpperCase().split('').join(' ')
    type(text, 193, y - 10, ctx.font, color)
    line(222 + ctx.measureText(text).width, y - 19, w - 134, y - 19, '#d8cbb1', 2)
  }
  for (const { id: i, name, area } of book) {
    const x = 134 + (i % 6) * 581,
      y = 378 + Math.floor(i / 6) * 475
    ctx.save()
    ctx.translate(x, y)
    if (!map[i]) {
      ctx.globalAlpha = 0.69
      ctx.filter = 'grayscale(90%) sepia(22%)'
    }
    ctx.drawImage(photo, (i % 6) * 640, Math.floor(i / 6) * 360, 640, 360, 0, 0, 545, 306)
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    box(0, 0, 70, 55, green)
    type(dayNumber(i), 35, 39, 'bold 32px Georgia', cream, 'center')
    type(name, 2, 357, '44px Georgia', green)
    type(area.toUpperCase(), 3, 390, 'bold 22px Arial', muted)
    ctx.translate(465, 278)
    ctx.rotate(Math.sin(13.46 * i + 1) * 0.28)
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.arc(0, 0, 76, 0, circle)
    ctx.fill()
    const color = map[i] ? inkpot[Math.floor(i / 6)] : '#c0bbab'
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let r of [69, 61]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, circle)
      ctx.lineWidth = r === 69 ? 4 : 1.7
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(-39, -50)
    ctx.scale(3.25, 3.25)
    ctx.lineWidth = 1.29
    ctx.stroke(new Path2D(dies[i]))
    ctx.restore()
    type(map[i] ? dateLabel(map[i]) : '· · ·', 0, 42, 'bold 16px Arial', color, 'center')
    ctx.restore()
  }
  line(134, h - 128, w - 134, h - 128, brass, 2)
  type('B E L L W E T H E R    /    C I T Y   G U I D E', 134, h - 81, 'bold 22px Arial', muted)
  type(
    census === book.length
      ? 'Complete edition   •   All ' + book.length + ' outings'
      : 'Bellwether Visitor Office',
    w - 134,
    h - 81,
    'italic 32px Georgia',
    green,
    'right',
  )
  let s = 8022
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 108000; i++)
    box(rand() * w, rand() * h, 1 + rand() * 4, rand() * 2, i % 2 ? '#7433180e' : '#fff9d419')
  const blob = await new Promise((resolve) => page.toBlob(resolve, 'image/jpeg', 0.962))
  if (!blob) throw Error('Could not print passport')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Meridian - Days in Bellwether.jpg'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
