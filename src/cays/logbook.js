// Contact sheets are assembled from the player's live exposures.
// Each imprint preserves that shot's time, azimuth, range and zoom.
import { scopes } from './signal.js'
const { PI, round, floor, max, min } = Math
const tau = PI * 2
const navy = '#112e3a',
  rust = '#ba3e27',
  paper = '#fff4d9',
  sand = '#dfd4b8',
  sea = '#315e61'
export const bearings = Array(scopes.length)
export const recorded = () => bearings.filter(Boolean).length
const point = (a) => String(round(a)).padStart(3, '0') + '°'
function civil(h) {
  const t = round(h * 60) % 1440
  return String(floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}
export function crop(g, source, x, y, w, h) {
  const scale = max(w / source.width, h / source.height)
  const sw = min(source.width, w / scale),
    sh = min(source.height, h / scale)
  g.drawImage(source, (source.width - sw) * 0.5, (source.height - sh) * 0.5, sw, sh, x, y, w, h)
}
export function note(shot, hour, canvas) {
  if (!shot || shot.view !== 1 || !shot.fits) return false
  const image = document.createElement('canvas')
  image.width = 814
  image.height = 643
  const g = image.getContext('2d')
  g.imageSmoothingQuality = 'high'
  crop(g, canvas, 0, 0, image.width, image.height)
  bearings[shot.selected] = {
    image,
    time: civil(hour),
    bearing: shot.bearing,
    range: round(shot.range),
    power: shot.scale,
  }
  return true
}
function rose(g, x, y, size, heading) {
  g.save()
  g.translate(x, y)
  const s = size / 112
  g.scale(s, s)
  g.lineWidth = 2
  g.strokeStyle = navy
  for (let r of [84, 105]) {
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    g.stroke()
  }
  for (let i = 0; i < 72; i++) {
    g.save()
    g.rotate((i * tau) / 72)
    g.fillStyle = i === 0 ? rust : navy
    g.fillRect(-1, -102, i % 9 ? 2.1 : 4, i % 9 ? (i % 3 ? 7 : 14) : 16)
    g.restore()
  }
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 43 : 81
    g.save()
    g.rotate((i * tau) / 8)
    for (let d of [-1, 1]) {
      g.beginPath()
      g.moveTo(0, -r)
      g.lineTo(d * (i % 2 ? 8 : 14), -12)
      g.lineTo(0, 0)
      g.closePath()
      g.fillStyle = d === 1 ? (i ? navy : rust) : sand
      g.fill()
    }
    g.restore()
  }
  if (heading != null) {
    g.rotate((heading * tau) / 360)
    g.fillStyle = rust
    g.beginPath()
    g.arc(0, -94, 12, 0, tau)
    g.fill()
  }
  g.restore()
}
function folio() {
  const image = document.createElement('canvas')
  image.width = 2800
  image.height = 2300
  const g = image.getContext('2d')
  g.fillStyle = paper
  g.fillRect(0, 0, 2800, 2300)
  const box = (x, y, w, h, col = navy) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const line = (x, y, label, size, font = 'Arial', colour = navy, weight = 600, anchor = 'left') => {
    g.textAlign = anchor
    g.fillStyle = colour
    g.font = weight + ' ' + size + 'px ' + font
    g.fillText(label, x, y)
  }
  g.strokeStyle = navy
  g.lineWidth = 3
  g.strokeRect(49, 49, 2702, 2202)
  rose(g, 224, 200, 103)
  line(382, 161, 'PORT   AURORA     /     LANTERN   ISLANDS', 32, 'Arial', rust, 700)
  line(375, 282, 'The keeper’s log', 129, 'Georgia')
  line(2648, 159, 'WATCH   LIGHT      •      52 M   GALLERY', 34, 'Arial', navy, 700, 'right')
  line(2648, 252, 'Field glass    /    ' + recorded() + ' of 6 bearings', 47, 'Georgia', sea, 400, 'right')
  box(125, 340, 2550, 7)
  box(125, 356, 2550, 2)
  for (let j = 0; j < 6; j++) {
    let x = 128 + 865 * (j % 3),
      y = 404 + 870 * floor(j / 3)
    const q = scopes[j],
      f = bearings[j]
    box(x, y, 814, 643, navy)
    if (f) g.drawImage(f.image, x, y)
    else {
      box(x + 3, y + 3, 808, 637, sand)
      g.save()
      g.globalAlpha = 0.063
      for (let t = 0; t < 640; t += 39) box(x + 3, y + t + 5, 808, 2)
      for (let t = 0; t < 801; t += 39) box(x + 9 + t, y + 3, 2, 637)
      g.restore()
      rose(g, x + 407, y + 292, 134)
      line(x + 407, y + 499, 'UNEXPOSED   /   0' + (j + 1), 27, 'Arial', sea, 700, 'center')
    }
    box(x, y + 675, 65, 60, f ? rust : sea)
    line(x + 32.5, y + 718, '0' + (j + 1), 30, 'Arial', paper, 700, 'center')
    line(x + 91, y + 722, q.name, 57, 'Georgia')
    if (f) {
      line(x + 812, y + 722, f.time, 40, 'Arial', navy, 600, 'right')
      line(
        x + 812,
        y + 782,
        point(f.bearing) + '    /    ' + f.range + ' m',
        29,
        'Arial',
        rust,
        700,
        'right',
      )
    }
    line(x + 2, y + 782, q.tag, 34, 'Arial', sea, 500)
    box(x, y + 818, 814, 2, sea)
  }
  line(128, 2208, 'MERIDIAN     /     MARITIME  SURVEY', 28, 'Arial', navy, 700)
  line(2674, 2208, 'Bearings clockwise from north    •    Station 01', 31, 'Georgia', navy, 400, 'right')
  return image
}
export function saveLog() {
  const a = document.createElement('a')
  a.href = folio().toDataURL('image/jpeg', 0.964)
  a.download = 'Watch Light – The keeper’s log.jpg'
  a.click()
}
