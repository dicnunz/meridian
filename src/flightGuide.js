import { floor, clamp, mod } from './land.js'

const toDegrees = 180 / Math.PI
const metres = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const pad = (d) => String(d).padStart(3, '0')
const choices = ['auto', 'on', 'off']
export function airReading(p, options) {
  if (p.mode !== 'fly' || p.pod || p.plane || p.deck) return null
  const style = options.instruments
  if (style === 'off') return null
  const dark = options.hour < 6.68 || options.hour > 18.43
  const cloud = options.weather !== 1 && p.y > 931 && p.y < 2895
  if (style !== 'on' && !(options.weather >= 3 || dark || (cloud && options.weather === 2))) return null
  const terrain = floor(p.x, p.z)
  const clearance = Math.max(0, p.y - Math.max(0, terrain))
  const rate = Math.abs(p.vy) < 0.48 ? 0 : Math.round(p.vy)
  const hdg = pad(mod(Math.round(toDegrees * p.yaw), 360)) + '°'
  const inclination = clamp(p.pitch * toDegrees, -90, 90)
  const ground = metres.format(clearance) + ' m'
  const height = ground + (terrain > 0 ? ' above ground' : ' above water')
  const sink = rate < 0 ? clearance / -rate : Infinity
  return {
    height,
    ground,
    terrain,
    rate,
    hdg,
    inclination,
    caution: sink < 2.3 || clearance < 17,
    clearance,
  }
}
export function guideOptions(node, settings) {
  const apply = (value) => {
    if (!choices.includes(value)) return
    settings.instruments = node.value = value
  }
  node.onchange = () => apply(node.value)
  apply('auto')
}
export function headingStrip(ctx, guide) {
  if (!guide) return
  const tint = '#ffda91'
  ctx.save()
  ctx.fillStyle = '#0a1920df'
  ctx.beginPath()
  ctx.roundRect(306, 7, 108, 59, 12)
  ctx.fill()
  ctx.strokeStyle = '#ecd8b177'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.font = 'bold 31px monospace'
  ctx.fillStyle = tint
  ctx.fillText(guide.hdg, 360, 48)
  ctx.restore()
}
// The centre symbol is fixed to the eye. Angles on the pitch ladder
// move behind it. A short rule is broken below the local horizon.
export function horizon(view, reading) {
  view.hidden = !reading
  if (!reading) return
  const { inclination, rate, ground, caution } = reading
  const c = view.getContext('2d')
  const text = (str, x, y, tint, side = 'center') => {
    c.fillStyle = tint
    c.textAlign = side
    c.fillText(str, x, y)
  }
  const line = (points, tint, width, dash = []) => {
    c.strokeStyle = tint
    c.lineWidth = width
    c.beginPath()
    c.setLineDash(dash)
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.stroke()
    c.setLineDash([])
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, view.width, view.height)
  c.setTransform(2, 0, 0, 2, view.width * 0.5, view.height * 0.5 - 10)
  const ice = '#dcefe9',
    amber = '#ffda92'
  c.lineJoin = 'round'
  c.font = 'bold 11px monospace'
  c.shadowBlur = 3.25
  c.shadowColor = '#031418f2'
  c.shadowOffsetY = 1.5
  for (let a = -90; a <= 90; a += 5) {
    const y = (inclination - a) * 4.273
    if (Math.abs(y) > 57) continue
    const wide = a % 10 === 0
    c.globalAlpha = 0.842 * (1 - clamp((Math.abs(y) - 35) / 24))
    for (const s of [-1, 1]) {
      const x = (a === 0 ? 95 : wide ? 83 : 66) * s
      const left = 47 * s
      line([left, y, x, y], ice, wide ? 1.395 : 1.042, a < 0 ? [6, 3] : [])
      if (wide) {
        line([x, y, x, y + Math.sign(a) * 5], ice, 1.323)
        if (a !== 0) text(String(Math.abs(a)), x + s * 15, y + 3.756, ice)
      }
    }
  }
  c.globalAlpha = 0.941
  line([-32, 0, -15, 0, -9, 5, 0, -4, 9, 5, 15, 0, 32, 0], amber, 2.257)
  c.fillStyle = amber
  c.beginPath()
  c.arc(0, 5, 1.5, 0, Math.PI * 2)
  c.fill()
  c.font = 'bold 12px monospace'
  text(ground, -12, 68, caution ? amber : ice, 'right')
  text('│', 0, 68, '#d3e6d895')
  const motion = rate > 0 ? '↑ ' : rate < 0 ? '↓ ' : '→ '
  text(motion + Math.abs(rate) + ' m/s', 12, 68, ice, 'left')
}
