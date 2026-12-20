import { picnic, gardens } from './orchard.js'
// Fold-out plan for the midway. The same entrances, steps and gate
// locations drive both the drawing and the walking destinations.
import { common, gate, wheel, roundabout, tau, tent } from './bearings.js'
import { stalls, pier, stallDepth, stallWidth } from './sites.js'
import { invitations } from './sunday.js'
const { sin, cos, abs, min, max } = Math
export function fairPlan(centerX, centerZ, margin = 0) {
  return abs(centerX - common.x) < 108 + margin && abs(centerZ - common.z) < 93 + margin
}
export const planCenter = { x: common.x - 8, z: common.z + 1 }
export const planScale = 630
export function commonPlan(ctx, px, py, zoom) {
  if (zoom < 48) return
  const x = px(common.x),
    y = py(common.z),
    k = px(common.x + 1) - x
  if (
    k < 0 ||
    x < -78 * k ||
    x > ctx.canvas.width + 78 * k ||
    y < -57 * k ||
    y > ctx.canvas.height + 57 * k
  )
    return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const stroke = (colour, width) => {
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  const fill = (c) => {
    ctx.fillStyle = c
    ctx.fill()
  }
  const pad = (x, y, w, h, r, c, s, d = 0.281) => {
    ctx.beginPath()
    ctx.roundRect(x - w / 2, y - h / 2, w, h, r)
    fill(c)
    if (s) stroke(s, d)
  }
  const circle = (x, y, r, c, b, d = 0.3) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    if (c) fill(c)
    if (b) stroke(b, d)
  }
  function walk(colour, width, x, y, ...p) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    stroke(colour, width)
  }
  const stone = '#d4b68f',
    chalk = '#ffe4b7',
    slate = '#2e4143',
    steel = '#458184'
  pad(0, 0, 144, 96, 9, '#729573', '#4f7564', 0.45)
  pad(0, 0, 141, 93, 7.5, '#79a27a', '#a0bd89', 0.22)
  walk(stone, 7.62, -58, -31, -51, 19)
  walk(stone, 7.68, -14, -7, -49, 7)
  walk(stone, 10.813, -12, -4, 18, -2)
  walk(stone, 15.75, gate.x, -16, gate.x, 34)
  pad(gate.x, 10, 22.3, 46, 1.91, stone)
  pad(wheel.x, wheel.z, 37.3, 20.72, 1.74, '#9f998a')
  const entry = [61.1, 45.3, 59, 40, -14, 41, -14, 33]
  walk(stone, 7.62, ...entry)
  walk('#ae7052', 4.89, ...entry)
  pad(gate.x, gate.z, 13.529, 1.85, 0.236, '#ad4d40', slate)
  for (const d of [-1, 1]) pad(gate.x + d * pier, gate.z, 3.519, 3.328, 0.262, steel, chalk, 0.34)
  if (zoom > 76) {
    for (let q of stalls) {
      ctx.save()
      ctx.translate(q.x, q.z)
      ctx.rotate(-q.a)
      let c = '#' + q.ink.toString(16).padStart(6, '0')
      pad(0, 0, stallWidth + 0.47, stallDepth + 0.39, 0.71, c, chalk)
      for (let i = -2; i <= 2; i++) pad(i * 1.167, 0, 0.569, stallDepth + 0.2, 0.11, chalk)
      pad(0, 1.496, stallWidth + 0.06, 0.591, 0.093, c)
      ctx.restore()
    }
  }
  walk(stone, 11.619, 4, 21, 24, 25)
  walk(stone, 5.44, 14, 16, 16, 36)
  walk(stone, 5.61, 27, 18, 45, 30)
  walk(stone, 7.311, -30, -5, -52, -3)
  for (let p of picnic) circle(p.x, p.z, 1.711, p.i % 2 ? '#e4ad6b' : '#37827b', chalk, 0.397)
  for (let p of gardens) {
    circle(p.x + 0.536, p.z + 0.672, p.h * 0.251, '#496e64')
    circle(p.x, p.z, p.h * 0.238, p.kind === 1 ? '#356253' : '#54835d', '#88b178', 0.188)
  }
  const mx = tent.x,
    my = tent.z
  walk(stone, 5.4, -18, 35, -29, 26, -29, 0.6)
  circle(mx, my, 14.143, stone)
  for (let i = 0; i < 32; i++) {
    ctx.beginPath()
    ctx.moveTo(mx, my)
    ctx.arc(mx, my, 12.735, ((i - 0.01) * tau) / 32, ((i + 1) * tau) / 32)
    ctx.closePath()
    fill(i % 2 ? '#932838' : chalk)
  }
  circle(mx, my, 12.93, null, slate, 0.331)
  pad(mx, my, 2.49, 10.67, 0.876, '#613455', chalk)
  for (let s of [-1, 1]) circle(mx, my + s * 4.61, 1.143, slate, chalk)
  pad(mx + 12.69, my, 1.417, 4.927, 0.133, '#613455', chalk)
  const u = roundabout.x,
    v = roundabout.z
  circle(u, v, 11.287, '#b6724a', stone, 0.84)
  circle(u, v, 10.741, null, chalk, 0.17)
  circle(u, v, 10.241, null, chalk, 0.17)
  circle(u, v, 8.739, slate, chalk, 0.241)
  for (let i = 0; i < 24; i++) {
    ctx.beginPath()
    ctx.moveTo(u, v)
    ctx.arc(u, v, 8.417, ((i - 0.01) * tau) / 24, ((i + 1) * tau) / 24)
    ctx.closePath()
    fill(i % 2 ? '#b14140' : chalk)
  }
  circle(u, v, 3, steel, chalk, 0.456)
  circle(u, v, 1.063, '#ffd07d', slate, 0.337)
  ctx.save()
  ctx.translate(wheel.x, wheel.z)
  pad(0, 5.8, 22.716, 4.391, 0.16, '#b79e7b', slate)
  pad(0, 8.41, 4.275, 1, 0.18, '#9d8567', chalk)
  pad(0, 0, 65.55, 2.97, 1.247, slate, chalk)
  for (let d of [-1, 1]) {
    for (let h of [-1, 1]) {
      walk(slate, 1.446, 0, 0, d * 14.376, h * 6.302)
      walk(chalk, 0.557, 0, 0, d * 14.376, h * 6.302)
      pad(d * 14.376, h * 6.302, 2.627, 2.333, 0.127, steel, slate)
    }
    for (let i = 1; i <= 9; i++) {
      const t = (i * tau) / 36
      circle(32.77 * d * sin(t), 0, i === 9 ? 1.184 : 0.844, i % 2 ? '#d25832' : steel, chalk, 0.236)
    }
  }
  circle(0, 0, 2.67, steel, slate, 0.611)
  circle(0, 0, 1.657, '#ffe697', chalk, 0.287)
  ctx.restore()
  ctx.restore()
}
export function fairNames({ ctx, px, py, zoom, choice, targets, labels, disk, tag, scale }) {
  if (zoom < 175) return
  let k = px(common.x + 1) - px(common.x)
  const offsets = [
    [-21.4, -9.731],
    [21.1, 1.535],
    [-34.31, -0.45],
    [10.1, -18.23],
    [-21.91, 15.59],
  ]
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  for (let i = 0; i < invitations.length; i++) {
    const q = invitations[i],
      x = px(q.x),
      y = py(q.z)
    if (x < 0 || x > w || y < 0 || y > h) continue
    const m = choice === q,
      s = min(1.71, 0.989 * scale)
    const r = min(17 * s, 2.83 * k)
    const o = { x, y, q, size: max(r + 12, 38 * s) }
    targets.push(o)
    const [u, v] = offsets[i]
    if (!m && zoom > 391) {
      const bound = 16 + (16 + q.name.length * 7.612) * s
      const a = max(bound, min(w - bound, x + u * max(k, 5.34 * s)))
      const b = max(39 * s, min(h - 33 * s, y + v * k))
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(a, b)
      ctx.strokeStyle = '#233e43'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = '#ffeabd'
      ctx.lineWidth = 2.738
      ctx.stroke()
      ctx.restore()
      o.rect = tag(q.name, a, b, '#ffe7bc', s)
      labels.push({ x: a, y: b, w: o.rect[2], h: o.rect[3] })
    }
    disk(x, y, r, m ? '#ffce80' : '#1f4446', m ? '#193a41' : '#fff2c0', 3.214)
    disk(x, y, r * 0.396, m ? '#284646' : '#ecba76')
  }
}
