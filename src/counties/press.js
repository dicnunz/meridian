// The windows and news pillars share seven runs of letterpress posters
// and two racks of square record sleeves. Leave the red component free
// for the address and fascia masks read by the same texture sampler.
const palettes = [
  ['#0f3547', '#faefd1', '#ec7740', '#68afa8', '#fab845'],
  ['#202335', '#fff1da', '#bf3f48', '#416b91', '#efab54'],
  ['#403135', '#eadfbf', '#c56e32', '#57937f', '#eaa742'],
  ['#1c4343', '#f8efcf', '#bc5436', '#a1bd82', '#d9b257'],
  ['#2c2542', '#fff0db', '#ba475e', '#7482b2', '#f9b64a'],
  ['#392b22', '#fcf1cf', '#b93726', '#6395ac', '#eda830'],
  ['#0d304a', '#f0e4b1', '#dc6a39', '#80b0bd', '#dba13f'],
  ['#3e2935', '#ffecdc', '#ac324a', '#97af84', '#f7b76d'],
]
const members = [
  'Mira Tse',
  'Bluebell',
  'S. Cole',
  'Porter Quartet',
  'West of Five',
  'Nico Vale',
  'J. Navarro',
  'Ruby & Kai',
  'Silver Wings',
  'Quinn Street',
  'The Almanacs',
  'Cosmo Dawn',
  'Cleo Flowers',
  'C. James',
  'Oak Park Trio',
  'Open Waters',
]
const sleeves = [
  'Scatter',
  'Interlude',
  'Rain Check',
  'Small Hours',
  'Esperanza',
  'Crystalline',
  'Quiet Fire',
  'Songbirds',
  'Linden Road',
  'Mercury',
  'Speak Easy',
  'Zenith',
  'Red Clover',
  'Dovetail',
  'New Light',
  'Lucky Day',
]
const cinema = [
  'Paradise',
  'The Letter',
  'Carry On',
  'Between Us',
  'Secret Lake',
  'Moon Palace',
  'Peach Stone',
  'Glory Days',
  'The Moth',
  'Devotion',
  'Her Garden',
  'Dark Matter',
  'Heat Wave',
  'Evermore',
  'No Address',
  'Super Eight',
]
const food = [
  'Fresh Loaf',
  'Orange Soda',
  'Coffee',
  'Tomatoes',
  'Fruit Pie',
  'Lemonade',
  'Sunday Tea',
  'Peach Jam',
  'Honey',
  'Orchard',
  'Oat Milk',
  'New Potatoes',
  'Rhubarb',
  'Ginger Beer',
  'Hot Cocoa',
  'Apples',
]
const teams = [
  'Fairfield',
  'Warwick',
  'Beacon',
  'Parade',
  'Derby',
  'Common',
  'Clay Court',
  'Lawn Club',
  'Bowling',
  'Rovers',
  'The Reds',
  'Ridge Club',
  'The Final',
  'The Open',
  'County XI',
  'Bellwether',
]
const stations = [
  'Haven',
  'Daybreak',
  'Northway',
  'The Divide',
  'Starlight',
  'Botanical',
  'Glasshouse',
  'Bellwether',
  'Wharfside',
  'Exchange',
  'Foundry',
  'The Heights',
  'Seven Lakes',
  'Weavers',
  'Glen Park',
  'West End',
]
const flowers = [
  'Iris',
  'Cherry',
  'Peony',
  'Lily',
  'Camellia',
  'Daisy',
  'Oat Grass',
  'Orchid',
  'Aster',
  'Crocus',
  'Poppy',
  'Cornflower',
  'Magnolia',
  'Cosmos',
  'Clover',
  'Primrose',
]
const events = [
  'Book Fair',
  'Spring Sale',
  'Public Day',
  'Theatre',
  'Print Fair',
  'The Show',
  'New Season',
  'City Walks',
  'Open House',
  'The Lantern',
  'Saturn',
  'Collectors',
  'The Festival',
  'Harvest',
  'Craft Week',
  'Culture',
]
const headlines = [cinema, food, members, teams, stations, flowers, events, sleeves]
const { cos, sin, PI, abs, min, max } = Math
const circle = 2 * PI
export function pressSheets(g) {
  g.save()
  g.letterSpacing = '0px'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let ink, cream, rust, teal, lemon
  function disk(x, y, r, c, ry = r, angle = 0) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, r, ry, angle, 0, circle)
    g.fill()
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function line(x, y, u, v, w, c) {
    g.lineWidth = w
    g.strokeStyle = c
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  function shape(c, ...vertices) {
    g.fillStyle = c
    g.beginPath()
    for (let j = 0; j < vertices.length; j += 2) g.lineTo(vertices[j], vertices[j + 1])
    g.closePath()
    g.fill()
  }
  function words(text, x, y, w, h, c, face = 'bold %px Arial, sans-serif') {
    g.fillStyle = c
    g.font = face.replace('%', h)
    g.fillText(text, x, y, w)
  }
  function at(x, y, r, f) {
    g.save()
    g.translate(x, y)
    g.rotate(r)
    f()
    g.restore()
  }
  function sea(j) {
    rect(0, 36, 128, 152, teal)
    disk(j & 1 ? 94 : 32, 81, 25, lemon)
    for (let i = 0; i < 5; i++) {
      const y = 127 + i * 11
      const n = cos(i + j * 0.817)
      const w = 54 + 39 * sin(i * 0.61 + j)
      const tone = [cream, rust, ink, teal, ink][i]
      shape(
        tone,
        0,
        y - 21 * n,
        w * 0.7,
        y - 24,
        w,
        y - 37 - 13 * n,
        w + 41,
        y - 26 + 13 * n,
        130,
        y - 14 * n,
        130,
        185,
        0,
        185,
      )
    }
    rect(0, 147, 128, 36, teal)
    shape(cream, 73, 101, 74, 146, 101, 146)
    shape(ink, 68, 116, 68, 146, 47, 146)
    shape(ink, 47, 149, 102, 149, 93, 155, 54, 155)
    for (let i = 0; i < 14; i++)
      rect((j * 17 + i * 43) % 120, 158 + i * 1.71, 11 + 17 * sin(i), 1.96, i % 3 ? cream : ink)
  }
  function film(j) {
    rect(0, 33, 128, 180, rust)
    const x = 53 + 24 * cos(j * 4.388)
    const main = j & 1 ? teal : ink
    const second = j & 1 ? ink : teal
    disk(x + 13, 101, 53, lemon)
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * 0.177 + j * 0.17
      line(x, 113, x + 148 * cos(a), 113 + 148 * sin(a), 3.1, cream)
    }
    // An abstract doorway with an impossibly long shadow.
    rect(x - 17, 74, 41, 86, main)
    rect(x - 13, 78, 33, 79, cream)
    shape(second, x - 13, 78, x + 9, 88, x + 9, 164, x - 13, 157)
    shape(ink, x - 13, 157, x + 9, 164, 4, 210, -28, 210)
    shape(cream, x + 9, 164, x + 20, 157, 128, 202, 84, 209)
    disk(x + 3, 122, 1.9, lemon)
    for (let k = 0; k < 7; k++) disk(11 + 17 * k, 50, 2.8, k % 2 === 1 ? ink : cream)
  }
  function orchard(j) {
    rect(0, 32, 128, 159, teal)
    disk(63, 113, 52, cream)
    if (j % 4 === 2) {
      disk(103, 123, 14, ink, 18)
      disk(103, 123, 9, cream, 12)
      shape(rust, 24, 95, 99, 95, 86, 157, 34, 157)
      disk(61, 96, 38, cream, 7)
      disk(61, 97, 34, ink, 5)
      disk(61, 157, 52, lemon, 8)
      for (let i = 0; i < 3; i++) {
        let x = 44 + 13 * i
        for (let k = 0; k < 7; k++) disk(x + sin(i + k * 0.696) * 3, 88 - 5 * k, 2.91, cream)
      }
    } else if (j % 4 === 0) {
      at(65, 117, -0.74, () => {
        disk(0, 6, 54, ink, 22)
        disk(0, 0, 54, lemon, 21)
        for (let k = -2; k <= 2; k++) line(15 * k, -14, 15 * k + 7, 5, 4.1, cream)
      })
    } else {
      for (let i = 0; i < 3; i++) {
        const x = 36 + 32 * i,
          y = 126 - (i % 2) * 35 + sin(j) * 5
        disk(x, y, 27, ink, 24)
        disk(x, y - 4, 26, i === 1 ? lemon : rust, 23)
        disk(x - 8, y - 15, 8, cream, 3.4, -0.48)
        disk(x + 7, y - 26, 14, ink, 5, -0.56)
      }
    }
    rect(0, 169, 128, 15, lemon)
  }
  function music(j, small) {
    const y = small ? 62 : 114
    const r = small ? 49 : 61
    const x = 63 + cos(j * 0.194) * 17
    rect(0, small ? 0 : 23, 128, 166, teal)
    at(x, y, j * 0.176, () => {
      for (let k = 0; k < 11; k++) {
        const a = (k * circle) / 11
        line(0, 0, 96 * cos(a), 96 * sin(a), 4.4, k % 2 ? rust : cream)
      }
      disk(0, 0, r, ink)
      for (let k = 0; k < 9; k++) {
        g.beginPath()
        g.arc(0, 0, r - 3 - 2.17 * k, 0.473, 2.24)
        g.strokeStyle = k % 3 ? teal : cream
        g.lineWidth = 0.781
        g.stroke()
      }
      disk(0, 0, r * 0.461, j & 1 ? rust : lemon)
      disk(0, 0, r * 0.094, cream)
      for (let k = 0; k < 4; k++) disk(-0.91 * r + k * 9.77, -0.66 * r, 2.614, k % 2 ? teal : lemon)
    })
    at(28, y, j & 1 ? -0.39 : 0.23, () => {
      rect(-9, -33, 22, 54, rust)
      for (let k = 0; k < 7; k++) rect(-5, -25 + 4 * k, 13, 1.94, ink)
      disk(2, 23, 10, lemon, 3.5)
      rect(-1, 22, 6, 46, ink)
    })
  }
  function match(j) {
    rect(0, 35, 128, 156, j & 2 ? lemon : teal)
    const flip = j & 1 ? 1 : -1
    for (let k = 0; k < 6; k++) line(-14, 52 + k * 14, 139, 99 + k * 14, 2.9, cream)
    at(64, 116, flip * 0.461, () => {
      rect(-46, -68, 92, 136, ink)
      rect(-42, -65, 84, 130, teal)
      line(0, -65, 0, 65, 2, cream)
      for (let i = -1; i <= 1; i++) rect(-43, i * 37 - 1.4, 86, 2.8, cream)
      rect(-48, -4, 96, 5, ink)
    })
    const x = 48 + sin(j * 3.47) * 26
    disk(x + 6, 121, 32, ink)
    disk(x, 113, 31, cream)
    disk(x, 113, 27, rust)
    g.strokeStyle = lemon
    g.lineWidth = 4
    g.beginPath()
    g.ellipse(x, 112, 15, 26, -0.61, 0, circle)
    g.stroke()
  }
  function botanic(j) {
    rect(0, 38, 128, 145, j & 1 ? ink : teal)
    disk(90, 79, 24, lemon)
    const stemX = 64 + cos(j * 0.871) * 19
    const count = 5 + (j % 9)
    line(55, 188, stemX, 99, 5, cream)
    for (let side of [-1, 1]) {
      disk(59 + side * 20, 152 - side * 4, 28, teal, 11, side * -0.46)
      line(57, 162, 57 + side * 39, 142 - side * 4, 1.63, ink)
    }
    at(stemX, 99, j * 0.654, () => {
      for (let k = 0; k < count; k++) {
        const a = (circle * k) / count
        disk(23 * cos(a), 23 * sin(a), 22, k & 1 ? cream : rust, 9.77, a)
      }
    })
    disk(stemX, 99, 16, ink)
    disk(stemX, 99, 11, lemon)
    for (let k = 0; k < 13; k++) disk(stemX + 7 * cos(k * 0.49), 99 + 7 * sin(k * 0.49), 1.8, ink)
  }
  function skyline(j) {
    rect(0, 29, 128, 152, teal)
    disk(93, 91, 36, cream)
    for (let k = 0; k < 8; k++) {
      const height = 42 + sin(2.617 * k + j) * 26
      const tone = k % 3 === 1 ? rust : ink
      rect(k * 16, 180 - height, 17, height, tone)
      for (let n = 0; n < height - 18; n += 8) rect(3 + k * 16, 186 - height + n, 8, 3, lemon)
    }
    shape(ink, 35, 182, 63, 65, 94, 182)
    shape(rust, 35, 182, 63, 65, 66, 182)
    rect(61, 53, 3, 54, ink)
    disk(63, 73, 26, ink, 6)
    disk(63, 71, 19, teal, 4)
    disk(63, 51, 3, lemon)
  }
  const glyph = [film, orchard, music, match, sea, botanic, skyline]
  for (let i = 0; i < 144; i++) {
    const q = Math.min(7, i >> 4)
    const j = i & 15
    const small = q === 7
    const family = palettes[(i + (i >> 3) + q * 3) % 8]
    ink = family[0]
    cream = family[1]
    rust = family[2]
    teal = family[3]
    lemon = family[4]
    g.save()
    g.translate(128 * j, small ? 1792 + 128 * ((i - 112) >> 4) : q * 256)
    g.beginPath()
    g.rect(0, 0, 128, small ? 128 : 256)
    g.clip()
    if (small) {
      rect(0, 0, 128, 128, ink)
      if (i >= 128 || j % 4 === 2) {
        const drawing = glyph[(j + (i >= 128 ? 5 : 1)) % 7]
        at(-1, -44, 0, () => drawing(j))
      } else music(j, true)
      rect(0, 0, 128, 26, ink)
      words(sleeves[j].toUpperCase(), 64, 14, 115, 16, cream)
      rect(0, 104, 128, 24, rust)
      words(members[(j + q + 1) % 16], 64, 117, 113, 15, cream, 'italic bold %px Georgia, serif')
    } else {
      rect(0, 0, 128, 256, ink)
      glyph[q](j)
      const reversed = i & 1
      const dark = reversed ? cream : ink
      const light = reversed ? ink : cream
      rect(0, 0, 128, 39, dark)
      rect(0, 182, 128, 74, dark)
      const title = headlines[q][j]
      const font = j % 4 === 2 ? 'italic bold %px Georgia, serif' : 'bold %px Arial, sans-serif'
      words(
        ['CINEMA', 'DAILY', 'IN CONCERT', 'MATCH DAY', 'VISIT', 'IN BLOOM', 'THIS WEEK'][q],
        64,
        22,
        111,
        q === 2 ? 17 : 23,
        light,
      )
      words(i % 3 ? title : title.toUpperCase(), 64, 202, 113, 25, light, font)
      const note = [
        14 + (j % 7) + ' DEC     •     8 PM',
        'ON THE MARKET',
        'LIVE AT THE BASIN',
        'PAVILION GROUND',
        'MERIDIAN LINE',
        'THE GLASSHOUSE',
        'AT THE ARCADE',
      ][q]
      words(note, 64, 231, 108, 11, light)
      rect(9, 217, 110, 2.19, rust)
      g.lineWidth = 1.6
      g.strokeStyle = cream
      g.strokeRect(2, 2, 124, 252)
    }
    g.restore()
  }
  g.restore()
}
export const pressImage = `
if(m>=600.&&m<744.){
   float k=m-600.;
   float y=k<112.?floor(k/16.)*256.:1792.+floor((k-112.)/16.)*128.;
   vec2 start=vec2(mod(k,16.)*128.,y);
   vec2 size=vec2(128.,k<112.?256.:128.);
   vec2 q=(start+vec2(1.)+vec2(uv.x,1.-uv.y)*(size-2.))/2048.;
   vec3 print=texture2D(plateType,q).gba;
   c=print*(.965+.116*noise(uv*size*.88));
   glow+=c*vec3(.143,.117,.088)*(1.-day);
}
`
