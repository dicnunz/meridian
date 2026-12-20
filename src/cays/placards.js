import { waybills } from './diagram.js'
import { tickets } from './receipts.js'
import { CanvasTexture } from 'three'
import { islands, toss } from './book.js'
import { pose, streets } from './lots.js'
import { iron, slate, gilt } from './joiner.js'
// The block numbers are a public key shared by the walking map, the
// canal stops and the enamel blades on the corners.
export const postcodes = new Map(islands.map((o, i) => [o.id, i]))
const w = 512,
  h = 96,
  size = 2048,
  sheetHeight = 2560
export const portName = (i) => islands[i]?.name ?? ''
const freight = [
  ['LANTERN LINE', ''],
  ['TIDEWAY', 'PORT AURORA'],
  ['DUSK RUNNER', 'PORT AURORA'],
  ['NETLOFT', 'N° 03   /   DRY DOCK'],
  ['ARCHIPELAGO', 'PA  014580  7'],
  ['POLARIS', 'CLIMATE SHIPPING'],
  ['HOLBECK', 'STEEL • CARGO'],
  ['TIDE CO.', 'MARINE ENGINEERING'],
  ['KEEP CLEAR', 'LOADING BAY'],
  ['LIFT LIMIT', '35 T   /   18 M'],
  ['PLOVER', 'EST. 2083   •   PACIFIC DOCKS'],
  ['LONG WHARF', 'FREIGHT TERMINAL'],
  ['NO MOORING', 'ELECTRIC BERTH'],
  ['WATCH', 'RANGE LIGHT   /   WEST'],
  ['CITRINE', 'FRUIT & FLOWER MARKET'],
  ['SAINT ELMO', 'CLOCK HOUSE'],
]
export const stands = [
  ['CLOVER', 'NECTARINES  •  PLUMS'],
  ['GOLD & GREEN', 'CITRUS'],
  ['SWEET PEA', 'CUT FLOWERS'],
  ['BENNY', 'BREADS  &  PASTRIES'],
  ['MIRAGE', 'BRASS  &  ODDMENTS'],
  ['DELICIA', 'FRUIT & VEGETABLES'],
  ['CAPELLA', 'LINGUINE • RAVIOLI'],
  ['TULIP', 'FLOWERS  &  STEMS'],
  ['CÔTE', 'COFFEE  •  TEA'],
  ['MARSH', 'FRUIT PRESERVES'],
  ['FONTANA', 'ICE CREAM'],
  ['TANGO', 'LIME  &  BITTERS'],
  ['GIUSEPPE', 'TOMATOES  •  PEPPERS'],
  ['FEN', 'SOURDOUGH'],
  ['TWELVE', 'HANDMADE POTS'],
  ['CHAMOMILE', 'IN BLOOM'],
]
export const boards = [
  ['ISLAND LINE', 'FERRY   /   EAST – WEST'],
  ['BLUE LINE', 'FERRY   /   NORTH – SOUTH'],
  ['TICKETS', 'DAY PASS   •   FREE'],
  ['LANTERN ISLANDS', 'MARINE  /  PORT AURORA'],
  ['WEST BEACON', 'WATCH   •   LIGHT STATION'],
  ['LANTERN ROOM', 'GALLERY   /   360°'],
  ['FRESNEL', 'LENS  01   •   WATCH'],
  ['AT THE LOCKS', 'LUNCH • SUPPER'],
  ['MERCATO', 'FRESH   /   DAILY'],
  ['MARINA', 'SKIFF RENTALS'],
  ['THE BATHS', 'SALT WATER  •  26°'],
  ['PROVISIONS', 'IN  SEASON'],
  ['CITY LIGHTS', 'STRINGS   •   KEYS'],
  ['PASSAGE', 'PUBLIC  /  STRAND'],
  ['LOOKOUT', 'LIGHTHOUSE'],
  ['EMERGENCY', 'LIFE BELT'],
  ['PORT', 'CHANNEL   /   06'],
  ['MERIDIAN', 'CARGO  &  PASSENGER'],
  ['STOP', 'LOOK  BOTH  WAYS'],
  ['SLOW', '5 KNOTS'],
]
const colours = [
  ['#18394b', '#fff5ce', '#d99e57'],
  ['#daae73', '#462016', '#135d5c'],
  ['#a13b28', '#f7eac2', '#edb357'],
  ['#0a504c', '#ffeac3', '#edad57'],
  ['#e5cfaf', '#223745', '#88332d'],
  ['#293951', '#fbe5ab', '#f08d69'],
  ['#7a233d', '#ffd286', '#ffe5d4'],
  ['#bd844e', '#1c2d34', '#6d271c'],
]
const compact = 'bold 76px Arial, sans-serif',
  old = 'bold 74px Georgia, serif',
  plain = 'bold 67px monospace'
