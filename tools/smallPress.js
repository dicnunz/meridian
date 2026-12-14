// Cover designs, shop bills and seventeen bindings, cut from the
// overflow sheet of the brass clock and station enamel.
export function editions({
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
}) {
  const chalk = '#eee4cb',
    pumpkin = '#e88024',
    peach = '#ffe5ba',
    blueblack = '#14293d',
    blackTea = '#322018',
    cerulean = '#296480',
    purple = '#6b385a',
    paper = '#e6dec7'
  function aroundPoint(x, y, rotation, fn) {
    g.save()
    g.translate(x, y)
    if (rotation) g.rotate(rotation)
    fn()
    g.restore()
  }
  function large(title, x, y, size, col, width, face = serif, italic = false) {
    text(title, x, y, (italic ? 'bold italic ' : 'bold ') + size + 'px ' + face, col, width)
  }
  function rotated(title, x, y, size, col, width, face = serif) {
    aroundPoint(x, y, 0.25 * tau, () => large(title, 0, size * 0.31, size, col, width, face))
  }
  function hatch(x, y, w, h, c, rad = 2) {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    for (let i = -h; i < w; i += rad * 2.5) line(c, rad, [x + i, y], [x + i + h, y + h])
    g.restore()
  }
  function crossing(x, y, w, h, fg, bg) {
    g.save()
    g.translate(x, y)
    g.scale(w / 398, h / 144)
    g.beginPath()
    g.rect(0, 0, 398, 144)
    g.clip()
    rect(0, 0, 398, 144, bg)
    hatch(0, 12, 398, 132, fg, 1)
    const wall = (v, k) => {
      for (let j = 0; j < 49; j++) {
        let u = j * 10,
          r = 7 + rnd() * 23
        rect(u, v - r, 11, r + 28, k)
        if (j % 4 === 1) rect(u + 4, v - 41, 3, 16, k)
      }
    }
    wall(98, fg)
    polygon(fg, [0, 78], [398, 103], [398, 144], [0, 144])
    for (let u = 0; u < 420; u += 44) {
      oval(u, 131, 18, 38, bg)
      line(fg, 3, [u - 16, 137], [u + 16, 137])
    }
    line(bg, 5, [0, 88], [360, 97], [398, 99])
    // Two riveted carriages and overhead contact wires.
    g.rotate(0.035)
    rect(43, 38, 259, 38, fg)
    rect(49, 39, 246, 27, bg)
    rect(59, 69, 235, 3, bg)
    for (let i = 0; i < 15; i++) {
      let x = 49 + 16 * i
      rect(x, 42, i === 14 ? 21 : 12, 22, fg)
      if (i === 0 || i === 14) line(bg, 2, [x + 3, 55], [x + 11, 47])
    }
    rect(43, 31, 259, 6, fg)
    rect(169, 37, 7, 38, fg)
    line(fg, 3, [94, 30], [75, 17], [100, 4], [126, 17], [105, 30])
    line(fg, 2, [0, 12], [164, 0], [247, 14], [398, 9])
    for (let x of [33, 332]) {
      rect(x, -8, 5, 96, fg)
      line(fg, 4, [x, 28], [x + 32, -6])
    }
    g.restore()
  }
  piece('daily', paper, () => {
    const lead = [
      'This morning the bell sounded again',
      'in the airy Palm Court. Riders crowded',
      'the garden platform before the first car',
      'rolled in beneath the glass and iron roof.',
      'The first passenger was the daughter',
      'of a railwayman who helped lay the last',
      'section of the old embankment. She had',
      'returned for the long journey to the lake.',
      '   “I had forgotten how the rails sang',
      'just before we crossed Basin Bridge.”',
      'Her green ticket, nearly thirty years old,',
      'was punched by an honorary conductor.',
    ]
    const column = (x, y, width, body) => {
      body.forEach((s, i) => text(s, x, y + i * 13, '11px ' + serif, ink, width, 'left'))
    }
    large('The Daily Arc', 256, 78, 78, ink, 457)
    line(ink, 5, [20, 96], [492, 96])
    large(
      'B E L L W E T H E R    •    E X C H A N G E   E D I T I O N    •    N °  1 8 7',
      256,
      117,
      14,
      ink,
      442,
      sans,
    )
    line(ink, 1.8, [21, 129], [491, 129])
    large('Back on the rails', 256, 186, 61, ink, 461)
    text('Garden line returns to the water after seven summers', 256, 217, 'italic 21px ' + serif, ink, 443)
    crossing(23, 232, 464, 159, ink, '#beb7a3')
    text(
      'Test car crosses the viaduct at dawn   /   G. Suleiman',
      27,
      406,
      'italic 13px ' + serif,
      ink,
      421,
      'left',
    )
    line(ink, 1.6, [23, 414], [489, 414])
    column(23, 435, 211, lead)
    line(ink, 1.4, [247, 425], [247, 600])
    large('Winter citrus fair', 374, 453, 29, ink, 206)
    column(260, 477, 226, [
      'Growers from the southern valleys joined',
      'their neighbors for the annual fruit market.',
      'A record crop of golden oranges arrived',
      'in the early hours aboard the night train.',
      '   Visitors are invited to try a free sample',
      'and a small loaf of Luna’s famous bread.',
      'All are welcome at the communal table.',
      'Look for the painted awning at bay twelve.',
    ])
    line(ink, 2, [261, 582], [484, 582])
    large('Music in Palm Court    9', 373, 602, 18, ink, 224)
    line(ink, 4, [23, 611], [489, 611])
    text(
      'Inside   /   Tide table    5    •    Gardens    8    •    Classifieds    16    •    Sport    20',
      256,
      630,
      'bold 12px ' + sans,
      ink,
      447,
    )
  })
  piece('menu', black, () => {
    rules(14, 14, 484, 612, gold, 3.4)
    rules(21, 21, 470, 598, chalk, 1.6)
    for (let side of [0, 1])
      for (let edge of [0, 1]) star(38 + 436 * side, 38 + 564 * edge, 7, 12, 0.364, 0.22, gold)
    large('Luna & Co.', 256, 93, 68, peach, 413, serif, true)
    text('F R E S H   F R O M   T H E   O V E N', 256, 125, 'bold 17px ' + sans, gold, 406)
    const items = [
      ['Milk bread', '3.40'],
      ['Almond croissant', '2.75'],
      ['Spiral bun', '1.90'],
      ['Lemon tart', '3.10'],
      ['Espresso', '1.50'],
      ['Flat white', '2.20'],
      ['Golden tea', '1.80'],
      ['Orange press', '2.95'],
    ]
    for (let i = 0; i < items.length; i++) {
      let y = 184 + 43 * i + (i > 3 ? 23 : 0)
      let [a, b] = items[i]
      text(a, 55, y, 'italic 31px ' + serif, chalk, 258, 'left')
      text(b, 458, y, 'bold 25px ' + mono, chalk, 109, 'right')
      for (let j = 0; j < 6; j++) oval(322 + j * 10, y - 6, 1.6, 1.6, sand)
    }
    for (let y of [143, 336, 530]) line(gold, 1.87, [47, y], [467, y])
    large('Citrus fair', 256, 571, 34, gold, 368)
    large('Tasting loaf  •  On the house', 256, 599, 23, chalk, 372, sans)
  })
  const books = [
    ['THE', 'HALF-LIGHT', 'C. Rist', 'Novel', blueblack, peach],
    ['CITRUS', 'OF THE RIDGE', 'J. Weir', 'Field guide', green, cream],
    ['Under', 'the Arch', 'Emil Llull', 'Travel', claret, gold],
    ['THE', 'BLUE MILE', 'Isola Klein', 'Poems', peach, cerulean],
    ['AERIAL', 'SURVEY', 'No. 17', 'Geography', sun, blue],
    ['THE GREEN', 'ROOM', 'May Leung', 'Novel', fir, gold],
    ['RAIL', 'REVIEW', 'Nº 33', 'Transport', blueblack, red],
    ['Palm Court', 'SONGS', 'E. Rowan', 'Music', purple, cream],
  ]
  function frond(x, y, r, a, c) {
    aroundPoint(x, y, a, () => {
      line(c, r * 0.019, [0, 10], [0, -r])
      for (let i = 0; i < 10; i++) {
        let v = (r * i) / 11
        const s = 0.115 + 0.047 * Math.sin(i * 0.37)
        for (let k of [-1, 1])
          oval(k * r * s, -v, r * 0.048, r * (s + 0.01), c, 0.21 + 1.227 * k - i * 0.051 * k)
      }
    })
  }
  for (let i = 0; i < 8; i++)
    piece('book' + i, books[i][4], () => {
      const [t, s, a, genre, bg, fg] = books[i]
      rules(9, 10, 238, 364, fg, i % 2 ? 4 : 1.7)
      if (i % 2) rules(15, 16, 226, 352, fg, 1.5)
      if (i === 0) {
        oval(128, 204, 88, 88, peach)
        oval(152, 185, 76, 78, black)
        for (let j = 0; j < 25; j++)
          star(128 + 68 * (rnd() - 0.5), 192 + 71 * (rnd() - 0.5), 4, 1 + 4 * rnd(), 0.388, 0, white)
        for (let k = 0; k < 6; k++) line(bg, 2, [23, 232 + k * 9], [231, 232 + k * 9])
      }
      if (i === 1) {
        for (let [x, y, u, v, q] of [
          [116, 186, 28, 71, -0.83],
          [156, 169, 23, 61, 1.14],
          [138, 246, 33, 82, 1.83],
        ]) {
          oval(x, y, u, v, teal, q)
          line(
            fg,
            1.4,
            [x - v * Math.sin(q), y + v * Math.cos(q)],
            [x + v * Math.sin(q), y - v * Math.cos(q)],
          )
        }
        for (let [x, y, r] of [
          [166, 204, 48],
          [94, 237, 64],
        ]) {
          oval(x, y, r, r, pumpkin)
          for (let j = 0; j < 291; j++) {
            let b = rnd() * tau,
              v = 0.97 * Math.sqrt(rnd()) * r
            oval(x + v * Math.sin(b), y + v * Math.cos(b), 0.98, 0.97, rnd() > 0.6 ? sun : rust)
          }
          star(x + 3, y - r + 5, 5, 10, 0.5, 1, fir)
        }
      }
      if (i === 2) {
        for (let k = 0; k < 4; k++) {
          let y = 211 + k * 4,
            w = 85 - k * 16
          oval(128, y, w, w, fg)
          rect(128 - w, y, w * 2, 301 - y, fg)
          oval(128, y + 2, w - 7, w - 7, bg)
          rect(128 - w + 7, y + 2, w * 2 - 14, 300 - y, bg)
        }
        star(128, 237, 9, 20, 0.46, 0, cream)
      }
      if (i === 3) {
        oval(177, 165, 44, 44, red)
        for (let j = 0; j < 5; j++) {
          let y = 220 + j * 16
          let pts = []
          for (let k = 0; k < 42; k++) pts.push([26 + k * 5, y + 12 * Math.sin(k * 0.244 + j * 0.521)])
          line(j === 1 ? blueblack : fg, 7, ...pts)
        }
        line(blue, 4, [50, 204], [97, 204])
        polygon(blue, [73, 137], [73, 197], [42, 197])
      }
      if (i === 4) {
        for (let j = 0; j < 14; j++) {
          const x = 128 + Math.sin(0.53 * j) * 48,
            y = 190 + j * 6.31
          g.strokeStyle = fg
          g.lineWidth = 1.9
          g.beginPath()
          g.ellipse(x, y, 38 + j * 1.6, 45, j * 0.43, 0, tau)
          g.stroke()
        }
      }
      if (i === 5) {
        oval(128, 217, 84, 84, gold)
        for (let j = -2; j <= 2; j++)
          frond(127 + j * 12, 285, 118 + 20 * rnd(), j * 0.426, j % 2 ? fir : green)
      }
      if (i === 6) {
        crossing(19, 142, 218, 111, blackTea, peach)
        rect(19, 266, 218, 39, fg)
        large('THE NEW ROUTE', 128, 293, 22, white, 203, sans)
      }
      if (i === 7) {
        for (let j = 0; j < 5; j++) line(fg, 2, [31, 199 + 14 * j], [225, 209 + 14 * j])
        for (let [u, v] of [
          [62, 237],
          [101, 224],
          [174, 201],
        ]) {
          oval(u, v, 17, 11, fg, -0.389)
          line(fg, 4, [u + 13, v], [u + 13, v - 69])
        }
        line(fg, 11, [75, 168], [114, 155])
      }
      const family = i > 3 ? sans : serif
      large(t, 128, 63, 42, fg, 193, family, i === 2 || i === 7)
      large(s, 128, 103, i === 1 ? 26 : 37, fg, 204, family, i === 2)
      large(a, 128, 345, 22, i === 6 ? cream : fg, 191, sans)
      // The folded seam and the waxed edge on a hardcover.
      rect(0, 1, 14, 383, gradient(0, 0, 14, 0, ['#100a034a', '#fff8dc48', '#160b0582', '#13090424']))
    })
  const more = [
    'The lake road',
    'Atlas of winds',
    'Hot Summer',
    'Belvedere',
    'Selected Essays',
    'The surveyor',
    'MIDNIGHT',
    'A winter orchard',
  ]
  for (let i = 0; i < 16; i++) {
    const [a, b, by, genre, bg, fg] = books[(i * 5 + 3) % 8]
    piece('spine' + i, bg, () => {
      const reverse = i > 7,
        ground = reverse ? fg : bg,
        tint = reverse ? bg : fg
      rect(0, 0, 64, 256, ground)
      for (let y of [9, 14, 201, 207, 244]) rect(3, y, 58, y === 201 ? 4 : 2, tint)
      rotated(i > 7 ? more[i - 8] : a + ' ' + b, 32, 109, 22, tint, 163, i % 3 === 1 ? sans : serif)
      if (i % 2) star(32, 226, 7, 13, 0.421, 0, tint)
      else large('MP', 32, 233, 16, tint, 48)
      rect(0, 0, 64, 256, gradient(0, 0, 64, 0, ['#190f04a3', '#fff5ce31', '#fffbef00', '#00000051']))
    })
  }
  for (let [name, title, price, sub] of [
    ['navels', 'Oranges', '2.25', 'RIDGE NAVELS'],
    ['blush', 'Pears', '2.90', 'RED BLUSH'],
    ['pippin', 'Apples', '1.75', 'PIPPIN'],
    ['lime', 'Lemons', '3.10', 'SWEET LEMON'],
    ['loaf', 'Milk loaf', '3.40', 'BAKED TODAY'],
    ['roll', 'Spiral bun', '1.90', 'CINNAMON'],
    ['special', 'Tasting', 'FREE', 'CITRUS FAIR'],
    ['runner', 'Courier', '12', 'APPLY HERE'],
  ]) {
    const bright = ['special', 'runner'].includes(name)
    const base = bright ? rust : black,
      tint = bright ? white : chalk
    piece(name, base, () => {
      rules(8, 8, 240, 112, tint, 2.6)
      text(title, 18, 57, 'italic bold 38px ' + serif, tint, 207, 'left')
      text(price, 236, 105, 'bold 36px ' + sans, bright ? cream : sun, 84, 'right')
      text(sub, 17, 97, 'bold 14px ' + sans, tint, 119, 'left')
      line(tint, 1.2, [17, 66], [235, 66])
    })
  }
  ;['luna', 'stamp', 'seal', 'balance', 'flake', 'sonata', 'bird', 'shell'].forEach((key, i) => {
    const bg = [claret, green, pumpkin, paper, peach, red, blue, teal][i],
      fg = [cream, white, blackTea, ink, rust, blackTea, gold, peach][i]
    piece(key, bg, () => {
      g.translate(64, 64)
      ring(55, fg, 2.8)
      ring(50, fg, 1.8)
      if (i === 0) {
        disc(41, fg)
        oval(14, -9, 33, 32, bg)
        star(18, -8, 6, 18, 0.38, 0, fg)
      } else if (i === 1) {
        emblem(0, 0, 84, cream, gold)
      } else if (i === 2) {
        large('BAY', 0, -9, 19, fg, 85, sans)
        large('12', 0, 29, 43, fg, 78, sans)
      } else if (i === 3) {
        around(42, (j) => {
          rect(-1.2, -46, 2.4, j % 7 ? 7 : 14, fg)
        })
        centre('kg', 19, '15px ' + sans, fg, 32)
        line(rust, 4, [2, 8], [-14, -41])
        disc(4, fg)
      } else if (i === 4) {
        around(9, () => polygon(fg, [0, 7], [8, 26], [0, 46], [-8, 26]))
        disc(6, fg)
      } else if (i === 5) {
        ring(18, fg, 1.9)
        disc(6, fg)
        centre('W A L T Z', -24, 'bold 13px ' + sans, fg, 65)
        centre('45', 36, 'bold 12px ' + mono, fg, 24)
      } else if (i === 6) {
        polygon(fg, [-44, 16], [-29, -27], [0, -1], [34, -27], [41, 22], [27, -10], [0, 21], [-27, -13])
      } else {
        around(14, () => oval(0, 24, 5, 19, fg, 0.168))
        disc(7, fg)
      }
    })
  })
}
