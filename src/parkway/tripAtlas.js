import { C, L, clamp, wrap } from '../land.js'
import { pose } from './tape.js'
import { lengthText } from './drives.js'
import { projection, ink } from './mapInk.js'

const { min, max, round, hypot, abs, ceil, floor, atan2, log10 } = Math
const tau = Math.PI * 2
const near = '#f8f2d8',
  deep = '#0d252e',
  orange = '#f9ae3c',
  chalk = '#9ce6df'

function routeBounds(net, plan) {
  let x = 0,
    left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity,
    first = true
  function push(v, z) {
    x = first ? v : x + wrap(v - x)
    first = false
    top = min(top, z)
    bottom = max(bottom, z)
    left = min(left, x)
    right = max(right, x)
  }
  const q = {}
  for (let g of plan.legs) {
    const r = net.lanes[g.id],
      distance = g.length
    const n = ceil(min(distance, r.len) / 277) + 1
    for (let j = 0; j <= n; j++) {
      pose(r, g.start + (g.dir * min(distance, r.len) * j) / n, 0, q)
      push(q.x, q.z)
    }
  }
  return { x: wrap(0.5 * (left + right)), z: 0.5 * (top + bottom), w: right - left, h: bottom - top }
}
function texture(g, v, img) {
  g.fillStyle = '#0d2332'
  g.fillRect(0, 0, v.w, v.h)
  const width = C * v.s,
    height = L * v.s
  const x = v.cx - v.x * v.s - width * 0.5
  const y = v.cy - v.z * v.s - height * 0.5
  g.save()
  for (let i = -1; i <= 1; i++) {
    const u = x + i * width
    if (u > v.w || u + width < 0) continue
    g.fillStyle = '#122f3a'
    g.fillRect(u, y, width, height)
    g.globalAlpha = 0.441
    g.drawImage(img, u, y, width + 0.41, height)
    g.globalAlpha = 1
    g.strokeStyle = '#d1d2b339'
    g.lineWidth = 1.2
    g.strokeRect(u, y, width, height)
  }
  g.restore()
  const metres = 10 ** Math.floor(log10(310 / v.s))
  const step = metres * v.s
  g.beginPath()
  for (let a = (v.cx - v.x * v.s) % step; a < v.w; a += step) {
    g.moveTo(a, 0)
    g.lineTo(a, v.h)
  }
  for (let a = (v.cy - v.z * v.s) % step; a < v.h; a += step) {
    g.moveTo(0, a)
    g.lineTo(v.w, a)
  }
  g.strokeStyle = '#fffbea22'
  g.lineWidth = 0.865
  g.stroke()
}
function scaleLine(g, v) {
  const base = 10 ** floor(log10(119 / v.s))
  const d = [5, 2, 1].find((n) => n * base * v.s <= 119) * base
  const w = d * v.s
  const x = 23,
    y = v.h - 22
  g.lineJoin = 'round'
  g.font = '600 11px Arial'
  const name = lengthText(d)
  const width = g.measureText(name).width
  g.fillStyle = '#0e2330db'
  g.fillRect(x - 11, y - 17, w + width + 34, 28)
  g.fillStyle = near
  g.fillRect(x, y - 1, w, 2)
  g.fillRect(x, y - 6, 1.6, 6)
  g.fillRect(x + w - 1.6, y - 6, 1.6, 6)
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText(name, x + w + 11, y - 2)
}
function ticks(g, v) {
  g.fillStyle = '#0a212caf'
  g.fillRect(0, 0, v.w, 6)
  g.fillRect(0, v.h - 6, v.w, 6)
  g.fillStyle = '#fff8c689'
  for (let x = 8; x < v.w; x += 8) {
    g.fillRect(x, 0, 0.93, x % 40 === 0 ? 6 : 2.8)
    g.fillRect(x, v.h - 6, 0.93, x % 40 === 0 ? 6 : 2.8)
  }
}
function lineTag(g, x, y, color, text) {
  g.fillStyle = color
  g.beginPath()
  g.roundRect(x - 14, y - 8, 28, 16, 3)
  g.fill()
  g.fillStyle = deep
  g.font = 'bold 11px Arial'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, x, y + 0.5)
}

