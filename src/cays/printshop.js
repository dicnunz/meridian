import { CanvasTexture } from 'three'
const marks = `HART & FOAL|SOAPWORKS
BLUE HERON|RIVER FISH
BELL BROTHERS|YACHT CHANDLERY
MOTH|FINE WOOL
ROSE & RYE|SANDWICH BAR
BUTTONS|HEMS & ALTERATIONS
VICTORIA|BATHS
BASILICO|PIZZA AL TAGLIO
HOLDFAST|COOKS' SUPPLY
SKATE|SEAFOOD
BLUEBELL|BOOKS & PRINTS
CURLEW|WATER TAXI
MOON & CUP|TEA PURVEYORS
TIDE|FLORIST
THE LOOKOUT|FIELD GLASSES
CLEMENTINE|PRESERVES
BRIGHT EYES|OPTICIAN
WINDING|TOYS
THREE JAYS|YARN
ODETTE|FRESH PASTA
THE ARCHES|STONE BAKED
VOID & FORM|CERAMICS
CRÊPERIE|LA PETITE ANCRE
SOUNDING|UNDERWATER GEAR
LA PERLE|BIJOUX
PEGGY'S|SUPPER CLUB
MODERN ELECTRIC|REPAIRS
SANDPIPER|LAUNDRY & PRESS
LOTTIE RUSH|PORTRAITS
VERMILLION|STUDIO
NOVA|ROASTERS
GOLDEN HOUR|ICE CREAM
BASKET|PROVISIONS
CARLA|CITRUS & FLOWERS
SWALLOW|WOOD FIRED
PATRICK & ROE|TOOL MERCHANT
FAIR WIND|SAILMAKERS
PHOEBE'S|BREAD & CAKES
STACK|RECORDS
ATLAS|GLOBES & MAPS
ONE BRASS|LOCK & KEY
PILOT HOUSE|COFFEE
TALL TALES|BOOKSHOP
COLLINS|BUTTONS & LACE
THE SEXTANT|MEASURING TOOLS
OIL & VINEGAR|GROCER
BLOSSOM|THE GARDEN SHOP
BAY FOUR|BAKEHOUSE
PULLMAN|SHOES
THE TERN|LUNCHROOM
HOWARD|BRASS & POLISH
LANTERN|BICYCLES
TRIO|SHEET MUSIC
PICKEREL|DIAMOND CUTTERS
SILVER LINING|WIRE WORK
PINK SHRIMP|GRILL
WINKLE|CHEESE SHOP
GEAR & PINION|CLOCK REPAIRS
LUCENT|STAINED GLASS
KITTIWAKE|TRAVEL BAGS
IRONWOOD|FURNITURE
HELENA|LAMPWORK
MARKET CAFÉ|OPEN LATE
HENRI|PASTRY`
export const signs = marks.split('\n').map((row) => row.split('|'))
const inks = [
  ['#133d46', '#fbebc0', '#d69e51'],
  ['#9e3929', '#ffe7af', '#ffa952'],
  ['#f0dcab', '#19453e', '#973427'],
  ['#eed8b8', '#1f3254', '#ae6530'],
  ['#20374e', '#ffe6b0', '#acd3ca'],
  ['#6e2023', '#ffdda8', '#e4a047'],
  ['#c37131', '#201e16', '#f8d994'],
  ['#135455', '#fff4c3', '#ffab4c'],
  ['#efc973', '#742717', '#143e32'],
  ['#472338', '#ffdeba', '#e48c55'],
  ['#18352e', '#f5cf7d', '#df8050'],
  ['#dcd3b9', '#233936', '#b64226'],
  ['#216689', '#f7edda', '#f1ad42'],
]
export function caysType() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const g = canvas.getContext('2d', { alpha: false })
  function word(m, x, y, w, h, c, font) {
    g.save()
    g.font = font
    g.fillStyle = c
    const a = g.measureText(m)
    const top = g.measureText('H').actualBoundingBoxAscent || 39
    g.translate(x, y)
    g.scale(w / a.width, h / top)
    g.textAlign = 'center'
    g.fillText(m, 0, top * 0.5)
    g.restore()
  }
  function star(x, y, n, r, c) {
    g.fillStyle = c
    g.beginPath()
    for (let j = 0; j < 2 * n; j++) {
      const v = (Math.PI * j) / n
      g.lineTo(x + r * Math.sin(v), y - r * Math.cos(v))
      r *= j % 2 ? 2.7 : 1 / 2.7
    }
    g.fill()
  }
  function compass(x, y, h, c, n) {
    g.strokeStyle = c
    g.lineWidth = 2.2
    g.beginPath()
    g.arc(x, y, h, 0, Math.PI * 2)
    g.stroke()
    star(x, y, n, h * 1.262, c)
  }
  const bold = '900 74px Arial, sans-serif',
    classic = 'bold 76px Georgia, serif',
    thin = '700 71px monospace'
  for (const [j, [title, line]] of signs.entries()) {
    const [bg, c, r] = inks[(j * 7) % inks.length]
    g.save()
    g.translate((j % 4) * 512, Math.floor(j / 4) * 128)
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 128)
    g.strokeStyle = r
    g.lineWidth = 2.5
    g.strokeRect(14, 13, 484, 102)
    const variant = (j + Math.floor(j / 4)) % 5
    const label = line.split('').join(' ')
    if (variant === 0 || variant === 3) {
      for (const x of [57, 455]) compass(x, 64, 21, c, variant === 3 ? 4 : 7)
      g.lineWidth = 1.1
      g.strokeRect(19, 18, 474, 92)
      word(title, 256, 51, Math.min(309, title.length * 40), 37, c, variant === 3 ? bold : classic)
      word(label, 256, 90, Math.min(284, line.length * 16.23), 14, c, thin)
    } else if (variant === 1) {
      g.fillStyle = r
      g.fillRect(28, 78, 456, 26)
      word(title, 256, 46, Math.min(428, title.length * 41), 37, c, bold)
      word(label, 256, 91, Math.min(309, line.length * 16), 14, bg, thin)
      for (const x of [46, 466]) star(x, 91, 5, 9, bg)
    } else if (variant === 2) {
      word(title, 254, 55, Math.min(416, title.length * 42), 42, c, classic)
      for (const x of [87, 425]) {
        g.fillStyle = r
        g.fillRect(x - 54, 92, 108, 2)
      }
      word(line, 256, 91, Math.min(208, line.length * 17), 15, r, bold)
    } else {
      g.fillStyle = c
      g.fillRect(21, 20, 86, 88)
      compass(64, 64, 26, bg, 8)
      word(title, 297, 49, Math.min(353, title.length * 42), 39, c, bold)
      word(label, 298, 93, Math.min(343, line.length * 22), 14, r, classic)
    }
    g.restore()
  }
  const result = new CanvasTexture(canvas)
  result.anisotropy = 4
  return result
}
