// Sixteen-metre piers, buildings, public gardens, moorings and roads
// are traced from the same footprints as the 3D district. Pack paths
// by ink while building the chart, so dragging doesn't draw the 1,127
// roofs or all the window boxes individually on every pointer event.
import { harbour, islands, links, outlines, lane, beacon, tau } from './book.js'
import { stops, lines, across, pierWidth, pierEnd, foot } from './piers.js'
import { streets } from './lots.js'
import { marina } from './moorings.js'
import { sailing } from './crossing.js'
import { passageTime } from './passage.js'
import { citrine, roof } from './crosshall.js'
const { abs, max, min, sin, cos } = Math
const ink = '#314a4c',
  teal = '#0b777c',
  gold = '#e6a13d',
  ivory = '#ffebbf',
  dark = '#163e48'
const red = '#be3627',
  blue = '#1454a4'
const seaInk = [red, blue]
const charts = []
function cut(detail) {
  const sheets = []
  let pens = new Map()
  function path(color, w = 0, layer = '') {
    const key = color + '-' + w + '-' + layer
    if (pens.has(key)) return pens.get(key)
    const p = new Path2D()
    pens.set(key, p)
    sheets.push({ p, color, w })
    return p
  }
  const next = () => {
    pens.clear()
  }
  function poly(dots, color, w = 0, fill = true) {
    const p = path(color, w)
    const a = dots[0]
    p.moveTo(a[0], a[1])
    for (let i = 1; i < dots.length; i++) p.lineTo(...dots[i])
    if (fill) p.closePath()
  }
  function dot(x, y, r, col, w = 0) {
    const p = path(col, w)
    p.moveTo(x + r, y)
    p.arc(x, y, r, 0, tau)
  }
  function rect(x, z, w, d, col, a = 0, r = 0) {
    if (a) {
      const c = cos(a),
        s = sin(a)
      const m = w * 0.5,
        n = d * 0.5
      poly(
        [
          [-m, -n],
          [m, -n],
          [m, n],
          [-m, n],
        ].map(([u, v]) => [x + c * u + s * v, z + c * v - s * u]),
        col,
      )
    } else {
      const p = path(col)
      if (r) p.roundRect(x - w / 2, z - d / 2, w, d, r)
      else p.rect(x - w / 2, z - d / 2, w, d)
    }
  }
  const base = '#dfc99e'
  const street = '#a77859'
  const pale = '#fee2b0'
  for (const o of islands) {
    const boundary = outlines(o).map(([x, z]) => [x + o.x, z + o.z])
    poly(boundary, '#193d53a8', 6)
    poly(boundary, base)
    poly(boundary, ivory, 1.4)
    for (const q of o.areas) {
      if (q.usage === 'park') rect(q.x, q.z, q.w, q.d, '#7a9d72', 0, 4.6)
      if (q.usage === 'quarry') rect(q.x, q.z, q.w, q.d, '#bca281')
    }
  }
  if (detail > 0) {
    for (const q of marina().boats) {
      const a = q.m.l * q.sz,
        b = q.m.b * q.sx
      const sides = [
        [0, a],
        [-b, 0.517 * a],
        [-b, -0.701 * a],
        [-0.71 * b, -a],
        [0.71 * b, -a],
        [b, -0.7 * a],
        [b, 0.517 * a],
      ]
      const hull = sides.map(([u, v]) => [q.x + q.c * u + q.s * v, q.z + q.c * v - q.s * u])
      poly(hull, '#183d4b90', detail > 1 ? 0.386 : 0.631)
      poly(hull, q.m.l > 14 ? '#a55539' : '#ecd9af')
      if (a > 6) rect(q.x, q.z, 1.31 * b, 1.14 * a, '#689287', q.a)
      if (a > 18) rect(q.x - q.s * a * 0.721, q.z - q.c * a * 0.721, 1.69 * b, 0.196 * a, ivory, q.a)
    }
  }
  rect(beacon.x, -96, 5.31, 23.32, pale)
  dot(beacon.x, beacon.z, beacon.r, '#fbe4bb')
  dot(beacon.x, beacon.z, 8, red)
  dot(beacon.x, beacon.z, 4.003, dark)
  for (let q of stops) {
    let mark = across(q, -(pierEnd + foot) * 0.5)
    const ramp = across(q, -foot * 0.5)
    rect(ramp.x, ramp.z, foot, 3.1, pale, q.a)
    rect(mark.x, mark.z, pierEnd - foot, pierWidth * 2, pale, q.a)
    rect(mark.x, mark.z, pierEnd - foot - 1, pierWidth * 2 - 1, seaInk[q.id], q.a)
  }
  next()
  for (const b of links) {
    const add = (d, col) => rect(b.x, b.z, b.along ? b.size : d, b.along ? d : b.size, col)
    add(b.width * 2 + 1.21, ink)
    add(b.width * 2, pale)
    add(lane * 2, street)
  }
  next()
  for (const o of islands) {
    rect(o.x, o.z, 2 * o.w, 2 * lane, street)
    rect(o.x, o.z, 2 * lane, 2 * o.d, street)
  }
  if (detail > 0) {
    for (const b of links) {
      const low = b.outer === -1 ? b.a : b.a - (b.along ? b.from.w : b.from.d)
      const high = b.outer === 1 ? b.b : b.b + (b.along ? b.to.w : b.to.d)
      poly(
        b.along
          ? [
              [low, b.z],
              [high, b.z],
            ]
          : [
              [b.x, low],
              [b.x, high],
            ],
        pale,
        1.141,
        false,
      )
    }
  }
  next()
  const H = streets()
  if (detail > 0) {
    const clays = ['#b85e40', '#bb774e', '#965045', '#cb8154', '#bc6d43', '#a65735', '#83584a', '#ca894c']
    for (const s of H.lots) {
      const wide = abs(s.c) > 0.4
      const w = wide ? s.w : s.d,
        d = wide ? s.d : s.w
      const tile = s.h > 32 ? '#458085' : clays[s.type % clays.length]
      const side = s.h > 32 ? 2.44 : 0.973
      rect(s.x + side, s.z + side, w, d, '#2a4444aa')
      rect(s.x, s.z, w - 0.25, d - 0.25, tile)
      if (detail > 1) {
        rect(s.x, s.z, s.w - 1.443, 0.617, ivory, s.a)
        rect(s.x - s.s * (s.d * 0.443), s.z - s.c * (s.d * 0.443), s.w - 0.82, 0.68, ink, s.a)
        if (s.h > 32) dot(s.x, s.z, s.d * 0.221, '#9bb6a4')
      }
    }
    for (const o of H.freight.stacks)
      if (!o.top) rect(o.x, o.z, o.half * 2, 2.426, [teal, '#96352b', gold, ivory][o.logo % 4], o.a)
    for (const o of H.freight.cranes) {
      rect(o.x, o.z, 3.2, 31.371, ink, o.a)
      rect(o.x, o.z, 3.9, 30.611, gold, o.a)
    }
    for (const q of H.crown) {
      const cathedral = q.usage === 'cupola'
      rect(q.x, q.z, q.w * 0.769, q.d * (cathedral ? 0.681 : 0.619), '#ae5642', 0, 2)
      dot(q.x, q.z, cathedral ? 12.71 : 9.71, '#175b5f')
      dot(q.x, q.z, cathedral ? 10.38 : 6.977, cathedral ? '#42988d' : '#e4923d')
      dot(q.x, q.z, 2.74, ivory)
    }
    for (const q of H.trees) {
      dot(q.x + 1.14, q.z + 1.14, q.h * 0.266, '#193b3aaa')
      dot(q.x, q.z, q.h * 0.258, q.kind === 0 ? '#488366' : '#63774b')
    }
    for (const q of H.gardens.basins) {
      dot(q.x, q.z, 9.319, '#b3c888')
      dot(q.x, q.z, 6.151, '#2a797b')
      dot(q.x, q.z, 4.772, '#67bec0')
      dot(q.x, q.z, 1.946, ivory)
    }
  }
  next()
  rect(citrine.x, citrine.z, 2 * roof.outer, 2 * roof.outer + 9.71, '#bc5835', 0, 1.7)
  rect(citrine.x, citrine.z, 2 * roof.inner, 2 * roof.outer + 9.71, '#428688')
  if (detail > 0)
    for (let k = -2; k <= 2; k++)
      rect(citrine.x, citrine.z + k * roof.bay, roof.outer * 2 - 1, 0.761, ivory)
  if (detail > 1) {
    for (let j = -2; j <= 2; j++) rect(citrine.x + j * 4.57, citrine.z, 0.41, roof.outer * 2 + 9, ivory)
    for (const s of H.mercato.stands) rect(s.x, s.z, 4.36, 3.79, '#eec277', s.a)
  }
  return sheets
}
function flags(ctx, k, clock) {
  ctx.save()
  const d = min(1, max(0.19, 0.73 / k))
  for (const line of lines) {
    const { id, stops, axis } = line
    const along = (n) => (id ? [axis, n] : [n, axis])
    const ship = sailing(id, clock)
    const stroke = (col, w) => {
      ctx.strokeStyle = col
      ctx.lineWidth = w
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(...along(stops[0].k))
    ctx.lineTo(...along(stops.at(-1).k))
    for (const q of stops) {
      ctx.moveTo(...along(q.k))
      const mark = across(q, -foot)
      ctx.lineTo(mark.x, mark.z)
    }
    stroke(ivory, 12.7 * d)
    stroke(seaInk[id], 7.88 * d)
    ctx.save()
    ctx.translate(ship.x, ship.z)
    ctx.rotate(-ship.a)
    ctx.scale(ship.heading, ship.heading)
    ctx.beginPath()
    ctx.moveTo(0, 10.67)
    ctx.lineTo(3.8, 5.64)
    ctx.lineTo(3.8, -9.39)
    ctx.lineTo(-3.8, -9.39)
    ctx.lineTo(-3.8, 5.64)
    ctx.closePath()
    ctx.fillStyle = ink
    ctx.fill()
    stroke(ivory, 1.43)
    ctx.fillStyle = ivory
    ctx.fillRect(-1.868, -6.22, 3.736, 10.614)
    ctx.restore()
  }
  ctx.restore()
}
export function printSea(ctx, px, py, zoom, sheet, p) {
  if (zoom < 8) return
  const x = px(harbour.x),
    z = py(harbour.z),
    k = px(harbour.x + 1) - x
  if (
    k <= 0 ||
    x < -486 * k ||
    x > ctx.canvas.width + 486 * k ||
    z < -775 * k ||
    z > ctx.canvas.height + 816 * k
  )
    return
  ctx.save()
  ctx.translate(x, z)
  ctx.scale(k, k)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const rank = zoom > 127 ? 2 : zoom > 25 ? 1 : 0
  for (const { p, color, w } of (charts[rank] ??= cut(rank))) {
    if (w) {
      ctx.strokeStyle = color
      ctx.lineWidth = w
      ctx.stroke(p)
    } else {
      ctx.fillStyle = color
      ctx.fill(p)
    }
  }
  if (sheet === 'ferries') flags(ctx, k, passageTime(p, p.now ?? 0))
  ctx.restore()
}

// North-up, 1.05 pixels per metre behind the skiff's physical glass.
// The shore comes from the plotter's own depth raster. Cache only
// the transparent vector overlay. Each vessel is drawn separately.
let overlay
export function waterPlot(ctx, p, px, py, k) {
  const side = 896
  if (!overlay) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    overlay = { canvas, x: Infinity, z: Infinity }
  }
  if (abs(overlay.x - p.x) > 149 || abs(overlay.z - p.z) > 149) {
    const g = overlay.canvas.getContext('2d')
    g.clearRect(0, 0, side, side)
    overlay.x = p.x
    overlay.z = p.z
    printSea(
      g,
      (x) => side / 2 + k * (x - p.x),
      (z) => side / 2 + k * (z - p.z),
      47,
      null,
      p,
    )
  }
  ctx.drawImage(overlay.canvas, px(overlay.x) - side / 2, py(overlay.z) - side / 2)
  const time = passageTime(p, p.now || 0)
  ctx.save()
  ctx.translate(px(harbour.x), py(harbour.z))
  ctx.scale(k, k)
  ctx.lineJoin = 'round'
  for (let i = 0; i < 2; i++) {
    const b = sailing(i, time)
    ctx.save()
    ctx.translate(b.x, b.z)
    ctx.rotate(-b.a)
    ctx.scale(b.heading, b.heading)
    ctx.strokeStyle = '#fff9da'
    ctx.lineWidth = 3.112
    ctx.fillStyle = seaInk[i]
    ctx.beginPath()
    ctx.moveTo(0, 12)
    ctx.lineTo(6, 5)
    ctx.lineTo(6, -11)
    ctx.lineTo(-6, -11)
    ctx.lineTo(-6, 5)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
