// A scaled development drawing. The shapes come from play data.
import { writeFileSync, readFileSync } from 'node:fs'
import { circuit, atRail, platforms } from '../src/borough/line.js'
import { bell } from '../src/bell/survey.js'
import { titles } from '../src/borough/titles.js'
import { cityNetwork } from '../src/borough/network.js'
import { setHeightMap, ground } from '../src/land.js'
import { count, contains, dist } from '../src/borough/axis.js'
const [survey, path, width = '1592'] = process.argv.slice(2)
setHeightMap(readFileSync(survey))
const local = ([u, v]) => ground(u + bell.x, v + bell.z)
const city = cityNetwork()
const height = Math.round((+width * 1702) / 2310)
const out = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="-1390 -851 2310 1702" font-family="DejaVu Sans" text-anchor="middle" font-size="15" stroke-linejoin="round">`,
]
const polygon = (p, c, w = 0.0, t = '#343937') =>
  out.push(
    `<polygon points="${p.map((v) => v.map((x) => x.toFixed(2)).join(',')).join(' ')}" fill="${c}" stroke-width="${w}" stroke="${t}"/>`,
  )
const label = (p, c, ink = '#102623', fs = 15) =>
  out.push(`<text x="${p[0]}" y="${p[1] + fs * 0.32}" font-size="${fs}" fill="${ink}">${c}</text>`)
const rect = (x, z, w, h, c) => out.push(`<rect x="${x}" y="${z}" width="${w}" height="${h}" fill="${c}"/>`)
const circle = (x, z, r, c) => out.push(`<circle cx="${x}" cy="${z}" r="${r}" fill="${c}"/>`)
const road = '#484e52',
  concrete = '#faf6e3'
for (let x = -1400; x < 921; x += 20)
  for (let z = -860; z < 860; z += 20) {
    let y = local([x + 10, z + 10])
    let c =
      y < 0
        ? '#70a4bd'
        : y < 6
          ? '#a0ba90'
          : y < 20
            ? '#9fb88a'
            : y < 33
              ? '#a9b887'
              : y < 45
                ? '#bcca9b'
                : y < 54
                  ? '#c0bb8c'
                  : '#b7b881'
    rect(x, z, 20.8, 20.8, c)
  }
for (let e of city.edges) {
  const samples = count(Math.ceil(e.span / 5), (t) => e.begin + t * e.span)
  for (let [w, c] of [[e.w + e.walk, concrete], [e.w, road], ...(e.belt ? [[e.belt, '#849775']] : [])]) {
    polygon([...samples.map((s) => e.line.at(s, w)), ...samples.map((s) => e.line.at(s, -w)).reverse()], c)
  }
}
for (let n of city.nodes) {
  for (let j of n.corners)
    polygon([...j.path.map((t) => t.q), ...j.path.map((t) => t.bank).reverse()], concrete)
  polygon(n.polygon, road)
  if (n.signal) circle(...n.p, 2.6, '#ffba44')
}
for (let f of city.faces) {
  if (f.outer) continue
  let core = f.outline
  let col = f.rotary
    ? '#80a16e'
    : f.cx < -700
      ? '#ccb693'
      : f.cx < 380 && Math.abs(f.cz) < 310
        ? '#e6c796'
        : '#d4ccad'
  polygon(core, col, 0.56, '#988465')
}
rect(-27, -48, 54, 96, '#367169')
rect(-15, -48, 30, 96, '#234844')
rect(-1, -48, 2, 96, '#efe7b8')
if (process.argv.includes('--built')) {
  const { stock } = titles(city)
  for (let b of stock) {
    const k =
      b.type === 'tower'
        ? '#3c5858'
        : b.levels >= 9
          ? '#475852'
          : b.levels >= 6
            ? '#83593c'
            : b.levels >= 4
              ? '#a77350'
              : b.levels >= 3
                ? '#c68455'
                : '#cba370'
    polygon(b.ring, k, 0.473, '#412f29')
    const { a, b: v } = b.facade
    out.push(
      `<line x1="${a[0]}" y1="${a[1]}" x2="${v[0]}" y2="${v[1]}" stroke="#f6e0a8" stroke-width="1.42"/>`,
    )
  }
  for (let b of stock) if (b.type === 'tower') label(b.c, b.levels, '#ffdeb4', 9)
} else
  for (let f of city.lots) {
    const x = f.cx,
      z = f.cz
    let best = 0,
      p
    for (let u = x - 92; u < x + 94; u += 6)
      for (let v = z - 90; v < z + 93; v += 6) {
        let q = [u, v]
        if (!contains(f.outline, q) || (Math.abs(u) < 35 && Math.abs(v) < 60)) continue
        const r = Math.min(32, ...f.outline.map((y) => dist(y, q))) - 0.1 * dist(q, [x, z])
        if (r > best) {
          best = r
          p = q
        }
      }
    if (p) label(p, f.index)
  }
for (let x = -1200; x < 900; x += 200) label([x, 831], x)
for (let z = -800; z < 801; z += 200) label([862, z], z)
const trace = count(Math.ceil(circuit / 3), (t) => atRail(t * circuit).p)
for (let [w, c] of [
  [5.831, '#fff2be'],
  [3.2, '#bd411c'],
])
  out.push(
    `<polyline points="${trace.map((p) => p.map((k) => k.toFixed(1)).join(',')).join(' ')}" stroke="${c}" stroke-width="${w}" fill="none"/>`,
  )
for (let { p, index } of platforms) {
  circle(...p, 12, '#fffbd7')
  circle(...p, 9.202, '#992e12')
  label(p, index + 1, '#fffbd7', 13)
}
out.push('</svg>')
writeFileSync(path, out.join('\n'))
