// Leader lines keep close ferry stops legible all the way out to the
// islands view. Shift ink in screen space and retain both touch targets.
import { landingSpots, blocks, bookOfNames, sheetScale } from './directory.js'
import { harbour } from './book.js'
const { abs, hypot, min, max, sqrt, round } = Math
const limit = (v, a, b) => min(b, max(a, v))
// A few preferred callouts on the folded chart, in 1228 × 1303 paper
// units. On zoom we let the text pull back toward its actual anchor.
const sights = [
  [715, 697],
  [160, 617],
  [224, 179],
  [537, 367],
  [965, 523],
  [337, 765],
  [212, 431],
  [835, 241],
  [329, 295],
  [407, 430],
  [993, 396],
  [206, 951],
  [588, 908],
  [819, 1012],
  [793, 1191],
]
const jetties = [
  [213, 465],
  [732, 487],
  [891, 710],
  [1054, 520],
  [749, 257],
  [369, 286],
  [331, 414],
  [292, 741],
  [743, 850],
  [329, 1014],
  [743, 1142],
]
const ferrySmall = [
  [156, 580],
  [755, 468],
  [790, 711],
  [1041, 506],
  [795, 278],
  [397, 292],
  [352, 440],
  [325, 747],
  [776, 851],
  [319, 995],
  [763, 1132],
]
const sightsSmall = [
  [717, 736],
  [164, 689],
  [334, 307],
  [593, 426],
  [942, 506],
  [411, 824],
  [205, 470],
  [879, 254],
  null,
  null,
  null,
  [201, 966],
  null,
  [558, 1026],
  [793, 1191],
]
const same = (a, b) => a === b || (a.canal && a.x === b.x && a.z === b.z)
const choose = (a, z) => {
  if (a === 15) return z > 158
  if (a >= 16 && a < 20) return z > 470
  if (a === 8 || a === 10 || a === 12) return z > 68
  if (a === 9) return z > 116
  return true
}
export function seaLabels({ ctx, px, py, zoom, sheet, scale, choice, targets, labels, disk, w, h }) {
  const { marks, bicycles } = bookOfNames()
  const boats = sheet === 'ferries',
    roads = sheet === 'streets'
  const list = boats ? landingSpots : roads ? blocks : marks
  const options = []
  const x0 = px(harbour.x) - 599,
    y0 = py(harbour.z) - 677
  const r = min(2.1, max(0.5, zoom / sheetScale))
  const overview = !roads && zoom < 93
  const k = scale
  const dots = []
  const anchor = (q, i) => {
    const picked = same(q, choice)
    if (!picked && !boats && !roads && !choose(i, zoom)) return
    const x = px(q.x),
      y = py(q.z)
    if (x < 0 || x > w || y < 0 || y > h) return
    const radius = roads ? 9.7 * sqrt(k) : (boats ? 15.71 : 13.13) * sqrt(k)
    const a = boats ? jetties : sights
    const b = boats ? ferrySmall : sightsSmall
    const weight = limit((k - 1.1) / 0.733, 0, 1)
    const pref = overview && a[i] ? a[i].map((v, j) => v + weight * ((b[i]?.[j] ?? v) - v)) : null
    const text = q.ticket || q.name
    const name = roads && text.length > 12 && zoom < 100 ? null : text
    const shade = boats ? (q.line ? '#095196' : '#b03021') : roads ? '#183c40' : '#102a32'
    const extra = boats ? 15 : 0
    const font = round((roads ? 19.44 : 23.47) * k)
    ctx.font = 'bold ' + font + 'px Arial'
    const width = name ? round(ctx.measureText(name).width + 29 + extra) : 0
    const height = round(font * 1.644 + 7)
    const edge = { x, y, q, size: max(roads ? 20 : 31, 1.77 * radius) }
    dots.push({ x, y, w: radius * 2.1, h: radius * 2.1, q })
    options.push({ x, y, picked, shade, name, radius, width, height, font, edge, q, pref, i })
  }
  list.forEach(anchor)
  if (!overview) options.sort((a, b) => Number(b.picked) - Number(a.picked))
  const clear = (x, y, w, h, q) => {
    const valid = (b) => abs(b.x - x) > (w + b.w) / 2 + 9 || abs(b.y - y) > (h + b.h) / 2 + 8
    return labels.every(valid) && dots.every((m) => m.q === q || valid(m))
  }
  const ink = ctx
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  for (const t of options) {
    const { x, y, width: a, height: b, edge, pref, q, radius, picked } = t
    targets.push(edge)
    if (!a) continue
    const wide = radius + a * 0.5 + 17
    const down = radius + b * 0.5 + 17
    const seats = []
    if (pref) seats.push([x0 + 599 + (pref[0] - 599) * r, y0 + 677 + (pref[1] - 677) * r])
    const start = x < w * 0.5 ? -1 : 1
    if (!roads) seats.push([x + start * wide, y], [x - start * wide, y])
    seats.push([x, y - down], [x, y + down])
    for (let j of [-1, 1])
      for (let i of [start, -start])
        seats.push([x + i * wide * 0.867, y + j * down], [x + i * wide * 0.437, y + j * down * 1.339])
    if (!roads)
      for (let i of [start, -start]) {
        for (let j of [0, -1, 1, -2, 2, -3, 3]) {
          seats.push([x + i * (a * 0.5 + 62 * k), y + j * down * 0.914])
          if (overview) seats.push([x + i * (a * 0.5 + 142 * k), y + j * down * 0.914])
        }
      }
    for (const [u, v] of seats) {
      const mx = limit(u, a / 2 + 13, w - a / 2 - 13)
      const my = limit(v, b / 2 + 13, h - b / 2 - 13)
      if (abs(mx - x) < a / 2 + radius && abs(my - y) < b / 2 + radius) continue
      if (!clear(mx, my, a, b, q)) continue
      const pos = { x: mx, y: my, w: a, h: b }
      labels.push(pos)
      edge.rect = [mx - a / 2, my - b / 2, a, b]
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(mx, my)
      ctx.lineWidth = 6.931
      ctx.strokeStyle = '#16353e'
      ctx.stroke()
      ctx.lineWidth = 3.351
      ctx.strokeStyle = picked ? '#ffd080' : '#fff0ca'
      ctx.stroke()
      break
    }
  }
  if (roads && zoom >= 151) {
    for (const q of bicycles) {
      const x = px(q.x),
        y = py(q.z),
        picked = same(q, choice)
      if (x < 6 || y < 6 || x > w - 6 || y > h - 6) continue
      const d = 15.83 * sqrt(k)
      if (
        !picked &&
        (!clear(x, y, d * 2, d * 2, q) || targets.some((a) => hypot(a.x - x, a.y - y) < d + a.size))
      )
        continue
      disk(x, y, d, picked ? '#ffcf86' : '#085749', '#fff1c5', 2.13)
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(d, d)
      ctx.lineWidth = 0.074
      ctx.strokeStyle = picked ? '#123b39' : '#fff9db'
      ctx.beginPath()
      ctx.moveTo(-0.17, 0.158)
      ctx.arc(-0.46, 0.158, 0.29, 0, Math.PI * 2)
      ctx.moveTo(0.75, 0.158)
      ctx.arc(0.46, 0.158, 0.29, 0, Math.PI * 2)
      ctx.moveTo(-0.46, 0.14)
      ctx.lineTo(0.021, 0.14)
      ctx.lineTo(0.311, -0.34)
      ctx.lineTo(-0.191, -0.34)
      ctx.closePath()
      ctx.moveTo(-0.24, -0.485)
      ctx.lineTo(0.021, 0.14)
      ctx.moveTo(0.46, 0.14)
      ctx.lineTo(0.277, -0.526)
      ctx.lineTo(0.51, -0.526)
      ctx.stroke()
      ctx.restore()
      targets.push({ x, y, q, size: d + 7 })
      labels.push({ x, y, w: d * 2, h: d * 2 })
    }
  }
  for (const { x, y, shade, name, radius: r, font, edge, picked } of options) {
    disk(x, y, r + 2, shade, '#163541', 4)
    disk(x, y, r, shade, picked ? '#ffcc83' : '#fff4d4', 3.41)
    disk(x, y, r * 0.479, picked ? '#ffcc83' : boats ? '#fff6dc' : '#f3bc5d')
    if (!edge.rect) continue
    const [u, v, a, b] = edge.rect
    ink.beginPath()
    ink.roundRect(u, v, a, b, Math.min(b * 0.39, 13 * k))
    ink.strokeStyle = picked ? '#163339' : boats ? '#f9dfaf' : '#d8ffe433'
    ink.lineWidth = picked ? 4 : 2.21
    ink.fillStyle = picked ? '#ffcf86' : shade
    ink.fill()
    ink.stroke()
    ink.fillStyle = picked ? '#122f39' : '#fff6e3'
    ink.font = 'bold ' + font + 'px Arial'
    ink.fillText(name, u + a / 2, v + b * 0.5 + font * 0.348)
  }
  ctx.restore()
}
