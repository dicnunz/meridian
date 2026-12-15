import { cityNetwork } from '../../src/borough/network.js'
import { plotRing } from '../../src/borough/courts.js'
import { publicSpace, squareName, floorType } from '../../src/borough/quarters.js'
import { bounds } from '../../src/borough/axis.js'
import { bell } from '../../src/bell/survey.js'
import fs from 'node:fs'
const city = cityNetwork()
const data = city.faces.filter(publicSpace)
const { min, max, round, floor, ceil } = Math
const names = process.argv[3]?.split(',').map(Number) || data.map((f) => f.index)
const scale = +(process.argv[4] || 1)
const w = 360,
  h = 314
const n = min(names.length, 4)
const out = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="${n * w * scale}" height="${ceil(names.length / n) * h * scale}" viewBox="0 0 ${n * w} ${ceil(names.length / n) * h}" style="background:white" font-family="DejaVu Sans" font-size="10" text-anchor="middle">`,
  `<rect width="100%" height="100%" fill="#fffdf6"/>`,
]
const line = (a, b, c, d, color, width = 1) =>
  out.push(`<path d="M${a} ${b}L${c} ${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`)
const label = (x, y, c, t, r = 10) =>
  out.push(`<text x="${x}" y="${y}" font-size="${r}" fill="${c}">${t}</text>`)
const loop = (ring, color, edge, width) =>
  out.push(
    `<polygon fill="${color}" stroke="${edge}" stroke-width="${width}" points="${ring.map((p) => p.map((v) => v.toFixed(3)).join(',')).join(' ')}"/>`,
  )
for (let [row, id] of names.entries()) {
  const f = data.find((s) => s.index === id),
    ring = plotRing(f)
  const [a, b, c, d] = bounds(ring)
  const x = round((a + c) / 2),
    z = round((b + d) / 2)
  const factor = min(302 / (c - a), 241 / (d - b))
  out.push(`<g transform="translate(${((row % n) + 0.5) * w},${(floor(row / n) + 0.5) * h})">`)
  label(0, -137, '#102234', id + ' · ' + squareName(f) + '  (' + x + ', ' + z + ')', 12)
  out.push(`<g transform="scale(${factor}) translate(${-x},${-z})">`)
  loop(ring, floorType(f) === 19 ? '#ccd8b7' : '#f2dfbf', '#153127', 0.86 / factor)
  if (id >= 86 && id <= 90) line(bell.rail, b, bell.rail, d, '#cfaf99', 12.21)
  const period = factor < 1.21 ? 20 : factor > 3 ? 5 : 10
  for (let u = x; u <= c + period; u += period) {
    for (let m of u === x ? [0] : [u - x, x - u]) {
      line(x + m, b, x + m, d, !m ? '#ae4d27' : '#a0a38f', (!m ? 0.8 : 0.511) / factor)
      label(x + m, d + 13 / factor, '#45482f', m, 9 / factor)
    }
  }
  for (let u = z; u <= d + period; u += period) {
    for (let m of u === z ? [0] : [u - z, z - u]) {
      line(a, z + m, c, z + m, !m ? '#ae4d27' : '#a0a38f', (!m ? 0.8 : 0.511) / factor)
      label(c + 13 / factor, z + m + 3 / factor, '#45482f', m, 9 / factor)
    }
  }
  out.push('</g></g>')
}
fs.writeFileSync(process.argv[2] || 'qa/plots.svg', out.join('\n') + '</svg>')
