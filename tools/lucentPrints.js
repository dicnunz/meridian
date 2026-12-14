import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import { cards } from '../src/bell/lucent/labels.js'

function engrave(keys) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const g = c.getContext('2d', { willReadFrequently: true })
  const ink = '#162735',
    blue = '#1d3a52',
    ocean = '#155f68',
    haze = '#9dc5c5',
    paper = '#f3e3bb',
    cream = '#fff1cc',
    chrome = '#d2af72',
    honey = '#f3b53e',
    red = '#cc4933',
    orange = '#ef652d',
    aqua = '#64a9ad',
    coal = '#1b1e27'
  const pi = Math.PI,
    tau = 2 * pi
  let seed = 12321
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function disc(x, y, r, c) {
    g.fillStyle = c
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.fill()
  }
  function ring(x, y, r, w, c) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.stroke()
  }
  function poly(c, ...v) {
    g.fillStyle = c
    g.beginPath()
    for (let q of v) g.lineTo(...q)
    g.closePath()
    g.fill()
  }
  function text(s, x, y, font, col, size, spacing = 0, align = 'center') {
    g.save()
    g.font = font
    g.textAlign = align
    g.letterSpacing = spacing + 'px'
    g.fillStyle = col
    g.fillText(s, x, y, size)
    g.restore()
  }
  function edge(col, k, width = 2) {
    g.strokeStyle = col
    g.lineWidth = width
    g.strokeRect(k, k, g.width - k * 2, g.height - k * 2)
  }
  function plate(name, col, f) {
    const [x, y, w, h] = keys[name]
    g.save()
    g.translate(x, y)
    g.width = w
    g.height = h
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    rect(0, 0, w, h, col)
    f(w, h)
    g.restore()
  }
  function iris(x, y, r, mono = false) {
    g.save()
    g.translate(x, y)
    g.scale(r / 100, r / 100)
    disc(0, 0, 99, ink)
    ring(0, 0, 96, 4, mono ? chrome : paper)
    const colors = [orange, honey, cream, aqua, ocean, '#104256', '#b03530']
    for (let i = 0; i < 7; i++) {
      g.rotate(tau / 7)
      poly(
        mono ? paper : colors[i],
        [0, -33],
        [55, -69],
        [11, -89],
        [-34, -83],
        [-66, -58],
        [-53, -26],
        [-25, -28],
      )
    }
    disc(0, 0, 32, ink)
    ring(0, 0, 22, 2, mono ? chrome : paper)
    poly(cream, [0, -17], [3, -4], [15, 0], [3, 4], [0, 17], [-3, 4], [-15, 0], [-3, -4])
    g.restore()
  }
  plate('lucent', ink, (w, h) => {
    rect(0, 0, w, h, ink)
    edge(chrome, 13, 4)
    edge(chrome, 22, 1)
    for (let i = 0; i < 40; i++) rect(26 + i * 31, 26, 0.94, h - 52, '#698b9619')
    iris(149, 144, 103)
    for (let j = 0; j < 2; j++) {
      let n = j === 1 ? cream : '#8d704b'
      text('LUCENT', 749 - j * 3, 190 - j * 5, 'bold 172px Georgia', n, 892, 22)
    }
    for (let k of [-1, 1]) {
      rect(730 + k * 310 - (k < 0 ? 115 : 0), 223, 115, 3, chrome)
      rect(730 + k * 310 - (k < 0 ? 115 : 0), 231, 115, 1, chrome)
    }
    text('FILM   &   CAMERA   CO.', 765, 239, 'bold 31px Arial', chrome, 569, 8)
  })
  plate('prism', ink, () => iris(192, 192, 186))
  plate('shutter', coal, () => {
    const x = 192,
      y = 192
    disc(x, y, 182, '#181920')
    ring(x, y, 181, 4, '#8f8173')
    ring(x, y, 159, 8, ink)
    ring(x, y, 123, 5, chrome)
    ring(x, y, 114, 7, ocean)
    for (let k = 0; k < 9; k++) {
      g.save()
      g.translate(x, y)
      g.rotate((k * tau) / 9)
      poly(k % 2 ? '#264356' : '#3b5564', [25, 16], [54, -86], [12, -106], [-29, -92], [-9, -43])
      g.restore()
    }
    disc(x, y, 45, coal)
    ring(x, y, 32, 3, '#172245')
    disc(154, 155, 31, '#d7feef57')
    disc(219, 220, 19, '#94dcfe28')
    for (let s of [-1, 1]) {
      g.save()
      g.translate(x, y)
      const title = s === 1 ? 'LUCENT   ANASTIGMAT' : '1 : 1.8   f = 45 mm'
      for (let j = 0; j < title.length; j++) {
        g.save()
        g.rotate((j - title.length / 2) * 0.141 + (s === 1 ? 0 : pi))
        text(title[j], 0, -137, 'bold 21px Arial', cream, 20)
        g.restore()
      }
      g.restore()
    }
    for (let i = 0; i < 48; i++) {
      g.save()
      g.translate(x, y)
      g.rotate((tau * i) / 48)
      rect(-1, -177, 2, i % 4 ? 6 : 11, cream)
      g.restore()
    }
  })
  plate('studio', cream, () => {
    edge(ink, 10, 2)
    text('THE  PHOTOGRAPHIC  SOCIETY', 512, 84, 'bold 57px Georgia', ink, 916, 5)
  })
  plate('film', honey, () => {
    rect(0, 2, 256, 22, red)
    rect(0, 98, 256, 30, ink)
    text('L 400', 133, 89, 'italic bold 80px Arial', ink, 220)
    text('36    •    COLOUR NEGATIVE', 128, 119, 'bold 15px Arial', cream, 218, 1)
  })
  function punctures(w, h) {
    for (let k = 0; k < 2; k++) {
      let x = k ? w - 19 : 0
      rect(x, 0, 19, h, ink)
      for (let i = 0; i < 28; i++) rect(x + 4, 6 + i * 22, 11, 12, paper)
    }
  }
  function curve(x, y, w, r, t, c) {
    g.save()
    g.beginPath()
    g.arc(x, y, r, t[0], t[1])
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke()
    g.restore()
  }
  for (let [i, name] of ['expedition', 'composition', 'panorama'].entries()) {
    plate(name, paper, (w, h) => {
      const title = ['UP IN THE AIR', 'STILL LIFE', 'EXPOSURE'][i]
      const subtitle = ['THE GREAT CROSSING', 'LIGHT ON GLASS', 'AT THE QUAYS'][i]
      punctures(w, h)
      rect(33, 11, 350, h - 22, [ink, orange, ocean][i])
      const cx = w / 2
      text(title, cx, 69, 'bold 38px Georgia', cream, 320, 2)
      text(subtitle, cx, 95, 'bold 16px Arial', cream, 315, 4)
      g.save()
      g.beginPath()
      g.rect(42, 117, 332, 357)
      g.clip()
      if (!i) {
        rect(39, 109, 345, 373, blue)
        disc(164, 404, 279, aqua)
        disc(164, 404, 272, cream)
        disc(164, 404, 269, ocean)
        for (let k = 0; k < 24; k++) {
          g.save()
          g.translate(164, 404)
          g.rotate(-0.5 + k * 0.103)
          let d = 147 + rnd() * 101
          rect(-9, -d, 16, d - 47, ink)
          rect(-6, -d + 8, 4, d - 80, k % 3 ? honey : red)
          g.restore()
        }
        disc(164, 404, 163, ink)
        disc(164, 404, 154, blue)
        for (let k = 0; k < 27; k++) disc(46 + 296 * rnd(), 122 + 332 * rnd(), rnd() * 2 + 1, cream)
        disc(309, 179, 32, honey)
        g.save()
        g.translate(178, 270)
        g.rotate(-0.296)
        poly(cream, [-124, -14], [-38, -13], [92, -27], [133, -3], [99, 15], [-118, 17])
        poly(red, [-122, 3], [-63, 6], [103, -1], [83, 13], [-112, 17])
        poly(orange, [-129, -54], [-86, -53], [-41, 0.5], [-111, 0.5])
        poly(cream, [-64, 1], [43, 1], [-43, 73], [-92, 73])
        for (let i = 0; i < 6; i++) disc(i * 21 - 32, -7, 5, ink)
        g.restore()
      } else if (i === 1) {
        rect(0, 0, w, h, honey)
        disc(119, 192, 53, cream)
        for (let y = 0; y < 7; y++)
          curve(192, 431, 7, [120, 142, 164, 186, 208, 230, 252][y], [pi, 2 * pi], red)
        rect(31, 369, 360, 151, ink)
        poly(cream, [40, 478], [392, 372], [394, 431], [81, 501])
        for (let [x, y, r, c] of [
          [114, 342, 54, ocean],
          [193, 377, 76, red],
          [266, 322, 46, orange],
          [292, 388, 40, blue],
        ]) {
          disc(x + 7, y + 3, r, ink)
          disc(x, y, r, c)
          curve(x, y, 4, r * 0.761, [3.14, 4.719], cream)
        }
      } else {
        rect(0, 50, w, h, ink)
        disc(251, 251, 82, honey)
        for (let k = 0; k < 24; k++) {
          let x = 37 + k * 17,
            h = 43 + rnd() * 91
          rect(x, 359 - h, 18, h, ocean)
          rect(x, 359 - h, 4, h, blue)
          if (k % 3) rect(x + 9, 362 - h, 4, h * 0.73, k % 2 ? aqua : orange)
        }
        rect(37, 330, 340, 149, blue)
        disc(128, 342, 85, ink)
        disc(286, 342, 85, ink)
        disc(128, 342, 69, ocean)
        disc(286, 342, 69, ocean)
        rect(35, 251, 361, 25, ink)
        for (let k = 0; k < 37; k++) rect(35 + 10 * k, 242, 5, 11, cream)
        rect(35, 366, 361, 135, ocean)
        for (let k = 0; k < 23; k++)
          rect(201 + rnd() * 66, 361 + 5 * k, 12 + 71 * rnd(), 3, k % 5 ? honey : orange)
      }
      g.restore()
      text(['FILM 01', 'FILM 02', 'FILM 03'][i], 208, 525, 'bold 26px monospace', cream, 175, 7)
      text('LUCENT    /    BELLWETHER', 208, 566, 'bold 15px Arial', cream, 315, 2)
    })
  }
  plate('counter', ink, (w, h) => {
    edge(chrome, 8, 2)
    edge(chrome, 15, 1)
    iris(105, 106, 69, true)
    text('Photo walks', 485, 106, 'italic bold 83px Georgia', cream, 562)
    text('ASK  HERE  FOR  A  MAP', 481, 161, 'bold 25px Arial', chrome, 556, 5)
  })
  plate('rewind', paper, () => {
    edge(ink, 8, 2)
    text('DEVELOP & PRINT', 256, 92, 'bold 47px Arial', ink, 446, 1)
    text('35  /  120  /  LARGE FORMAT', 256, 153, 'bold 22px monospace', red, 412, 1)
  })
  plate('filmBack', paper, () => {
    rect(0, 0, 288, 51, red)
    text('LUCENT  400', 144, 40, 'bold 30px Arial', cream, 219, 3)
    for (let i = 0; i < 4; i++) rect(23, 66 + i * 13, 187 + rnd() * 72, 5, ink)
    for (let i = 0; i < 56; i++) rect(27 + i * 4, 136, 1 + rnd() * 2.7, 53, ink)
  })
  plate('brand', blue, () => {
    text('Lucent', 224, 132, 'italic bold 128px Georgia', cream, 387)
  })
  plate('focuser', coal, () => {
    for (let i = 0; i < 24; i++) rect(11 + 14 * i, 12, 2, i % 4 ? 23 : 48, chrome)
    text('1.4   2   2.8   4   5.6   8   11', 176, 94, 'bold 21px Arial', cream, 314)
    text('50 mm     /     A', 176, 157, 'bold 31px Arial', honey, 285)
  })
  const image = g.getImageData(0, 0, c.width, c.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const v = (rnd() + rnd() - 1) * 8 + (rnd() < 0.001 ? 73 : 0)
    for (let k = 0; k < 3; k++) image.data[i + k] += v
  }
  g.putImageData(image, 0, 0)
  return c.toDataURL('image/webp', 0.851).split(',')[1]
}
const browser = await chromium.launch(launchOptions())
try {
  const tab = await browser.newPage()
  const bytes = Buffer.from(await tab.evaluate(engrave, cards), 'base64')
  fs.writeFileSync(process.argv[2] || 'assets/lucent.webp', bytes)
  console.log('Lucent', bytes.length)
} finally {
  await browser.close()
}
