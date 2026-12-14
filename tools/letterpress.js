import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'

import { editions } from './smallPress.js'
import { prints } from '../src/bell/press.js'
function letterpress(prints) {
  const c = document.createElement('canvas')
  c.width = 4096
  c.height = 2048
  const g = c.getContext('2d', { willReadFrequently: true })
  let state = 7936
  function rnd() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  function rect(x, y, w, h, col) {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const tau = Math.PI * 2
  function line(col, w, ...points) {
    g.beginPath()
    for (const [a, b] of points) g.lineTo(a, b)
    g.strokeStyle = col
    g.lineWidth = w
    g.stroke()
  }
  function polygon(col, ...points) {
    g.beginPath()
    for (const [a, b] of points) g.lineTo(a, b)
    g.closePath()
    g.fillStyle = col
    g.fill()
  }
  function oval(x, y, w, h, col, a = 0) {
    g.fillStyle = col
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, tau)
    g.fill()
  }
  function text(title, x, y, font, col, w, align = 'center') {
    g.font = font
    g.textAlign = align
    g.fillStyle = col
    g.fillText(title, x, y, w)
  }
  function gradient(x, y, u, v, palette) {
    const f = g.createLinearGradient(x, y, u, v)
    palette.forEach((h, i) => f.addColorStop(i / (palette.length - 1), h))
    return f
  }
  function star(x, y, n, r, ratio, a, color) {
    let p = []
    for (let i = 0; i < 2 * n; i++) {
      const k = a + (i * tau) / (2 * n),
        d = i % 2 ? ratio * r : r
      p.push([x + d * Math.cos(k), y + d * Math.sin(k)])
    }
    polygon(color, ...p)
  }
  const blue = '#173949',
    teal = '#12554d',
    claret = '#7d2732',
    rust = '#a44727',
    fir = '#113c35',
    green = '#317567',
    gold = '#dfad62',
    sun = '#ffca51',
    white = '#fff7dc',
    cream = '#f2e4c4',
    ink = '#132322',
    black = '#101c1d',
    sky = '#7db5c6',
    red = '#e54f27',
    sand = '#b2a575',
    hot = '#ff7841',
    dusk = '#3d625b'
  const serif = '"C059","Bitstream Charter",Georgia,serif',
    sans = '"Liberation Sans",Arial,sans-serif',
    mono = '"DejaVu Sans Mono",monospace'
  const centre = (t, h, font, col, width) => text(t, 0, h, font, col, width)
  const disc = (r, col) => oval(0, 0, r, r, col)
  const ring = (r, col, w) => {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    g.stroke()
  }
  const around = (n, f) => {
    for (let i = 0; i < n; i++) {
      g.save()
      g.rotate((tau * i) / n)
      f(i)
      g.restore()
    }
  }
  function rules(x, y, w, h, col, sw) {
    g.strokeStyle = col
    g.lineWidth = sw
    g.strokeRect(x + sw * 0.5, y + sw * 0.5, w - sw, h - sw)
  }
  function piece(key, background, paint) {
    g.save()
    const [x, y, w, h] = prints[key]
    g.translate(x, y)
    rect(0, 0, w, h, background)
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    paint(w, h)
    g.restore()
  }
  function emblem(x, y, size, c, gilt) {
    g.save()
    g.translate(x, y)
    g.scale(size / 200, size / 200)
    ring(88, c, 5)
    ring(98, c, 1.9)
    ring(66, gilt, 2.7)
    for (let k of [-1, 1]) {
      g.save()
      g.scale(k, 1)
      for (let i = 0; i < 3; i++) {
        let u = i * 22
        polygon(
          gilt,
          [12 + u, 26 - i * 5],
          [12 + u, -19 - i * 12],
          [18 + u, -24 - i * 12],
          [18 + u, 27 - i * 6],
        )
        oval(21 + u, -11 - i * 12, 8, 17, c, 0.631)
        oval(12 + u, -9 - i * 12, 6, 13, c, -0.819)
      }
      g.restore()
    }
    polygon(c, [-53, 20], [0, 36], [53, 20], [51, 31], [0, 49], [-51, 31])
    star(0, -46, 8, 22, 0.342, 0, gilt)
    ring(76, gilt, 2.2)
    g.restore()
  }
  piece('dial', cream, () => {
    g.translate(512, 512)
    const face = g.createRadialGradient(-48, -79, 1, 0, 0, 511)
    face.addColorStop(0, '#fffbe9')
    face.addColorStop(0.75, '#fff5d9')
    face.addColorStop(0.91, '#f5e7c2')
    face.addColorStop(0.974, '#dfcda4')
    face.addColorStop(1, '#806142')
    disc(516, face)
    for (let [r, w, col] of [
      [493, 4, ink],
      [482, 2, ink],
      [430, 6, ink],
      [424, 2, rust],
      [294, 4, blue],
      [288, 2, rust],
      [248, 1, sand],
      [111, 4, gold],
      [103, 2, sand],
    ])
      ring(r, col, w)
    around(240, (i) => {
      if (i % 4 === 0) return
      line('#7b7356', 1.91, [0, -481], [0, -468])
    })
    around(60, (i) => {
      if (i % 5 === 0) {
        polygon(black, [-12, -483], [0, -491], [12, -483], [7, -433], [-7, -433])
        polygon(gold, [0, -480], [5, -464], [0, -449], [-5, -464])
        polygon(black, [0, -318], [-9, -299], [9, -299])
      } else {
        rect(-3.5, -481, 7, 39, black)
        oval(0, -308, 3, 3, blue)
      }
    })
    const numerals = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
    numerals.forEach((n, i) => {
      const x = 361 * Math.sin((i * tau) / 12),
        y = -361 * Math.cos((i * tau) / 12)
      text(n, x, y + 32, 'bold 110px ' + serif, ink, 131)
    })
    around(24, () => {
      polygon('#d1ba80', [0, -244], [3, -159], [0, -147], [-3, -159])
    })
    disc(213, '#fff5de')
    emblem(0, -185, 89, teal, rust)
    centre('BELLWETHER', -101, 'bold 39px ' + serif, ink, 336)
    centre('S T A T I O N   T I M E', -73, 'bold 18px ' + sans, blue, 241)
    ring(42, gold, 3)
    g.translate(0, 208)
    disc(76, '#ffefc6')
    ring(76, ink, 3.3)
    ring(65, rust, 1.7)
    around(60, (i) => rect(i % 5 ? -1 : -2, -74, i % 5 ? 2 : 4, i % 5 ? 6 : 14, ink))
    for (let i = 0; i < 4; i++) {
      const x = 44 * Math.sin((i * tau) / 4),
        y = -44 * Math.cos((i * tau) / 4)
      text(String(i ? i * 15 : 60), x, y + 7, 'bold 22px ' + sans, ink, 47)
    }
  })
  function cabinet(w, h, bg, fg, accent, border = true) {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#00000055')
    gr.addColorStop(0.16, '#ffffff13')
    gr.addColorStop(0.61, '#00000008')
    gr.addColorStop(0.968, '#00000021')
    rect(0, 0, w, h, gr)
    if (border) {
      rules(12, 12, w - 24, h - 24, accent, 4)
      rules(20, 20, w - 40, h - 40, accent, 1.3)
      for (const x of [31, w - 31])
        for (const y of [31, h - 31]) {
          oval(x, y, 6.7, 6.7, black)
          oval(x - 1, y - 1, 6.1, 6.1, accent)
          line(bg, 1.8, [x - 4, y - 3], [x + 2, y + 2])
        }
    }
  }
  function station(key, word, small, base, fg) {
    piece(key, base, (w, h) => {
      cabinet(w, h, base, fg, gold)
      emblem(165, 124, 163, fg, gold)
      emblem(w - 165, 124, 163, fg, gold)
      g.translate(w * 0.5, 0)
      centre(word, 155, 'bold 129px ' + serif, fg, w - 579)
      centre(small, 202, 'bold 25px ' + sans, gold, w - 751)
      for (const k of [-1, 1]) {
        line(gold, 3, [k * 391, 193], [k * 764, 193])
        star(k * 382, 193, 4, 9, 0.458, 0, gold)
      }
    })
  }
  station(
    'name',
    'B E L L W E T H E R',
    'M E R I D I A N     •     C E N T R A L    S T A T I O N',
    fir,
    white,
  )
  station(
    'garden',
    'P A L M     C O U R T',
    'C I T Y   O F   B E L L W E T H E R    /   E S T .   0 3 4',
    blue,
    cream,
  )
  function board(key, str, sub, badge, bg, fg, bcol) {
    piece(key, bg, (w, h) => {
      cabinet(w, h, bg, fg, gold)
      oval(127, 121, 78, 78, bcol)
      if (badge === '↗') {
        line(bg, 12, [97, 156], [157, 96], [107, 96])
        line(bg, 12, [157, 91], [157, 147])
      } else text(badge, 127, 157, 'bold 103px ' + sans, bg, 128)
      text(str, 247, 127, 'bold 76px ' + sans, fg, w - 292, 'left')
      text(sub, 251, 187, 'bold 34px ' + sans, '#e4dac3', w - 291, 'left')
    })
  }
  board('platform', 'Lakeside line', 'Streetcar   /   North Gate   /   The Quays', '1', blue, white, sun)
  board('gallery', 'Upper gallery', 'Botanical rooms   /   Terraces   /   Café', '↗', teal, white, gold)
  board('bridge', 'Bellwether Central', 'Exchange Square   •   Garden entrance', 'B', fir, white, cream)
  board('falls', 'South entrance', 'Market   /   Exchange Square   /   Taxis', '↓', blue, white, gold)
  function banner(key, bg, fg, t, small, font) {
    piece(key, bg, (w, h) => {
      cabinet(w, h, bg, fg, fg)
      g.translate(w * 0.5, 0)
      centre(t, 144, font || 'bold 119px ' + serif, fg, w - 153)
      centre(small, 202, 'bold 33px ' + sans, fg, w - 164)
      for (let k of [-1, 1]) star(k * (w * 0.5 - 62), 122, 8, 19, 0.321, 0, fg)
    })
  }
  banner('shop', claret, cream, 'LUNA   &   CO.', 'COFFEE    •    MILK BREAD    •    PATISSERIE')
  banner(
    'news',
    teal,
    white,
    'THE   DAILY   ARC',
    'NEWSPAPERS    •    MAPS    •    POSTCARDS',
    'bold 114px ' + sans,
  )
  banner('fruit', rust, white, 'O R C H A R D', 'L A K E   G R O W E R S      /      B A Y   1 2')
  banner('books', blue, gold, 'M A R I N E R', 'FINE BOOKS    •    SECOND HAND    •    PRINTS')
  banner('ticket', blue, cream, 'LINE  1', 'PLATFORM', 'bold 98px ' + sans)
  banner('railEast', fir, white, 'NORTH', 'VIA  MARKET', 'bold 88px ' + sans)
  banner('railWest', fir, white, 'SOUTH', 'TOWN  CENTRE', 'bold 88px ' + sans)
  banner('cafe', cream, rust, 'CAFÉ', 'L U N A   &   C O .', 'italic bold 104px ' + serif)

  function caption(head, body, stem, bg, fg) {
    rect(0, 517, 512, 251, bg)
    text(stem, 256, 569, 'bold 22px ' + sans, fg, 414)
    text(head, 256, 657, 'bold 83px ' + serif, fg, 431)
    text(body, 256, 712, '21px ' + sans, fg, 431)
    rules(9, 9, 494, 750, fg, 6)
    rules(20, 20, 472, 728, fg, 1.5)
  }
  function hills(base, col, amplitude) {
    let pts = [[0, 532]]
    for (let i = 0; i <= 32; i++)
      pts.push([
        i * 16,
        base + amplitude * (0.59 * Math.sin(i * 0.5) + 0.24 * Math.cos(i * 1.11) + 0.34 * (rnd() - 0.5)),
      ])
    pts.push([512, 534])
    polygon(col, ...pts)
  }
  piece('portrait', sun, () => {
    for (let i = 0; i < 13; i++) {
      const y = 321 - i * 24
      rect(0, y, 512, 16 - i, '#e58537')
    }
    oval(157, 223, 116, 116, cream)
    hills(287, '#cb5531', 47)
    hills(321, '#833a33', 29)
    rect(0, 328, 512, 204, green)
    polygon(teal, [0, 392], [380, 369], [425, 396], [0, 419])
    polygon(dusk, [512, 396], [370, 425], [315, 455], [512, 474])
    for (let i = 0; i < 85; i++) {
      const x = rnd() * 512,
        y = 329 + rnd() * 184
      rect(x, y, rnd() * 75, 1 + rnd() * 3, y < 425 ? gold : sky)
    }
    for (let k = 0; k < 3; k++) {
      let x = k * 149 + 35,
        y = k * 31 + 346
      polygon(blue, [x - 19, y], [x + 65, y], [x + 82, y - 11], [x - 25, y - 11])
      polygon(white, [x, y - 14], [x, y - 88], [x + 51, y - 14])
      polygon(gold, [x - 3, y - 14], [x - 3, y - 69], [x - 19, y - 14])
    }
    for (let i = 0; i < 8; i++) {
      const x = 487 - 9 * i,
        y = 245 + 15 * i
      oval(x, y, 22, 69, blue, 0.22 + i * 0.26)
    }
    caption('The Quays', 'Sail in the evening light', 'L I N E   1    •    S T O P   0 5', blue, cream)
  })
  piece('visit', fir, () => {
    // Engraved oranges for the winter fair.
    for (let i = 0; i < 19; i++) {
      let t = 2.46 + i * 1.981,
        x = 256 + Math.cos(t) * 211,
        y = 292 + Math.sin(t) * 176
      oval(x, y, 38, 115, i % 2 ? green : '#3d6550', t)
      line(
        sand,
        1.7,
        [x - 103 * Math.sin(t), y + 103 * Math.cos(t)],
        [x + 103 * Math.sin(t), y - 103 * Math.cos(t)],
      )
    }
    for (let [x, y, r] of [
      [179, 307, 121],
      [332, 366, 103],
      [292, 172, 95],
    ]) {
      oval(x, y, r, r, r > 100 ? '#eb7a23' : '#ffa324')
      for (let i = 0; i < 2500; i++) {
        const t = rnd() * tau,
          s = Math.sqrt(rnd())
        oval(x + s * r * Math.sin(t), y + s * r * Math.cos(t), 0.9, 1, t > 3 ? sun : rust)
      }
      oval(x - 12, y - r + 15, 14, 11, teal)
      oval(x - 57, y - r - 8, 26, 62, green, -1.167)
    }
    caption(
      'Citrus Fair',
      'Palm Court    •    Open all day',
      'M A R K E T   S A T U R D A Y',
      cream,
      claret,
    )
  })
  piece('rail', sky, () => {
    oval(348, 127, 82, 82, white)
    hills(194, green, 77)
    hills(234, fir, 28)
    for (let x = 253; x < 540; x += 17) {
      const y = 249 + rnd() * 87
      rect(x, y - 137, 8, 172, dusk)
      for (let i = 0; i < 4; i++) oval(x, y - 22 - i * 34, 32, 40, green)
    }
    rect(0, 333, 512, 195, '#ce9543')
    for (let s of [34, 176]) polygon(black, [s, 392], [s + 18, 392], [s + 137, 522], [s + 102, 522])
    polygon(fir, [75, 389], [399, 366], [419, 405], [393, 432], [89, 418])
    polygon('#c15d2c', [103, 166], [436, 193], [423, 392], [81, 412])
    rect(49, 155, 254, 248, claret)
    rect(49, 155, 254, 43, cream)
    rect(53, 198, 246, 154, '#e16c36')
    for (let i = 0; i < 3; i++) {
      rect(65 + i * 75, 216, 66, 92, blue)
      rect(65 + i * 75, 216, 63, 6, white)
      polygon(sky, [68 + i * 75, 220], [118 + i * 75, 220], [69 + i * 75, 273])
    }
    for (let i = 0; i < 4; i++) rect(320 + i * 28, 223, 22, 75, fir)
    rect(44, 310, 259, 11, gold)
    rect(54, 376, 244, 9, cream)
    text('BELLWETHER', 175, 186, 'bold 25px ' + sans, fir, 195)
    for (let x of [79, 269]) oval(x, 351, 16, 16, white)
    oval(174, 342, 25, 25, fir)
    text('1', 174, 355, 'bold 38px ' + sans, white)
    for (let y of [125, 145]) line(black, 5, [112, y], [238, 22], [368, y])
    rect(0, 25, 512, 4, blue)
    caption('All aboard', 'Home by way of the lake', 'B E L L W E T H E R    T R A N S I T', claret, cream)
  })
  piece('route', cream, () => {
    rules(10, 10, 492, 748, teal, 6)
    rect(14, 14, 484, 127, teal)
    text('Lakeside line', 42, 81, 'bold 52px ' + sans, white, 328, 'left')
    text('Continuous loop    •    Via the lake', 46, 119, '21px ' + sans, cream, 421, 'left')
    oval(434, 70, 41, 41, sun)
    text('1', 434, 93, 'bold 64px ' + sans, ink)
    const stops = [
      'Bellwether Central',
      'North Gate',
      'Glass Market',
      'Basin Bridge',
      'The Quays',
      'Foundry Lane',
      'Mill Park',
      'Exchange Square',
    ]
    line(rust, 13, [72, 177], [72, 616])
    for (let i = 0; i < stops.length; i++) {
      let y = i * 61 + 194
      oval(72, y, 22, 22, rust)
      oval(72, y, 15, 15, white)
      text('' + (i + 1), 72, y + 9, 'bold 24px ' + sans, rust)
      text(stops[i], 117, y + 12, 'bold 32px ' + sans, ink, 329, 'left')
      if (i < 7) line(sand, 1.7, [113, y + 31], [462, y + 31])
    }
    rect(14, 663, 484, 91, teal)
    text('Travel is free   •   Board at a stop', 256, 703, 'bold 24px ' + sans, white, 440)
    text('B E L L W E T H E R    T R A N S I T', 256, 733, '17px ' + sans, cream)
  })
  window.editions({
    g,
    rnd,
    rect,
    line,
    polygon,
    oval,
    text,
    gradient,
    star,
    disc,
    ring,
    centre,
    around,
    rules,
    piece,
    emblem,
    tau,
    blue,
    teal,
    claret,
    rust,
    fir,
    green,
    gold,
    sun,
    white,
    cream,
    ink,
    black,
    sky,
    red,
    sand,
    hot,
    dusk,
    serif,
    sans,
    mono,
  })
  const pixels = g.getImageData(0, 0, c.width, c.height)
  for (let k = 0; k < pixels.data.length; k += 4) {
    const x = (k / 4) % c.width,
      y = Math.floor(k / (4 * c.width))
    let q = (rnd() + rnd() - 1) * 7.6
    q += (Math.sin(y * 0.331 + x * 0.012) + Math.sin(x * 0.12 + y * 0.39)) * 1.1
    if (rnd() < 0.00071) q -= rnd() * 84
    if (y > 1024 && x < 2048) q *= 1.27
    for (let j = k; j < k + 3; j++) pixels.data[j] += q
  }
  g.putImageData(pixels, 0, 0)
  return c.toDataURL('image/webp', 0.856).split(',')[1]
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: 'window.editions=' + editions.toString() })
  const file = Buffer.from(await page.evaluate(letterpress, prints), 'base64')
  fs.writeFileSync(process.argv[2] || 'assets/letterpress.webp', file)
  console.log('New plates', file.length)
} finally {
  await browser.close()
}
