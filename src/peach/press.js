import { scenery } from './scenes.js'
import { CanvasTexture } from 'three'
// UV slots are in printer's points. Keep three pixels of bleed on all
// sides so that the last legible mip has the colour of the board.
export const tickets = {
  number: [0, 0, 128, 64],
  sunwheel: [1536, 0, 512, 96],
  latch: [1536, 96, 256, 96],
  oaks: [1792, 96, 256, 96],
  banner: [0, 192, 1024, 224],
  wheel: [1024, 192, 672, 224],
  entry: [1696, 192, 352, 112],
  exit: [1696, 304, 352, 112],
  carousel: [0, 416, 768, 192],
  ponies: [768, 416, 512, 192],
  tickets: [1280, 416, 448, 192],
  way: [1728, 416, 320, 96],
  hand: [1728, 512, 320, 96],
  booth: (i) => [(i % 4) * 512, 608 + Math.floor(i / 4) * 160, 512, 160],
  list: (i) => [(i % 8) * 256, 1088 + Math.floor(i / 8) * 320, 256, 320],
  view: [1024, 1408, 256, 160],
  strip: (i) => [(i % 4) * 512, 1728 + Math.floor(i / 4) * 80, 512, 80],
}
export const names = [
  'Lemon Ice',
  'Spun Sugar',
  'Soda Pop',
  'Corn Dogs',
  'Ring Toss',
  'Lucky Star',
  'Popcorn',
  'Blue Ribbon',
  'Cherry Pies',
  'Souvenirs',
  'Hot Pretzels',
  'Postcards',
]
// Letterpress menus and short boards are all drawn into the same
// sheet as the wheel numbers and paintings. The type survives zoom
// without loading web fonts or making a network request.
export const boards = [
  [
    'Freshly squeezed',
    'Shaved Ice',
    'Meyer lemon',
    'Lime & honey',
    'Raspberry',
    'Double scoop',
    'Dipped in cane sugar',
  ],
  [
    'From the copper bowl',
    'Candy Floss',
    'Rose & vanilla',
    'Pink lemonade',
    'Sea blue',
    'Two colours',
    'Spun to order',
  ],
  [
    'Bottled in Peach Oaks',
    'Soda Works',
    'Root beer',
    'Cherry cola',
    'Orange peel',
    'Sparkling lime',
    'Return the bottle',
  ],
  [
    'Hand dipped',
    'The Dog Cart',
    'Original',
    'Honey batter',
    'Spicy pickle',
    'Corn fritters',
    'Mustard on the side',
  ],
  [
    'Five rings per turn',
    'Ring Toss',
    'Aim for a neck',
    'Watch the arc',
    'Throw the ring',
    'Gold scores 3',
    'Five rings  ·  High score wins',
  ],
  [
    'Prizes for a clear run',
    'Lucky Star',
    'Aim your dart',
    'Pop a balloon',
    'Hit a gold star',
    'Score a triple',
    'Six darts  ·  Gold scores 3',
  ],
  [
    'Popped on the midway',
    'Kettle Corn',
    'Salt & butter',
    'White cheddar',
    'Caramel',
    'Party bucket',
    'Served hot',
  ],
  [
    'The county winners',
    'Blue Ribbon',
    'Cherry jam',
    'Comb honey',
    'Pear jelly',
    'Oat bread',
    'This year’s best',
  ],
  [
    'Made in the valley',
    'Pie Shop',
    'Sour cherry',
    'Peach',
    'Blueberry',
    'Apple crumble',
    'Baked each morning',
  ],
  [
    'Midway souvenirs',
    'The Toy Box',
    'Brown bear',
    'Snow hare',
    'Pup in a bow',
    'Blue bird',
    'Stitched by hand',
  ],
  [
    'Hot from the oven',
    'The Bakery',
    'Malted barley',
    'Rock salt',
    'Cinnamon',
    'Mustard dip',
    'Twisted by hand',
  ],
  [
    'On the road',
    'Postcards',
    'The Sun Wheel',
    'Local views',
    'City lights',
    'Aerial views',
    'Send a little sunshine',
  ],
]
function press(p) {
  const red = '#a82025',
    wine = '#601327',
    green = '#0c4e49',
    navy = '#122c42',
    light = '#fff2cd',
    gold = '#ecb74f',
    sea = '#167277'
  const serif = 'Georgia,"Times New Roman",serif'
  function panel(slot, base, decorate) {
    const [x, y, w, h] = slot
    p.save()
    p.translate(x, y)
    p.fillStyle = base
    p.fillRect(0, 0, w, h)
    p.beginPath()
    p.rect(0, 0, w, h)
    p.clip()
    decorate(w, h)
    p.restore()
  }
  function glyph(str, x, y, w, h, c, style = '900 100px ' + serif, shadow, outline = 0) {
    p.save()
    p.translate(x, y)
    p.font = style
    p.textAlign = 'center'
    p.textBaseline = 'alphabetic'
    const m = p.measureText(str)
    p.scale(w / m.width, h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
    const base = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
    if (shadow) {
      p.fillStyle = shadow
      p.fillText(str, 2, 3 + base)
      if (outline) {
        p.lineWidth = outline
        p.strokeStyle = shadow
        p.strokeText(str, 0, base)
      }
    }
    p.fillStyle = c
    p.fillText(str, 0, base)
    p.restore()
  }
  function frame(w, h, c, m = 7, d = 2) {
    p.lineWidth = d
    p.strokeStyle = c
    p.strokeRect(m, m, w - 2 * m, h - 2 * m)
  }
  function star(x, y, r, c, n = 5, pinch = 0.388) {
    p.fillStyle = c
    p.beginPath()
    for (let j = 0; j < n * 2; j++) {
      const a = (j * Math.PI) / n,
        t = j % 2 ? r * pinch : r
      p.lineTo(x + t * Math.sin(a), y - t * Math.cos(a))
    }
    p.closePath()
    p.fill()
  }
  function trim(w, h, c, m = 14) {
    frame(w, h, c, m, 3)
    frame(w, h, c, m + 6, 1)
    for (let i of [m, w - m]) for (let j of [m, h - m]) star(i, j, 8, c, 8, 0.524)
  }
  function sky(w, h, c, n = 22) {
    p.fillStyle = c
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n
      p.beginPath()
      p.moveTo(w * 0.5, h * 0.5)
      for (let b of [a, a + 3.142 / n]) p.lineTo(w * (0.5 + Math.cos(b)), h * 0.5 + w * Math.sin(b))
      p.fill()
    }
  }
  for (let i = 0; i < 36; i++) {
    panel([128 * (i % 12), 64 * Math.floor(i / 12), 128, 64], green, (w, h) => {
      frame(w, h, gold, 6, 2)
      glyph(String(i + 1).padStart(2, '0'), 64, 32, 59, 38, light)
      for (let k of [20, 108]) star(k, 32, 8, gold)
    })
  }
  const tall = '900 86px sans-serif'
  panel(tickets.sunwheel, green, (w, h) => {
    frame(w, h, gold, 8, 2)
    glyph('THE  SUN  WHEEL', w / 2, h / 2, 385, 43, light)
    for (let i of [33, w - 33]) star(i, h / 2, 19, gold, 11, 0.474)
  })
  panel(tickets.oaks, navy, (w, h) => {
    frame(w, h, gold, 7)
    glyph('PEACH  OAKS', w / 2, h / 2, 206, 37, light)
  })
  panel(tickets.latch, red, (w, h) => {
    frame(w, h, light, 6)
    glyph('KEEP  LATCHED', w / 2, 33, 212, 24, light, tall)
    glyph('DURING  THE  RIDE', w / 2, 64, 173, 15, light, tall)
  })
  panel(tickets.wheel, green, (w, h) => {
    sky(w, h, '#0f5752')
    trim(w, h, gold)
    for (let i of [62, w - 62]) star(i, h / 2, 34, gold, 13, 0.524)
    glyph('THE', w / 2, 46, 101, 28, light)
    glyph('SUN WHEEL', w / 2, h * 0.492, 467, 76, light, undefined, navy, 4)
    glyph('3 6   C A R S     •     7 0  M E T R E S', w / 2, h * 0.79, 313, 17, gold, tall)
  })
  panel(tickets.banner, wine, (w, h) => {
    sky(w, h, '#751c2c', 34)
    trim(w, h, gold, 14)
    for (let k of [58, w - 58]) star(k, h * 0.5, 32, gold, 8, 0.45)
    glyph('P E A C H     O A K S', w / 2, 55, 468, 32, gold)
    glyph('COUNTY   FAIR', w / 2, 131, 783, 99, light, undefined, red, 4.12)
  })
  for (let [name, msg, bg] of [
    ['entry', 'BOARD HERE', green],
    ['exit', 'EXIT', red],
    ['way', 'RIDES', navy],
    ['hand', 'TICKETS', red],
  ])
    panel(tickets[name], bg, (w, h) => {
      frame(w, h, gold, 9, 3)
      glyph(msg, w / 2, h / 2, w - 105, h * 0.391, light, tall)
      for (let x of [31, w - 31]) star(x, h / 2, 14, gold)
    })
  panel(tickets.carousel, red, (w, h) => {
    sky(w, h, '#ac2d21', 41)
    trim(w, h, gold)
    glyph('THE  FLYING  MARES', w / 2, 83, w - 108, 77, light, undefined, wine, 5)
    glyph('G R A N D   C A R O U S E L', w / 2, 145, 381, 21, gold, tall)
  })
  panel(tickets.ponies, navy, (w, h) => {
    trim(w, h, gold)
    glyph('C A R O U S E L', w / 2, 81, 401, 69, light)
    glyph('E S T.     2 1 9 4', w / 2, 137, 217, 18, gold)
  })
  panel(tickets.tickets, light, (w, h) => {
    trim(w, h, red)
    glyph('TICKETS', w / 2, 79, 332, 76, red)
    glyph('A D M I T   O N E', w / 2, 146, 204, 19, navy, tall)
  })
  for (let i = 0; i < 8; i++) {
    panel([1024 + 256 * (i % 4), 1408 + 160 * Math.floor(i / 4), 256, 160], navy, (w, h) =>
      scenery(p, i, w, h),
    )
  }
  for (const [n, label, bg, font, h] of [
    [12, 'VIOLET   COMET', '#401b57', undefined, 47],
    [13, 'F L Y I N G    T R A P E Z E', wine, tall, 29],
    [14, 'UNDER   THE   BIG   TOP', navy, undefined, 35],
    [15, 'R I N G S I D E', navy, tall, 32],
  ])
    panel(tickets.strip(n), bg, (w, y) => {
      sky(w, y, '#ffd27c17')
      frame(w, y, gold, 6, 2)
      glyph(label, w / 2, y / 2, w - 118, h, light, font)
      for (let j of [32, w - 32]) star(j, y / 2, 18, gold, 8, 0.42)
    })
  for (let i = 0; i < names.length; i++) {
    const title = names[i].toUpperCase()
    const bg = [green, wine, navy, red, sea, navy, red, wine, navy, red, green, sea][i]
    const [line, label, ...items] = boards[i]
    const caps = '800 91px sans-serif'
    panel(tickets.strip(i), light, (w, h) => {
      frame(w, h, bg, 7, 3)
      for (let x of [26, w - 26]) star(x, h / 2, 11, bg)
      const msg = items[4].toUpperCase()
      glyph(msg, w / 2, h / 2, Math.min(w - 84, msg.length * 18), 31, bg, caps)
    })
    panel(tickets.list(i), light, (w, h) => {
      trim(w, h, bg, 9)
      glyph(label, w / 2, 53, 183, 32, bg)
      glyph(line.toUpperCase(), w / 2, 88, Math.min(196, line.length * 8), 11, bg, caps)
      p.fillStyle = gold
      p.fillRect(38, 107, w - 76, 4)
      for (let j = 0; j < 4; j++) {
        const str = items[j],
          y = 137 + 34 * j
        glyph(str, w / 2, y, Math.min(197, str.length * 13.1), 19, navy)
      }
      p.fillStyle = gold
      p.fillRect(38, 263, w - 76, 4)
      for (let j = 0; j < 3; j++) star(w / 2 + (j - 1) * 23, 282, j === 1 ? 12 : 7, bg)
    })
    panel(tickets.booth(i), bg, (w, h) => {
      sky(w, h, '#ffce7321', 31)
      trim(w, h, gold, 11)
      glyph(title, w / 2, h * 0.48, 414, 74, light, undefined, wine, 4.2)
      glyph('P E A C H   O A K S   F A I R', w / 2, 124, 214, 11, gold, tall)
    })
  }
}
export function posters() {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  press(c.getContext('2d', { alpha: false }))
  const t = new CanvasTexture(c)
  t.anisotropy = 4
  return t
}
