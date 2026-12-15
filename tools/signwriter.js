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
  return c.toDataURL('image/webp', 0.934).split(',')[1]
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
  const asset = Buffer.from(result, 'base64')
  writeFileSync(process.argv[2] || 'assets/linePlates.webp', asset)
  console.log(faceplates.length, 'drawings', asset.length, 'bytes')
} finally {
  await browser.close()
}
