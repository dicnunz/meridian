import { plateType } from './doorplate.js'
import { varieties, groceriesByName } from './market.js'
import { directories } from './directory.js'
import * as T from 'three'
import { uni, U } from './render.js'
import { C, mod } from './land.js'
import { lines } from './transit.js'

const trim = (n) => '#' + n.toString(16).padStart(6, '0')
const boards = [
  ['PANORAMA', '01     /     OBSERVATION CAR', '#1a353e', '#e9dfc8'],
  ['MERIDIAN', 'ORBITAL TRANSIT', '#b25433', '#fff3d5'],
  ['01   →   02', 'QUIET CAR      /      GALLEY', '#203740', '#fcf6df'],
  ['LOOKOUT', 'VIEWING DECK    •    260 M', '#154853', '#ffe4a6'],
  ['TIDELINE', 'PORT AURORA     /     PIER 01', '#174458', '#ebf3e8'],
  ['ORBIT', 'COFFEE    &    ROASTERY', '#805637', '#ffebbe'],
  ['AURORA', 'MARINE TERMINAL', '#266467', '#f3e7cf'],
  ['SOLSTICE', 'SKYBRIDGE     •    106 M', '#20394b', '#ffc69f'],
  ['GROVE', 'FARMERS MARKET', '#41553c', '#f4ebd6'],
  ['ATLAS', 'BOOKS     /     RECORDS', '#ba7134', '#fff1d8'],
  ['TERRACE', 'GALLERY    01  –  08', '#243538', '#d4e3eb'],
  ['RIDGELINE', 'BAKERY', '#673830', '#ffdfb8'],
  ['HAVEN', 'RIDGE     /     SECTOR I 04', '#3a5143', '#eee2c7'],
  ['GLASSWATER', 'CAUSEWAY    /    EAST', '#344d60', '#f7f4e9'],
  ['KESTREL', 'RADIO OBSERVATORY', '#203946', '#ffe6a9'],
  ['MERIDIAN', 'HABITAT AUTHORITY', '#264552', '#cee8f2'],
  ['LIGHTWELL', 'GALLERY    /    LOCAL PHOTOGRAPHY', '#1c323d', '#eae3ca'],
  ['Juniper', 'BOOKS     •     READING ROOM', '#6b3221', '#f4e4bd'],
  ['WINTER GARDEN', 'PLANT CONSERVATORY', '#17483e', '#e5edc5'],
  ['Copper Market', 'FRESH FROM THE BELT', '#93452c', '#fff1d0'],
  ['ROOF GARDEN', 'PANORAMIC LIFT', '#263a44', '#ffdc93'],
  ['WAY OUT', 'RETURN TO THE STREET', '#315b52', '#e0eacb'],
  ['ORCHARD', 'SEASONAL FRUIT     •     01', '#524c32', '#f5dfad'],
  ['FIELD NOTES', 'NATURAL HISTORY     /     TRAVEL', '#423c2b', '#ffe2c0'],
  ...varieties.map(([name, caption, col]) => [name, caption, trim(col), '#fff4d8']),
]
let screen, status, last
export function signs() {
  uni('plateType', plateType())
  gallery()
  const directory = new T.CanvasTexture(directories())
  directory.anisotropy = 4
  uni('directory', directory)
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 4096
  const g = c.getContext('2d')
  for (let i = 0; i < boards.length; i++) {
    const [title, sub, bg, ink] = boards[i]
    g.save()
    g.translate((i % 2) * 1024, Math.floor(i / 2) * 256)
    g.fillStyle = bg
    g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = ink
    g.lineWidth = 3
    g.strokeRect(17, 17, 990, 222)
    g.fillStyle = ink
    g.textAlign = 'center'
    const literary = i === 17 || i === 19 || i >= 24
    g.font = literary ? 'italic bold 124px Georgia' : 'bold 105px Arial'
    g.letterSpacing = literary ? '1px' : '11px'
    g.fillText(title, 518, 137, 913)
    g.font = 'bold 34px Arial'
    g.letterSpacing = '6px'
    g.fillText(sub, 515, 200, 931)
    g.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  uni('boards', tex)
  const live = document.createElement('canvas')
  live.width = 1024
  live.height = 256
  screen = live.getContext('2d')
  status = new T.CanvasTexture(live)
  status.anisotropy = 2
  uni('statusBoard', status)
}
export function trainDisplay(p, hour) {
  const r = p.rail
  const a = mod(r.head / C + 0.5, 1)
  const dir = r.dir === 1 ? 'EASTBOUND' : 'WESTBOUND'
  const tm =
    String(Math.floor(hour)).padStart(2, 0) + ':' + String(Math.floor(hour * 60) % 60).padStart(2, 0)
  const key = [Math.round(a * 876), dir, r.line, tm].join()
  if (key === last) return
  last = key
  const g = screen
  g.fillStyle = '#091920'
  g.fillRect(0, 0, 1024, 256)
  g.fillStyle = '#ecb874'
  g.font = 'bold 31px monospace'
  g.textAlign = 'left'
  g.fillText('0' + (r.line + 1) + '    /    ' + dir, 45, 51)
  g.font = 'bold 62px Arial'
  g.fillStyle = '#fff8e9'
  g.fillText(lines[r.line], 41, 126)
  g.textAlign = 'right'
  g.font = '42px monospace'
  g.fillText(tm, 984, 64)
  g.font = '32px monospace'
  g.fillStyle = '#7ed4d6'
  g.fillText(Math.round(p.v * 3.6) + ' km/h', 984, 119)
  g.fillStyle = '#365562'
  g.fillRect(53, 181, 918, 8)
  g.fillStyle = '#9cdddf'
  g.fillRect(r.dir > 0 ? 53 : 53 + 918 * a, 181, 918 * (r.dir > 0 ? a : 1 - a), 8)
  for (let j = 0; j <= 16; j++) {
    const x = 53 + (918 * j) / 16
    g.beginPath()
    g.arc(x, 185, 7, 0, Math.PI * 2)
    g.fillStyle = '#fff3cf'
    g.fill()
    if (j === 16) break
    g.fillStyle = '#b6cfd0'
    g.font = '23px monospace'
    g.textAlign = 'center'
    g.fillText(String.fromCharCode(65 + j), x + 28.6, 226)
  }
  g.beginPath()
  g.arc(53 + 918 * a, 185, 14, 0, Math.PI * 2)
  g.fillStyle = '#f7b454'
  g.fill()
  status.needsUpdate = true
}

// Lettered menus and station prints, using the project's own camera captures.
function gallery() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1792
  const g = c.getContext('2d')
  Object.values(groceriesByName).forEach(([product, price], i) => {
    g.save()
    g.translate((i % 8) * 256, 1536 + Math.floor(i / 8) * 128)
    g.fillStyle = '#21302e'
    g.fillRect(0, 0, 256, 128)
    g.fillStyle = '#fff5db'
    g.font = 'bold italic 48px Georgia,serif'
    const width = g.measureText(product).width
    g.save()
    g.translate(128, 55)
    g.scale(Math.min(1, 216 / width), 1)
    let x = -width * 0.5
    for (const c of product) {
      g.save()
      g.translate(x, 1.3 * Math.sin(0.173 * x + i))
      g.rotate(0.021 * Math.sin(0.213 * x + i))
      g.fillText(c, 0, 0)
      g.restore()
      x += g.measureText(c).width
    }
    g.restore()
    g.textAlign = 'center'
    g.fillStyle = '#f5cf87'
    g.font = 'bold 34px Georgia,serif'
    g.fillText(price, 128, 102, 219)
    g.restore()
  })
  const menus = [
    [
      'From the roastery',
      ['House filter', 'Double espresso', 'Flat white', 'Cortado', 'Maple latte', 'Cold brew'],
      ['3.00', '2.60', '3.80', '3.60', '4.20', '4.00'],
    ],
    [
      'From the oven',
      [
        'Country sourdough',
        'Salted honey bun',
        'Almond croissant',
        'Peach galette',
        'Rye & oat cookie',
        'Cinnamon roll',
      ],
      ['4.50', '3.20', '4.80', '5.50', '2.50', '3.80'],
    ],
  ]
  for (let j = 0; j < 2; j++) {
    g.save()
    g.translate(j * 1024, 0)
    g.fillStyle = '#14262a'
    g.fillRect(0, 0, 1024, 512)
    let [title, items, prices] = menus[j]
    g.font = 'italic bold 62px Georgia'
    g.fillStyle = '#e4b778'
    g.fillText(title, 64, 78)
    g.fillRect(61, 105, 896, 3)
    g.fillStyle = '#f3ead2'
    for (let row = 0; row < items.length; row++) {
      const y = 174 + row * 58
      g.font = '42px Arial'
      g.textAlign = 'left'
      g.fillText(items[row], 66, y)
      g.font = '38px monospace'
      g.textAlign = 'right'
      g.fillText(prices[row], 952, y)
    }
    g.restore()
  }
  for (let j = 0; j < 5; j++) printFrame(c, j, stockPrint(j))
  g.save()
  g.translate(2 * 672, 1024)
  g.fillStyle = '#12373c'
  g.fillRect(0, 0, 672, 512)
  g.fillStyle = '#d0ebe0'
  g.font = 'bold 57px Arial'
  g.fillText('Welcome', 51, 97)
  g.font = '34px Arial'
  g.fillText('Order at the counter', 51, 166)
  g.fillStyle = '#ffc678'
  g.fillRect(51, 204, 562, 4)
  g.font = 'bold 42px Arial'
  g.fillText('Fresh roast', 51, 284)
  g.font = '32px Arial'
  g.fillStyle = '#e8e5d7'
  g.fillText('Our beans come from the', 51, 356)
  g.fillText('terraces of Verdant Reach.', 51, 399)
  g.restore()
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  uni('gallery', tex)
}

