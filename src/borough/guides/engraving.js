// Vector drawing at the original metre scale. Cache the vector paths,
// never the labels, road conditions, selected store or tram clocks.
import { bell } from '../../bell/survey.js'
import { boroughSheet, houses, livery } from './paper.js'

const { abs, max, min, PI } = Math
const dark = '#0a423d',
  cream = '#fff5dc'
const grove = ['#5c885f', '#547754', '#6d945f', '#628251']
const black = '#343d38',
  amber = '#be6c35'
const shapes = new WeakMap()
function path(points, loop = true) {
  let p = shapes.get(points)
  if (p) return p
  p = new Path2D()
  p.moveTo(...points[0])
  for (let j = 1; j < points.length; j++) p.lineTo(...points[j])
  if (loop) p.closePath()
  shapes.set(points, p)
  return p
}
function stroke(c, p, w, col) {
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke(p)
}
function rect(c, x, z, w, h, r, fill, out, weight = 0.77) {
  c.beginPath()
  if (r) c.roundRect(x - w * 0.5, z - h * 0.5, w, h, r)
  else c.rect(x - w * 0.5, z - h * 0.5, w, h)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (out) {
    c.lineWidth = weight
    c.strokeStyle = out
    c.stroke()
  }
}
function pool(c, x, z, r, color) {
  c.beginPath()
  c.arc(x, z, r, 0, PI * 2)
  c.fillStyle = color
  c.fill()
}
function station(c, s) {
  rect(c, 0, 0, 56, 99, 2.8, '#5a675975')
  rect(c, 0, 0, 54, 96, 1.6, '#dcc28e', '#815832', max(1.28 / s, 0.53))
  if (s < 0.61) return
  for (let i = -3; i <= 3; i++) rect(c, 0, 15 * i, 49, 13, 0.61, '#88a6a1', '#fff5d5', 0.55)
  for (let x of [-13, -9, 8, 13, 16]) rect(c, x, 0, x === 8 ? 1.1 : 0.5, 92, 0, '#fff5d5')
  rect(c, 0, 0, 16.36, 94, 0, '#ebe1c7')
  rect(c, 0, 0, 11.72, 94, 0, '#d6c7b3')
  pool(c, 0, 0, 5.163, cream)
  pool(c, 0, 0, 4.671, '#528b96')
  if (s < 3.4) return
  for (let x of [-11.263, 11.263]) for (let z of [-40, -29, -16, 16, 29, 40]) pool(c, x, z, 2.67, '#487452')
  pool(c, 0, 0, 1.73, '#a4663b')
  for (let x of [-22.61, 21.51]) {
    for (let z of [-26, 26]) rect(c, x, z, 8.56, 34, 1, '#c19c72', '#674532', 0.204)
  }
}
function grovePlan(c, lot, s, view) {
  const q = lot.plot
  c.save()
  c.translate(q.x, q.z)
  const bank = path(q.ring)
  c.fillStyle = '#9cae79'
  c.fill(bank)
  stroke(c, bank, max(0.7 / s, 0.38), '#7e9564')
  if (s > 0.29) {
    c.save()
    c.clip(bank)
    for (let m of q.marks) {
      const ink = m.k < 0 ? '#90a569' : m.k === 0 ? '#ddd3b8' : '#c5ae8f'
      if (m.points) {
        if (!m.points.length) continue
        stroke(c, path(m.points, false), m.r * 2, ink)
      } else if (m.angle) {
        c.save()
        c.translate(m.x, m.z)
        c.rotate(-m.angle)
        rect(c, 0, 0, m.w * 2, m.h * 2, m.r, ink)
        c.restore()
      } else rect(c, m.x, m.z, m.w * 2, m.h * 2, m.r, ink)
    }
    c.restore()
  }
  for (let a of q.land) {
    c.save()
    c.translate(a.x, a.z)
    c.rotate(-a.a)
    switch (a.type) {
      case 'sailing':
        rect(c, 0, 0, a.w, a.h, 12.4, '#6fabaf', '#e9e3c7', 1.45)
        if (s > 1.66) rect(c, 0, 0, a.w - 1, a.h - 1, 12.1, null, '#286d78', 0.41)
        break
      case 'athletics':
        rect(c, 0, 0, 106, 57.34, 1, '#78a465', '#f8efdf')
        rect(c, 0, 0, 94.2, 50.1, 0, null, '#f8efdf', 0.32)
        rect(c, 0, 0, 0.28, 50.1, 0, '#f8efdf')
        rect(c, 0, 0, 17, 17, 8.5, null, '#f8efdf', 0.32)
        for (let e of [-1, 1]) rect(c, 39.6 * e, 0, 14.83, 36.6, 0, null, '#f8efdf', 0.32)
        break
      case 'fountain':
      case 'basin':
        pool(c, 0, 0, a.w * 0.5, '#438895')
        pool(c, 0, 0, a.w * 0.254, cream)
        break
      case 'game':
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            c.fillStyle = (i + j) % 2 ? '#77593d' : cream
            c.fillRect((i - 4) * 1.35, (j - 4) * 1.35, 1.451, 1.451)
          }
        break
      case 'observatory':
      case 'music':
      case 'windmill':
      case 'column':
      case 'statue':
      case 'planet':
      case 'turbine':
        pool(c, 0, 0, a.w * 0.5, '#99613f')
        pool(c, 0, 0, a.w * 0.354, a.type === 'observatory' ? dark : '#ead2a5')
        break
      case 'glasshouse':
      case 'market':
        rect(c, 0, 0, a.w, a.h, 0, '#7eaaaa', '#285c57', 0.592)
        for (let z = -a.h / 2 + 1.15; z < a.h / 2; z += 2.52) rect(c, 0, z, a.w, 0.328, 0, cream)
        for (let x = -a.w / 2 + 4.04; x < a.w / 2; x += 7.966) rect(c, x, 0, 0.69, a.h, 0, cream)
        break
      default:
        rect(c, 0, 0, a.w, a.h, 0.56, a.type === 'depot' ? '#8d8980' : '#b67b57', '#f3ddaa', 0.447)
        if (s > 1.24) rect(c, 0, 0, a.w - 1, a.h * 0.26, 0, '#fff5dc6a')
    }
    c.restore()
  }
  c.restore()
  if (s > 0.32) {
    c.fillStyle = '#25453465'
    for (let [x, z, r] of lot.forest) {
      if (abs(x - view.u) > view.hw + 8 || abs(z - view.v) > view.hh + 8) continue
      c.beginPath()
      c.arc(x - r * 0.243, z + r * 0.354, r, 0, PI * 2)
      c.fill()
    }
    for (let [x, z, r, n] of lot.forest) {
      if (abs(x - view.u) > view.hw + 8 || abs(z - view.v) > view.hh + 8) continue
      pool(c, x, z, r, grove[n])
      if (s > 1.4) pool(c, x + r * 0.16, z - r * 0.21, r * 0.683, '#c2d47633')
    }
  }
}
function court(c, x, z, clay) {
  rect(c, x, z, 16.47, 33.07, 0, clay ? '#be643f' : '#367350', '#e3e2b9')
  rect(c, x, z, 10.97, 23.77, 0, null, cream, 0.21)
  rect(c, x, z, 8.23, 23.77, 0, null, cream, 0.21)
  rect(c, x, z, 8.23, 12.8, 0, null, cream, 0.21)
  rect(c, x, z, 0.21, 12.8, 0, cream)
  rect(c, x, z, 11.84, 0.582, 0, '#3e4329')
}
export function projected(px, py, zoom, w, h, sheet) {
  const s = (px(bell.x + 2) - px(bell.x)) * 0.5
  const x = px(bell.x),
    y = py(bell.z)
  if (zoom < 6.21 || s <= 0 || x < -875 * s || y < -860 * s || x > w + 1406 * s || y > h + 846 * s) return
  sheet ??= boroughSheet()
  if (!sheet) return
  const u = (w * 0.5 - x) / s,
    v = (h * 0.5 - y) / s,
    hw = (w * 0.5) / s,
    hh = (h * 0.5) / s
  const active = zoom >= 20 && abs(u + 234) < 1220 + hw * 0.59 && abs(v) < 859 + hh * 0.59
  return { u, v, s, x, y, hw, hh, zoom, sheet, active }
}
export function engraving(ctx, view, layer, selection) {
  if (!view) return
  const { u, v, s, x, y, hw, hh, sheet } = view
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const visible = sheet.lots.filter(
    ({ box: [a, b, c, d] }) => c > u - hw - 10 && a < u + hw + 10 && d > v - hh - 10 && b < v + hh + 10,
  )
  const roads = sheet.roads.filter(
    (b) => abs(u - b.c[0]) < hw + b.span * 0.6 + 65 && abs(v - b.c[1]) < hh + b.span * 0.6 + 65,
  )
  // Lay in the blocks and the three cuts of street.
  for (let lot of visible) {
    const q = path(lot.paved)
    ctx.fillStyle = lot.plot ? '#9ba674' : '#b1b0a2'
    ctx.fill(q)
    stroke(ctx, q, 1.3, '#b1b0a2')
  }
  for (let r of roads) stroke(ctx, path(r.points, false), r.breadth * 2 + 1.58, '#8e886e')
  for (let r of roads)
    stroke(ctx, path(r.points, false), r.breadth * 2 + 0.61, r.arterial ? '#f9e4b5' : '#efe9d5')
  for (let node of sheet.graph.nodes) {
    if (abs(node.p[0] - u) > hw + 28 || abs(node.p[1] - v) > hh + 28 || !node.polygon.length) continue
    ctx.fillStyle = node.major ? '#f8e4bd' : '#f0ead7'
    ctx.fill(path(node.polygon))
  }
  const shadows = [],
    art = layer === 'shops'
  for (let lot of visible) {
    ctx.fillStyle = lot.plot ? '#dad2b5' : '#cdc6af'
    ctx.fill(path(lot.curb))
    if (lot.plot) grovePlan(ctx, lot, s, view)
    for (let b of lot.blocks) {
      if (abs(b.b[0] - u) > hw + 38 || abs(b.b[1] - v) > hh + 38) continue
      if (s > 0.28) {
        const shade = b.shade
        ctx.save()
        ctx.translate(-shade * 0.72, shade)
        ctx.fillStyle = '#463d2f47'
        ctx.fill(path(b.roof))
        ctx.restore()
      }
      shadows.push(b)
    }
  }
  for (let b of shadows) {
    const q = path(b.roof),
      chosen = b.entry && selection.shopId === b.id
    ctx.fillStyle = chosen
      ? '#ffbb5c'
      : b.entry && art
        ? livery[b.entry.trade]
        : b.entry && s > 0.54
          ? '#ab876a'
          : houses[b.id % houses.length]
    ctx.fill(q)
    if (s > 0.883 || chosen) stroke(ctx, q, chosen ? 4.75 / s : 0.51, chosen ? '#fff5dd' : '#d9ceb478')
    if (s > 2.2) {
      const [a, j] = b.roof
      ctx.beginPath()
      ctx.moveTo(...a)
      ctx.lineTo(...j)
      ctx.lineWidth = 0.23
      ctx.strokeStyle = '#fee8c88c'
      ctx.stroke()
    }
  }
  if (abs(u) < hw + 33 && abs(v) < hh + 52) station(ctx, s)
  for (let [i, [a, b]] of sheet.courts.entries())
    if (abs(u - a) < hw + 11 && abs(v - b) < hh + 18) court(ctx, a, b, i === 1)
  if (s > 2.1)
    for (let r of roads) {
      if (r.rotary) continue
      for (let { p, theta } of r.bridges) {
        ctx.save()
        ctx.translate(...p)
        ctx.rotate(theta)
        const range = min(r.breadth, r.road.lanes.at(-1) + 1.412)
        ctx.fillStyle = '#ad987580'
        for (let j = -range + 0.546; j < range - 0.13; j += 1.002) ctx.fillRect(-1.449, j, 2.892, 0.461)
        ctx.restore()
      }
      if (r.arterial) {
        ctx.setLineDash([5.2, 4.11])
        stroke(ctx, path(r.points, false), 0.261, '#92784890')
        ctx.setLineDash([])
      }
    }
  // The streetcar line is drawn on the actual curves through the
  // shed. Sleeper spacing is exaggerated at the two wider scales.
  const transit = layer === 'transit'
  const ring = path(sheet.rails)
  stroke(ctx, ring, max(transit ? 11 : 5.1, s * 3.68) / s, transit ? '#ffe5a8' : '#306462b8')
  stroke(ctx, ring, max(transit ? 6.2 : 1.63, s * 1.43) / s, transit ? '#1a544a' : '#eee5c7')
  if (s > 0.7) {
    ctx.setLineDash([0.496, 3.24])
    stroke(ctx, ring, min(5.52, 3.73 + 1.4 / s), transit ? '#144435' : '#34584f')
    ctx.setLineDash([])
  }
  ctx.restore()
}
