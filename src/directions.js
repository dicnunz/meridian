import { cityInk } from './borough/guides/itinerary.js'
import { X, Z, C, wrap, shift, clamp, mod } from './land.js'

// Draw one contiguous road even when the camera or road crosses the
// unwrapped edge of the habitat map. Coordinates are relative to the viewer.
export function trace(ctx, plan, x, z, sx, sy, halfW, halfH, weight, first = 0) {
  if (plan.civic) return cityInk(ctx, plan, x, z, sx, sy, weight, first)
  ctx.save()
  ctx.beginPath()
  const bottom = z + halfH / sy + 5,
    top = z - halfH / sy - 5
  const step = clamp(8 / sy, 5, 57)
  for (let k = first; k < plan.legs.length; k++) {
    const leg = plan.legs[k]
    const begin = Math.min(leg.from, leg.to),
      end = Math.max(leg.from, leg.to)
    if (leg.along) {
      if (end < top || begin > bottom) continue
      const at = wrap(leg.index * X - x)
      const low = Math.max(top, begin),
        high = Math.min(end, bottom)
      for (let offset = -1; offset <= 1; offset++) {
        const a = at + offset * C
        if (Math.abs(a) > halfW / sx + 90) continue
        ctx.moveTo((a + shift(low)) * sx, (low - z) * sy)
        for (let u = low + step; u < high; u += step) ctx.lineTo((a + shift(u)) * sx, (u - z) * sy)
        ctx.lineTo((a + shift(high)) * sx, (high - z) * sy)
      }
    } else {
      const v = (leg.index * Z - z) * sy
      if (Math.abs(v) > halfH + 5) continue
      const center = (begin + end) * 0.5
      const position = wrap(center - x)
      for (let offset = -1; offset <= 1; offset++) {
        const a = position + offset * C
        if ((Math.abs(a) - (end - begin) * 0.5) * sx > halfW + 5) continue
        const x0 = Math.max(-halfW - 5, (a + begin - center) * sx)
        const x1 = Math.min(halfW + 5, (a + end - center) * sx)
        ctx.moveTo(x0, v)
        ctx.lineTo(x1, v)
      }
    }
  }
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.setLineDash([])
  ctx.lineWidth = weight + 3
  ctx.strokeStyle = '#11272aee'
  ctx.stroke()
  ctx.lineWidth = weight
  ctx.strokeStyle = '#ffcd73'
  ctx.stroke()
  ctx.restore()
}
export const distanceTo = (d) =>
  d >= 999.5 ? (d / 1000).toFixed(1) + ' km' : Math.max(0, Math.round(d)) + ' m'
export const codeFor = (leg) =>
  leg.street || (leg.along ? 'N' : 'E') + ' ' + String(mod(leg.index + 32, 64) + 1).padStart(2, '0')
export const blink = (g, t) =>
  g && g.leg.turn && g.gap < (g.schedule?.civic ? 31 : 117)
    ? Math.floor(t * 2.72) % 2
      ? g.leg.turn
      : 0
    : 0

let last = ''
export function indicate(node, g, name) {
  const turn = g.leg.turn
  const next = g.schedule.legs[g.index + 1]
  const toward = next ? ' · ' + codeFor(next) : ''
  const dir = turn > 0 ? 'right' : 'left'
  const gap = distanceTo(g.gap)
  const top = g.turning ? 'Turning ' + dir : turn ? 'Turn ' + dir + ' in ' + gap : 'Stop in ' + gap
  const sub = distanceTo(g.remaining) + '  ·  ' + (name || 'Waypoint')
  const id = top + toward + sub
  if (node.dataset.route === id && last === id) return
  last = node.dataset.route = id
  node.setAttribute('aria-label', top + toward + '. ' + sub + '. Cancel route.')
  node.classList.toggle('streetRoute', !!g.schedule.civic)
  node.replaceChildren()
  const glyph = document.createElement('div')
  const path = turn
    ? '<path d="M5 21v-9a5 5 0 015-5h10m-5-5 5 5-5 5"/>'
    : '<path d="M6 22V3m0 1c4-4 8 3 14-1v11c-6 4-10-3-14 1"/>'
  glyph.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>'
  if (turn < 0) glyph.style.transform = 'scaleX(-1)'
  const text = document.createElement('div')
  text.textContent = top
  if (toward) {
    const code = document.createElement('b')
    code.textContent = g.schedule.civic ? codeFor(next) : toward
    text.append(code)
  }
  const subline = document.createElement('small')
  subline.textContent = sub
  text.append(subline)
  const close = document.createElement('span')
  close.textContent = '×'
  node.append(glyph, text, close)
}