const prints = [
  ['01-1', 'Marigold Downs', 8],
  ['04-0', 'Glasswater', 2],
  ['07-1', 'Kestrel Heights', 3],
  ['10-1', 'Solstice', 5],
  ['12-1', 'North Aperture', 7],
]
export function stockPrint(i) {
  const [id, title, site] = prints[i]
  return { image: U['print_' + id].value.image, title, site }
}

export function printFrame(canvas, j, { image, title, time }) {
  const g = canvas.getContext('2d')
  g.save()
  g.translate((j % 3) * 672, 512 + Math.floor(j / 3) * 512)
  g.fillStyle = '#eee2c8'
  g.fillRect(0, 0, 672, 512)
  const w = image.width,
    h = image.height,
    k = Math.min(636 / w, 358 / h)
  g.imageSmoothingQuality = 'high'
  g.drawImage(image, (672 - k * w) * 0.5, 197 - k * h * 0.5, k * w, k * h)
  g.fillStyle = '#1c3739'
  g.font = 'bold 44px Arial'
  g.fillText(title, 23, 439, 630)
  g.font = '20px monospace'
  g.letterSpacing = '4px'
  g.fillText((time ? 'MY VISIT   /   ' + time : 'MERIDIAN') + '   /   0' + (j + 1), 26, 483, 624)
  g.restore()
}
