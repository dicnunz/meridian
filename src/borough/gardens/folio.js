import { entries, dimensions, standing } from './plateSurvey.js'
import { planetDay, planetYear } from './ephemeris.js'
const { PI, sin, cos, round } = Math
const ink = '#192833',
  mute = '#625f51',
  copper = '#946034',
  paper = '#f7efda'
const atlasData =
  'Maps adapted from Solar System Scope   ·   solarsystemscope.com/textures   ·   CC BY 4.0   ·   creativecommons.org/licenses/by/4.0'
function stationery(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d', { alpha: false })
  g.fillStyle = paper
  g.fillRect(0, 0, w, h)
  let seed = 31277
  const rng = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  for (let i = 0; i < 51000; i++) {
    g.fillStyle = i % 2 ? '#ffffff4d' : '#794e1f0a'
    g.fillRect(rng() * w, rng() * h, rng() * 5 + 1, rng() * 2 + 1)
  }
  function rule(x, y, x1, y1, width = 2, color = copper) {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x1, y1)
    g.stroke()
  }
  function label(s, x, y, size, font = '', color = ink, align = 'left', space = 0, max = w - 112) {
    g.fillStyle = color
    g.textAlign = align
    g.font = font ? size + 'px Georgia,serif' : '500 ' + size + 'px Arial,sans-serif'
    g.letterSpacing = space + 'px'
    g.fillText(s, x, y, max)
  }
  function star(x, y, r) {
    for (let i = 0; i < 32; i++) {
      const a = (PI * i) / 16,
        b = r * (i % 8 === 0 ? 1 : i % 4 === 0 ? 0.796 : 0.59)
      rule(
        x + 0.487 * r * cos(a),
        y + 0.487 * r * sin(a),
        x + b * cos(a),
        y + b * sin(a),
        i % 4 === 0 ? 4 : 2,
      )
    }
    g.strokeStyle = copper
    g.lineWidth = 3
    g.beginPath()
    g.arc(x, y, 0.356 * r, 0, PI * 2)
    g.stroke()
  }
  for (let t of [29, 38]) {
    g.strokeStyle = copper
    g.lineWidth = t === 29 ? 3 : 1
    g.strokeRect(t, t, w - 2 * t, h - 2 * t)
  }
  star(124, 118, 56)
  label('MERIDIAN   /   OBSERVATORY PARK', 212, 131, 34, '', ink, 'left', 7)
  rule(76, 194, w - 76, 194, 3)
  rule(76, h - 129, w - 76, h - 129, 2)
  label(atlasData, w / 2, h - 75, 24, '', mute, 'center', 1)
  return { canvas, g, label, star, rule, w, h }
}
export function mountedLens(frame, lens) {
  const { canvas, g, label, rule, w, h } = stationery(2496, 2248)
  const body = entries[frame.id]
  const sun = frame.id === 8
  const print = lens.print(frame)
  if (!print) return null
  label('PLATE   ' + body.code, w - 97, 132, 37, '', copper, 'right', 7)
  g.fillStyle = ink
  g.fillRect(91, 237, 2314, 1546)
  g.drawImage(print, 96, 242)
  const d = dimensions(frame.id, frame.angle) * frame.zoom * 1536
  // A scale bar at the equator in the physical projected plane.
  const units = (body.radius / d) * 363
  const n = Math.pow(10, Math.floor(Math.log10(units)))
  const measure = (units / n < 2 ? 1 : units / n < 5 ? 2 : 5) * n
  const span = (measure * d) / body.radius
  const extra = frame.special
    ? frame.id === 1
      ? '   ·   Radar'
      : frame.id === 2
        ? '   ·   With the Moon'
        : '   ·   Galilean moons'
    : ''
  label(body.name, 88, 1964, 144, 'serif')
  label('MEAN DIAMETER', 842, 1882, 26, '', copper, 'left', 4)
  label(body.diameter, 840, 1955, 47, 'serif')
  label(sun ? 'ROTATION' : 'SIDEREAL YEAR', 1367, 1882, 26, '', copper, 'left', 4)
  label(sun ? planetDay(body) : planetYear(body), 1367, 1955, 47, 'serif')
  const x = w - 112 - span,
    y = 1902
  for (let i = 0; i <= 4; i++)
    rule(x + i * span * 0.25, y - (i % 4 === 0 ? 28 : 12), x + i * span * 0.25, y + 4, 3, ink)
  rule(x, y, x + span, y, 4, ink)
  label(measure.toLocaleString('en-US') + ' km', w - 112, 1955, 31, '', ink, 'right')
  const bottom = 2062
  label('SIMULATED VIEW' + extra.toUpperCase(), 96, bottom, 24, '', copper, 'left', 4)
  label(
    'Light  ' +
      round(frame.phase) +
      '°      /      Tilt  ' +
      round(frame.angle) +
      '°      /      ' +
      frame.zoom.toFixed(2) +
      '×',
    w - 98,
    bottom,
    27,
    '',
    mute,
    'right',
    2,
  )
  if (frame.special && (frame.id === 2 || frame.id === 4))
    label(
      'Lunar map from NASA’s Scientific Visualization Studio, LROC / LOLA',
      w * 0.479,
      bottom,
      21,
      '',
      mute,
      'center',
    )

  return canvas
}
export function allPlates(book, lens) {
  const { canvas, g, label, rule, w, h } = stationery(2450, 3016)
  const { complete, master } = standing(book)
  label('OPTICAL RELAY', w - 86, 128, 33, '', copper, 'right', 7)
  label('The Solar Walk', 87, 361, 142, 'serif')
  label(complete + ' / 8     ·     ' + master + ' SPECIAL', w - 88, 343, 34, '', copper, 'right', 6)
  const saved = book.slice(0, 8)
  const width = 738,
    height = 492
  for (let i = 0; i < 9; i++) {
    const j = i === 4 ? 8 : i > 4 ? i - 1 : i,
      s = book[j],
      d = entries[j]
    const x = 82 + (i % 3) * 774,
      y = 462 + 756 * Math.floor(i / 3)
    if (s) {
      const picture = lens.print(s, width, height)
      g.drawImage(picture, x, y)
    } else {
      g.fillStyle = '#e8dcc3'
      g.fillRect(x, y, width, height)
      label(j === 8 ? 'Solar filter' : 'Unexposed', x + 369, y + 258, 41, 'serif', mute, 'center', 2)
    }
    label(d.code + '   ' + d.name, x, y + 579, 56, 'serif')
    if (s?.master && j !== 8) label('✧', x + 726, y + 581, 57, 'serif', copper, 'right')
    if (s?.pass) label(s.score + ' / 100', x + 664, y + 575, 30, '', copper, 'right', 2)
    label(d.diameter, x, y + 639, 29, '', mute, 'left', 3)
    label(
      (s?.special ? (j === 1 ? 'Radar' : j === 2 ? 'Moon' : 'Moons') : planetDay(d)).toUpperCase(),
      x + 735,
      y + 639,
      27,
      '',
      mute,
      'right',
      3,
    )
    rule(x, y + 689, x + width, y + 689, 1)
  }
  label('SIMULATED VIEWS', 85, h - 254, 25, '', copper, 'left', 5)
  label(
    'Observatory study     /     Illustrated sizes, motion and satellite colours',
    w - 84,
    h - 254,
    29,
    '',
    mute,
    'right',
    1,
  )
  if (saved.some((p) => p?.special && (p.id === 2 || p.id === 4)))
    label(
      'Lunar relief from NASA’s Scientific Visualization Studio, LROC / LOLA',
      w - 84,
      h - 191,
      23,
      '',
      mute,
      'right',
      1,
    )
  return canvas
}
// Credit travels with the clean image as a JPEG comment. On mounted
// prints attribution is also typeset in the lower margin.
export function downloadExposure(canvas, title, done) {
  if (!canvas) return done(false)
  canvas.toBlob(
    async (jpg) => {
      if (!jpg) return done(false)
      try {
        const info = new TextEncoder().encode(
          'MERIDIAN  /  Optical Relay. Simulated observation. ' +
            atlasData +
            '. Lunar map relief adapted from NASA SVS, Ernie Wright, LROC and LOLA — https://svs.gsfc.nasa.gov/4720/',
        )
        const length = info.length + 2
        const block = new Uint8Array([255, 254, (length >> 8) & 255, length & 255])
        const blob = new Blob([jpg.slice(0, 2), block, info, jpg.slice(2)], { type: 'image/jpeg' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'Meridian - ' + title + '.jpg'
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(a.href), 60000)
        done(true)
      } catch {
        done(false)
      }
    },
    'image/jpeg',
    0.972,
  )
}
