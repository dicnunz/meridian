// A souvenir in the style of a printed hill-climb entry. The lower
// strip follows the driver's actual lane changes, measured every 100 ms.
import { drivingLine } from './records.js'
import { number, penalties, badges, clock } from './courses.js'
import { photos, fillPhoto } from '../plates.js'
const { sin, cos, PI, round } = Math
export async function award(result, model) {
  const image = await photos('rally')
  const c = result.course,
    r = result.entry
  const page = document.createElement('canvas')
  const W = (page.width = 2240),
    H = (page.height = 1480)
  const g = page.getContext('2d', { alpha: false })
  const cream = '#faf1d8',
    ink = '#102f3c',
    teal = '#126659',
    red = '#af401e'
  function rect(x, y, w, h, color) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function text(msg, x, y, font, color = ink, to = 'left', w = W) {
    g.textAlign = to
    g.font = font
    g.fillStyle = color
    g.fillText(msg, x, y, w)
  }
  function line(x, y, u, v, w = 2, colour = ink) {
    g.beginPath()
    g.lineWidth = w
    g.strokeStyle = colour
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  function chequers(x, y, cols, rows = 3, size = 19) {
    rect(x, y, size * cols, size * rows, cream)
    for (let j = 0; j < rows; j++)
      for (let i = j % 2; i < cols; i += 2) rect(x + i * size, y + j * size, size, size, ink)
  }
  rect(0, 0, W, H, cream)
  for (let m of [42, 53]) {
    g.strokeStyle = ink
    g.lineWidth = m === 42 ? 3 : 1.5
    g.strokeRect(m, m, W - 2 * m, H - 2 * m)
  }
  // The marks of both timing readers on the top rail.
  chequers(83, 82, 8)
  chequers(W - 235, 82, 8)
  text('M E R I D I A N     M O T O R     C L U B', W / 2, 131, 'bold 52px Arial', ink, 'center', 860)
  text('M M C   /   ' + number(c.index), 268, 124, 'bold 31px monospace', red)
  text('T I M E   T R I A L', W - 268, 124, 'bold 31px monospace', red, 'right')
  fillPhoto(g, image, c.index, 83, 167, W - 166, 749)
  rect(83, 910, W - 166, 8, teal)
  const tint = g.createLinearGradient(0, 597, 0, 910)
  tint.addColorStop(0, '#05243700')
  tint.addColorStop(1, '#021e2bd4')
  rect(83, 597, W - 166, 313, tint)
  text(c.sub.toUpperCase().split('').join(' '), 130, 732, 'bold 26px Arial', cream, 'left', 1580)
  text(c.name, 119, 862, 'italic 133px Georgia,serif', cream, 'left', 1530)
  const warm = ['#e8d7ad', '#d39867', '#c5d6d5', '#f6c465'][r.medal]
  g.save()
  g.translate(W - 301, 748)
  g.rotate(-0.116)
  // A cog-cut rosette, counterfoil and raised inner edge.
  g.beginPath()
  for (let i = 0; i < 112; i++) {
    const a = (i * PI) / 56,
      rad = i % 2 ? 163 : 177
    g[i === 0 ? 'moveTo' : 'lineTo'](cos(a) * rad, sin(a) * rad)
  }
  g.closePath()
  g.fillStyle = warm
  g.fill()
  for (let [i, v] of [
    [154, 4],
    [142, 1.2],
    [115, 2],
  ]) {
    g.beginPath()
    g.arc(0, 0, i, 0, 2 * PI)
    g.strokeStyle = ink
    g.lineWidth = v
    g.stroke()
  }
  for (let i = 0; i < 72; i++) {
    const a = (PI * i) / 36
    line(cos(a) * 121, sin(a) * 121, cos(a) * 137, sin(a) * 137, 1.14)
  }
  text('M  M  C', 0, -53, 'bold 23px monospace', ink, 'center')
  line(-79, -37, 79, -37, 2)
  line(-79, 45, 79, 45, 2)
  text(badges[r.medal], 0, 23, 'italic bold 58px Georgia,serif', ink, 'center', 216)
  text(number(c.index), 0, 85, 'bold 28px monospace', ink, 'center')
  g.restore()
  const n = c.gates.length
  const fields = [
    [91, 'FINISH TIME', clock(r.time)],
    [724, 'CLASS', model],
    [1143, 'CLEAN GATES', n - r.errors + ' / ' + n],
    [1522, 'PENALTY', '+' + r.errors * penalties + ' s'],
    [1843, 'AVERAGE', round((c.plan.distance * 3.6) / r.elapsed) + ' km/h'],
  ]
  for (let [i, [x, k, v]] of fields.entries()) {
    if (i) line(x - 21, 977, x - 21, 1101, 1.27, '#847855')
    text(k.split('').join(' '), x, 1002, '600 24px Arial', teal)
    text(
      v,
      x,
      1093,
      i ? '59px Georgia,serif' : 'bold 89px monospace',
      i ? ink : red,
      'left',
      (fields[i + 1]?.[0] || W - 55) - x - 38,
    )
  }
  line(83, 1143, W - 83, 1143, 2)

  const started = 162,
    ended = W - 112
  const chart = drivingLine(c, r)
  const hasExit = c.gates.some((d) => d.lane === 3)
  const xAt = (d) => started + Math.max(0, Math.min(1, d / c.plan.distance)) * (ended - started)
  const yAt = (side) => Math.max(1160, Math.min(1331, 1166 + (hasExit ? 8.48 : 12.59) * side))
  g.textBaseline = 'middle'
  for (const [side, label] of [
    [2.67, 'L'],
    [6.4, 'M'],
    [10.13, 'R'],
    [16, 'EX'],
  ]) {
    if (side > 11 && !hasExit) continue
    const y = yAt(side)
    text(label, 114, y + 2, 'bold 24px monospace', side > 11 ? red : ink, 'center')
    line(started, y, ended, y, 1.7, '#86795291')
  }
  for (let i = 0; i <= c.plan.distance; i += 100) {
    const x = xAt(i)
    line(x, 1332, x, i % 500 === 0 ? 1315 : 1323, i % 500 === 0 ? 2 : 1, '#867952')
  }
  for (const ramp of c.plan.legs)
    if (ramp.id >= 4) {
      const x = xAt(ramp.at),
        end = xAt(ramp.at + ramp.length)
      rect(x, 1163, end - x, 169, '#d3843833')
      g.save()
      g.beginPath()
      g.rect(x, 1163, end - x, 169)
      g.clip()
      for (let i = x - 169; i < end; i += 16) line(i, 1332, i + 169, 1163, 2, '#ad5d252c')
      g.restore()
    }
  if (chart) {
    g.beginPath()
    for (let i = 0; i < chart.length; i += 3) g[i ? 'lineTo' : 'moveTo'](xAt(chart[i]), yAt(chart[i + 1]))
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.lineWidth = 11
    g.strokeStyle = cream
    g.stroke()
    g.lineWidth = 6
    g.strokeStyle = teal
    g.stroke()
  }
  for (let [j, t] of c.gates.entries()) {
    const split = r.splits[j],
      x = xAt(t.at)
    const y = yAt(split.centre + (t.lane === 4 ? 16 : 0))
    const color = split.hit ? ink : red
    line(x, y - 14, x, y + 14, 3, color)
    g.beginPath()
    g.arc(x, y, 10.2, 0, 2 * PI)
    g.fillStyle = color
    g.fill()
    g.strokeStyle = cream
    g.lineWidth = 3
    g.stroke()
    if (!split.hit) {
      g.beginPath()
      g.arc(x, yAt(t.offset), 11, 0, 2 * PI)
      g.lineWidth = 3
      g.strokeStyle = red
      g.stroke()
    }
  }
  g.textBaseline = 'alphabetic'
  line(85, 1341, W - 85, 1341)
  text('S T A R T', 96, 1389, 'bold 25px Arial')
  const fastest = round(3.6 * Math.max(...r.splits.map((s) => s.speed)))
  text(
    (chart ? 'DRIVING LINE' : 'GATES') + '     /     FASTEST GATE   ' + fastest + ' KM/H',
    W / 2,
    1389,
    'bold 25px monospace',
    ink,
    'center',
  )
  text((c.plan.distance / 1000).toFixed(2) + ' KM', W - 91, 1389, 'bold 30px monospace', red, 'right')
  return new Promise((res) => page.toBlob(res, 'image/png'))
}
