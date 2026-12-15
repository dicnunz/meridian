import { jackets } from '../../src/borough/stores/titles.js'
// Colour lithographs for the stock in the open shops. Draw once at
// print scale and filter down. Every motif and name is local to Meridian.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { writeFileSync } from 'node:fs'

function drawAtlas({ jackets, quality = 0.917, scale = 3 }) {
  let src = document.createElement('canvas')
  const side = 2048
  const height = 2304
  src.width = side * scale
  src.height = height * scale
  const g = src.getContext('2d', { alpha: false })
  g.scale(scale, scale)
  const serif = '"C059","Latin Modern Roman",serif',
    roman = '"Nimbus Roman",serif',
    deco = '"URW Gothic",sans-serif',
    narrow = '"Nimbus Sans Narrow",sans-serif',
    bold = '"DejaVu Sans Condensed",sans-serif',
    classic = '"P052",serif',
    sans = '"Nimbus Sans",sans-serif',
    mono = '"DejaVu Sans Mono",monospace',
    book = '"URW Bookman",serif'
  let state = 42
  const rnd = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const { floor, PI, cos, sin, min, max, round } = Math
  const tau = PI * 2,
    north = '#14394a',
    midnight = '#11262e',
    rust = '#b24632',
    ruby = '#913131',
    lemon = '#ffd260',
    forest = '#244f42',
    sage = '#618577',
    oat = '#f4e5bf',
    wheat = '#eabd77',
    bone = '#fff5d5',
    snow = '#fffff1',
    jet = '#191b1d',
    blue = '#32577e',
    teal = '#417f83',
    peach = '#f5b382',
    amber = '#e3883f',
    violet = '#56416d'
  function at(x, y, a, paint) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    paint()
    g.restore()
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function rule(x, y, w, h, c, t = 1) {
    g.strokeStyle = c
    g.lineWidth = t
    g.strokeRect(x, y, w, h)
  }
  function oval(x, y, w, h, c, t = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, tau)
    if (t) {
      g.lineWidth = t
      g.strokeStyle = c
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  function dot(x, y, r, c, t = 0) {
    oval(x, y, r, r, c, t)
  }
  function path(c, t, ...pts) {
    g.beginPath()
    for (let p of pts) g.lineTo(...p)
    if (t) {
      g.strokeStyle = c
      g.lineWidth = t
      g.stroke()
    } else {
      g.fillStyle = c
      g.closePath()
      g.fill()
    }
  }
  function text(str, x, y, h, w, c = jet, font = serif, weight = 700, spacing = 0, italic = false) {
    g.font = (italic ? 'italic ' : '') + weight + ' ' + h + 'px ' + font
    g.letterSpacing = spacing + 'px'
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    const m = g.measureText(str)
    const dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5
    const sy = (h * 0.762) / max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
    at(x, y, 0, () => {
      g.scale(1, sy)
      g.fillStyle = c
      g.fillText(str, spacing * 0.39, dy, w)
    })
  }
  function star(x, y, r, n, c, ratio = 0.43) {
    const pts = []
    for (let i = 0; i < 2 * n; i++) {
      let d = i % 2 ? r * ratio : r,
        t = (i * PI) / n
      pts.push([x + d * sin(t), y - d * cos(t)])
    }
    path(c, 0, ...pts)
  }
  function rays(x, y, n, inner, outer, col, w, shift = 0) {
    for (let i = 0; i < n; i++)
      at(x, y, shift + (tau * i) / n, () => rect(-w * 0.5, inner, w, outer - inner, col))
  }
  function seal(x, y, r, c, d, label) {
    star(x, y, r, 24, c, 0.924)
    dot(x, y, r * 0.805, d)
    dot(x, y, r * 0.699, c, 0.77)
    if (label) text(label, x, y, r * 0.83, r * 1.23, c, serif, 700, 0.41)
    else star(x, y, r * 0.55, 6, c, 0.43)
  }
  function tile(id, col, paint) {
    state = 17 + id * 5719
    at((id % 8) * 256, floor(id / 8) * 256, 0, () => {
      g.beginPath()
      g.rect(0, 0, 256, 256)
      g.clip()
      rect(0, 0, 256, 256, col)
      paint?.()
    })
  }
  // Vector print series. Each plate has a different horizon and
  // foreground, sharing scenery with a few of the book jackets.
  function scene(x, y, w, h, k) {
    g.save()
    g.translate(x, y)
    g.scale(w / 240, h / 196)
    g.beginPath()
    g.rect(0, 0, 240, 196)
    g.clip()
    const [dark, mid, step, glow, sky, disc, plane] = [
      [midnight, '#1c4559', teal, '#8ab5b4', '#144366', lemon, bone],
      [forest, '#47826a', '#c1c578', '#ffdf84', '#92c8c2', '#ff8240', rust],
      ['#432638', '#914238', '#de6c42', '#f5b98c', '#f5dfb1', rust, bone],
      ['#1a3349', blue, '#578ab3', '#bcddd5', '#7ba2c0', snow, wheat],
      [jet, '#604548', '#d37c4e', '#e8c684', '#ce7e61', lemon, midnight],
      ['#0d3b32', forest, '#68935c', '#d5dfac', '#aad3c8', bone, '#d3664f'],
      [midnight, ruby, '#bc6552', '#eca784', '#9c4c39', bone, lemon],
      ['#181a32', violet, '#a4637b', '#ed9b78', '#483c6f', lemon, oat],
    ][k % 8]
    const fade = g.createLinearGradient(0, 0, 0, 154)
    fade.addColorStop(0, sky)
    fade.addColorStop(0.88, glow)
    rect(0, 0, 240, 196, fade)
    if (k % 8 === 0 || k % 8 === 7) {
      for (let i = 0; i < 130; i++) dot(rnd() * 240, rnd() * 89, 0.15 + rnd() * 0.8, bone)
      for (let i = 0; i < 7; i++) star(rnd() * 240, rnd() * 78, 2 + rnd() * 3, 4, bone, 0.182)
    }
    let sx = 53 + 143 * rnd(),
      sy = 43 + 26 * rnd(),
      rad = 22 + 17 * rnd()
    dot(sx, sy, rad, disc)
    if (k % 8 === 0) {
      at(sx, sy, -0.36, () => {
        g.beginPath()
        g.ellipse(0, 0, rad * 1.91, rad * 0.318, 0, -0.48, PI + 0.66)
        g.lineWidth = 4
        g.strokeStyle = '#d79a56'
        g.stroke()
        g.beginPath()
        g.ellipse(0, 0, rad * 2.11, rad * 0.36, 0, -0.614, PI + 0.76)
        g.lineWidth = 1.4
        g.strokeStyle = disc
        g.stroke()
      })
    } else
      for (let i = 0; i < 13; i++) {
        let x = rnd() * 240,
          y = rnd() * 83 + 19,
          r = 8 + 24 * rnd()
        g.globalAlpha = 0.42
        oval(x, y, r, 0.36 + rnd() * 1.2, bone)
        g.globalAlpha = 1
      }
    for (let i = 0; i < 4; i++) {
      let points = [[0, 196]],
        t = rnd() * tau
      for (let j = 0; j < 48; j++) {
        let x = j * 5.3
        let u = sin(0.039 * x + t) * 19 + sin(0.057 * x - t) * 9 + cos(0.093 * x + t) * 8
        points.push([x, 91 + i * 19 + u * (1 - i * 0.174) + rnd() * 5])
      }
      points.push([240, 196])
      path([glow, step, mid, dark][i], 0, ...points)
    }
    function cypress(x, y, w, h, colour) {
      rect(x - w * 0.086, y - h * 0.408, w * 0.172, h * 0.49, colour)
      const pts = []
      for (let j = 0; j <= 34; j++) {
        let t = (j * tau) / 34
        let q = 0.89 + rnd() * 0.21
        pts.push([x + w * sin(t) * q * (1 + 0.411 * cos(t)), y - 0.561 * h + 0.484 * h * cos(t)])
      }
      path(colour, 0, ...pts)
    }
    function cottage(x, y, w) {
      let a = 0.714 * w
      rect(x - w * 0.5, y - a, w, a, plane)
      path(
        glow,
        0,
        [x + 0.48 * w, y],
        [x + 0.48 * w, y - a],
        [x + 0.81 * w, y - 1.361 * a],
        [x + 1.28 * w, y - a],
        [x + 1.28 * w, y],
      )
      path(
        mid,
        0,
        [x - 0.611 * w, y - a],
        [x - 0.192 * w, y - 1.36 * a],
        [x + 0.82 * w, y - 1.36 * a],
        [x + 0.478 * w, y - a],
      )
      for (let j = 0; j < 3; j++)
        rect(x - w * 0.358 + j * 0.276 * w, y - a * 0.717, w * 0.116, a * 0.297, dark)
      rect(x + 0.769 * w, y - a * 0.696, 0.186 * w, a * 0.697, dark)
    }
    const a = k % 8
    if (a === 1 || a === 5) {
      for (let j = 0; j < 14; j++) {
        let x = 127 + (j - 7) * 18,
          y = 153 + sin(j * 0.67) * 14
        path(j % 3 ? step : mid, 0, [x, y], [(x - 127) * 2.42 + 127, 196], [(x - 127) * 2.42 + 121, 196])
      }
      for (let j = 0; j < 5; j++) cypress(41 + j * 38, 138, 4 + rnd() * 6, 27 + rnd() * 57, dark)
      cottage(98, 146, 23)
      cottage(65, 154, 29)
      if (a === 1)
        for (let i = 0; i < 7; i++) {
          let x = rnd() * 74 - 18,
            y = rnd() * 56
          at(x, y, rnd() * 1.82, () => {
            oval(-3, -2, 30, 11, dark)
            oval(2, -13, 20, 8, mid)
            dot(11, 11, 12, amber)
            dot(13, 12, 11, '#ffb83e')
          })
        }
    } else if (a === 4 || a === 2 || a === 6) {
      let y = 142
      rect(-5, y, 250, 7, midnight)
      for (let i = -1; i < 6; i++) {
        let x = i * 48
        rect(x, y + 6, 8, 52, midnight)
        path(midnight, 0, [x, y + 7], [x - 10, y], [x + 18, y], [x + 8, y + 17], [x, y + 17])
        dot(x + 28, y + 26, 20, midnight, 6)
        rect(x + 7, y + 27, 42, 22, dark)
      }
      let bx = a === 2 ? 35 : 111
      for (let j = 0; j < 4; j++) {
        let x = bx + 55 * j
        rect(x, y - 23, 53, 21, dark)
        rect(x + 2, y - 20, 49, 14, plane)
        for (let e = 0; e < 5; e++) rect(x + 5 + 9 * e, y - 18, 6, 8, midnight)
        dot(x + 9, y - 2, 3, dark)
        dot(x + 44, y - 2, 3, dark)
      }
      for (let i = 0; i < 5; i++) {
        let x = 10 + i * 62
        rect(x, y - 38, 1.8, 38, dark)
        path(dark, 1.1, [x, y - 35], [x + 21, y - 30], [x + 39, y - 30], [x + 62, y - 35])
      }
      for (let j = 0; j < 5; j++) cypress(215 + j * 8, 192, 6, 48 + rnd() * 77, dark)
      if (a === 4) {
        let x = 65,
          y = 55
        at(x, y, -0.21, () => {
          path(dark, 0, [-35, 0], [17, -3], [33, 1], [-31, 5], [-41, -9], [-36, -9])
          path(dark, 0, [5, 0], [-16, 20], [-9, 21], [15, 0], [-16, -18], [-23, -17])
        })
      }
    } else {
      rect(0, 133, 240, 63, mid)
      for (let i = 0; i < 121; i++) {
        let x = rnd() * 240,
          y = 133 + rnd() * 64
        oval(x, y, 3 + 12 * rnd(), 0.192 + rnd() * 0.75, Math.abs(x - sx) < 20 ? disc : i % 3 ? step : dark)
      }
      for (let i = 0; i < 3; i++) {
        const x = 47 + 66 * i + rnd() * 31,
          y = 141 + rnd() * 24,
          s = 9 + 23 * rnd()
        path(
          dark,
          0,
          [x - 0.61 * s, y],
          [x + 0.56 * s, y],
          [x + 0.43 * s, y + s * 0.131],
          [x - 0.41 * s, y + s * 0.16],
        )
        rect(x, y - s * 1.19, 0.813, s * 1.19, dark)
        path(bone, 0, [x - 1, y - s * 1.12], [x - 1, y - 0.086 * s], [x - 0.492 * s, y - 0.086 * s])
        path(plane, 0, [x + 1, y - 0.893 * s], [x + 1, y - 0.097 * s], [x + 0.399 * s, y - 0.097 * s])
      }
      for (let j = 0; j < 12; j++) cypress(j * 5 - 10, 195, 6, 20 + rnd() * 93, dark)
      path(dark, 0, [0, 148], [54, 176], [131, 194], [240, 181], [240, 198], [0, 198])
    }
    // Screened dot colour and horizontal keyline at the foot.
    g.globalAlpha = 0.102
    for (let i = 0; i < 920; i++) rect(rnd() * 240, rnd() * 196, rnd() * 4 + 0.5, 0.636, i % 2 ? bone : jet)
    g.restore()
  }
  const titles = [
    ['The Half-Light', 'C. Rist', north, lemon],
    ['Citrus of the Ridge', 'J. Weir', forest, oat],
    ['Under the Arch', 'Emil Llull', rust, bone],
    ['The Blue Mile', 'Isola Klein', blue, bone],
    ['Aerial Survey', 'Survey Office', oat, rust],
    ['The Green Room', 'May Leung', sage, bone],
    ['Rail Review', 'L. Imani', ruby, oat],
    ['Palm Court Songs', 'Etta Rowan', violet, wheat],
    ['The Night Watch', 'Mara Tan', midnight, bone],
    ['The Kitchen Garden', 'Lou Adler', oat, forest],
    ['A City in Brass', 'N. S. Wells', '#9e7538', bone],
    ['Field Guide to Birds', 'T. Dore', teal, bone],
    ['Rim Atlas', 'R. Valdés', rust, lemon],
    ['Glass & Growth', 'Ida Lee', oat, north],
    ['The Last Train', 'S. Ward', jet, wheat],
    ['Twelve Sonatas', 'P. Kay', peach, midnight],
  ]
  for (let i = 0; i < 16; i++) {
    const [title, author, bg, pen] = titles[i]
    const wide = i % 4 === 0,
      pale = bg === oat || bg === peach
    const accent = pale ? ruby : i % 3 === 0 ? peach : wheat
    const font = [serif, book, classic, narrow, roman, deco, bold, classic][i % 8]
    tile(i, bg, () => {
      // Cover [8,8 .. 182,248]. Spine [194,8 .. 248,248].
      const x = 95
      const strips = title.length > 12
      const words = title.split(' ')
      let tie = strips ? words.length - 1 : words.length
      if (words.length === 4) tie = 2
      rule(12, 12, 166, 232, accent, 1.8)
      rule(16, 16, 158, 224, accent, 0.73)
      const first = words.slice(0, tie).join(' ')
      const second = words.slice(tie).join(' ')
      let type = i % 3 === 0 ? (t) => t.toUpperCase() : (t) => t
      text(type(first), x, strips ? 39 : 48, 26, 143, pen, font, 700, 0.382)
      if (second) text(type(second), x, 64, 25, 141, pen, font, 700, 0.638)
      const y = strips ? 87 : 74
      scene(25, y, 140, 194 - y, i)
      rule(25, y, 140, 194 - y, accent, 1.3)
      if (i % 3 === 1) {
        rule(22, y - 3, 146, 200 - y, accent, 0.65)
        for (let s of [-1, 1]) dot(x + s * 73, y - 3, 2.37, accent)
      }
      text(author.toUpperCase(), x, 211, 12, 138, pen, i % 2 ? bold : serif, 700, 0.654)
      text('MERIDIAN PRESS', x, 229, 7.5, 127, accent, sans, 700, 2.11)
      // Spine can be read vertically among the stacked copies.
      for (let s of [198, 244]) rect(s, 10, 1.8, 235, accent)
      for (let y of [17, 43, 47, 209, 238]) rect(196, y, 50, 1.91, pen)
      seal(221, 30, 11, accent, bg, '' + (i + 1))
      at(221, 128, PI * 0.5, () => text(type(title), 0, 0, 23, 150, pen, font, 700, 0.333))
      text('MP', 221, 224, 17, 33, pen, book, 700, 0.411)
    })
  }
  const bottles = [
    ['BRIAR', 'ORCHARD • 08', oat, rust],
    ['Fern Hollow', 'DRY CIDER', forest, bone],
    ['GOLDEN HOUR', 'CITRUS PRESS', amber, jet],
    ['Ridgeline', 'PERRY • 11', ruby, bone],
    ['VALLEY', 'FARM BLEND', wheat, forest],
    ['PEAR & FIG', 'PRESSED', teal, oat],
    ['Red Leaves', 'LATE HARVEST', bone, ruby],
    ['ORIOLE', 'SPARKLING', midnight, lemon],
  ]
  const rolls = [
    ['LUCENT', '400', 'DAYLIGHT', amber, midnight],
    ['LUCENT', '200', 'SUNSET', rust, bone],
    ['ARGENT', '100', 'FINE GRAIN', oat, jet],
    ['NOCTURNE', '800', 'FAST COLOUR', midnight, lemon],
  ]
  for (let i = 0; i < 8; i++) {
    const [name, line, bg, pen] = bottles[i]
    tile(16 + i, bg, () => {
      for (let w of [10, 17, 21]) rule(w, w, 256 - 2 * w, 256 - 2 * w, pen, w === 10 ? 3 : 1)
      if (i % 2 === 0) {
        scene(39, 36, 178, 91, i)
        rule(39, 36, 178, 91, pen, 3)
        seal(198, 45, 19, pen, bg, 'B')
      } else {
        seal(128, 79, 49, pen, bg, name[0])
        for (let s of [-1, 1]) {
          for (let k = 0; k < 6; k++) {
            let x = 128 + s * (68 + 5 * cos(k))
            at(x, 48 + k * 12, s * (0.321 + 0.134 * k), () => oval(0, 0, 4, 11, pen))
          }
        }
      }
      text(name, 128, 151, 34, 188, pen, i % 2 ? book : narrow, 700, 0.852)
      text(line, 128, 188, 18, 184, pen, bold, 700, 1.286)
      rect(37, 207, 182, 1.73, pen)
      text('BELLWETHER   75 cl', 128, 221, 11, 179, pen, serif, 700, 1.42)
    })
  }
  for (let i = 0; i < 4; i++) {
    const [brand, speed, kind, bg, pen] = rolls[i]
    tile(24 + i, bg, () => {
      text(brand, 128, 40, 46, 207, pen, narrow, 700, 1.48)
      rect(0, 71, 256, 89, pen)
      text(speed, 103, 113, 81, 157, bg, bold, 700, -1.82)
      at(211, 115, -PI * 0.5, () => text('ISO', 0, 0, 23, 66, bg, bold, 700, 2.83))
      for (let m = 0; m < 12; m++) rect(7 + m * 21, 146, 11, 6, bg)
      text(kind, 128, 188, 24, 208, pen, sans, 700, 1.053)
      text('36 EXP   •   35 mm', 128, 222, 18, 186, pen, bold, 700, 1.223)
    })
  }
  // Cash register, till wings, exit plate and price strips
  tile(28, '#16271d', () => {
    for (let i = 0; i < 3; i++) {
      const y = 12 + 80 * i
      rule(8, y, 240, 72, wheat, 2.6)
      if (!i) {
        for (let j = 0; j < 5; j++) {
          let x = 45 + 36 * j
          rect(x - 16.3, y + 9, 33, 53, '#f5deb0')
          rect(x - 16.3, y + 36, 33, 2, wheat)
          if (j === 2) dot(x, y + 54, 4.59, jet)
          else text('0', x, y + 36, 43, 26, jet, mono, 700)
        }
      } else
        text(
          ['', 'WAY OUT', 'THANK YOU'][i],
          128,
          y + 35,
          41,
          211,
          i === 1 ? bone : wheat,
          i === 1 ? narrow : serif,
          700,
          2.24,
        )
    }
  })
  tile(29, oat, () => {
    for (let i = 0; i < 6; i++) {
      const y = 8 + 40 * i
      rule(9, y, 238, 36, ruby, 1.4)
      text(
        [
          'No. 16   /   12.50',
          'No. 23   /   14.00',
          'No. 39   /    8.50',
          'No. 45   /   21.00',
          'No. 61   /    6.50',
          'No. 74   /   17.00',
        ][i],
        128,
        y + 18,
        25,
        213,
        jet,
        roman,
        700,
        1.54,
      )
    }
  })
  tile(30, jet, () => {
    for (let i = 0; i < 4; i++) {
      let y = 8 + i * 60
      rule(9, y, 238, 55, wheat, 2)
      text(
        ['L U C E N T', 'ARGENT • IV', '100 / 35', 'Nº 28 • F 1.4'][i],
        128,
        y + 27,
        33,
        216,
        i < 2 ? bone : wheat,
        i < 2 ? serif : mono,
        700,
        0.723,
      )
    }
  })
  tile(31, oat, () => {
    text('MERIDIAN   •   LEDGER', 128, 20, 14, 212, jet, serif, 700, 2.341)
    rect(17, 34, 222, 2, rust)
    for (let j = 0; j < 16; j++) {
      const y = 49 + j * 12
      rect(16, y, 224, 1, north)
      text('' + (10181 + j), 42, y - 6, 7, 39, jet, mono, 400, 0.3)
      if (j < 11) {
        text(
          ['rolls', 'case', 'book', 'frame', 'needle', 'rolls', 'case', 'lamp', 'press', 'film', 'clock'][
            j
          ],
          106,
          y - 6,
          9,
          62,
          blue,
          classic,
          400,
          0.7,
          true,
        )
        text('' + (3 + round(rnd() * 57)) + '.00', 209, y - 6, 9, 44, blue, mono, 400, 0.52)
      }
    }
    for (let x of [16, 68, 177, 239]) rect(x, 34, 1, 196, ruby)
  })
  for (let i = 0; i < 8; i++)
    tile(32 + i, bone, () => {
      scene(6, 6, 244, 203, i)
      text(
        ['ORBIT', 'ORCHARD', 'VIADUCT', 'LAKESIDE', 'SURVEY', 'HILLSIDE', 'GARDEN LINE', 'DUSK'][i],
        128,
        229,
        19,
        221,
        jet,
        i % 3 ? serif : deco,
        700,
        2.768,
      )
    })
  const patterns = [
    [forest, bone, amber],
    [rust, peach, midnight],
    [blue, oat, teal],
    [midnight, wheat, ruby],
  ]
  for (let i = 0; i < 4; i++) {
    const [bg, pen, pip] = patterns[i]
    tile(40 + i, bg, () => {
      for (let y = -1; y < 8; y++)
        for (let x = -1; x < 8; x++)
          at(8 + (x + 0.5) * 40, 8 + (y + 0.5) * 40, 0, () => {
            if (i === 0) {
              for (let t = 0; t < 4; t++)
                at(0, 0, t * PI * 0.5, () => {
                  oval(0, 12, 5.3, 8.2, pen)
                  oval(0, 12, 1.6, 5.5, pip)
                })
              dot(0, 0, 3.6, pip)
            } else if (i === 1) {
              rule(-17, -17, 34, 34, pip, 4)
              rule(-11, -11, 22, 22, pen, 1.66)
              star(0, 0, 10, 4, pen, 0.4)
            } else if (i === 2) {
              g.globalAlpha = 0.57
              rect(-20, -5, 40, 11, pip)
              rect(-5, -20, 11, 40, pen)
              rect(-20, -11, 40, 2, pen)
              rect(8, -20, 2, 40, pen)
            } else {
              rule(-20, -20, 40, 40, pip, 2)
              path(pen, 1.8, [0, -19], [19, 0], [0, 19], [-19, 0], [0, -19])
              star(0, 0, 15, 8, pen, 0.51)
              dot(0, 0, 5, pip)
            }
          })
    })
  }
  const packages = [
    ['COTTON', 'No. 21', 'PURE COTTON', sage, bone, forest],
    ['WARP', 'THE LOOMS', 'BASIN LINEN', bone, north, amber],
    ['SUITING', 'CROWN', 'TWILL • 17', north, bone, lemon],
    ['THREAD', 'GOLD PIN', 'GLOVE SILK', rust, oat, jet],
    ['BOULEVARD', 'FRENCH', 'DARK ROAST', north, wheat, bone],
    ['WEST RIM', 'HOUSE', 'LIGHT ROAST', rust, bone, wheat],
    ['ASH & OAK', 'SINGLE', 'COLD BREW', oat, midnight, ruby],
    ['VISTA', 'ORO', 'ESPRESSO', forest, bone, wheat],
    ['GOLDEN', 'ORCHARD', 'LEMON TEA', lemon, forest, rust],
    ['VANILLA', 'LUNA', 'SUGAR • 02', ruby, bone, wheat],
    ['MILK LOAF', 'FRESH', 'BELLWETHER', oat, north, ruby],
    ['PANTRY', 'DAILY', 'MALT & OATS', blue, lemon, bone],
  ]
  for (let i = 0; i < 12; i++) {
    let [head, sub, tag, bg, pen, pip] = packages[i]
    tile(44 + i, bg, () => {
      rule(8, 8, 240, 240, pen, 2)
      rule(13, 13, 230, 230, pen, 1)
      text(sub, 128, 33, 18, 187, pen, i % 2 ? serif : deco, 700, 1.43)
      if (i >= 4 && i < 8) {
        scene(41, 51, 174, 80, i)
        rule(41, 51, 174, 80, pen, 2.2)
      } else {
        for (let s of [-1, 1]) {
          for (let j = 0; j < 8; j++) at(128 + s * 77, 85, s * j * 0.254, () => oval(0, 25, 4, 14, pip))
        }
        star(128, 89, 46, 30, pip, 0.92)
        dot(128, 89, 38, bg)
        dot(128, 89, 33, pen, 1.5)
        text(head[0], 128, 90, 48, 54, pen, classic, 700, 1, true)
      }
      text(head, 128, 159, 38, 198, pen, i % 3 ? book : narrow, 700, 1)
      rect(36, 183, 184, 1.7, pip)
      text(tag, 128, 202, 18, 191, pen, narrow, 700, 1.42)
      text('Nº ' + (131 + i) + '     •     M E R I D I A N', 128, 227, 10, 184, pip, mono, 700)
    })
  }
  for (let i = 0; i < 4; i++) {
    let [bg, pen, pip] = [
      [bone, jet, rust],
      [midnight, wheat, bone],
      [oat, north, ruby],
      [jet, bone, wheat],
    ][i]
    tile(56 + i, bg, () => {
      dot(128, 128, 118, pen, 2.3)
      dot(128, 128, 115, pen, 1)
      rays(128, 128, 60, 104, 111, pen, 1.4)
      rays(128, 128, 12, 99, 112, pen, 3.7)
      dot(128, 128, 66, pip, 1)
      for (let j = 1; j <= 12; j++) {
        let t = (tau * j) / 12
        let label =
          i === 1 || i === 2
            ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][j - 1]
            : '' + j
        if (i !== 3 || j % 3 === 0)
          at(128 + 82 * sin(t), 128 - 82 * cos(t), i % 2 === 1 && i !== 3 ? t : 0, () => {
            text(
              label,
              0,
              0,
              i === 3 ? 32 : 25,
              32,
              pen,
              i === 3 ? deco : i === 1 ? roman : serif,
              700,
              0.2,
            )
          })
      }
      text(['DAWN', 'WESTING', 'RIM WORKS', 'TEMPO'][i], 128, 91, 14, 78, pen, serif, 700, 0.83)
      text('BELLWETHER', 128, 105, 6.6, 72, pip, bold, 700, 1.197)
      dot(128, 162, 18, pen, 1.4)
      rays(128, 162, 20, 13, 17, pen, 0.82)
      path(pip, 1.67, [128, 162], [120, 153])
      dot(128, 162, 1.31, pen)
      dot(128, 128, 3, pen)
    })
  }
  // Small reference pages for the display-card maker.
  for (let i = 0; i < 4; i++) {
    tile(60 + i, i % 2 ? bone : oat, () => {
      const name = ['THE DAILY ARC', 'CUP & SAUCER', 'PAPER & TIN', 'TRACKS'][i]
      const title = ['BACK ON THE RAILS', 'AN ORCHARD BLEND', 'FROM THE PRESS', 'FIRST LIGHT'][i]
      text(name, 128, 29, 36, 223, jet, i % 2 ? classic : narrow, 700, 1.16)
      rect(12, 51, 232, 3, rust)
      rect(12, 57, 232, 1, jet)
      scene(16, 62, 224, 97, [6, 1, 5, 3][i])
      text(title, 128, 174, 21, 216, jet, bold, 700, 0.32)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 11; k++) {
          let x = 16 + 76 * j,
            y = 192 + 5 * k
          let w = k === 10 ? 21 + 23 * rnd() : 69
          while (w > 1) {
            let span = min(w, 3 + rnd() * 14)
            rect(x, y, span, 2.26, midnight)
            x += span + 1.31
            w -= span + 1.31
          }
        }
    })
  }

  for (let i = 0; i < 16; i++) {
    let [title, author, colour, pen] = titles[i]
    const [name, by, copy] = jackets[i]
    if (name !== title || by !== author) throw Error('Mismatched jacket for ' + name)
    at(128 * i, 2048, 0, () => {
      rect(0, 0, 128, 256, colour)
      rule(8, 10, 112, 236, pen, 1.321)
      rule(11, 13, 106, 230, pen, 0.554)
      text(title.toUpperCase(), 64, 31, 12, 94, pen, narrow, 700, 0.682)
      scene(20, 46, 88, 48, i)
      rule(20, 46, 88, 48, pen, 0.823)
      const lines = []
      let line = ''
      for (const word of copy.split(' ')) {
        if ((line + ' ' + word).length > 20) {
          lines.push(line)
          line = word
        } else line = line ? line + ' ' + word : word
      }
      lines.push(line)
      const advance = min(12, 82 / lines.length)
      lines.forEach((s, j) => text(s, 64, 110 + j * advance, 8.661, 95, pen, serif, 500, 0.157))
      for (let s of [-1, 1]) rect(64 + s * 27 - 12, 191, 24, 1, pen)
      seal(64, 191, 9.721, pen, colour, '' + (1 + i))
      text('MERIDIAN PRESS', 64, 209, 6.56, 89, pen, narrow, 700, 1.282)
      rect(44, 217, 40, 17, bone)
      let x = 46
      while (x < 81) {
        let width = 0.313 + rnd() * 1.074
        rect(x, 219, width, 10 + rnd() * 3, jet)
        x += width + 0.311 + rnd() * 0.696
      }
    })
  }
  let dest = document.createElement('canvas')
  dest.width = side
  dest.height = height
  let d = dest.getContext('2d')
  d.imageSmoothingEnabled = true
  d.imageSmoothingQuality = 'high'
  d.drawImage(src, 0, 0, side, height)
  return dest.toDataURL('image/webp', quality).split(',')[1]
}
let [out = 'assets/printer.webp', q = 0.92, m = 3] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const bytes = Buffer.from(await page.evaluate(drawAtlas, { quality: +q, scale: +m, jackets }), 'base64')
  writeFileSync(out, bytes)
  console.log('64 lithographs and sixteen jackets', out, bytes.length)
} finally {
  await browser.close()
}
