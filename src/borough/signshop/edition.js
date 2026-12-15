import { impression } from './impressions.js'
import { serial, stories } from './stories.js'
import { inks, sets } from './palette.js'
import { commissions } from './register.js'

export const formats = [
  ['Sign', 2560, 2560],
  ['Postcard', 2560, 3200],
  ['All sixteen', 3200, 4000],
]
const sans = 'Arial,Helvetica,sans-serif'
const serif = 'Georgia,Times,serif'
const greeting = 'Greetings from Bellwether'
export const postcardTitle = greeting
const tau = 2 * Math.PI

// A light texture on the unprinted stock. Keep the edges of the
// vectored plate as crisp as the recorder or printer allows.
function stock(g, w, h, col) {
  g.fillStyle = col
  g.fillRect(0, 0, w, h)
  const paper = document.createElement('canvas')
  paper.width = paper.height = 239
  const c = paper.getContext('2d')
  const im = c.createImageData(239, 239)
  let seed = 523262
  for (let i = 0; i < im.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const l = seed >>> 31 ? 255 : 0
    im.data[i] = im.data[i + 1] = im.data[i + 2] = l
    im.data[i + 3] = seed >>> 28
  }
  c.putImageData(im, 0, 0)
  g.fillStyle = g.createPattern(paper, 'repeat')
  g.fillRect(0, 0, w, h)
}
export function preparePaper(sheet, design, preview = 0) {
  const { number, set, format, memo } = design
  const [K, W, R, B, A, G] = inks(number, set)
  const [, sw, sh] = formats[format]
  sheet.width = preview || sw
  sheet.height = Math.round((sh * sheet.width) / sw)
  const g = sheet.getContext('2d', { alpha: false })
  if (format === 0) {
    impression(g, number, sheet.width, set)
    return sheet
  }
  const scale = sheet.width / 800
  g.scale(scale, scale)
  stock(g, 800, 1000, W)
  const [, , , , address, name] = commissions[number]
  function type(x, y, str, size, ink, max, align = 'left', family = sans, style = '600', tracking = 0) {
    g.save()
    g.fillStyle = ink
    g.font = style + ' ' + size + 'px ' + family
    g.textAlign = align
    if ('letterSpacing' in g) g.letterSpacing = tracking + 'px'
    g.fillText(str, x, y, max)
    g.restore()
  }
  const portrait = (i, x, y, w) => {
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, w)
    g.clip()
    impression(g, i, w, set)
    g.restore()
  }
  const rule = (x, y, w, h = 1, col = K) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  function crop(x, y, k) {
    g.save()
    g.translate(x, y)
    g.rotate(k)
    rule(-3, -14, 1, 10)
    rule(-14, -3, 10)
    g.restore()
  }
  if (format === 2) {
    type(39, 73, 'GHOST SIGNS', 65, K, 485, 'left', serif, 'bold', -2)
    type(761, 50, 'BELLWETHER', 16, K, 214, 'right', sans, 'bold', 3)
    type(761, 75, 'The complete series', 24, B, 222, 'right', serif, 'italic')
    rule(40, 96, 720, 2)
    for (let i = 0; i < 16; i++) {
      const x = 40 + (i % 4) * 184,
        y = 120 + Math.floor(i / 4) * 201
      portrait(i, x, y, 168)
      type(x, y + 185, serial(i), 12, R, 19)
      type(x + 24, y + 185, commissions[i][5], 14, K, 144, 'left', serif)
    }
    rule(40, 940, 720, 2)
    type(40, 975, 'MERIDIAN    /    SIGN PAINTERS’ ARCHIVE', 13, K, 591, 'left', sans, 'bold', 2)
    type(760, 975, sets[set][0] + ' inks', 20, B, 200, 'right', serif, 'italic')
  } else {
    portrait(number, 42, 42, 716)
    crop(42, 42, 0)
    crop(758, 42, tau * 0.25)
    crop(758, 758, tau * 0.5)
    crop(42, 758, tau * 0.75)
    for (let j = 0; j < 6; j++) rule(46 + j * 18, 788, 18, 10, [K, W, R, B, A, G][j])
    rule(46, 787, 108, 1)
    rule(46, 798, 108, 1)
    type(
      180,
      799,
      'GHOST SIGNS    /    ' + serial(number) + '     ' + name.toUpperCase(),
      13,
      B,
      439,
      'left',
      sans,
      '700',
      2.38,
    )
    type(40, 870, memo?.trim() || greeting, 53, K, 584, 'left', serif, 'italic')
    type(44, 915, address + '  ·  Bellwether', 26, B, 574, 'left', serif, 'normal')
    rule(43, 936, 715, 1.5)
    type(44, 964, 'MERIDIAN    /    SIGN PAINTERS’ ARCHIVE', 12, K, 412, 'left', sans, 'bold', 1.51)
    type(
      758,
      964,
      stories[number][0].toUpperCase() + '   /   ' + sets[set][0].toUpperCase(),
      12,
      K,
      313,
      'right',
      sans,
      'bold',
      1.5,
    )
    // A postmark assembled from the same six inks.
    g.save()
    g.translate(693, 854)
    g.rotate(-0.176)
    g.strokeStyle = R
    g.fillStyle = R
    for (let r of [53, 58, 63]) {
      g.lineWidth = r === 53 ? 3 : 1.7
      g.beginPath()
      g.arc(0, 0, r, 0, tau)
      g.stroke()
    }
    type(0, -22, 'POST', 14, R, 64, 'center', sans, 'bold', 4)
    type(0, 18, serial(number), 43, R, 53, 'center', serif)
    type(0, 38, 'SIGN', 12, R, 48, 'center', sans, 'bold', 2)
    for (let d of [-1, 1])
      for (let j = -1; j <= 1; j++) {
        g.beginPath()
        g.moveTo(d * 34, j * 10)
        g.bezierCurveTo(d * 53, j * 10 - 9, d * 59, j * 10 + 9, d * 73, j * 10)
        g.stroke()
      }
    g.restore()
  }
  return sheet
}

export function savePaper(settings, done) {
  const { number, set, format } = settings
  const paper = preparePaper(document.createElement('canvas'), settings)
  paper.toBlob((blob) => {
    if (!blob) return done(false)
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.href = url
    const title = format === 2 ? 'Collection' : commissions[number][5] + ' - ' + formats[format][0]
    link.download = 'Meridian - ' + title + ' - ' + sets[set][0] + '.png'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    done(true)
  }, 'image/png')
}
