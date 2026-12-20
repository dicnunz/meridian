import { sampleArc, scaleTime, hoop, clamp } from './throw.js'
const { PI, min, hypot, cos, sin } = Math
const circle = 2 * PI
// Project the real ballistic sweep. Canvas is cheap and keeps the
// sight crisp when 3D resolution changes under motion. The number of
// dots is fixed, so they don't flicker with the length of the throw.
export function gunsight(el) {
  const g = el.getContext('2d')
  const edge = '#213030ca',
    cream = '#fff4d4',
    amber = '#ffbe44'
  let w,
    h,
    ratio,
    redraw = true,
    last = ''
  function size() {
    const scale = min(2, devicePixelRatio || 1)
    if (innerWidth === w && innerHeight === h && scale === ratio) return
    ratio = scale
    w = innerWidth
    h = innerHeight
    el.width = Math.round(w * scale)
    el.height = Math.round(h * scale)
    g.scale(scale, scale)
    redraw = true
  }
  function draw(state, cam) {
    size()
    const aim = state.target()
    const charging = state.holding != null
    const pressure = charging ? state.current : 0
    const signature = state.canThrow
      ? [aim.x, aim.y, aim.z, state.assist, pressure, charging].join('-')
      : 'still'
    if (last === signature && !redraw) return
    if (!redraw) g.clearRect(0, 0, w, h)
    redraw = false
    last = signature
    if (!state.canThrow) return
    const star = state.star
    const center = cam.screen(aim)
    const x = w * center.u,
      y = h * center.v
    const unit = clamp(min(w / 893, h / 671), 0.782, 1.4)
    const ready = star || state.assist || (pressure > 0.414 && pressure < 0.586)
    const colour = ready ? amber : cream
    g.lineCap = 'round'
    g.lineJoin = 'round'
    function dot(x, y, r, c) {
      g.beginPath()
      g.arc(x, y, r, 0, circle)
      g.fillStyle = c
      g.fill()
    }
    function stroke(path, c, line, under = 2.1) {
      g.beginPath()
      path()
      g.strokeStyle = edge
      g.lineWidth = (line + under) * unit
      g.stroke()
      g.strokeStyle = c
      g.lineWidth = line * unit
      g.stroke()
    }
    function round(x, y, r) {
      g.arc(x, y, r, 0, circle)
    }
    if (!star) {
      const shot = state.preview()
      const T = scaleTime(shot)
      const guide = sampleArc(shot, T)
      const to = cam.screen(guide)
      const dir = to.u * w,
        high = to.v * h
      if (charging && !state.assist && hypot(dir - x, high - y) > 11 * unit) {
        g.setLineDash([3 * unit, 6 * unit])
        stroke(
          () => {
            g.moveTo(x, y)
            g.lineTo(dir, high)
          },
          cream,
          1.21,
        )
        g.setLineDash([])
      }
      const arc = () => {
        for (let j = 0; j <= 48; j++) {
          const t = (j * circle) / 48
          const p = cam.screen({ x: guide.x + hoop * cos(t), y: guide.y, z: guide.z + hoop * sin(t) })
          g.lineTo(w * p.u, h * p.v)
        }
        g.closePath()
      }
      stroke(arc, colour, 2.634)
      if (charging || state.assist)
        for (let j = 0; j < 27; j++) {
          const p = cam.screen(sampleArc(shot, (0.113 + (0.851 * j) / 27) * T))
          const r = (1.817 + (0.737 * j) / 27) * unit
          dot(w * p.u, h * p.v, r + 1.025, edge)
          dot(w * p.u, h * p.v, r, colour)
        }
    }
    const r = unit * (star ? (charging ? 15 : 17) : 9)
    if (star || charging) {
      stroke(() => round(x, y, r), star ? cream : colour, 1.783)
      if (star)
        for (let j = 0; j < 4; j++) {
          const a = j * PI * 0.5
          stroke(
            () => {
              g.moveTo(x + cos(a) * r * 0.743, y + sin(a) * r * 0.743)
              g.lineTo(x + cos(a) * r * 1.291, y + sin(a) * r * 1.291)
            },
            colour,
            2.32,
          )
        }
    }
    dot(x, y, 3.672 * unit, edge)
    dot(x, y, 2.34 * unit, cream)
  }
  return draw
}
