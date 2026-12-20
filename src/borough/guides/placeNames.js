// The little badges lead to real station platforms, street doors and
// guide entries. Panning repositions labels without moving the anchors.
import { bell } from '../../bell/survey.js'
import { atRail, fleet, platforms } from '../line.js'
import { lineTime, departureBoard } from '../lakeside/conductor.js'
import { serviceEvent } from '../lakeside/intervals.js'
import { arms, livery } from './paper.js'
import { walks, totalDays } from './town.js'
import { dies } from './stamps.js'
import { guilds } from '../trades.js'
const { PI, abs, max, round, floor, min, sin, cos, hypot } = Math
const cream = '#fff9e2',
  dark = '#09282c',
  yellow = '#ffca69'
const linework = []
const sign = (i) => (linework[i] ??= new Path2D(dies[i]))
export function stopTime(p, i) {
  const stop = platforms[i]
  const { ready, seconds, id } = departureBoard(p, { stop })
  return (
    'Car ' +
    (151 + id) +
    ' · ' +
    (ready ? 'Boarding' : seconds <= 1 ? 'Arriving' : 'in ' + Math.ceil(seconds) + ' s')
  )
}
export const districtLabels = {
  outings: 'Select an outing. Open City guide for its page. Zoom in for all ' + totalDays + '.',
  transit: 'Green streets show the Lakeside Line. Select a platform for the next car.',
  shops: 'Select a coloured shop for its street entrance. Zoom in for names.',
  cars: 'P marks shared cars. Select a car and travel to its door. Gold shows where you parked.',
}
export function layerFor(choice) {
  if (choice?.outing != null) return 'outings'
  if (choice?.vehicle != null) return 'cars'
  if (choice?.shopId != null || choice?.guildId != null) return 'shops'
  if (choice?.stop != null) return 'transit'
  return null
}
export function drawCars(ctx, view, p, px, py) {
  const { s, x, y } = view
  const t = lineTime(p)
  ctx.save()
  for (let j = 0; j < fleet; j++) {
    const event = serviceEvent(t, j)
    const at = p.streetcar?.id === j ? (p.streetcar.rail ?? event.s) : event.s
    const {
      p: [u, v],
      v: [a, b],
    } = atRail(Number.isFinite(at) ? at : event.s)
    ctx.save()
    ctx.translate(x + s * u, y + s * v)
    ctx.rotate(Math.atan2(b, a))
    const scale = max(1.643, s)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.roundRect(-9, -2.4, 18, 4.8, 1.22)
    ctx.fillStyle = dark
    ctx.fill()
    ctx.lineWidth = 1.33
    ctx.strokeStyle = '#ffe0a4'
    ctx.stroke()
    ctx.fillStyle = cream
    ctx.fillRect(-6, -1, 8, 2)
    ctx.beginPath()
    ctx.moveTo(4, -1.43)
    ctx.lineTo(7, 0)
    ctx.lineTo(4, 1.43)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
export function placenames({
  ctx,
  view,
  layer,
  p,
  selection,
  labels,
  targets,
  avoid,
  size,
  w,
  h,
  px,
  py,
  fontScale,
}) {
  if (!view?.active) return
  const { sheet, s, x: X, y: Y } = view
  const byRoad = layer === 'cars'
  const out = layer === 'outings',
    shop = layer === 'shops'
  const platform = layer === 'transit'
  const v = size / 26
  const locationOf = (q) => [px(q.x), py(q.z)]
  const inside = (x, y, r = 20) => x >= r && y >= r && x < w - r && y < h - r
  const crowded = (x, y, a, b) => !inside(x, y, 4) || (x < w * 0.07 && y < h * 0.098) || avoid(x, y, a, b)
  const badges = [],
    caption = []
  function clash(x, y, r) {
    return targets.some((t) => hypot(x - t.x, y - t.y) < r + t.size + 3)
  }
  const listing = (q, i, color, select, r, icon = null, letter = null, legend = null) => {
    const [x, y] = locationOf(q)
    if (
      !inside(x, y, r * 0.33) ||
      (!select && !platform && (clash(x, y, r) || crowded(x, y, r * 2, r * 2)))
    )
      return
    const mark = { x, y, size: r + 6 * v, q }
    badges.push({ q, x, y, r, icon, color, select, letter, i })
    targets.push(mark)
    labels.push({ x, y, w: r * 2, h: r * 2 })
    if (!select && legend) caption.push({ x, y, r, mark, text: legend, color })
  }
  if (platform) {
    const stops = sheet.stops
      .slice()
      .sort((a, b) => Number(b.stop === selection.stop) - Number(a.stop === selection.stop))
    for (const q of stops)
      listing(q, q.stop, dark, q.stop === selection.stop, 23 * v, null, String(q.stop + 1), q.name)
  }
  if (out) {
    const list = walks()
      .slice()
      .sort((a, b) => Number(b.id === selection.outing) - Number(a.id === selection.outing))
    for (const { name, id, pin: q } of list) {
      const select = selection.outing === id
      if (!select && hypot(q.x - bell.x, q.z - bell.z) < 60 && s < 1.64) continue
      listing(q, id, arms[floor(id / 6)], select, 24 * v, id, null, name)
    }
  }
  if (shop) {
    for (let r of sheet.suites) {
      const select = r.guildId === selection.guildId
      listing(r, r.guildId, '#67412b', select, 22 * v, 2, null, s > 0.81 ? r.name : null)
    }
    const open = sheet.open.filter((q) => inside(...locationOf(q), 3))
    // The nearest door in a busy row should respond even if there
    // isn't room for the icon. Its whole footprint is selectable.
    const ordered = open.sort(
      (a, b) => Number(b.shopId === selection.shopId) - Number(a.shopId === selection.shopId),
    )
    if (s > 1.491)
      for (let q of ordered) {
        const picked = selection.shopId === q.shopId
        const r = (s > 3.47 ? 16.63 : 9.43) * v
        const text = guilds[q.trade]
        listing(
          q,
          q.shopId,
          livery[q.trade],
          picked,
          r,
          null,
          s > 3.47 ? text[0] : null,
          s > 5.35 ? q.name : null,
        )
      }
  }
  // Allocate labels only after all the disks have reserved their space.
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const fs = Math.round(23.42 * fontScale)
  const smallFont = Math.round(22.2 * fontScale)
  for (let b of caption) {
    const { x, y, r, text, mark } = b
    const font = shop ? smallFont : fs
    ctx.font = '600 ' + font + 'px Arial'
    const a = ctx.measureText(text).width + 22 * v,
      vh = font + 15 * v
    const side = x < w * 0.5 ? -1 : 1
    const step = r + 17 + vh * 0.5
    const stepH = r + 17 + a * 0.5
    for (const [dx, dy] of [
      [0, step],
      [0, -step],
      [stepH * side, 0],
      [-stepH * side, 0],
      [a * 0.396 * side, step],
      [-a * 0.396 * side, step],
      [a * 0.396 * side, -step],
      [-a * 0.396 * side, -step],
    ]) {
      const u = x + dx,
        z = y + dy
      if (
        u < a * 0.5 + 9 ||
        u > w - a * 0.5 - 9 ||
        z < vh * 0.5 + 8 ||
        z > h - vh * 0.5 - 8 ||
        crowded(u, z, a, vh)
      )
        continue
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(u, z)
      ctx.strokeStyle = dark
      ctx.lineWidth = 3.61
      ctx.stroke()
      ctx.strokeStyle = cream
      ctx.lineWidth = 2.121
      ctx.stroke()
      ctx.beginPath()
      ctx.roundRect(u - a * 0.5, z - vh * 0.5, a, vh, 7)
      ctx.fillStyle = '#112b2ee8'
      ctx.fill()
      ctx.fillStyle = cream
      ctx.fillText(text, u, z + 1)
      mark.rect = [u - a * 0.5, z - vh * 0.5, a, vh]
      labels.push({ x: u, y: z, w: a, h: vh })
      break
    }
  }
  for (const { x, y, r, icon, color, select, letter } of badges) {
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.arc(1.56, 3.8, r + 2.15, 0, PI * 2)
    ctx.fillStyle = '#101a1d6c'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, PI * 2)
    ctx.fillStyle = select ? yellow : color
    ctx.fill()
    ctx.lineWidth = select ? 3.33 : 2.752
    ctx.strokeStyle = select ? dark : cream
    ctx.stroke()
    ctx.strokeStyle = select ? dark : cream
    ctx.fillStyle = ctx.strokeStyle
    if (icon != null) {
      ctx.lineCap = 'round'
      const scale = r * 0.07561
      ctx.scale(scale, scale)
      ctx.translate(-12, -12)
      ctx.lineWidth = 1.866
      ctx.stroke(sign(icon))
    } else if (letter) {
      ctx.font = 'bold ' + round(r * 1.15) + 'px Arial'
      ctx.fillText(letter, 0, 1.75)
    }
    ctx.restore()
  }
  // Place street names on their actual bearing. Reserve the rotated
  // box, and never repeat a name on two adjacent blocks.
  if (s > 1.08) {
    const ink = '#343936'
    const used = new Map()
    const fontsize = round(min(25, max(18, 8.65 * s)) * fontScale)
    for (let r of sheet.roads) {
      if (r.rotary || !r.name || (!r.arterial && s < 1.86)) continue
      const x = X + r.c[0] * s,
        y = Y + r.c[1] * s
      if (!inside(x, y, 30)) continue
      const prev = used.get(r.name)
      if (prev && hypot(prev[0] - x, prev[1] - y) < 716) continue
      const title = r.name.toUpperCase()
      ctx.font = 'bold ' + fontsize + 'px Arial'
      const width = ctx.measureText(title).width
      const a = abs(cos(r.theta)),
        b = abs(sin(r.theta))
      if (width > s * r.span - 36 || crowded(x, y, a * width + b * fontsize, b * width + a * fontsize))
        continue
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r.theta)
      ctx.strokeStyle = '#fff2d5df'
      ctx.lineWidth = 6
      ctx.strokeText(title, 0, 0)
      ctx.fillStyle = ink
      ctx.fillText(title, 0, 0)
      ctx.restore()
      labels.push({ x, y, w: a * width + b * fontsize, h: b * width + a * fontsize })
      used.set(r.name, [x, y])
    }
  }
  if (s > 1.034 || byRoad) {
    for (let q of sheet.zones) {
      const x = X + q.x * s,
        y = Y + q.z * s
      if (!inside(x, y, 40)) continue
      ctx.font = 'italic 600 ' + round(25 * fontScale) + 'px Georgia,serif'
      const width = ctx.measureText(q.name).width
      if (
        crowded(x, y, width, 32 * v) ||
        x < width * 0.5 + 10 ||
        x > w - width * 0.5 - 10 ||
        width > s * 126
      )
        continue
      ctx.strokeStyle = '#f4f0d4'
      ctx.lineWidth = 6
      ctx.strokeText(q.name, x, y)
      ctx.fillStyle = '#274331'
      ctx.fillText(q.name, x, y)
      labels.push({ x, y, w: width, h: 32 * v })
    }
  }
  ctx.restore()
}
