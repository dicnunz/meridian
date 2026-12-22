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
  const letters = 'ACDEFGHKMNPRSTVW'
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) * 256,
      y = (i >> 3) * 64
    g.save()
    g.translate(x, y)
    g.fillStyle = '#182431'
    g.fillRect(0, 0, 256, 64)
    const pale = i % 13 !== 0
    g.fillStyle = pale ? '#eceada' : '#e4b553'
    g.fillRect(2, 2, 252, 60)
    g.fillStyle = '#223849'
    g.fillRect(2, 1, 252, 16)
    g.fillStyle = '#f1edda'
    g.font = 'bold 13px sans-serif'
    g.fillText('M E R I D I A N', 128, 14)
    g.font = 'bold 44px monospace'
    const plate =
      letters[i % 16] + letters[(i * 7 + 5 + 3 * (i >> 4)) % 16] + '    ' + (132 + ((i * 193) % 867))
    g.fillStyle = '#fefff8'
    g.fillText(plate, 129, 56)
    g.fillStyle = '#192535'
    g.fillText(plate, 128, 55)
    g.strokeStyle = '#24364b'
    g.lineWidth = 2
    g.beginPath()
    g.arc(115, 40, 10, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#324659'
    g.beginPath()
    g.moveTo(108, 44)
    g.lineTo(114, 32)
    g.lineTo(119, 41)
    g.lineTo(123, 38)
    g.lineTo(121, 45)
    g.fill()
    g.fillStyle = '#988866'
    g.fillRect(229, 24, 20, 12)
    g.fillStyle = '#222730'
    g.font = 'bold 10px sans-serif'
    g.fillText(((i % 12) + 1).toString().padStart(2, '0'), 239, 34)
    for (const a of [17, 239]) {
      g.fillStyle = '#899498'
      g.beginPath()
      g.arc(a, 9, 3, 0, Math.PI * 2)
      g.fill()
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
