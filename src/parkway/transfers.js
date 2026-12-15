// Sign paint carried on the vehicles. A single sheet contains enamel,
// fleet numbers, refrigerated goods, the coach boards and district marks.
import { CanvasTexture, LinearFilter } from 'three'

const cream = '#ece7d2',
  navy = '#173544',
  brass = '#ce963d',
  ink = '#162637'
const labels = [
  ['PORT AURORA', 'MARIGOLD', 'HAVEN PIER', 'BELLWETHER'],
  ['Haven', 'BRIAR', 'TERRACE', 'Merrow'],
  ['SWIFT', 'Cassell', 'GALLEY', 'KEYLINE'],
  ['GLACIER', 'Ridge', 'VESTA', 'Haven'],
]
const lines = [
  ['COAST LIMITED', 'CROSS-STATION', 'THE NORTHWAY', 'GLASS QUARTER'],
  ['DAIRY COOPERATIVE', 'FRESH FROM THE VALE', 'CITRUS GROWERS', 'FISH & ICE COMPANY'],
  ['PARCEL SERVICE', 'ELECTRIC WORKS', 'FRESH PROVISIONS', 'OVERNIGHT FREIGHT'],
  ['SPRING WATER', 'DAIRY COOPERATIVE', 'MINERAL WORKS', 'WATER AUTHORITY'],
]
const schemes = [
  ['#174840', cream, '#c28745'],
  ['#f4e7cb', '#893323', '#ce7337'],
  ['#e9b63c', '#192e40', '#ed5d27'],
  ['#18405e', '#ece5c7', '#61aeb4'],
]
function emblem(g, x, y, size, i, c) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  const fill = (colour) => (g.fillStyle = colour)
  const disk = (x, y, r) => {
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fill()
  }
  const polygon = (...p) => {
    g.beginPath()
    for (let j = 0; j < p.length; j += 2) g.lineTo(p[j], p[j + 1])
    g.closePath()
    g.fill()
  }
  fill(c[2])
  disk(0, 0, 1)
  fill(c[1])
  if (i === 0) {
    polygon(-1.31, 0.58, -0.36, -0.692, 0.21, 0.025, 0.52, -0.34, 1.26, 0.58)
    fill(c[0])
    polygon(-1, 0.56, -0.362, -0.49, -0.074, -0.086, -0.29, -0.163)
    for (let k = 0; k < 3; k++) g.fillRect(-1.13 + k * 0.15, 0.32 + k * 0.16, 2.26 - k * 0.3, 0.071)
  } else if (i === 1) {
    for (let k = 0; k < 7; k++) {
      g.rotate((2 * Math.PI) / 7)
      g.beginPath()
      g.ellipse(0, 0.48, 0.193, 0.389, 0, 0, 2 * Math.PI)
      g.fill()
    }
    fill(c[0])
    disk(0, 0, 0.275)
    fill(c[2])
    disk(0, 0, 0.18)
  } else if (i === 2) {
    g.rotate(-0.22)
    for (let k = 1; k <= 3; k++)
      polygon(
        -1.48,
        -0.81 + k * 0.32,
        1.4,
        -0.81 + k * 0.32,
        0.9,
        -0.58 + k * 0.32,
        -1.02,
        -0.58 + k * 0.32,
      )
    polygon(0.27, -0.77, 1.64, -0.26, 0.144, 0.76, 0.72, -0.07)
  } else {
    for (let k = -1; k <= 1; k++) {
      g.beginPath()
      g.moveTo(-1.37, k * 0.46)
      g.bezierCurveTo(-0.44, -0.61 + k * 0.46, 0.333, 0.61 + k * 0.46, 1.37, k * 0.46)
      g.lineTo(1.37, 0.17 + k * 0.46)
      g.bezierCurveTo(0.333, 0.78 + k * 0.46, -0.44, -0.44 + k * 0.46, -1.37, 0.17 + k * 0.46)
      g.fill()
    }
  }
  g.restore()
}
function board(g, i, j, service) {
  const { PI } = Math
  const fill = (c) => (g.fillStyle = c)
  const box = (x, y, w, h, c) => {
    fill(c)
    g.fillRect(x, y, w, h)
  }
  function name(t, x, y, w, c, face, alignment = 'center') {
    fill(c)
    g.font = face
    g.textAlign = alignment
    g.fillText(t, x, y, w)
  }
  const panel = (text, x, y, w, colour, px = 19) =>
    name(text.split('').join(' '), x, y, w, colour, 'bold ' + px + 'px sans-serif')
  const [bg, fg, mark] = schemes[i]
  if (j === 7) {
    if (i === 1) {
      // Book carried in the front seat pocket. A night edition of
      // the route map is printed on the back.
      box(0, 0, 512, 256, '#e4d9b6')
      box(248, 0, 264, 256, '#195562')
      g.save()
      g.translate(270, 68)
      g.beginPath()
      g.arc(126, 128, 98, 0, PI * 2)
      fill('#e0b85a')
      g.fill()
      for (let j = 0; j < 3; j++) {
        g.beginPath()
        g.moveTo(-22, 188)
        for (let k = 0; k <= 50; k++) {
          let x = k * 5.3 - 22
          let h = 81 + j * 41 + Math.cos(k * 0.22 + j * 9.5) * 22 + Math.cos(k * 0.489 - j) * 8
          g.lineTo(x, h)
        }
        g.lineTo(246, 188)
        g.closePath()
        fill(['#dd7132', '#7d3d2a', '#132c31'][j])
        g.fill()
      }
      g.restore()
      box(248, 0, 264, 56, '#195562')
      name('Summer', 381, 53, 230, '#efe7c6', 'italic 56px serif')
      panel('ALMANAC', 382, 80, 177, '#efe7c6', 21)
      name('Meridian', 122, 88, 209, ink, '38px serif')
      panel('COACHES', 122, 121, 175, ink, 22)
      for (let j = 0; j < 8; j++) box(37, 142 + j * 8, j === 7 ? 104 : 171, 2, brass)
      return
    } else if (i === 2) {
      box(0, 0, 512, 256, '#d5d6c9')
      box(7, 7, 498, 242, '#125341')
      box(18, 19, 476, 218, cream)
      box(27, 27, 458, 202, '#164d41')
      name('EXIT', 255, 141, 356, cream, 'bold 125px sans-serif')
      panel('D O O R   1', 256, 198, 386, cream, 33)
    } else if (i === 3) {
      box(0, 0, 512, 256, '#0a2530')
      for (let k = 0; k < 22; k++) {
        let x = 128 * (k % 4),
          y = (Math.floor(k / 4) * 256) / 6
        box(x + 8, y + 8, 3, 25, brass)
        name(1 + Math.floor(k / 2) + (k % 2 ? 'B' : 'A'), x + 63, y + 33, 95, cream, 'bold 35px sans-serif')
      }
    }
  } else if (j === 0) {
    box(0, 0, 512, 256, cream)
    box(0, 16, 512, 4, brass)
    box(0, 235, 512, 5, brass)
    g.save()
    g.translate(58, 128)
    g.scale(0.414, 1.31)
    g.strokeStyle = ink
    g.lineWidth = 7
    g.beginPath()
    g.arc(0, 0, 53, 0, 2 * PI)
    g.stroke()
    g.rotate(-0.49)
    for (let k = -1; k <= 1; k++) box(-76, k * 16 - 3, 152, 6, brass)
    g.restore()
    name('MERIDIAN', 298, 159, 361, navy, 'bold 133px serif')
    panel('C O A C H E S', 298, 219, 333, navy, 52)
    panel('SERVICE   ' + (17 + 38 * i), 298, 61, 185, navy, 39)
  } else if (j === 1) {
    box(0, 0, 512, 256, '#0e1410')
    name(
      service ? service.name.toUpperCase() : labels[0][i],
      256,
      143,
      472,
      '#ffb745',
      'bold 105px monospace',
    )
    panel(service ? 'SERVICE ' + service.service : lines[0][i], 256, 208, 417, '#e89f37', 35)
    for (let x = 0; x < 512; x += 7) box(x, 0, 1.8, 256, '#0c0d0b')
    for (let y = 0; y < 256; y += 11) box(0, y, 512, 3, '#131712')
  } else if (j < 5) {
    const index = j - 1
    box(0, 0, 512, 256, bg)
    if (j === 2) {
      box(0, 11, 512, 5, mark)
      box(0, 236, 512, 5, mark)
      emblem(g, 98, 126, 61, i, schemes[i])
      name(
        labels[index][i],
        331,
        148,
        284,
        fg,
        i % 3 === 0 ? 'italic bold 99px serif' : 'bold 86px sans-serif',
      )
      panel(lines[index][i], 333, 184, 279, fg)
      panel('E S T . ' + (2162 + i * 11), 332, 72, 221, fg, 15)
    } else {
      box(0, 6, 512, 5, fg)
      box(0, 245, 512, 5, fg)
      emblem(g, 95, 123, 58, (i + j) % 4, schemes[i])
      name(labels[index][i], 327, 147, 306, fg, 'italic bold 82px sans-serif')
      panel(lines[index][i], 326, 192, 284, fg)
      box(182, 61, 289, 5, mark)
    }
  } else if (j === 5) {
    box(0, 0, 512, 256, cream)
    box(8, 6, 496, 41, '#b43227')
    panel('MERIDIAN · CARRIER', 256, 37, 430, cream, 23)
    name('KEEP CLEAR', 256, 137, 476, ink, 'bold 92px sans-serif')
    panel('FREQUENT STOPS', 256, 179, 444, ink, 23)
    panel('FLEET  09 – ' + (415 + i * 71), 256, 224, 348, ink, 21)
  } else {
    box(0, 0, 512, 256, '#1a2b38')
    box(6, 7, 500, 242, '#f1e7cd')
    panel('R O U T E   O F F I C E', 256, 48, 472, ink, 24)
    name('C ' + (112 + i * 106), 256, 167, 389, ink, 'bold 128px monospace')
    box(14, 184, 484, 4, navy)
    panel('NORTH  ·  ' + (582 + i * 23) + '  ·  S', 256, 228, 429, navy, 22)
  }
}
export function contractSheet() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 2048
  const g = c.getContext('2d')
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 4; i++) {
      g.save()
      g.translate(512 * i, 256 * j)
      g.beginPath()
      g.rect(0, 0, 512, 256)
      g.clip()
      board(g, i, j)
      g.restore()
    }
  const t = new CanvasTexture(c)
  t.magFilter = LinearFilter
  t.anisotropy = 4
  return t
}

// Only the journey in progress uses the last, otherwise blank row.
export function showRoute(map, b) {
  const key = b.name + '/' + b.service
  if (map.userData.key === key) return
  map.userData.key = key
  const g = map.image.getContext('2d')
  g.save()
  g.translate(0, 1792)
  board(g, 0, 1, b)
  g.restore()
  map.needsUpdate = true
}