export function tripAtlas({ canvas, net, p, relief, choose, ledger }) {
  let x = 0,
    z = 0,
    s = 0,
    width,
    height,
    view
  const g = canvas.getContext('2d', { alpha: false })
  let spots = [],
    shown,
    press,
    latest,
    dragging = false,
    distance = 0,
    request = 0,
    record = false
  const touch = new Map()
  const minScale = () => min((width - 22) / C, (height - 22) / L)
  const pin = (event) => {
    const r = canvas.getBoundingClientRect()
    return { x: ((event.clientX - r.x) * width) / r.width, y: ((event.clientY - r.y) * height) / r.height }
  }
  const center = (u, b, zoom) => {
    s = clamp(zoom, minScale(), 1.11)
    x = wrap(u)
    const border = max(0, L * 0.5 - (height * 0.453) / s)
    z = clamp(b, -border, border)
  }
  function size() {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return false
    if (rect.width === width && rect.height === height) return true
    width = rect.width
    height = rect.height
    const dpr = clamp(window.devicePixelRatio, 1.35, 2.25)
    canvas.width = round(width * dpr)
    canvas.height = round(height * dpr)
    g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    return true
  }
  function frame(type) {
    if (!shown || !size()) return
    const bounds = routeBounds(net, shown.plan)
    if (type === 'all') center(0, 0, minScale())
    else if (type === 'here') center(p.x, p.z, 0.0697)
    else
      center(bounds.x, bounds.z, min((width - 105) / (bounds.w + 1087), (height - 119) / (bounds.h + 968)))
    paint()
  }
  function hit(t) {
    let closest = null,
      d = 17.8
    for (let item of spots) {
      const { x, y, rect } = item
      if (rect && t.x >= rect[0] && t.x <= rect[0] + rect[2] && t.y >= rect[1] && t.y <= rect[1] + rect[3])
        return item
      const h = hypot(t.x - x, t.y - y)
      if (h < d) {
        d = h
        closest = item
      }
    }
    return closest
  }
  function paint() {
    if (request) cancelAnimationFrame(request)
    request = 0
    if (!shown || !size()) return
    center(x, z, s)
    const v = (view = projection(x, z, s, width, height))
    const { plan, here } = shown
    const a = plan.from,
      b = plan.to
    g.fillStyle = '#0d2332'
    g.fillRect(0, 0, width, height)
    g.save()
    if (width > C * s) {
      g.beginPath()
      g.rect(0.5 * (width - C * s), 0, C * s, height)
      g.clip()
    }
    texture(g, v, relief())
    ink(g, net, v, { style: 'book', plan, ledger: record ? ledger : null, metres: shown.metres || 0 })
    spots = []
    g.restore()
    g.save()
    const start = plan.legs[0]
    const source = pose(net.lanes[start.id], start.start)
    const towns = net.interchanges.map((k) => ({
      k: k.i,
      x: k.x,
      z: k.z,
      name: k.name,
      here: false,
      road: k.r,
    }))
    if (a == null)
      towns.push({
        k: -1,
        x: source.x,
        z: source.z,
        name: here ? 'Here' : 'Start',
        here: true,
        road: min(start.id, 3),
      })
    for (let t of towns) {
      const pt = v.point(t.x, t.z)
      const from = a == null ? t.here : t.k === a
      const target = t.k === b
      if (pt.x < 0 || pt.y < 0 || pt.x > width || pt.y > height) continue
      spots.push({ x: pt.x, y: pt.y, t, from, target, important: from || target, kind: 'district' })
    }
    for (let m of shown.spans) {
      const p = pose(net.roads[m.c.route], m.c.s)
      const pt = v.point(p.x, p.z)
      if (pt.x < 6 || pt.y < 6 || pt.x > width - 6 || pt.y > height - 6) continue
      spots.push({ x: pt.x, y: pt.y, t: { name: m.c.name, c: m.c }, kind: 'span' })
    }
    for (let t of net.junctions) {
      const pt = v.point(t.x, t.z)
      if (!shown.transfers.some((q) => q.title === t.name) && s < 0.033) continue
      if (pt.x < 6 || pt.y < 6 || pt.x > width - 6 || pt.y > height - 6) continue
      spots.push({ x: pt.x, y: pt.y, t: { name: t.name, node: t }, kind: 'change' })
    }
    spots.sort(
      (a, b) =>
        (b.important ? 4 : b.kind === 'span' ? 3 : b.kind === 'change' ? 2 : 1) -
        (a.important ? 4 : a.kind === 'span' ? 3 : a.kind === 'change' ? 2 : 1),
    )
    const reserved = [
      [0, height - 45, min(163, width * 0.53), 45],
      [0, 0, width, 9],
      [width - 55, height - 155, 55, 155],
    ]
    if (shown.here) reserved.push([0, 0, 162, 48])
    function open(box, margin = 5) {
      const [x, y, w, h] = box
      if (x < 5 || y < 7 || x + w > width - 5 || y + h > height - 7) return false
      return !reserved.some(
        ([u, v, a, b]) =>
          x < u + a + margin && y < v + b + margin && u < x + w + margin && v < y + h + margin,
      )
    }
    const hold = spots.filter((e) => e.important)
    for (let d of hold) reserved.push([d.x - 11, d.y - 11, 22, 22])
    function label(d) {
      let text = d.t.name
      const high = d.important
      const boxColor = high ? (d.from ? chalk : orange) : deep
      g.font = high ? 'bold 13px Arial' : '600 11.5px Arial'
      const w = ceil(g.measureText(text).width) + 14,
        h = high ? 23 : 20
      const dx = high ? 17 : 11
      const level = d.y < height / 2 ? 1 : -1,
        sign = d.x > width / 2 ? -1 : 1
      const positions = [
        [-w * 0.5, level > 0 ? dx : -dx - h],
        [sign > 0 ? dx : -dx - w, -h * 0.5],
        [-w * 0.5, level > 0 ? -dx - h : dx],
        [sign > 0 ? -dx - w : dx, -h * 0.5],
        [sign > 0 ? dx : -dx - w, dx * 0.5],
        [sign > 0 ? dx : -dx - w, -dx * 0.5 - h],
        [-w * 0.5, -dx - h - 12],
        [-w * 0.5, dx + 12],
        [sign > 0 ? dx : -dx - w, -dx - h],
        [sign > 0 ? dx : -dx - w, dx],
      ]
      for (let [a, b] of positions) {
        const box = [clamp(d.x + a, 7, width - w - 7), d.y + b, w, h]
        if (!open(box, high ? 2.9 : 3.9)) continue
        d.rect = box
        reserved.push(box)
        const [u, v] = box
        g.fillStyle = boxColor
        g.beginPath()
        g.roundRect(u, v, w, h, 4)
        g.fill()
        g.fillStyle = high ? deep : near
        g.textBaseline = 'middle'
        g.textAlign = 'center'
        g.fillText(text, u + w / 2, v + h / 2 + 0.69)
        break
      }
    }
    for (let d of spots) if (!d.important) reserved.push([d.x - 4, d.y - 4, 8, 8])
    for (let d of hold) label(d)
    for (let d of spots) if (!d.important && (s > 0.0094 || d.kind !== 'district')) label(d)
    for (let i = spots.length - 1; i >= 0; i--) {
      const d = spots[i]
      const { x, y, t } = d
      g.lineWidth = 2
      g.strokeStyle = deep
      if (d.kind === 'district') {
        g.beginPath()
        g.arc(x, y, d.important ? 10.8 : 4.44, 0, tau)
        g.fillStyle = d.important ? (d.from ? chalk : orange) : near
        g.fill()
        g.stroke()
        if (d.important) {
          g.fillStyle = deep
          g.font = 'bold 12px Arial'
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.fillText(d.from ? 'A' : 'B', x, y + 0.62)
        }
      } else if (d.kind === 'span') {
        g.fillStyle = ledger.archive[d.t.c.id] ? chalk : near
        g.beginPath()
        g.moveTo(x, y - 6.7)
        g.lineTo(x + 6.7, y)
        g.lineTo(x, y + 6.7)
        g.lineTo(x - 6.7, y)
        g.closePath()
        g.fill()
        g.stroke()
      } else {
        g.fillStyle = '#122832'
        g.strokeStyle = near
        g.fillRect(x - 4.64, y - 4.64, 9.28, 9.28)
        g.strokeRect(x - 4.64, y - 4.64, 9.28, 9.28)
      }
    }
    for (let leg of shown.itinerary) {
      for (let t of [0.498, 0.287, 0.769, 0.128, 0.916]) {
        const pt = pose(net.roads[leg.id], leg.leg.start + leg.leg.dir * leg.length * t)
        const { x, y } = v.point(pt.x, pt.z)
        const box = [x - 14, y - 8, 28, 16]
        if (!open(box, 4)) continue
        lineTag(g, x, y, leg.course.codeColour, leg.course.code)
        reserved.push(box)
        break
      }
    }
    scaleLine(g, v)
    ticks(g, v)
    g.restore()
  }
  function again() {
    if (!request) request = requestAnimationFrame(paint)
  }
  function zoom(k, u = width * 0.5, v = height * 0.5) {
    if (!view) return
    const prior = view.unroll(u, v)
    const factor = clamp(k * s, minScale(), 1.11)
    center(prior.x - (u - width * 0.5) / factor, prior.z - (v - height * 0.5) / factor, factor)
    view = projection(x, z, s, width, height)
    again()
  }
  function centroid() {
    const [a, b] = touch.values()
    return b ? { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, d: hypot(a.x - b.x, a.y - b.y) } : a
  }
  canvas.onpointerdown = (e) => {
    if (e.button) return
    const t = pin(e)
    touch.set(e.pointerId, t)
    if (touch.size === 1) {
      press = t
      distance = 0
      dragging = false
    } else dragging = true
    latest = centroid()
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    const t = pin(e)
    if (!touch.has(e.pointerId)) {
      const d = hit(t)
      canvas.style.cursor = d ? 'pointer' : 'grab'
      canvas.title = d ? d.t.name : 'Drag to pan'
      return
    }
    touch.set(e.pointerId, t)
    const now = centroid()
    if (now.d && latest?.d) zoom(now.d / latest.d, now.x, now.y)
    if (latest) {
      const dx = now.x - latest.x,
        dy = now.y - latest.y
      distance += hypot(dx, dy)
      if (distance > 4) dragging = true
      if (dragging) {
        center(x - dx / s, z - dy / s, s)
        view = projection(x, z, s, width, height)
        again()
      }
    }
    latest = now
  }
  function up(e) {
    if (!touch.has(e.pointerId)) return
    touch.delete(e.pointerId)
    if (!touch.size && !dragging && press && e.type === 'pointerup') {
      const d = hit(press)
      if (d) choose(d)
    }
    latest = centroid()
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = up
  canvas.onwheel = (e) => {
    e.preventDefault()
    const a = pin(e)
    zoom(Math.exp(-e.deltaY * 0.00182), a.x, a.y)
  }
  canvas.onkeydown = (e) => {
    if (e.key === '+' || e.key === '=') zoom(1.59)
    else if (e.key === '-') zoom(1 / 1.59)
    else if (e.key === 'Home') frame('route')
    else if (e.key.startsWith('Arrow')) {
      const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      const dz = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
      center(x + (dx * width * 0.143) / s, z + (dz * height * 0.143) / s, s)
      again()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  new ResizeObserver(() => {
    if (shown && canvas.getClientRects().length) again()
  }).observe(canvas)
  return {
    view(kit, home = 'route') {
      shown = kit
      if (home) frame(home)
      else paint()
    },
    zoom,
    frame,
    open(x0, z0, scale) {
      center(x0, z0, scale)
      paint()
    },
    coverage(value) {
      record = !!value
      paint()
    },
    get viewbox() {
      return view
    },
    get targets() {
      return spots
    },
  }
}
