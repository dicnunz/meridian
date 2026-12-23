import * as T from 'three'
// One sheet for the painted dial faces, name and maker’s plates.
export function instrumentFaces() {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1536
  const g = c.getContext('2d')
  const gold = '#e2c38b',
    steel = '#ccd8ce',
    enamel = '#132728',
    milk = '#ece1c1',
    rust = '#b64723'
  function tile(i, bg, callback) {
    g.save()
    g.translate((i % 3) * 512, Math.floor(i / 3) * 512)
    g.beginPath()
    g.rect(0, 0, 512, 512)
    g.clip()
    g.clearRect(0, 0, 512, 512)
    if (bg) {
      g.fillStyle = bg
      g.fillRect(0, 0, 512, 512)
    }
    g.translate(256, 256)
    callback()
    g.restore()
  }
  function type(a, x, y, h, c = milk, font = 'Arial', heavy = 600) {
    g.fillStyle = c
    g.font = heavy + ' ' + h + 'px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(a, x, y)
  }
  function box(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x - w / 2, y - h / 2, w, h)
  }
  function arc(r, c, w, a = 0, b = Math.PI * 2) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, a, b)
    g.stroke()
  }
  const bottom = (-5 * Math.PI) / 4,
    sweep = 1.5 * Math.PI
  for (let i = 0; i < 3; i++)
    tile(i, i ? milk : enamel, () => {
      const nx = [6, 8, 6][i],
        ny = nx * 5,
        ink = i ? enamel : milk
      arc(249, '#826247', 6)
      arc(225, ink, 3, bottom, bottom + sweep)
      arc(124, i ? '#a8a38c' : '#435245', 2)
      arc(118, i ? '#a8a38c' : '#435245', 1.5)
      if (i !== 2) arc(216, '#ce4a28', 15, bottom + sweep * 0.856, bottom + sweep)
      else {
        arc(216, rust, 14, bottom, bottom + 0.618)
        arc(216, '#68976e', 12, bottom + 0.618, bottom + sweep)
      }
      for (let j = 0; j <= ny; j++) {
        const a = bottom + (j * sweep) / ny,
          major = j % 5 === 0
        g.save()
        g.rotate(a)
        box(major ? 203 : 213, 0, major ? 33 : 19, major ? 6 : 3, ink)
        g.restore()
        if (major) {
          const n = (j / 5) * [1, 2, 1][i]
          type(n, 158 * Math.cos(a), 158 * Math.sin(a), i ? 38 : 37, ink)
        }
      }
      type(['V 6', 'V', 'BAR'][i], 0, -71, i ? 35 : 31, ink, 'Georgia')
      type(['RPM × 1000', 'BATTERY', 'OIL PRESS.'][i], 0, 68, 24, ink)
      type('H A V E N', 0, 154, 26, ink, 'Georgia')
      type('SW  •  3', 0, 192, 17, ink, 'Georgia', 400)
      for (let k of [-1, 1]) {
        box(77 * k, 142, 8, 8, ink)
        box(75 * k, 141, 3, 3, gold)
      }
    })
  tile(3, enamel, () => {
    box(0, -207, 433, 7, gold)
    box(0, 207, 433, 7, gold)
    type('H A V E N', 0, -86, 81, milk, 'Georgia')
    type('MARINE ELECTRIC', 0, 22, 41, steel)
    type('BILGE    NAV    HORN', 0, 136, 43, gold)
  })
  tile(4, null, () => {
    g.save()
    g.scale(1, 4.6)
    type('M E R I D I A N', 0, 0, 57, '#fff2d7', 'Georgia', 600)
    g.restore()
    box(0, 208, 401, 8, '#fff')
    box(0, 235, 426, 4, '#fff')
  })
  tile(5, null, () => {
    g.scale(1, 2.73)
    type('C A S P I A N', 0, -25, 65, '#fff')
    type('M A R I N E', 0, 38, 31, '#172738')
    box(137, 37, 73, 8, rust)
    box(-137, 37, 73, 8, rust)
  })
  tile(6, null, () => {
    g.scale(1, 2)
    type('200', -43, -13, 157, '#fff')
    type('V6', 144, 15, 78, '#de5737')
    box(0, 78, 411, 6, '#c1a96c')
  })
  tile(7, null, () => {
    type('P O R T   0 4', 0, -68, 64, '#fff')
    type('P I L O T', 0, 81, 49, '#fff')
  })
  tile(8, '#c1b492', () => {
    g.scale(1, 2)
    type('HAVEN   SHIPPING', 0, -66, 46, '#423525')
    type('M  7 4 8 9 2', 0, -3, 61, '#192827', 'monospace')
    box(0, 37, 434, 4, '#734727')
    type('HANDLE  WITH  CARE', 0, 66, 29, '#644431', 'monospace')
  })
  const t = new T.CanvasTexture(c)
  t.anisotropy = 6
  return t
}
