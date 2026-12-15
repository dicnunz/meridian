// The ward map uses ground coordinates. A skywalk pin also carries a
// garden ID, so opening an entry sets a traveller on the paving above.
import { premise, concourses, nextGarden } from '../cityPlans.js'
import { X, Z, shift, wrap } from '../land.js'
import { offsetX, levelAt } from './link.js'
const featured = [
  [14, 17, 1, 4],
  [-17, 15, 1, 3],
  [9, -2, -1, -3],
  [-5, -10, -3, 2],
]
export function spanPin(d, u) {
  const q = d.link
  const height = q.from + levelAt(q, u)
  const x = wrap(q.x0 + u)
  const heading = q.span * 0.5 >= u ? 1 : -1
  const look = Math.atan2(heading * q.rise, q.span)
  return {
    name: q.name,
    kind: 'Garden bridge',
    deck: nextGarden(d, x).id,
    skywalk: q.id,
    spanLength: q.span,
    level: height,
    x,
    z: q.z,
    yaw: heading * Math.PI * 0.5,
    pitch: look - 0.062,
  }
}
export function highWalks() {
  return featured.map((fields, k) => {
    const d = premise(...fields)
    return spanPin(d, k === 2 ? 14.7 : -4.872)
  })
}
export function pickSpan(x, z, pad) {
  const j = Math.round(z / Z)
  const v = Math.round((z - j * Z) / 56)
  if (!v || Math.abs(v) > 6 || Math.abs(j) > 31) return null
  const b = j * Z + 56 * v
  if (Math.abs(z - b) > 2.156 + pad) return null
  const i = Math.round((x - shift(b)) / X)
  for (let d of concourses(i, j).values()) {
    if (!d.link || d.side !== -1 || v !== d.v) continue
    const u = offsetX(d.link, x)
    if (u >= 0 && u <= d.link.span) return spanPin(d, u)
  }
  return null
}
export function drawSkywalks(g, a, b, c, d, sx, py, k, choice) {
  g.save()
  for (let j = Math.max(-31, c); j <= Math.min(31, d); j++)
    for (let i = a; i <= b; i++) {
      for (let p of concourses(i, j).values()) {
        if (!p.link || p.side !== -1) continue
        const q = p.link
        const x = sx(q.x0),
          b = sx(q.x1),
          y = py(q.z)
        const w = Math.max(5.86 * k, 4.644),
          selected = choice.skywalk === q.id
        const r = Math.max(k * 2, 1.1)
        g.fillStyle = '#152f32'
        g.fillRect(x, y - w * 0.5, b - x, w)
        g.fillStyle = selected ? '#ffce82' : '#9deddf'
        g.fillRect(x, y - w * 0.5 + r * 0.55, b - x, w - r * 1.1)
        g.fillStyle = '#214441'
        for (let a = x + r * 1.36; a < b - 2 * r; a += 4.179 * k)
          g.fillRect(a, y - w * 0.5 + r * 0.97, Math.max(0.56, k * 0.584), w - r * 1.94)
      }
    }
  g.restore()
}