export function enamel() {
  const c = document.createElement('canvas')
  c.width = size
  c.height = sheetHeight
  const g = c.getContext('2d')
  function line(text, x, y, width, height, col, font = compact) {
    g.fillStyle = col
    g.font = font
    g.save()
    g.translate(x, y)
    g.textAlign = 'center'
    const m = g.measureText(text)
    const ht = m.actualBoundingBoxAscent || 48
    g.scale(width / m.width, height / ht)
    g.fillText(text, 0, 0.5 * ht)
    g.restore()
  }
  function circle(x, y, r, c, fill = true) {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      g.fillStyle = c
      g.fill()
    } else {
      g.strokeStyle = c
      g.stroke()
    }
  }
  function badge(x, y, r, c, ink, n = 4) {
    circle(x, y, r, c)
    const p = Math.PI / n
    g.fillStyle = ink
    g.beginPath()
    for (let j = 0; j < 2 * n; j++) {
      const a = p * j,
        k = j % 2 ? 0.282 : 0.919
      g.lineTo(x + r * k * Math.sin(a), y - r * k * Math.cos(a))
    }
    g.closePath()
    g.fill()
    circle(x, y, r * 0.22, c)
  }
  const random = toss(90344)
  const names = [
    ...islands.map((o, i) => [o.name.toUpperCase(), String(i + 1).padStart(2, '0')]),
    ...freight,
    ...stands,
    ...boards,
  ]
  for (let j = 0; j < names.length; j++) {
    const [title, subtitle] = names[j]
    const town = j < 32,
      metal = j < 48 && !town
    const [bg, fg, gold] = colours[town ? [0, 3, 5, 2, 0, 5, 3][islands[j].j] : j % 8]
    g.save()
    g.translate((j % 4) * w, Math.floor(j / 4) * h)
    if (metal && j <= 34) {
      line(title, 256, j === 32 ? 49 : 36, 463, j === 32 ? 68 : 51, 'white')
      if (subtitle) line(subtitle, 256, 78, 229, 16, 'white', plain)
      g.restore()
      continue
    }
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.strokeStyle = fg
    g.lineWidth = 3
    g.strokeRect(9, 9, 494, 78)
    g.lineWidth = 1.6
    if (town) {
      const len = Math.min(350, 44 * title.length)
      line(title, 282, 48, len, 39, fg, old)
      circle(65, 48, 29.4, fg, false)
      line(subtitle, 65, 49, 38, 24, gold, plain)
      for (let a of [-1, 1]) circle(281 + a * (len * 0.5 + 17), 48, 3.2, gold)
    } else {
      const font = j % 3 === 0 ? old : j % 3 === 1 ? compact : plain
      line(title, 256, 36, Math.min(371, 44 * title.length), 34, fg, font)
      if (subtitle) line(subtitle, 256, 68, Math.min(331, subtitle.length * 17), 14, gold, plain)
      for (let k of [-1, 1]) badge(256 + k * 208, 48, 15, fg, bg, j % 2 === 1 ? 8 : 4)
    }
    for (let i = 0; i < 224; i++) {
      g.fillStyle = random() < 0.5 ? '#0b09131d' : '#fff2c626'
      g.fillRect(random() * w, random() * h, random() * 9, 0.29 + random() * 2)
    }
    g.restore()
  }
  tickets(g)
  waybills(g)
  const t = new CanvasTexture(c)
  t.anisotropy = 4
  return t
}
// Feed a sign as one portable quad, including when it's on a curved hull.
export function printQuad(f, idx, a, b, c, d, paint = 0xffffff, mat = 56, u = 0, v = 1) {
  f.quad(a, b, c, d, paint, mat)
  const start = f.st.length - 8
  for (let i = 0; i < 8; i += 2) {
    const x = u + f.st[start + i] * (v - u)
    f.st[start + i] = ((idx % 4) * w + 5 + x * (w - 10)) / size
    f.st[start + i + 1] =
      1 - (Math.floor(idx / 4) * h + h - 5 - f.st[start + i + 1] * (h - 10)) / sheetHeight
  }
}
export function panel(f, idx, x, y, z, w, h, col = 0xffffff, mat = 56) {
  const a = x - w * 0.5,
    b = a + w,
    e = y - h * 0.5,
    g = e + h
  printQuad(f, idx, [a, e, z], [b, e, z], [b, g, z], [a, g, z], col, mat)
}
function plate(f) {
  f.box(0, 0.026, 0, 0.127, 0.174, 0.125, slate, 7)
  f.box(0, 0.149, 0, 0.109, 0.109, 0.131, gilt, 1)
  f.box(1.117, 0.457, 0, 2.137, 0.529, 0.182, iron, 7)
  for (let s of [-1, 1]) {
    const old = f.pivot(1.117, 0.457, 0.096 * s, s < 0 ? Math.PI : 0)
    f.wall(0, -0.226, 0.003, 2.081, 0.452, 0xffffff, -56, 1, 1)
    f.origin(...old)
    if (f.mid) f.box(0.019, 0.151 * s + 0.459, 0, 0.438, 0.079, 0.128, gilt, 1)
  }
  if (!f.mid) return
  for (let i of [-1, 1]) {
    f.box(1.124, 0.458 + i * 0.268, 0, 2.171, 0.041, 0.188, gilt, 1)
    f.box(1.117 + i * 1.053, 0.452, 0, 0.038, 0.497, 0.203, gilt, 1)
  }
  f.beam([0.156, 0.663, 0], [0.452, 0.84, 0], 0.022, iron, 7)
  f.beam([0.451, 0.84, 0], [1.946, 0.74, 0], 0.026, iron, 7)
}
export function addresses(add) {
  const placements = []
  for (const l of streets().lamps)
    if (!l.kind) {
      for (const o of islands) {
        const x = l.x - o.x,
          z = l.z - o.z
        if (Math.abs(x) > o.w || Math.abs(z) > o.d) continue
        const m = Math.min(Math.abs(x), Math.abs(z))
        if (Math.abs(m - 11.74) > 0.025) break
        const a = Math.abs(x) > Math.abs(z) ? (z > 0 ? -0.5 : 0.5) * Math.PI : x > 0 ? Math.PI : 0
        placements.push(pose(l.x, l.y + 2.881, l.z, a, 0xffffff, postcodes.get(o.id)))
        break
      }
    }
  add('address', plate, placements, [22, 128], [6, 68])
}
