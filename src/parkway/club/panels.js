import * as T from 'three'
import { number } from './courses.js'

export function stamp(tex, course) {
  const canvas = tex.image,
    g = canvas.getContext('2d')
  g.fillStyle = '#101d29'
  g.fillRect(0, 0, canvas.width, canvas.height)
  const flag = (x, y, size, rows, cols) => {
    g.fillStyle = '#fff5d9'
    for (let i = 0; i < rows; i++)
      for (let j = i % 2; j < cols; j += 2) g.fillRect(x + j * size, y + i * size, size, size)
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (let i = -1; i < course.gates.length; i++) {
    const x = ((i + 1) % 4) * 512,
      y = Math.floor((i + 1) / 4) * 128
    const gate = course.gates[i]
    const full = !gate || gate.lane === 5
    g.save()
    g.translate(x + 256, y + 64)
    g.lineWidth = 4
    g.strokeStyle = '#f6eacb'
    g.strokeRect(-247, -56, 494, 112)
    if (full) {
      flag(-237, -44, 22, 4, 3)
      flag(171, -44, 22, 4, 3)
      g.fillStyle = '#ffcb65'
      g.font = 'bold 22px Arial'
      g.fillText('M E R I D I A N    /    ' + number(course.index), 0, -29, 307)
      g.font = 'bold 62px Arial'
      g.fillStyle = '#fff6d9'
      g.fillText(i === -1 ? 'START' : 'FINISH', 0, 17)
    } else {
      const label = gate.lane === 3 ? 'EXIT ' + gate.code : gate.lane === 4 ? 'SPLIT' : 'GATE'
      g.fillStyle = gate.lane === 3 ? '#ffd572' : '#86fbea'
      g.fillRect(-234, -44, 134, 88)
      g.font = 'bold 74px Arial'
      g.fillStyle = '#132739'
      g.fillText(number(i), -167, 5)
      g.font = 'bold 74px Arial'
      g.fillStyle = '#fff4df'
      g.fillText(label, 65, 5, 295)
      for (let s of [-1, 1]) {
        g.lineWidth = 7
        g.strokeStyle = '#fff5eb'
        g.beginPath()
        g.moveTo(202, s * 24)
        g.lineTo(220, 0)
        g.stroke()
      }
    }
    g.restore()
  }
  tex.needsUpdate = true
}
export function film() {
  const el = document.createElement('canvas')
  el.width = 2048
  el.height = 1024
  const tex = new T.CanvasTexture(el)
  tex.anisotropy = 4
  return tex
}
