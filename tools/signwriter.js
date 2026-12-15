// Working drawings, lettered destination cloths and colour lithographs
// for the stop shelters, the cars and the timetable a visitor can keep.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { faceplates, loopDots } from '../src/borough/lakeside/plates.js'
import { platforms, atRail, circuit, schedule } from '../src/borough/line.js'
import { cityNetwork } from '../src/borough/network.js'
import { writeFileSync } from 'node:fs'
function signwriter({ rects, stops, dots, roads, track, lengths }) {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d', { willReadFrequently: true })
  let seed = 173836
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { PI, sin, cos, hypot } = Math,
    tau = 2 * PI
  function fill(cr) {
    g.fillStyle = cr
    g.fill()
  }
  function rect(x, y, w, h, cr) {
    g.fillStyle = cr
    g.fillRect(x, y, w, h)
  }
  function ellipse(x, y, w, h, c, a = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, tau)
    fill(c)
  }
  function poly(points, c) {
    g.beginPath()
    for (let a of points) g.lineTo(...a)
    g.closePath()
    fill(c)
  }
  function wheel(x, y, n, r, t, rot, c) {
    let points = []
    for (let j = 0; j < n * 2; j++) {
      let a = rot + (j * PI) / n,
        q = j % 2 ? t : r
      points.push([x + q * cos(a), y + q * sin(a)])
    }
    poly(points, c)
  }
  function line(c, w, ...points) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    for (let p of points) {
      if (p.length === 6) g.bezierCurveTo(...p)
      else if (p.length === 4) g.quadraticCurveTo(...p)
      else g.lineTo(...p)
    }
    g.stroke()
  }
  function ring(x, y, r, c, w) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.stroke()
  }
  function place(x, y, scale, a, fn, reflect = 1) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(scale, reflect * scale)
    fn()
    g.restore()
  }
  function mask(x, y, w, h, fn) {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    fn()
    g.restore()
  }
  function word(copy, x, y, size, w, color, font = 'serif', weight = 500, tracking = 0) {
    g.save()
    g.font = weight + ' ' + size + 'px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.letterSpacing = tracking + 'px'
    g.fillStyle = color
    g.fillText(copy, x, y, w)
    g.restore()
  }
  function paper(w, h, base, noise = 19, grain = 0.047) {
    g.save()
    for (let j = 0; j < h * 3; j++) {
      g.globalAlpha = 0.47 * rng() * grain
      rect(0, h * rng(), w, 0.41 + 2.3 * rng(), rng() > 0.5 ? base : cream)
    }
    for (let j = 0; j < (noise * w * h) / 386; j++) {
      g.globalAlpha = (rng() > 0.979 ? 2.71 : 1.1) * grain
      const x = rng() * w,
        y = rng() * h
      rect(x, y, 1.0 + 6.8 * rng(), 0.71 + 2.38 * rng(), rng() > 0.5 ? base : cream)
    }
    g.restore()
  }
  function frame(x, y, w, h, c, s) {
    g.lineWidth = s
    g.strokeStyle = c
    g.strokeRect(x, y, w, h)
  }
  const black = '#11191c',
    ink = '#112d30',
    green = '#144439',
    petrol = '#1e5355',
    bronze = '#b68144',
    gold = '#e4ae55',
    lemon = '#f6c251',
    cream = '#f3e3bd',
    ivory = '#faf1d7',
    clay = '#b34227',
    red = '#972b20',
    blue = '#205379',
    teal = '#579590',
    dark = '#162437',
    rust = '#863b2c'
  function tile(i, base, paint) {
    const [x, y, w, h] = rects[i]
    mask(x, y, w, h, () => {
      rect(0, 0, w, h, base)
      paint(w, h)
    })
  }
  function disk(x, y, r, c) {
    ellipse(x, y, r, r, c)
  }
  function copy(t, x, y, s, w, c, b = 600, n = 0) {
    word(t, x, y, s, w, c, 'Arial, sans-serif', b, n)
  }
  function cloud(x, y, w, h, a, b) {
    const z = g.createLinearGradient(x, y, x + w, y + h)
    z.addColorStop(0, a)
    z.addColorStop(1, b)
    return z
  }
  function seal(x, y, r, c = cream, b = green, mark = '1') {
    disk(x, y, r, c)
    disk(x, y, r * 0.931, b)
    ring(x, y, r * 0.84, c, 0.021 * r)
    for (let j = 0; j < 16; j++) {
      const a = (j * tau) / 16
      disk(x + cos(a) * r * 0.883, y + sin(a) * r * 0.883, 0.013 * r, c)
    }
    word(mark, x - r * 0.016, y + r * 0.071, r * 1.61, r * 1.36, c, 'serif', 600)
  }
  function crest(x, y, s, c = gold) {
    place(x, y, s, 0, () => {
      for (let k of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const reach = 102 - j * 10
          poly(
            [
              [k * 39, -19 + j * 11],
              [k * reach, -33 + j * 11],
              [k * (reach - 9), -25 + j * 11],
              [k * 37, -11 + j * 11],
            ],
            c,
          )
        }
      }
      disk(0, 0, 42, c)
      disk(0, 0, 38, ink)
      ring(0, 0, 33, c, 1.6)
      for (let i = 0; i < 8; i++) {
        const a = ((i + 9) * PI) / 9
        line(c, 1.8, [cos(a) * 18, sin(a) * 18], [cos(a) * 30, sin(a) * 30])
      }
      disk(0, 0, 14, c)
      rect(-30, 1, 60, 23, ink)
      for (let i = 0; i < 4; i++) {
        let d = 30 - i * 3
        line(c, 3, [-d, 1 + i * 6], [-8, 1 + i * 6], [0, 4 + i * 6], [9, 1 + i * 6], [d, 1 + i * 6])
      }
      wheel(0, 26, 4, 3, 1.3, 0, c)
    })
  }
  for (let i = 0; i < 8; i++) {
    const v = stops[i]
    tile(i, green, (w, h) => {
      rect(0, 0, w, h, cloud(0, 0, w, h, '#112e2e', '#10483e'))
      frame(8, 8, w - 16, h - 16, gold, 3.4)
      frame(14, 14, w - 28, h - 28, bronze, 1.5)
      seal(83, 80, 51.75, ink, lemon)
      for (let y of [31, 129]) for (let x of [28, 740]) wheel(x, y, 4, 7, 2.07, 0, gold)
      copy('BELLWETHER    ·    MUNICIPAL ELECTRIC', 431, 39, 15, 463, gold, 600, 3.1)
      word(v.name, 432, 84, 63, 553, ivory, 'serif', 600, 1.41)
      for (let k of [-1, 1]) {
        rect(430 + k * 208 - 64, 124, 128, 1.4, gold)
        wheel(430 + k * 144, 125, 4, 5, 2, 0, gold)
      }
      copy(v.nearby.toUpperCase(), 432, 126, 16.5, 270, cream, 500, 2.9)
      paper(w, h, black, 12, 0.033)
    })
    tile(i + 8, black, (w, h) => {
      word(v.name.toUpperCase(), w / 2, 52, 65, w - 46, ivory, 'Arial, sans-serif', 700, 1.65)
      rect(0, 3, w, 2, '#413d33')
      rect(0, h - 6, w, 1, '#413d33')
      paper(w, h, ink, 20, 0.094)
    })
  }
  tile(16, green, () => {
    seal(128, 128, 127, ink, lemon)
    paper(256, 256, black, 17, 0.048)
  })
  tile(17, ink, () => {
    ring(128, 128, 121, bronze, 3.5)
    ring(128, 128, 115, gold, 1.5)
    crest(128, 128, 1.055)
    copy('MUNICIPAL', 128, 61, 21, 144, cream, 500, 2.82)
    copy('ELECTRIC', 128, 197, 19, 149, cream, 700, 4.58)
    paper(256, 256, ink, 12, 0.047)
  })
  function dial(i, kind) {
    const clock = kind === 1,
      r = rects[i][2] / 2
    tile(i, clock ? ivory : black, () => {
      const color = clock ? ink : cream
      ring(r, r, r * 0.97, bronze, 4)
      ring(r, r, r * 0.94, clock ? ink : cream, 1.75)
      for (let j = 0; j < 60; j++) {
        let a = clock ? (j * PI) / 30 : ((j - 30) * PI) / 44
        if (!clock && j > 50) break
        const x = sin(a),
          y = -cos(a)
        line(
          !clock && j >= 45 ? clay : color,
          j % 5 ? 1.36 : 3.7,
          [r + r * 0.91 * x, r + r * 0.91 * y],
          [r + r * (j % 5 ? 0.858 : 0.778) * x, r + r * (j % 5 ? 0.858 : 0.778) * y],
        )
        if (j % 5 === 0) {
          const label = clock ? (j === 0 ? 12 : j / 5) : kind === 2 ? j / 10 + '' : String(j)
          word(
            label,
            r + 0.63 * r * x,
            r + 0.63 * r * y + 2,
            clock ? 26 : 20,
            36,
            color,
            clock ? 'serif' : 'sans-serif',
            600,
          )
        }
      }
      copy(clock ? 'B M E' : kind === 2 ? 'BAR' : 'KM/H', r, r * 1.326, 15, 50, color, 600, 0.86)
      word('BELLWETHER', r, r * 0.691, 10, 88, color, 'serif', 600, 1.1)
      crest(r, r * 0.81, 0.248, clock ? bronze : gold)
      if (!clock) {
        frame(r - 28, r * 1.51, 56, 14, bronze, 1.3)
        copy(kind === 2 ? 'RESERVOIR' : 'ELECTRIC', r, r * 1.58, 10, 57, gold)
      }
      paper(2 * r, 2 * r, black, 14, 0.027)
    })
  }
  dial(18, 0)
  dial(19, 1)
  tile(20, green, (w, h) => {
    rect(4, 4, 504, 4, gold)
    rect(4, 120, 504, 4, gold)
    word('BELLWETHER', 256, 51, 68, 448, gold, 'serif', 600, 4)
    copy('M U N I C I P A L    E L E C T R I C', 256, 96, 23, 406, cream, 700, 1.49)
    paper(w, h, black, 17, 0.051)
  })
  tile(21, ivory, (w, h) => {
    frame(7, 7, 754, 370, green, 5)
    frame(14, 14, 740, 356, bronze, 2)
    seal(63, 54, 29, ivory, clay)
    word('Lakeside Line', 222, 51, 44, 231, green, 'serif', 600)
    copy('OPEN EVERY DAY', 623, 48, 18, 192, rust, 700, 2.93)
    for (let [c, d] of [
      [rust, 15],
      [clay, 9],
    ]) {
      line(
        c,
        d,
        [104, 192],
        [104, 122, 133, 114, 204, 114],
        [581, 114],
        [649, 114, 663, 145, 663, 192],
        [663, 236, 635, 272, 577, 272],
        [207, 272],
        [126, 272, 104, 242, 104, 192],
      )
    }
    for (let k of [-1, 1])
      for (let x of [330, 497]) {
        const y = k < 0 ? 114 : 272
        poly(
          [
            [x + k * 15, y],
            [x - k * 8, y - 9],
            [x - k * 8, y + 9],
          ],
          clay,
        )
      }
    for (let [i, [x, y]] of dots.entries()) {
      disk(x, y, 13, ink)
      disk(x, y, 9.7, ivory)
      const s = stops[i]
      let X = [591, 586, 430, 241, 167, 209, 405, 581][i],
        Y = [184, 88, 88, 88, 184, 303, 303, 303][i]
      word(s.name, X, Y, 20.5, i === 0 ? 108 : i === 4 ? 92 : 155, green, 'serif', 600)
      copy(String(i + 1).padStart(2, '0'), x, y + 1.1, 10.4, 17, ink, 700)
      if (i === 0 || i === 4) copy(s.nearby.toUpperCase(), X, Y + 21, 10, 90, rust, 700, 1.06)
    }
    crest(383, 174, 0.698, bronze)
    copy('THE QUAYS   •   MARKET   •   EXCHANGE', 386, 228, 13, 280, clay, 700, 1.09)
    copy(
      'BELLWETHER MUNICIPAL ELECTRIC     ·     A FULL CIRCUIT EVERY ' +
        Math.round(lengths.period / 6) / 10 +
        ' MINUTES',
      w / 2,
      347,
      13,
      658,
      green,
      600,
      2.52,
    )
    paper(w, h, ink, 10, 0.05)
  })
  function gull(x, y, m, c, a = 0) {
    place(x, y, m, a, () => {
      line(c, 2, [-29, -9], [-15, -9, -9, -5, 0, 3], [8, -4, 16, -9, 31, -7])
      line(c, 1.3, [-14, -7], [-3, -5, 0, 4], [7, -6, 18, -6])
    })
  }
  function yacht(x, y, m, c, b, a = 0) {
    place(x, y, m, a, () => {
      poly(
        [
          [-56, 0],
          [71, -6],
          [51, 8],
          [-43, 11],
        ],
        b,
      )
      poly(
        [
          [-29, -3],
          [-20, -11],
          [2, -11],
          [12, -4],
        ],
        b,
      )
      line(b, 2, [-7, -137], [-3, -2], [7, 1])
      poly(
        [
          [-11, -127],
          [-55, -13],
          [-8, -15],
        ],
        c,
      )
      poly(
        [
          [-4, -116],
          [4, -13],
          [51, -14],
        ],
        c,
      )
      line(c, 1, [-5, -128], [60, -8])
      line(b, 1.2, [5, -14], [3, -34], [38, -22])
      line(b, 1.8, [-40, 2], [21, -1])
      poly(
        [
          [-8, -138],
          [-38, -135],
          [-8, -128],
        ],
        clay,
      )
    })
  }
  function leaf(x, y, a, n, b, c) {
    place(x, y, n, a, () => {
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(9, -14, 31, -29, 70, 0)
      g.bezierCurveTo(51, 9, 27, 23, 0, 0)
      fill(b)
      line(c, 1.2, [0, 0], [23, -2, 54, 0])
      for (let j = 0; j < 4; j++)
        for (let s of [-1, 1]) {
          const u = 10 + 9 * j
          line(c, 0.72, [u, 0], [u + 11, (8.1 + sin(j)) * s])
        }
    })
  }
  function crocus(x, y, size, rot, base, detail, m = 8) {
    place(x, y, size, rot, () => {
      for (let j = 0; j < m; j++) {
        const a = (j * tau) / m
        const k = 26 + 2 * rng()
        ellipse(24 * cos(a), 24 * sin(a), k, 14, base, a)
        ellipse(13 * cos(a), 13 * sin(a), 23, 1.41, detail, a)
      }
      disk(0, 0, 14, detail)
      for (let j = 0; j < 14; j++) {
        const a = (j * tau) / 14
        disk(10 * cos(a), 10 * sin(a), 1.63, base)
      }
      disk(0, 0, 4, base)
    })
  }
  function poster(n, base, frameInk, tag, label, title, sub, scene) {
    tile(n, base, (w, h) => {
      frame(8, 8, w - 16, h - 16, frameInk, 4)
      frame(16, 16, w - 32, h - 32, frameInk, 1.7)
      copy(tag, 192, 36, 14.1, 324, frameInk, 600, 4.02)
      mask(23, 54, 338, 373, scene)
      frame(23, 54, 338, 373, frameInk, 3.2)
      copy(label, 192, 455, 19, 301, frameInk, 600, 3)
      word(title, 192, 498, 54, 321, frameInk, 'serif', 700, 1.1)
      rect(36, 528, 312, 1.6, frameInk)
      copy(sub, 192, 543, 14, 281, frameInk, 500, 2.2)
      paper(w, h, black, 28, 0.088)
      paper(w, h, frameInk, 5, 0.071)
    })
  }
  poster(
    22,
    cream,
    ink,
    'BELLWETHER BY TRAM',
    'MORNING SAILS AT',
    'The Quays',
    'BOARD  ·  LAKESIDE LINE  ·  05',
    () => {
      rect(0, 0, 338, 373, cloud(0, 0, 0, 231, '#318696', '#f1d09e'))
      disk(209, 139, 75, '#fed88c')
      for (let j = 0; j < 4; j++) {
        let p = [
          [0, 238],
          [0, 183],
        ]
        for (let x = 0; x <= 350; x += 7) {
          let h =
            138 + 27 * j + Math.sin(x * 0.023 + j * 2.26) * 14 + Math.sin(x * 0.081 + j) * 8 + 6 * rng()
          p.push([x, h])
        }
        poly([...p, [338, 262], [0, 267]], ['#df985d', '#aa6b43', '#5b6a62', '#204850'][j])
      }
      rect(0, 225, 338, 148, cloud(0, 225, 0, 118, '#47a4a6', '#184664'))
      for (let j = 0; j < 274; j++) {
        const y = 226 + rng() * 145
        let x = 338 * rng()
        if (j > 217) x = 185 + (rng() - 0.5) * 62
        rect(
          x,
          y,
          rng() * (8 + (y - 225) * 0.129),
          rng() * 1.81 + 0.324,
          j > 217 ? cream : j % 3 ? '#91cbb9' : petrol,
        )
      }
      yacht(71, 270, 0.427, ivory, rust)
      yacht(166, 305, 1.625, cream, ink, 0.054)
      yacht(285, 254, 0.591, ivory, red)
      for (let i = 0; i < 7; i++)
        gull(29 + rng() * 275, 41 + rng() * 59, 0.28 + rng() * 0.37, ink, 0.4 * rng() - 0.27)
      for (let j = 0; j < 3; j++) {
        const x = [-12, 337, -23][j]
        for (let i = 0; i < 6; i++) {
          const t = j === 1
          leaf(
            x,
            279 + i * 24,
            (t ? PI : 0) + 0.3 * PI * (rng() - 0.5),
            0.64 + rng() * 0.863,
            ink,
            j === 2 ? gold : teal,
          )
        }
      }
    },
  )
  poster(
    23,
    green,
    cream,
    'IN THE GLASS EXCHANGE',
    'A LATE CONCERT',
    'Palm Court',
    'PIANO  ·  SUNDOWN  ·  CENTRAL',
    () => {
      rect(0, 0, 338, 373, cloud(0, 0, 0, 373, '#091327', '#813939'))
      disk(190, 164, 138, clay)
      disk(190, 164, 114, gold)
      disk(190, 164, 87, '#ffc870')
      for (let j = 0; j < 90; j++) {
        let x = rng() * 338,
          y = rng() * 227
        if (hypot(x - 190, y - 164) > 154) wheel(x, y, 4, rng() * 3 + 2, 1, 0, ivory)
      }
      for (let i = 0; i < 14; i++) {
        let a = (i - 6.5) * 0.195
        line('#162e35', 2, [170, 324], [170 + 332 * sin(a), 324 - 332 * cos(a)])
      }
      for (let r of [187, 218, 228, 262, 292]) ring(170, 324, r, ink, r === 292 ? 8 : 2.9)
      for (let j = 0; j < 8; j++) {
        const x = j % 2 ? -2 : 339
        const t = 213 + j * 19.417
        leaf(x, t, (j % 2 ? -0.367 : PI + 0.36) + 0.611 * (rng() - 0.5), 2.2 - rng() * 0.6, ink, '#345948')
      }
      const dark = '#121d25'
      disk(167, 307, 43, dark)
      rect(141, 210, 69, 142, dark)
      poly(
        [
          [166, 220],
          [235, 349],
          [175, 353],
          [100, 229],
          [125, 205],
        ],
        dark,
      )
      line(dark, 19, [136, 224], [173, 270], [210, 237])
      disk(128, 170, 29, dark)
      poly(
        [
          [145, 166],
          [161, 180],
          [154, 182],
          [151, 192],
          [119, 195],
          [129, 204],
          [109, 222],
          [100, 220],
          [117, 172],
        ],
        dark,
      )
      line(cream, 2, [147, 151], [158, 158, 152, 165], [159, 179])
      // Fan of ivory and ebonised keys. The pattern repeats in sevens.
      for (let i = 0; i < 23; i++) {
        const x = 31 + 16.4 * i
        poly(
          [
            [x * 0.77, 257],
            [x * 0.77 + 12, 257],
            [x - 48, 374],
            [x - 64, 374],
          ],
          cream,
        )
        if ([0, 1, 3, 4, 5].includes(i % 7))
          poly(
            [
              [x * 0.77 + 8, 257],
              [x * 0.77 + 15, 257],
              [x * 0.885 - 16, 315],
              [x * 0.885 - 24, 315],
            ],
            dark,
          )
      }
      line(dark, 21, [113, 218], [151, 242], [210, 248])
      for (let j = 0; j < 4; j++) line(dark, 5, [202, 245], [223 + j * 7, 250 + j * 2], [229 + j * 7, 265])
      line(dark, 3, [27, 268], [333, 268])
    },
  )
  poster(
    24,
    '#852f24',
    '#ffe4a0',
    'THE SEASON IN FLOWER',
    'OPEN AIR AT',
    'Glass Market',
    'LOCAL GROWERS   ·   STOP 03',
    () => {
      rect(0, 0, 338, 373, '#e8ad49')
      for (let j = 0; j < 44; j++) {
        let x = j * 8 - 7
        line('#e6cd8b', 1.9, [x, 0], [x + 63, 373])
      }
      disk(165, 151, 134, cream)
      for (let j = 0; j < 22; j++) {
        const x = rng() * 336,
          y = rng() * 318 + 27
        line(green, 2, [174, 392], [x, y + 18])
        leaf(
          x,
          y,
          (x > 153 ? -0.583 : PI + 0.61) + rng() - 0.5,
          1.28 + rng() * 0.94,
          j % 2 ? petrol : green,
          j % 3 ? teal : gold,
        )
      }
      for (let i = 0; i < 26; i++) {
        let x = 30 + rng() * 259,
          y = 35 + rng() * 258
        crocus(
          x,
          y,
          0.43 + rng() * 0.39,
          6 * rng(),
          i % 3 === 2 ? gold : i % 3 === 1 ? cream : clay,
          i % 2 ? ink : red,
          i % 2 ? 6 : 12,
        )
      }
      crocus(111, 106, 1.49, -0.136, clay, lemon)
      crocus(234, 169, 1.52, 0.299, red, cream)
      crocus(102, 255, 1.61, 0.286, cream, clay)
      poly(
        [
          [59, 312],
          [298, 312],
          [274, 373],
          [80, 373],
        ],
        dark,
      )
      for (let j = 0; j < 18; j++) line(gold, 3, [65 + j * 13.4, 317], [83 + j * 11, 373])
      rect(46, 313, 261, 9, green)
      rect(46, 329, 261, 9, green)
      seal(174, 326, 34, cream, clay)
    },
  )
  poster(
    25,
    '#f4d8a2',
    '#233f44',
    'AN EVENING IN THE AIR',
    'THE VIEW FROM',
    'Dawn Garden',
    'VIA EXCHANGE SQUARE   ·   08',
    () => {
      rect(0, 0, 338, 373, cloud(0, 0, 0, 244, '#365580', '#fc9a65'))
      for (let i = 0; i < 148; i++) {
        let a = rng(),
          x = rng() * 336,
          y = 147 - a * 147
        wheel(x, y, 4, 0.71 + rng() * 3, 1, 0, ivory)
      }
      // The line of the other shore curves up across the sky.
      for (let j = 0; j < 5; j++) {
        g.beginPath()
        g.moveTo(-21, 241 - j * 5)
        g.bezierCurveTo(174, 249 - j * 13, 319, 181 - j * 24, 386, -71 - j * 14)
        g.lineTo(382, 280)
        g.lineTo(-21, 273)
        fill(['#9abbad', '#7c9994', '#657d79', '#536575', '#38536b'][4 - j])
      }
      disk(104, 174, 57, '#ffdc8d')
      for (let j = 0; j < 2; j++) {
        let start = -21
        const bg = j ? dark : '#884332'
        for (let i = 0; i < 15; i++) {
          let y = 213 + j * 52 - 98 * rng()
          let x = start
          let w = 15 + rng() * 28
          if (x > 85 && x < 182 && y < 195) y += 57
          rect(x, y, w, 350, bg)
          rect(x + w * 0.25, y - 11, w * 0.47, 16, bg)
          line(bg, 1.1, [x + w * 0.5, y], [x + w * 0.5, y - 22])
          for (let a = x + 4; a < x + w - 2; a += 5)
            for (let b = y + 8; b < 283; b += 8)
              if (rng() < 0.41) rect(a, b, 2.23, 3, rng() < 0.57 ? lemon : cream)
          start += w + 1
        }
      }
      rect(0, 260, 338, 114, dark)
      ellipse(137, 290, 121, 23, '#4d9996')
      for (let i = 0; i < 67; i++) {
        const x = 57 + rng() * 153
        const y = 275 + rng() * 28
        rect(x, y, 3 + rng() * 12, 0.537 + rng(), rng() > 0.5 ? lemon : ivory)
      }
      for (let i = 0; i < 13; i++) {
        const m = 0.531 + rng() * 0.57
        const x = i * 33 - 21,
          y = 321 + rng() * 58
        leaf(x, y, -1.34 + 0.96 * rng(), m, petrol, gold)
        crocus(x, y, m * 0.39, rng(), i % 3 ? clay : gold, ink)
      }
      for (let i = 0; i < 6; i++)
        gull(173 + rng() * 84, 75 + rng() * 41, 0.277 + rng() * 0.364, ink, 0.47 * rng() - 0.31)
    },
  )
  tile(26, cream, (w, h) => {
    const orange = '#af351f'
    frame(8, 8, w - 16, h - 16, ink, 5)
    frame(15, 15, w - 30, h - 30, clay, 1.5)
    seal(53, 57, 30, ink, lemon)
    word('Lakeside Line', 215, 51, 40, 241, ink, 'serif', 600)
    copy('BELLWETHER', 422, 45, 13, 113, green, 600, 1.35)
    copy('STREET PLAN', 422, 66, 14, 113, orange, 600, 1.9)
    rect(18, 95, w - 36, 3, green)
    const sx = 25,
      sy = 102,
      D = 462
    mask(sx, sy, D, 309, () => {
      rect(0, 0, D, 309, '#c5c8a1')
      const loc = ([x, z]) => [(x + 1393) * 0.224, (z + 753) * 0.206]
      poly(
        [
          [0, 0],
          [32, 0],
          [34, 85],
          [27, 173],
          [36, 276],
          [44, 309],
          [0, 309],
        ],
        teal,
      )
      for (let j = 0; j < 73; j++) line(cream, 0.7, [4, rng() * 302], [14, rng() * 303])
      for (let row of roads) {
        const v = row.paths.map(loc)
        line(row.rail ? '#8e8057' : '#a5a080', row.size + 1.213, ...v)
        line(ivory, row.size, ...v)
      }
      line(ivory, 10, ...track.map(loc))
      line(orange, 5.3, ...track.map(loc))
      for (let i of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const [x, y] = loc(stops[i].p)
        disk(x, y, 9.5, ink)
        disk(x, y, 7.3, ivory)
        copy(i + 1, x, y + 1, 12, 17, ink, 700)
      }
      for (let [x, y, t] of [
        [140, 155, 'WEST TERRACE'],
        [130, 49, 'LILY CIRCUS'],
        [189, 264, 'FOUNDRY'],
        [388, 106, 'LILY HILL'],
        [386, 225, 'GLASS QUARTER'],
      ]) {
        rect(x - t.length * 4.634, y - 9, t.length * 9.388, 18, cream)
        copy(t, x, y, 11, 152, green, 600, 1.5)
      }
      wheel(433, 36, 4, 20, 5, PI * 0.5, ink)
      disk(433, 36, 4, cream)
      copy('N', 433, 11, 11, 26, green, 700)
    })
    frame(sx, sy, D, 309, green, 2)
    for (let i = 0; i < 8; i++) {
      const x = 45 + Math.floor(i / 4) * 230,
        y = 436 + 25 * (i % 4)
      disk(x, y, 10, clay)
      copy(i + 1, x, y + 1, 13, 15, ivory)
      g.fillStyle = ink
      g.font = '600 17px serif'
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.fillText(stops[i].name, x + 17, y + 1)
    }
    rect(38, 530, 436, 1.78, ink)
    copy('WALK TO THE STOP   ·   BOARD WHEN THE DOORS OPEN', 256, 545, 12, 432, green, 600, 1)
    paper(w, h, ink, 7, 0.047)
  })
  tile(27, ink, (w, h) => {
    for (let j = -1; j < 9; j++)
      for (let i = -2; i < 6; i++) {
        let x = 112 * i + 56 * (j & 1),
          y = j * 56
        for (let [k, d] of [
          [petrol, 34],
          [ink, 24],
          [teal, 5],
        ])
          line(k, d, [x - 63, y - 7], [x, y + 24], [x + 63, y - 7])
        for (let k of [-1, 1]) {
          line(j % 2 ? bronze : gold, 6.61, [x + k * 9, y + 36], [x + k * 44, y + 19])
          line(j % 2 ? clay : teal, 9, [x + k * 9, y + 2], [x + k * 33, y - 10])
        }
        wheel(x, y - 9, 4, 17, 6, 0, i % 2 ? gold : clay)
        wheel(x, y - 9, 4, 9, 4, 0, cream)
        disk(x, y + 9, 3.47, teal)
      }
    for (let x = 0; x < w; x += 2) {
      g.globalAlpha = 0.066 + 0.073 * rng()
      rect(x, 0, 1, h, x % 4 ? ink : cream)
    }
    g.globalAlpha = 1
    paper(w, h, green, 23, 0.087)
  })
  tile(28, clay, (w, h) => {
    ring(112, 112, 108, cream, 5)
    ring(112, 112, 98, cream, 1.7)
    copy('STOP', 112, 79, 48, 142, ivory, 700, 0.96)
    rect(40, 109, 144, 4, ivory)
    copy('REQUEST', 112, 141, 28, 144, ivory, 700, 2)
    paper(w, h, ink, 28, 0.087)
  })
  tile(29, green, (w, h) => {
    ring(112, 112, 108, cream, 6)
    for (let x of [53, 118]) frame(x, 56, 53, 114, cream, 5)
    for (let k of [-1, 1]) {
      const x = 112 + k * 55
      line(cream, 7, [112, 114], [x, 114])
      line(cream, 6, [x - k * 17, 97], [x, 114], [x - k * 17, 131])
    }
    paper(w, h, ink, 14, 0.08)
  })
  tile(30, ink, (w, h) => {
    ring(112, 112, 104, bronze, 4)
    ring(112, 112, 97, gold, 2)
    crest(112, 69, 0.64)
    word('HOLLIS', 112, 120, 39, 148, gold, 'serif', 700, 1.72)
    copy('CARRIAGE CO.', 112, 153, 15, 141, cream, 600, 1.72)
    copy('No. 1801', 112, 179, 12, 76, gold, 500, 1.31)
    paper(w, h, black, 22, 0.093)
  })
  dial(31, 2)
  for (let i = 0; i < 8; i++)
    tile(32 + i, green, (w, h) => {
      word(151 + i, w / 2, 48, 71, 126, gold, 'serif', 700, 3.25)
      paper(w, h, ink, 18, 0.061)
    })
  for (let i = 0; i < 10; i++)
    tile(40 + i, black, (w, h) => {
      copy(i, 57, 73, 122, 89, ivory, 700)
      rect(0, 62, w, 3, black)
      rect(0, 67, w, 1, '#514d42')
      for (let u of [12, 103]) {
        rect(u - 3, 53, 6, 25, '#242322')
        rect(u - 1, 56, 2, 15, '#736650')
      }
      paper(w, h, black, 17, 0.072)
    })
  const notes = [
    ['PULL TO REQUEST', 'THE NEXT STOP'],
    ['PLEASE MIND', 'THE STEP'],
    ['CAR ARRIVES', 'SECONDS'],
    ['LAKESIDE', 'CIRCULAR'],
    ['TICKETS', 'PUNCH HERE'],
    ['PLEASE KEEP', 'DOORS CLEAR'],
    ['BELLWETHER', 'CONDUCTOR'],
    ['SALOON', 'PASSENGERS'],
  ]
  for (let [i, [a, b]] of notes.entries()) {
    const base = i === 1 || i === 5 ? clay : i === 4 || i === 7 ? cream : green
    const color = base === cream ? green : ivory
    tile(i + 50, base, (w, h) => {
      frame(6, 6, w - 12, h - 12, base === cream ? bronze : gold, 2)
      if (i === 3) seal(49, 56, 30, ink, lemon)
      const x = i === 3 ? 174 : 144
      word(a, x, 44, i === 2 || i === 6 ? 29 : 34, i === 3 ? 171 : 244, color, 'serif', 700, 1.07)
      copy(b, x, 81, 20, i === 3 ? 157 : 227, base === cream ? red : cream, 600, 2.75)
      paper(w, h, ink, 9, 0.051)
    })
  }
  // The four short-run sheets hung in the shelter vitrines.
  const original = c.toDataURL('image/webp', 0.934).split(',')[1]
  c.width = 1536
  c.height = 576
  const extra = rects.length
  for (let i = 0; i < 4; i++) rects.push([384 * i, 0, 384, 576])
  function path(d, c, stroke, w = 1) {
    const p = new Path2D(d)
    if (c) {
      g.fillStyle = c
      g.fill(p)
    }
    if (stroke) {
      g.lineWidth = w
      g.strokeStyle = stroke
      g.stroke(p)
    }
  }
  const dusk = '#132438',
    bluegray = '#326271',
    jade = '#195758',
    scarlet = '#cc3c20',
    maroon = '#851f1a'
  poster(
    extra,
    ink,
    '#ffe5a5',
    'BELLWETHER BY TRAM',
    'ELECTRIC TO THE',
    'North Gate',
    'CIVIC GARDENS   ·   STOP 02',
    () => {
      const pale = '#ffe98b'
      rect(0, 0, 338, 373, cloud(0, 0, 119, 302, '#138394', '#e9cb59'))
      disk(244, 89, 66, pale)
      for (let y of [19, 29, 55, 76, 110, 115])
        rect(193 * rng(), y, 135 + rng() * 144, 1 + rng() * 2.6, '#e6cd75')
      for (let i = 0; i < 27; i++) {
        const x = i * 16 - 44
        const y = 129 + 28 * cos(i * 0.677) + 46 * rng() - x * 0.096
        rect(x, y, 19, 255, bluegray)
        if (i % 5 === 3) {
          rect(x + 2, y - 7, 15, 12, bluegray)
          rect(x + 7, y - 22, 3, 18, bluegray)
        }
        for (let x0 of [5, 11])
          for (let k = 0; k < 8; k++) if (rng() < 0.77) rect(x + x0, y + 6 + 8 * k, 2, 4, jade)
      }
      for (let i = 0; i < 5; i++)
        gull(
          64 + 24 * i,
          82 + 9 * sin(6.481 * i + 1.1) + rng() * 11 - i * 6,
          0.25 + sqrtRand(0.28),
          ink,
          -0.28,
        )
      function sqrtRand(n) {
        return Math.sqrt(rng()) * n
      }
      // Pass under a fanlight, its pattern echoed on the doors.
      place(0, 0, 1, -0.1745, () => {
        for (let r of [217, 233, 255, 261]) ring(83, 238, r, ink, r === 233 ? 8 : 3)
        for (let j = -4; j < 7; j++) {
          const a = 0.1745 * (j + 0.278)
          line(ink, 2.8, [83 + 217 * sin(a), 238 - 217 * cos(a)], [83 + 263 * sin(a), 238 - 263 * cos(a)])
        }
      })
      poly(
        [
          [0, 246],
          [337, 177],
          [340, 373],
          [0, 374],
        ],
        jade,
      )
      poly(
        [
          [0, 263],
          [338, 271],
          [338, 373],
          [0, 373],
        ],
        dusk,
      )
      for (let i = 0; i < 2; i++) {
        const y = 355 - 35 * i
        path('M 8 263 Q 166 291 385 ' + (y + 26) + ' L385 ' + (y + 6) + ' Q 171 286 8 263', i ? teal : pale)
        line(ink, 2, [8, 263], [166, 291, 385, y + 26])
      }
      path('M 159 157 L 222 71 163 16 75 99Z M 75 100 L 186 80 M140 20L197 12', null, dusk, 5)
      line(dusk, 2, [32, 117], [215, -12])
      line(dusk, 3, [-18, 106], [339, -39])
      path('M43 191 L160 121 Q 242 94 307 119 L315 287 L249 304 L153 295 L43 268Z', dusk)
      path('M36 195 L138 122 Q184 91 236 98 L270 101 Q302 107 317 120 Q 225 113 156 143Z', ink)
      path('M138 126 Q194 98 256 104 L286 111 Q230 105 138 134Z', cream)
      path('M38 196 L155 138 L155 277 L38 254Z', maroon)
      path('M39 197 L155 144 L155 205 L39 224Z', '#ce8d49')
      for (let k = 0; k < 11; k++) {
        const u = k / 11,
          v = (k + 1) / 11
        const x = 39 + 116 * u * u,
          b = 39 + 116 * v * v - 2
        if (b > x)
          poly(
            [
              [x, 199 - (x - 39) * 0.44],
              [b, 199 - (b - 39) * 0.44],
              [b, 221 - (b - 39) * 0.171],
              [x, 221 - (x - 39) * 0.171],
            ],
            k % 4 === 0 ? ink : petrol,
          )
      }
      line(gold, 3, [38, 226], [157, 209])
      line(gold, 2, [38, 251], [157, 274])
      line(dusk, 3, [152, 140], [154, 280])
      copy('152', 119, 241, 16, 29, cream)
      path('M155 139 Q224 109 309 121L317 268Q247 296 155 277Z', scarlet, dusk, 2)
      path('M155 141 Q219 109 310 122L314 192Q241 213 155 209Z', pale)
      path('M160 141 Q231 114 305 126 L307 145 L160 157Z', dusk)
      place(224, 139.5, 1, -0.095, () => copy('NORTH  GATE', 0, 0, 14.5, 99, cream, 700, 1.35))
      disk(291, 136, 9, cream)
      copy('1', 291, 136, 15, 10, dusk)
      path('M162 162 L308 149L311 190Q241 205 162 203Z', petrol)
      path('M162 162 L219 157 L182 203 L162 203Z', bluegray)
      path('M250 155 L274 153 L236 199 L210 200Z', teal)
      path('M301 149 L306 149 L278 194L271 195Z', teal)
      line(pale, 4, [199, 154], [202, 205])
      line(pale, 4, [279, 145], [283, 197])
      disk(241, 181, 8, dusk)
      path(
        'M230 201 Q229 190 237 188L248 187Q255 189 258 202Z M228 171L250 169 L249 175L227 178 L231 174Z',
        dusk,
      )
      path('M155 209Q228 209 313 193M155 274 Q235 285 317 265', null, pale, 2)
      path('M155 213 Q224 213 313 197 L314 200 Q219 221 155 215Z', maroon)
      for (let i = 0; i < 3; i++) {
        line(lemon, 3, [184 + 9 * i, 222 + 6 * i], [229, 237 + 4 * i], [300 - 6 * i, 212 + 6 * i])
      }
      disk(243, 236, 28, maroon)
      disk(244, 236, 22, dusk)
      disk(247, 235, 21, lemon)
      disk(248, 235, 15, cream)
      wheel(248, 235, 8, 31, 5, 0, ivory)
      path('M144 280Q226 294 326 268L326 275Q238 308 144 288Z', ink)
      path('M226 298L261 296L260 310L225 311Z', ink)
      line(teal, 3, [225, 310], [260, 310])
      for (let k = 0; k < 8; k++)
        leaf(
          -19,
          278 + 16 * k,
          -1 + sqrtRand(1.8),
          0.68 + rng() * 0.9,
          k % 3 === 2 ? petrol : ink,
          k % 2 ? teal : gold,
        )
    },
  )
  poster(
    extra + 1,
    '#eebf62',
    dusk,
    'THE ROADS OF THE WEST',
    'OLD TOWN BY THE',
    'Basin Bridge',
    'THE LAKE ROAD   ·   STOP 04',
    () => {
      const light = '#f7d990',
        indigo = '#1b3850',
        sun = '#fee7ac',
        warm = '#ec9445'
      rect(0, 0, 338, 373, cloud(0, 0, 0, 228, warm, light))
      disk(207, 126, 96, sun)
      for (let i = 0; i < 6; i++) {
        const x = rng() * 338,
          y = 85 * rng()
        rect(x - 132, y, 153 + rng() * 76, 2, light)
        rect(x - 74, y - 5, 93 + rng() * 79, 1, light)
      }
      function poplars(x, y, n, size, tint, lineColor) {
        for (let k = 0; k < n; k++) {
          const h = (0.56 + 0.57 * rng()) * size,
            w = h * (0.06 + rng() * 0.051)
          const t = x + k * 0.193 * size + (rng() - 0.5) * w
          const s = rng() * 0.134 - 0.067
          place(t, y, 1, s, () => {
            for (let j = 0; j < 53; j++) {
              const v = 0.169 + rng() * 0.742
              ellipse(
                w * (rng() - 0.5) * 1.12,
                -h * v,
                w * (0.258 + sin(v * PI) * 0.375),
                h * (0.019 + rng() * 0.125),
                tint,
              )
            }
            line(lineColor, h * 0.021, [0, 2], [0.048 * w, -h * 0.849])
            for (let j = 0; j < 7; j++)
              line(
                lineColor,
                h * 0.009,
                [0, -h * (0.162 + j * 0.063)],
                [(j % 2 ? -0.62 : 0.61) * w, -h * (0.337 + j * 0.065)],
              )
          })
        }
      }
      for (let j = 0; j < 3; j++) {
        const top = ['#d18c47', '#7d7856', bluegray][j]
        for (let i = 0; i < 17; i++) {
          const x = i * 24 - 17
          const y = 126 + j * 26 + rng() * 14 + 21 * sin(x * 0.012 + j * 0.954)
          rect(x, y, 24, 96, top)
          poly(
            [
              [x - 1, y + 2],
              [x + 12, y - 10],
              [x + 24, y + 2],
            ],
            top,
          )
          for (let k = 0; k < 4; k++)
            if (rng() > 0.28) rect(x + 6 * k, y + 3, 2, 4, j === 2 ? indigo : warm)
          if (i === 9 && j === 0) {
            rect(x + 8, y - 44, 10, 50, top)
            poly(
              [
                [x + 6, y - 40],
                [x + 13, y - 78],
                [x + 21, y - 40],
              ],
              top,
            )
          }
        }
      }
      poplars(189, 207, 6, 74, indigo, bluegray)
      rect(0, 213, 338, 160, cloud(0, 213, 0, 160, '#8fb092', bluegray))
      rect(0, 208, 338, 6, indigo)
      for (let j = 0; j < 425; j++) {
        const x = 338 * rng(),
          v = rng(),
          y = 215 + 158 * v
        rect(
          x,
          y,
          5 + 21 * rng(),
          0.66 + 2 * v * rng(),
          Math.abs(x - 200) < 14 + 32 * v && j % 3 ? light : j % 2 ? bluegray : indigo,
        )
      }
      // An ellipse in the water beneath the high, oblique arch.
      path('M-7 211L52 222C80 308 208 320 293 218L352 202L352 326L-7 323Z', indigo)
      for (let i = 0; i < 77; i++)
        rect(341 * rng() - 9, 213 + 110 * rng(), 6 + 35 * rng(), 1 + rng() * 1.5, bluegray)
      path('M-7 99L347 38L351 221L290 226C268 55 93 96 46 226L-7 233Z', dusk)
      path('M158 123 C238 85 279 141 290 225 L312 219 C304 107 221 70 158 123Z', indigo)
      path('M-11 97L355 35 L349 214L313 218C284 27 101 91 47 219L-2 224Z', rust)
      path('M42 225 C98 79 293 25 317 220', null, light, 8)
      path('M42 218 C98 74 298 20 319 216', null, warm, 3)
      for (let x = -2; x < 366; x += 9) {
        const y = 100 - 0.175 * x
        line(dusk, 2, [x, y], [x, y - 17])
      }
      line(dusk, 4, [-2, 82], [364, 18])
      line(dusk, 6, [-2, 102], [364, 38])
      line(light, 4, [-2, 107], [364, 43])
      line(dusk, 2, [-2, 115], [364, 51])
      for (let x of [82, 256]) {
        const y = 96 - x * 0.175
        line(dusk, 3, [x, y], [x, y - 42])
        disk(x, y - 45, 6, dusk)
        disk(x + 0.8, y - 45, 4, light)
      }
      for (let k = 0; k < 8; k++)
        gull(134 + rng() * 99, 28 + 17 * rng(), 0.168 + rng() * 0.194, indigo, -0.31)
      poplars(-3, 263, 3, 143, ink, teal)
      // White egret and the spiked heads of the flags along the bank.
      for (let i = 0; i < 55; i++) {
        const x = rng() * 345
        const h = (24 + rng() * 102) * (0.222 + Math.abs(x - 199) / 146)
        const k = rng() - 0.5
        const y = 394
        path(
          'M' +
            x +
            ' ' +
            y +
            'q ' +
            11 * k +
            ' ' +
            -h * 0.65 +
            ' ' +
            k * 113 +
            ' ' +
            -h +
            ' q ' +
            -k * 66 +
            ' ' +
            h * 0.65 +
            ' ' +
            (8 - k * 113) +
            ' ' +
            h,
          i % 3 === 1 ? green : dusk,
        )
        if (i % 6 === 1) line(bluegray, 2, [x, y], [x + 7 * k, 345, x + 80 * k, y - h * 0.945])
      }
      const shell = '#efba69'
      line(dusk, 3, [179, 301], [178, 339], [163, 367])
      line(dusk, 3, [188, 303], [196, 353], [194, 378])
      path(
        'M121 310Q157 274 196 288Q212 294 209 261Q207 231 224 220L240 219Q212 229 224 258Q238 321 170 310Z',
        sun,
      )
      path('M138 304Q184 281 205 300Q175 321 151 311Z', shell)
      path('M132 304Q171 265 205 294Z', ivory)
      ellipse(233, 219, 15, 8.5, ivory, -0.166)
      poly(
        [
          [241, 215],
          [282, 218],
          [244, 222],
        ],
        warm,
      )
      disk(236, 217, 1.96, dusk)
      for (let j = 0; j < 3; j++) line(sun, 1.64, [229, 214], [211, 204 - j * 5, 199, 223 + j * 3])
      for (let j = 0; j < 6; j++) leaf(333 + j * 4, 380, 4.32 - rng(), 0.54 + rng() * 1.2, ink, bluegray)
    },
  )
  poster(
    extra + 2,
    maroon,
    cream,
    'BUILT IN BELLWETHER',
    'THE WORKS ON',
    'Foundry Lane',
    'THE ROPE WALK   ·   STOP 06',
    () => {
      const steel = '#1c2a38',
        soot = '#151929',
        cast = '#9f2b1b',
        ember = '#eb6125',
        furnace = '#ffba37',
        hot = '#fff1a9'
      rect(0, 0, 338, 373, cloud(0, 0, 30, 335, cast, furnace))
      disk(118, 178, 145, furnace)
      disk(118, 178, 113, hot)
      for (let i = 0; i < 34; i++) {
        const u = rng() * 297,
          y = rng() * 180
        rect(u - 72, y, 125 * rng(), 1 + 2 * rng(), i % 2 ? '#fda837' : '#fed17c')
      }
      function chim(x, y, k, c) {
        path('M' + x + ' ' + y + ' l ' + -6 * k + ' 246 h ' + 21 * k + ' l ' + -4 * k + ' -246Z', c)
        rect(x - 3 * k, y - 7 * k, 17 * k, 8 * k, c)
        rect(x - 2 * k, y + 8 * k, 14 * k, 1.8 * k, c)
        rect(x + k, y + 11 * k, k * 1.4, 129, ember)
      }
      chim(241, 88, 1.41, rust)
      chim(267, 104, 1.2, rust)
      chim(295, 121, 0.91, rust)
      for (let i = 0; i < 12; i++) {
        const x = i * 39 - 45,
          y = 176 + rng() * 56
        poly(
          [
            [x - 2, y + 18],
            [x + 38, y - 4],
            [x + 38, 353],
            [x - 2, 353],
          ],
          cast,
        )
        for (let k = 0; k < 6; k++) rect(x + 2 + k * 6, y + 26, 4, 9, ember)
      }
      // The traveling crane and the drum.
      path('M-2 39L387 -23 M-2 9L236 -29 M-5 43 L391 -19', null, soot, 4)
      for (let k = 0; k < 12; k++) {
        const x = k * 25 - 17,
          y = 8 - x * 0.16
        line(soot, 3, [x, y + 30], [x + 12, y - 2], [x + 25, y + 26])
      }
      line(soot, 8, [74, 0], [90, 36], [128, 27], [142, -3])
      line(soot, 3, [88, 31], [113, 89], [134, 24])
      disk(114, 89, 12, soot)
      disk(114, 89, 6, ember)
      path('M115 91 Q111 102 120 106 C144 129 91 136 104 111', null, soot, 6)
      line(soot, 4, [24, 193], [113, 116], [211, 183])
      const teeth = 22
      place(106, 222, 1, 0.12, () => {
        for (let i = 0; i < teeth; i++) {
          place(0, 0, 1, (tau * i) / teeth, () => {
            poly(
              [
                [-10, -101],
                [-7, -119],
                [7, -119],
                [10, -101],
              ],
              cast,
            )
            poly(
              [
                [6, -116],
                [7, -119],
                [10, -101],
                [6, -100],
              ],
              soot,
            )
            line(ember, 2, [-7, -118], [6, -118])
          })
        }
        ring(0, 0, 93, cast, 24)
        ring(0, 0, 83, soot, 6)
        ring(0, 0, 101, ember, 2)
        for (let j = 0; j < 7; j++) {
          place(0, 0, 1, (j * tau) / 7, () => {
            poly(
              [
                [-13, -95],
                [6, -96],
                [13, -16],
                [-19, -16],
              ],
              cast,
            )
            line(ember, 3, [-10, -86], [-15, -23])
            disk(0, -95, 3.68, soot)
          })
        }
        ring(0, 0, 28, soot, 11)
        ring(1, -2, 25, cast, 13)
        ring(1, -2, 32, ember, 3)
        disk(-1, -3, 17, hot)
        ring(-1, -3, 16, cast, 2.4)
      })
      poly(
        [
          [0, 264],
          [161, 305],
          [338, 323],
          [338, 394],
          [0, 390],
        ],
        steel,
      )
      for (let j = 0; j < 9; j++) {
        const x = 144 + rng() * 73
        line(soot, 7, [0, 343 + j * 6], [x, 311 + j * 4])
      }
      // A fitter on the dock below.
      path(
        'M244 189L256 148L320 136L305 164L318 195L350 218L348 375L207 379L203 266L184 290L152 254L199 215Z',
        soot,
      )
      path(
        'M246 201L260 197L252 186Q238 184 239 171L230 172L244 148L287 142L286 173L273 198L265 209Z',
        steel,
      )
      path('M239 150Q227 109 268 101Q319 90 322 150L340 160L222 153Z', soot)
      path('M221 152Q242 138 267 142L331 151L340 159L222 155Z', steel)
      path('M248 159 L263 158L257 165L251 164Z', cast)
      path('M239 137 Q250 101 283 104 Q257 112 253 135Z', ember)
      line(ember, 2, [249, 140], [258, 106], [266, 103])
      line(furnace, 3, [221, 155], [273, 157])
      path(
        'M242 158 L231 170L239 171 L237 177L244 181L244 189L254 190L256 196L265 185L252 185L240 169L244 168L249 158Z',
        ember,
      )
      line(ember, 4, [255, 194], [286, 215], [258, 217], [249, 204])
      line(ember, 3, [198, 220], [227, 202], [243, 201])
      path('M174 231 L145 166 L136 158 L142 151 L148 152 L154 173 L181 210Z', soot)
      path('M169 272L129 199L136 188L168 193L196 252Z', soot)
      line(soot, 8, [136, 208], [132, 181], [150, 172], [157, 190])
      for (let j = 0; j < 4; j++) {
        line(soot, 9, [156 + j * 4, 176 + j * 5], [137 + j, 181 + j * 6])
        line(ember, 1.5, [138, 181 + j * 6], [146, 179 + j * 6])
      }
      path('M217 218 Q222 238 206 259 L174 288 Q150 275 144 247 L145 239 L191 216 L200 228Z', steel)
      line(ember, 2, [145, 241], [190, 215], [196, 223])
      path('M236 214 L261 251 L285 235 L250 280Z M190 256L274 227L230 255Z', steel)
      // Steel sparks follow a parabolic fall across the lower half.
      for (let k = 0; k < 206; k++) {
        const t = rng(),
          x = 47 + t * (261 * rng() + 85),
          y = 301 - t * 94 * rng() + t * t * 208
        const a = 2 * t - 1.17
        const l = 3 + 6 * rng()
        line([hot, ember, furnace][k % 3], 0.66 + rng() * 1.76, [x, y], [x + l * cos(a), y + l * sin(a)])
      }
      wheel(68, 299, 10, 31, 4, 0.36, hot)
    },
  )
  poster(
    extra + 3,
    '#153f40',
    '#ebd8ae',
    'THE TERRACE GARDENS',
    'WILD COLOUR AT',
    'Mill Park',
    'BY THE PONDS   ·   STOP 07',
    () => {
      const lake = '#389795',
        lagoon = '#247a80',
        pear = '#c7c066',
        lime = '#9eae59',
        mist = '#b8d6bd',
        deep = '#103645',
        turq = '#1897a2',
        flame = '#e47025'
      rect(0, 0, 338, 373, cloud(0, 0, 0, 366, mist, lagoon))
      disk(180, 162, 142, '#f6dfa0')
      for (let k = 0; k < 28; k++) {
        const x = 338 * rng(),
          y = 175 + rng() * 130
        rect(x - 56, y, 159, 2.14, mist)
      }
      for (let i = 0; i < 345; i++) {
        let x = 338 * rng(),
          y = 251 + 122 * rng()
        rect(x - 12, y, 9 + 26 * rng(), 1.32 + rng() * 1.3, [teal, lagoon, lake, mist, deep][i % 5])
      }
      // The pond.
      function pad(x, y, k) {
        place(x, y, k, 0, () => {
          ellipse(0, 7, 52, 14, deep)
          ellipse(-1, -1, 51, 13, jade)
          ellipse(0, -4, 52, 12, lime)
          line(pear, 1.7, [-48, -5], [-19, -24, 35, -13, 49, -4])
          poly(
            [
              [0, -3],
              [44, 5],
              [19, 10],
            ],
            jade,
          )
          for (let j = 1; j < 7; j++)
            line(pear, 1.03, [0, -4], [42 * cos(j * 0.98), -4 + 8 * sin(j * 0.98)])
        })
      }
      for (let [x, y, m] of [
        [304, 266, 0.78],
        [187, 286, 0.53],
        [10, 232, 0.7],
        [88, 261, 0.91],
        [36, 284, 1.06],
        [139, 312, 1.25],
        [96, 359, 1.62],
        [302, 330, 0.93],
        [214, 364, 0.88],
      ])
        pad(x, y, m)
      function lily(x, y, k) {
        place(x, y, k, 0, () => {
          for (let j = -2; j <= 2; j++) {
            const a = j * 0.56 - PI * 0.5
            place(0, 0, 1, a, () => {
              path('M0 0Q13 -17 33 0Q12 18 0 0', ivory)
              path('M1 0Q12 1 30 -1Q14 11 1 0', '#edb795')
            })
          }
          ellipse(0, 2, 11, 4, gold)
          disk(0, -2, 3, lemon)
        })
      }
      lily(133, 305, 1.17)
      lily(38, 272, 0.76)
      lily(315, 253, 0.68)
      // Willow on the bank.
      for (let i = 0; i < 10; i++) {
        const x = 337 - 39 * i
        const h = 60 + 128 * (0.5 + 0.43 * cos(i * 0.682))
        const shade = i % 2 === 1 ? jade : green
        const s = 21 * sin(i * 2.47)
        const from = i % 2 ? x + 64 : x + 33
        line(shade, 4, [from, -8], [x + 3, 12, x - 40, h - 38, x + s, h])
        for (let j = 1; j <= 7; j++) {
          const v = j * 0.118
          const u = (1 - v) ** 2 * (from - x) - 2 * 19 * v * (1 - v) + v * v * s
          const y = h * v
          const lean = 1.6 + sin(PI * v) * 0.055 + 0.55 * cos(j * PI)
          elBlade(x + u, y - 36, 0.884 * lean, 0.41 + rng() * 0.64, shade, i % 2 ? lime : teal)
        }
      }
      function elBlade(x, y, a, k, c, rib) {
        place(x, y, k, a, () => {
          path('M0 0Q29 -20 68 0Q45 -6 32 3Q9 12 0 0Z', c)
          path('M5 0 Q30 -8 60 -2', null, rib, 1.2)
        })
      }
      path('M365 337L260 276L175 261L107 236L175 245L250 260L324 281L347 278Z', ink)
      line(lime, 3, [128, 240], [197, 261, 253, 264], [277, 271])
      line(flame, 5, [169, 225], [176, 243], [168, 249])
      line(flame, 5, [190, 223], [199, 246], [184, 251])
      // Common kingfisher. The upper line of the beak continues past the eye.
      path('M131 144 C99 73 211 58 218 128 C247 158 241 188 250 209 L289 251 L240 247L198 220Z', deep)
      path('M137 160 Q103 86 172 97 L203 124 Q172 151 203 173 Q212 217 193 239 Q135 225 137 160', flame)
      path('M138 133 L179 122 L180 167 L148 180Z', flame)
      path('M141 168 Q131 146 137 138 L181 130 L196 145 Q178 171 141 168Z', cream)
      path('M142 168 Q176 159 178 147 L190 147 C190 158 159 178 142 168Z', gold)
      path('M171 145Q230 106 235 180 L270 237Q163 227 171 145', blue)
      path('M173 153Q198 119 228 163 Q208 149 185 170Z', turq)
      path('M219 144Q253 178 266 225 L245 198Z', teal)
      path('M194 167Q204 156 219 164 L250 225Q222 216 194 167Z', deep)
      for (let i = 0; i < 4; i++) line(turq, 2.1, [187 + 7 * i, 165], [194 + 8 * i, 194, 224 + 7 * i, 218])
      for (let j = 0; j < 6; j++)
        for (let l = 0; l < 3; l++)
          ellipse(
            178 + j * 7 + l * 3,
            160 + 6 * l + 4 * cos(j * 0.849),
            1.68,
            2.98,
            j % 2 ? mist : lake,
            -0.382,
          )
      path('M103 131L147 114L159 120L145 134L130 136Z', dusk)
      poly(
        [
          [31, 148],
          [143, 113],
          [151, 128],
        ],
        deep,
      )
      poly(
        [
          [31, 148],
          [125, 130],
          [137, 132],
        ],
        scarlet,
      )
      path('M147 112 Q170 121 190 111 Q177 126 156 130Z', flame)
      path('M122 114 Q128 74 169 80 Q208 82 213 113 Q196 86 166 95Q139 101 122 114Z', turq)
      for (let j = 0; j < 8; j++)
        line(mist, 1.63, [130 + j * 9, 98 - 11 * sin(j * 0.425)], [130 + j * 10, 102 - 10 * sin(j * 0.425)])
      path('M182 127Q203 128 202 108L213 126Q200 137 182 127Z', ivory)
      disk(140, 114, 9.6, dusk)
      disk(140, 114, 6.8, black)
      disk(138, 112, 2.18, ivory)
      for (let i = 0; i < 6; i++)
        leaf(
          i % 2 ? 348 : -7,
          299 + 15 * i,
          i % 2 ? PI + 0.91 : -0.85,
          1.13 + rng() * 0.505,
          green,
          i % 3 ? teal : gold,
        )
    },
  )
  return [original, c.toDataURL('image/webp', 0.93).split(',')[1]]
}

const roads = cityNetwork().edges.map((e) => ({
  rail: e.type === 'rail',
  size: e.trunk ? 3.088 : e.type === 'rail' ? 6.442 : e.w * 0.387,
  paths: e.line.points,
}))
const track = Array.from({ length: 533 }, (_, i) => atRail((circuit * i) / 532).p)
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const result = await page.evaluate(signwriter, {
    rects: faceplates,
    stops: platforms,
    dots: loopDots,
    roads,
    track,
    lengths: { period: schedule.period },
  })
  const asset = Buffer.from(result[0], 'base64')
  const lithos = Buffer.from(result[1], 'base64')
  writeFileSync(process.argv[3] || 'assets/lithos.webp', lithos)
  console.log(4, 'lithographs', lithos.length, 'bytes')
  writeFileSync(process.argv[2] || 'assets/linePlates.webp', asset)
  console.log(faceplates.length, 'drawings', asset.length, 'bytes')
} finally {
  await browser.close()
}
