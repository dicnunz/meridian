// Procedural surface art, drawn offline so fonts, wear and woven repeats are
// consistent on every device. One sRGB atlas for the home and other interiors.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'

function drawBook() {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d', { willReadFrequently: true })
  let state = 511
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
  const red = '#993e31',
    claret = '#74292b',
    ink = '#182f3a',
    cloud = '#efcb94',
    gold = '#c79651',
    fir = '#2e5149',
    sky = '#678981',
    blush = '#ce7257',
    coal = '#211e24'
  const gen = (n, op) => {
    for (let j = 0; j < n; j++) op(j)
  }
  function medallion(x, y, r, accent = claret) {
    g.save()
    g.translate(x, y)
    g.scale(r / 65, r / 65)
    star(0, 0, 8, 65, 0.56, 0, cloud)
    star(0, 0, 8, 60, 0.57, 0, ink)
    gen(8, (i) => {
      g.rotate(tau / 8)
      polygon(i % 2 ? gold : sky, [18, 0], [28, -8], [50, 0], [28, 8])
      polygon(ink, [26, 0], [31, -4], [38, 0], [31, 4])
      rect(19, -2, 6, 4, cloud)
      star(16, 0, 4, 4, 0.57, 0, cloud)
    })
    star(0, 0, 8, 23, 0.73, 0, blush)
    star(0, 0, 8, 19, 0.76, 0, accent)
    oval(0, 0, 8, 8, cloud)
    star(0, 0, 6, 7, 0.52, 0, ink)
    g.restore()
  }
  function garland(x, y, w, s, alt = false) {
    g.save()
    g.translate(x, y)
    g.scale(w / 84, s / 66)
    polygon(
      alt ? fir : red,
      [0, -29],
      [15, -12],
      [36, 0],
      [15, 12],
      [0, 29],
      [-15, 12],
      [-36, 0],
      [-15, -12],
    )
    line(cloud, 2, [-45, 0], [-27, 0], [0, -23], [27, 0], [45, 0])
    line(cloud, 2, [-27, 0], [0, 23], [27, 0])
    for (let side of [-1, 1]) {
      line(gold, 2, [side * 17, 0], [side * 26, -14], [side * 30, -14], [side * 33, -21])
      polygon(fir, [side * 14, 0], [side * 32, -8], [side * 25, 0], [side * 32, 8])
      oval(side * 36, -20, 5, 3, blush, 0.6)
      line(sky, 2, [side * 26, 16], [side * 31, 22], [side * 35, 22], [side * 35, 14], [side * 40, 14])
      star(side * 21, 0, 4, 4, 0.51, 0, cloud)
    }
    medallion(0, 0, 18)
    g.restore()
  }
  g.save()
  g.beginPath()
  g.rect(0, 0, 1024, 1024)
  g.clip()
  rect(0, 0, 1024, 1024, claret)
  // Rows of staggered garden diamonds around a rose window medallion.
  for (let y = 0; y < 17; y++)
    for (let x = 0; x < 17; x++) {
      g.save()
      g.translate(x * 64, y * 64)
      if ((x + y) % 2 === 0) {
        for (let side of [-1, 1]) {
          line(gold, 2, [0, side * 61], [-18, side * 41], [-45, side * 20], [-61, 0])
          line(ink, 3, [0, side * 57], [24, side * 31], [37, side * 23], [56, 0])
          for (let j = 1; j < 4; j++) {
            let z = 15 * j
            oval(z, side * (z - 57), 4, 10, j === 2 ? cloud : sky, 0.34 * side)
            oval(z - 7, side * (z - 69), 9, 4, j === 2 ? blush : gold, -0.27 * side)
          }
        }
        if (x % 2 === 0) medallion(0, 0, 41)
        else {
          star(0, 0, 8, 38, 0.67, 0, gold)
          star(0, 0, 8, 34, 0.63, 0, ink)
          medallion(0, 0, 23)
        }
      } else {
        star(0, 0, 4, 31, 0.376, 0, blush)
        star(0, 0, 4, 26, 0.431, 0, ink)
        medallion(0, 0, 15)
      }
      g.restore()
    }
  // Four mirrored field spandrels.
  g.save()
  g.translate(512, 512)
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2)
    for (let [d, col] of [
      [253, coal],
      [240, cloud],
      [233, red],
      [225, ink],
    ]) {
      polygon(col, [-419, -419], [-419 + d, -419], [-419, -419 + d])
    }
    medallion(-314, -314, 46, fir)
    for (let i = 0; i < 4; i++) {
      g.save()
      g.translate(-197 - i * 61, -379 + i * 61)
      g.rotate(Math.PI * 0.75)
      garland(0, 0, 76, 43, i % 2)
      g.restore()
    }
  }
  g.restore()
  for (let [r, ratio, col] of [
    [293, 0.713, ink],
    [284, 0.707, cloud],
    [279, 0.701, claret],
    [266, 0.687, gold],
    [260, 0.689, ink],
  ]) {
    star(512, 512, 8, r, ratio, 0, col)
  }
  g.save()
  g.translate(512, 512)
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4)
    medallion(191, 0, 42)
    for (let s of [-1, 1]) {
      line(cloud, 3, [172, s * 6], [154, s * 24], [151, s * 47], [135, s * 57])
      oval(163, s * 36, 11, 5, sky, -0.41 * s)
      oval(131, s * 19, 12, 6, blush, 0.64 * s)
      star(128, s * 51, 8, 21, 0.66, 0, gold)
      medallion(128, s * 51, 17)
      line(cloud, 2, [191, s * 45], [189, s * 23], [219, 0])
      oval(199, s * 28, 14, 5, red, -0.22 * s)
      star(240, 0, 4, 13, 0.36, 0, cloud)
    }
  }
  medallion(0, 0, 143)
  medallion(0, 0, 53, fir)
  g.restore()
  for (let k = 0; k < 4; k++) {
    g.translate(1024, 0)
    g.rotate(Math.PI / 2)
    rect(0, 0, 1024, 137, ink)
    for (const [ofs, size, col] of [
      [0, 10, claret],
      [4, 2, cloud],
      [12, 19, red],
      [30, 1, gold],
      [35, 2, cloud],
      [103, 3, gold],
      [110, 17, red],
      [128, 3, cloud],
      [135, 2, gold],
    ]) {
      rect(0, ofs, 1024, size, col)
    }
    gen(64, (i) => {
      star(8 + i * 16, 21, 4, 8, 0.57, 0, i % 2 ? cloud : sky)
      star(8 + i * 16, 118, 4, 8, 0.55, 0, i % 2 ? gold : cloud)
      line(gold, 1, [i * 16, 106], [8 + i * 16, 115], [16 + i * 16, 106])
    })
    gen(10, (j) => garland(134 + j * 84, 69, 84, 64, j % 2))
  }
  for (let u of [68, 956])
    for (let v of [68, 956]) {
      rect(u - 40, v - 40, 80, 80, ink)
      medallion(u, v, 50)
    }
  g.restore()
  // Locally printed spines, different bindings, small foundry marks and
  // volumes, cloth cases and a run of numbered municipal field guides.
  const titles = [
    'The Orchard Almanac',
    'A Summer on the Rim',
    'Seed Library',
    'CLOUDS',
    'TIDE TABLES',
    'Open Country',
    'Saturday Letters',
    'A GUIDE TO FINCHES',
    'Tender leaves',
    'Steel & Glass',
    'The eastern line',
    'Fallow',
    'Wayside Flowers',
    'The salt garden',
    'Lakes of Meridian',
    'Water & Light',
    'NOVEMBER',
    'In the noon field',
    'Limestone',
    'The Lark',
    'To The Orchard',
    'LOCAL WEATHER',
    'FERNS',
    'DARK SKY',
    'Haven Stories',
    'BELLWETHER',
    'Aster & Finch',
    'Old rooms',
    'CONSERVATORIES',
    'Figs and Pears',
    'A Growing Season',
    'Among the Tides',
    'NORTH LAKE',
    'The Turning House',
    'Field Notes',
    'WATERSHED',
    'The map room',
    'The Slow Train',
    'Snowfall',
    'UNBROKEN',
    'The Far Platform',
    'Root and Vine',
    'August Coffee',
    'RURAL DESIGN',
    'Today',
    'The Golden Grasses',
    'Kettle & Cup',
    'HISTORIES',
    'Lost Lake',
    'GREAT RAILWAYS',
    'Summer Almanac',
    'January',
    'Field Atlas',
    'GOLD LEAF',
    'How Roses Grow',
    'PROVISIONS',
    'Survey Manual',
    'Survey Manual',
    'Survey Manual',
    'Survey Manual',
    'Sky Atlas',
    'Sky Atlas',
    'Sky Atlas',
    'Sky Atlas',
  ]
  const authors = [
    'J. OAK',
    'N. WEN',
    'T. M. MORI',
    'E. FEN',
    'C. LAKE',
    'S. RAI',
    'I. YATES',
    'H. DAY',
    'NOOR',
    'KEITA',
    'E. MAZ',
    'TOUMA',
  ]
  const cloth = [
    '#2e454c',
    '#8a3f29',
    '#1e4d50',
    '#c79445',
    '#e2c8a1',
    '#5a2c24',
    '#d3b481',
    '#823733',
    '#36566c',
    '#9a783f',
    '#9c4f32',
    '#aa6652',
    '#737754',
    '#4d6057',
  ]
  for (let i = 0; i < 64; i++) {
    const j = i < 56 ? Math.floor(rnd() * cloth.length) : i < 60 ? 2 : 5
    const dark = j === 3 || j === 4 || j === 6 || j === 9
    const a = dark ? coal : cloud,
      b = dark ? claret : gold
    g.save()
    g.translate(1024 + (i % 16) * 64, Math.floor(i / 16) * 256)
    rect(0, 0, 64, 256, cloth[j])
    rect(
      0,
      0,
      64,
      256,
      gradient(0, 0, 64, 0, ['#130f1088', '#dfc99c11', '#edd8c622', '#fff0d311', '#1e101351']),
    )
    rect(0, 0, 64, 256, gradient(0, 0, 0, 256, ['#fbe3bd29', '#d0aa6700', '#00000004', '#211b0c64']))
    let sans = i % 5 === 1 || i % 5 === 4
    let block = i % 3 === 1
    if (block) {
      rect(2, 39, 60, 155, i % 2 ? '#c8ae78' : ink)
      rect(3, 46, 58, 2, i % 2 ? ink : cloud)
      rect(3, 185, 58, 1, i % 2 ? ink : cloud)
    }
    let fg = block ? (i % 2 ? ink : cloud) : a
    if (i % 6 !== 0) {
      for (const y of [12, 16, 213, 219, 246]) {
        rect(4, y, 56, i % 4 === 0 ? 3 : 1, b)
        if (y === 12 || y === 213) rect(6, y + 3, 53, 1, '#251d1844')
      }
    }
    if (i % 3 === 0) medallion(32, 33, 13)
    else
      text(
        i >= 56 ? 'VOL. ' + ((i % 4) + 1) : String(i + 1).padStart(2, '0'),
        32,
        32,
        'bold 14px serif',
        a,
        39,
      )
    g.save()
    g.translate(32, 116)
    g.rotate(Math.PI * 0.5)
    text(
      titles[i],
      0,
      i % 2 === 0 ? 0 : 5,
      sans ? 'bold 16px sans-serif' : i % 4 === 0 ? 'italic bold 21px serif' : 'bold 18px serif',
      fg,
      126,
    )
    if (i % 2 === 0) text(authors[i % authors.length], 0, 15, 'bold 11px sans-serif', fg, 91)
    g.restore()
    if (i % 5 === 0) star(32, 234, 8, 10, 0.51, 0, a)
    else text(i % 2 ? 'R I M' : 'P R E S S', 32, 236, 'bold 10px serif', a, 51)
    rect(4, 2, 1, 251, '#ebe5b552')
    rect(59, 2, 2, 251, '#2b1a2066')
    g.restore()
  }
  // A block print of the valley at dawn. Layered stipple along the
  // ridge line and small waves cut into the river bank.
  g.save()
  g.translate(0, 1024)
  g.beginPath()
  g.rect(0, 0, 640, 512)
  g.clip()
  rect(0, 0, 640, 512, gradient(0, 0, 0, 430, ['#506f7b', '#c3b8a4', '#f3c482', '#bc7652']))
  for (let j = 0; j < 76; j++) {
    let x = rnd() * 640,
      y = rnd() * 267
    oval(x, y, 6 + rnd() * 99, rnd() * 6, '#eff0ce2a')
  }
  oval(477, 171, 74, 74, '#ffe1a2')
  const ridge = (x, k) =>
    189 +
    k * 32 +
    27 * Math.cos(0.011 * x + 1 + k * 0.532) +
    15 * Math.sin(x * 0.036 + k * 0.716) +
    7 * Math.sin(x * 0.072 + k)
  for (let k = 0; k < 5; k++) {
    const col = ['#a4917e', '#776f69', '#58676a', '#3b5456', '#274849'][k]
    for (let x = 0; x <= 640; x++) {
      let y = ridge(x, k) + rnd() * 4
      rect(x, y, 1.25, 512 - y, col)
      if (k >= 3) {
        let h = 3 + Math.pow(rnd(), 4) * 32
        polygon(col, [x, y - h], [x + h * 0.242, y + 5], [x - h * 0.23, y + 5])
      }
    }
  }
  rect(0, 350, 640, 162, gradient(0, 350, 0, 512, ['#dfbe8f', '#8ca5a0', '#678386']))
  for (let i = 0; i < 1260; i++)
    rect(
      640 * rnd(),
      350 + 162 * rnd(),
      2 + 42 * rnd(),
      0.51 + rnd() * 2,
      rnd() > 0.46 ? '#ecdfa33c' : '#363f4342',
    )
  for (let x = 0; x < 640; x += 1) {
    let y = 440 + x * 0.24 + 1.5 * rnd() + 16 * Math.sin(0.018 * x)
    rect(x, y, 1.6, 130, ink)
  }
  for (let k = 0; k < 33; k++) {
    let x = rnd() * 256,
      h = (1 - x / 325) * (0.3 + 0.77 * rnd()) * 337,
      y = 460 + 0.234 * x
    rect(x, y - h, h * 0.032, h, coal)
    for (let u = 0; u < 36; u++) {
      const size = (u + 4) * h * 0.0041
      const b = y - h + u * 0.02 * h
      for (let s of [-1, 1])
        polygon(
          k % 3 ? ink : coal,
          [x, b],
          [x + s * size * (0.866 + rnd() * 0.53), b + size * 0.718 + 12],
          [x, b + size * 0.766 + 15],
        )
    }
  }
  for (let j = 0; j < 6; j++) {
    let x = 287 + j * 17,
      y = 106 + Math.sin(j * 0.87) * 17,
      d = 4 + rnd() * 8
    line('#303a3b', 2, [x - d, y - 3], [x, y], [x + d, y - 5])
  }
  g.restore()
  // Pages from the seed catalogue and a loose leaf wall calendar.
  g.save()
  g.translate(640, 1024)
  rect(0, 0, 384, 512, '#ebdfbd')
  rect(0, 0, 384, 88, fir)
  text('H A V E N   R I D G E', 192, 38, 'bold 25px sans-serif', cloud, 344)
  text('Farm & garden', 192, 73, 'italic 32px serif', '#f7f3dd', 344)
  gen(9, (i) => {
    let x = 66 + (i % 3) * 130,
      y = 181 + Math.floor(i / 3) * 116
    let col = [red, gold, blush, claret][i % 4]
    line(fir, 3, [x + 11, y + 19], [x - 8, y - 53])
    for (let s of [-1, 1]) oval(x + s * 14, y - 10 + s * 6, 11, 19, fir, 0.69 * s)
    for (let s = 0; s < 10; s++) {
      let a = (s * tau) / 10
      oval(x - 7 + Math.cos(a) * 17, y - 49 + Math.sin(a) * 17, 19, 6, col, a)
    }
    oval(x - 7, y - 49, 13, 13, ink)
    oval(x - 6, y - 49, 9, 9, gold)
    text(
      ['Aster', 'Dahlia', 'Cosmos', 'Poppy', 'Lupine', 'Daisy', 'Rose', 'Crocus', 'Yarrow'][i],
      x,
      y + 42,
      'italic bold 21px serif',
      ink,
      115,
    )
  })
  line('#604633', 2, [20, 475], [364, 475])
  text('S E E D S   /   S P R I N G', 192, 500, 'bold 17px serif', ink, 344)
  g.restore()
  // Local paper and time card.
  g.save()
  g.translate(1024, 1024)
  rect(0, 0, 384, 512, '#d8c8a6')
  text('The Ridge Register', 192, 56, 'bold 42px serif', coal, 356)
  line(coal, 4, [17, 68], [368, 68])
  line(ink, 1, [17, 88], [368, 88])
  text(
    'C I T Y   &   C O U N T R Y     •     W E E K E N D   E D I T I O N',
    192,
    83,
    'bold 10px serif',
    coal,
    354,
  )
  text('Rail gardens reopen', 192, 125, 'bold 34px serif', ink, 342)
  text('First harvest returns to the old exchange', 192, 150, 'italic 18px serif', ink, 342)
  rect(17, 161, 229, 145, '#718383')
  for (let i = 0; i < 14; i++) {
    let y = 161 + 92 * rnd(),
      x = 19 + rnd() * 212
    rect(x, y, 9, 305 - y, '#344446')
    rect(x + 3, y - 6, 3, 24, coal)
  }
  rect(17, 274, 229, 32, ink)
  for (let i = 0; i < 12; i++) {
    const d = i * 18
    rect(30 + d, 235, 4, 58, '#ac9a77')
    line('#c3b998', 2, [25 + d, 231], [28 + d, 213], [40 + d, 208], [47 + d, 215], [50 + d, 235])
  }
  rect(24, 231, 218, 6, '#8c7961')
  rect(25, 290, 212, 4, coal)
  const paragraph = (x, y, w, rows) => {
    for (let k = 0; k < rows; k++) {
      let m = x
      while (m < x + w - 7) {
        let width = 4 + rnd() * 19
        rect(m, y + k * 7, Math.min(width, w + x - m), 1.4 + rnd() * 1.26, '#514b42')
        m += width + 2.33
      }
    }
  }
  paragraph(255, 160, 109, 49)
  paragraph(17, 319, 106, 26)
  paragraph(139, 319, 106, 26)
  g.restore()
  const labels = [
    'JASMINE',
    'BLACK TEA',
    'Sage',
    'OLIVES',
    'SUGAR',
    'TOMATO',
    'GINGER',
    'ROAST',
    'HONEY',
    'SEA SALT',
    'BASIL',
    'CINNAMON',
  ]
  labels.forEach((title, i) => {
    let x = 1408 + (i % 4) * 160,
      y = 1024 + Math.floor(i / 4) * 170
    g.save()
    g.translate(x, y)
    const paper = [claret, '#e3cfa9', fir, '#d8be87', ink, '#af5239'][i % 6],
      paint = i % 6 === 1 || i % 6 === 3 ? claret : '#eed9a9'
    rect(0, 0, 160, 170, paper)
    g.strokeStyle = paint
    g.lineWidth = 3
    g.strokeRect(7, 7, 146, 156)
    line(paint, 1, [15, 13], [145, 13])
    line(paint, 1, [15, 156], [145, 156])
    text('H A V E N', 80, 34, 'bold 16px serif', paint, 130)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      oval(80 + Math.cos(a) * 16, 67 + Math.sin(a) * 16, 13, 5, paint, a)
    }
    oval(80, 67, 8, 8, i % 2 ? red : gold)
    text(title, 80, 118, 'bold 23px serif', paint, 126)
    text('VALLEY CO-OP', 80, 145, 'bold 12px sans-serif', paint, 126)
    g.restore()
  })
  // Four woven samples. These repeat across upholstery and throws.
  for (let col = 0; col < 4; col++) {
    g.save()
    g.translate(col * 512, 1536)
    g.beginPath()
    g.rect(0, 0, 512, 512)
    g.clip()
    rect(0, 0, 512, 512, ['#cdb893', '#9b4934', '#9da181', '#32564d'][col])
    if (col < 2) {
      for (let k = 0; k < 2; k++) {
        g.translate(512, 0)
        g.rotate(Math.PI * 0.5)
        for (let i = 0; i <= 512; i += 170.667) {
          rect(i - 45, 0, 90, 512, col === 1 ? '#342f4075' : '#ecd9b964')
          rect(i - 23, 0, 46, 512, col === 1 ? '#1c313aca' : '#38636638')
          rect(i - 17, 0, 34, 512, col === 1 ? '#74958d71' : '#e5d6b087')
          for (let j of [-28, 28, -12, 12, -47, 47])
            rect(i + j, 0, 2, 512, col === 1 ? '#caa67aa1' : '#6e473188')
          rect(i + 82, 0, 6, 512, '#eee6a2aa')
          rect(i + 73, 0, 2, 512, '#3529376c')
        }
      }
    } else if (col === 2) {
      for (let i = 0; i < 32; i++) {
        let a = i * 16
        for (let j = 0; j < 44; j++) {
          let y = j * 12
          line('#373d292a', 2, [a, y], [a + 8, y + 4], [a + 16, y])
          line('#f6f6d939', 2, [a, y + 3], [a + 8, y + 7], [a + 16, y + 3])
        }
      }
    } else {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          let x = i * 128,
            y = j * 128
          medallion(x, y, 48)
          for (let a = 0; a < 4; a++) {
            let angle = (tau * (a + 0.5)) / 4
            let u = x + 44 * Math.cos(angle),
              v = y + 44 * Math.sin(angle)
            oval(u, v, 18, 8, gold, angle)
            line(cloud, 2, [x, y], [u, v])
          }
          medallion(x + 64, y + 64, 46, red)
        }
    }
    g.restore()
  }
  // Slight weave, ink transfer and mottling kept below the type contrast.
  const data = g.getImageData(0, 0, 2048, 2048)
  const v = data.data
  const seed = new Float32Array(256 * 256)
  for (let k = 0; k < seed.length; k++) seed[k] = rnd() - 0.5
  for (let y = 0; y < 2048; y++) {
    const row = 12 * rnd() - 6
    for (let x = 0; x < 2048; x++) {
      const d = (y * 2048 + x) * 4,
        isRug = x < 1024 && y < 1024,
        isCloth = y >= 1536
      let grain = seed[(y >> 3) * 256 + (x >> 3)] * 7 + (rnd() - 0.5) * 26
      if (isRug || isCloth) {
        grain += row + (rnd() - 0.5) * 19 + ((y + (x >> 1)) & 1 ? 4 : -5)
        const a = isRug
          ? 0.052 * Math.cos(y * 0.067 + x * 0.022) +
            0.079 * Math.sin(x * 0.017 - y * 0.03) +
            0.096 * Math.cos(x * 0.009 + y * 0.012)
          : 0
        grain += a * 62
        if (rnd() < 0.002) grain += 31
      }
      for (let j = d; j < d + 3; j++) v[j] = v[j] + grain
    }
  }
  g.putImageData(data, 0, 0)
  return c.toDataURL('image/webp', 0.903).split(',')[1]
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const asset = Buffer.from(await page.evaluate(drawBook), 'base64')
  fs.writeFileSync(process.argv[2] || 'assets/joinery.webp', asset)
  console.log(asset.length, 'bytes of original interior print and texture art')
} finally {
  await browser.close()
}
