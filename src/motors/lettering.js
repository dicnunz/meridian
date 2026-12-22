import { glyphs } from './issue.js'
// Glass and brushed-aluminium lettering share the in-memory licence atlas.
// Its lower half carries two full-circumference moulds for the tyres and
// eight stamped nameplates. These appear only on the near vehicles.
export function transfers() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const g = c.getContext('2d', { alpha: false })
  g.fillStyle = '#121213'
  g.fillRect(0, 0, 2048, 1024)
  g.textAlign = 'center'
  // The upper quarter is the carrier. Print its enamel, station
  // seal, inspection month, mounting holes and narrow turned edge.
  for (let i = 0; i < 32; i++) {
    const x = (i % 8) * 256,
      y = (i >> 3) * 64
    g.save()
    g.translate(x, y)
    g.fillStyle = '#182431'
    g.fillRect(0, 0, 256, 64)
    const older = i === 5 || i === 14 || i === 22
    g.fillStyle = older ? '#edc765' : i % 5 === 1 ? '#e2e7e5' : '#eeeada'
    g.beginPath()
    g.roundRect(2, 2, 252, 60, 4)
    g.fill()
    g.strokeStyle = '#767d7d'
    g.strokeRect(3.5, 3.5, 249, 57)
    const ink = older ? '#343235' : i % 7 === 4 ? '#622535' : i % 3 === 1 ? '#1c473d' : '#1e3b52'
    g.fillStyle = ink
    g.fillRect(3, 2, 250, 15)
    g.fillStyle = '#f1edda'
    g.font = 'bold 13px sans-serif'
    g.fillText('M E R I D I A N', 128, 14)
    g.strokeStyle = ink
    g.lineWidth = 1.55
    g.beginPath()
    g.arc(99, 39, 9.3, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = ink
    g.beginPath()
    g.moveTo(91, 42)
    g.lineTo(98, 32)
    g.lineTo(102, 39)
    g.lineTo(105, 36)
    g.lineTo(106, 42)
    g.fill()
    g.fillRect(95, 44, 8, 1.25)
    const month = 1 + (i % 12)
    g.save()
    g.translate(235, 33)
    g.rotate((((i * 13) % 15) - 7) * 0.0067)
    g.fillStyle = '#909286'
    g.fillRect(-11, -9, 22, 17)
    g.fillStyle = ['#dfa65a', '#a5c5c2', '#dbd9aa', '#beacb6'][(i >> 1) % 4]
    g.fillRect(-10, -8, 20, 15)
    g.fillStyle = '#252b31'
    g.font = 'bold 13px sans-serif'
    g.fillText(String(month).padStart(2, '0'), 0, 4)
    g.restore()
    g.fillStyle = ink
    for (let k = 0; k < 10; k++) {
      const bit = ((i * 97117) >> k) & 1
      g.fillRect(225 + 2 * k, 46, 1 + bit, 7)
    }
    for (const a of [16, 240]) {
      g.fillStyle = '#0b1724'
      g.beginPath()
      g.arc(a, 10.22, 4, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#96a29c'
      g.beginPath()
      g.arc(a, 9.22, 3.25, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }
  // A single sample supplies ink and the two bevel edges even on
  // oblique views. Leave black guard space around each die.
  g.fillStyle = 'black'
  g.fillRect(0, 256, 2048, 256)
  for (let j = 0; j < glyphs.length; j++) {
    g.save()
    g.translate((j % 16) * 128 + 64, 256 + (j >> 4) * 128 + 64)
    g.globalCompositeOperation = 'lighter'
    g.font = 'bold 108px sans-serif'
    const metrics = g.measureText(glyphs[j])
    const size = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
    g.scale(
      Math.min(1.39, 91 / (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight)),
      94 / size,
    )
    const h = metrics.actualBoundingBoxAscent - 0.5 * size
    for (const [dx, dy, colour] of [
      [0, 0, 'red'],
      [1.63, 2.14, '#00ff00'],
      [-1.14, -1.46, 'blue'],
    ]) {
      g.fillStyle = colour
      g.fillText(glyphs[j], dx, h + dy)
    }
    g.restore()
  }
  for (let j = 0; j < 2; j++) {
    const y = 512 + j * 88
    g.save()
    g.translate(0, y)
    g.fillStyle = '#686868'
    g.fillRect(0, 0, 2048, 88)
    // The mould raises the face and lays a short bevel on each stroke.
    const stamp = (str, x, y, width, height) => {
      g.font = 'italic bold ' + height + 'px sans-serif'
      g.fillStyle = '#202020'
      g.fillText(str, x + 0.7, y + 1.3, width)
      g.fillStyle = '#efefef'
      g.fillText(str, x - 0.7, y - 1.3, width)
      g.fillStyle = '#8c8c8c'
      g.fillText(str, x, y, width)
    }
    stamp(j ? 'S I E R R A' : 'R I V E R A', 516, 55, 334, 44)
    stamp(j ? 'TRAIL  •  LX' : 'STRADA  GT', 1544, 55, 348, 41)
    stamp(j ? '265 / 55  R18  110T' : '275 / 35  R21  101Y', 215, 50, 202, 24)
    stamp('M + S   ◇   EXTRA LOAD', 817, 47, 207, 18)
    stamp('RADIAL   TUBELESS', 1826, 41, 165, 15)
    stamp('SAFETY   WARNING   •   X 814', 1826, 55, 194, 13)
    stamp('M  034671   0187', 1173, 49, 181, 21)
    for (const cx of [16, 997, 1921]) {
      for (let k = 0; k < 8; k++) {
        const x = cx + 11 * k
        for (const [d, color] of [
          [1, '#414141'],
          [-1, '#acacac'],
        ]) {
          g.strokeStyle = color
          g.lineWidth = 1.5
          g.beginPath()
          g.moveTo(x + d, 54)
          g.lineTo(x + d + 11, 34)
          g.stroke()
        }
      }
    }
    g.restore()
  }
  // Narrow chrome letters let the paint show through between glyphs.
  const models = [
    'A R D E N',
    'G R A N G E',
    'E S T U A R Y',
    'L I N N E T',
    'O S P R E Y',
    'R I A L T O',
    'A U R E L',
    'V E L A',
  ]
  for (let i = 0; i < 8; i++) {
    const x = i * 256 + 128
    g.fillStyle = 'black'
    g.fillRect(x - 128, 688, 256, 80)
    g.font = i === 5 ? 'italic bold 45px serif' : 'bold 38px sans-serif'
    g.fillStyle = 'white'
    g.fillText(models[i], x, 54 + 688, 240)
  }
  return c
}
