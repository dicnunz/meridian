import { X, Z, piers, shift, blocksOf, urban, ground } from './land.js'
import { decks, info } from './decks.js'
import { cafes } from './roastery.js'

const shade = 0x203337,
  brass = 0xc28c50,
  fog = 0xd2d7cf
const tau = Math.PI * 2
function junction(i, j) {
  const z = j * Z,
    x = i * X + shift(z)
  const type = (i & 63) === 49 && j === 19 ? 0 : (i & 63) === 26 && j === 3 ? 1 : 2
  return { x, z, type }
}
export function streetSign(i, j, side) {
  const c = junction(i, j)
  const z = c.z - side * 10.831
  const x = i * X + shift(z) + side * 13.839
  return {
    x,
    z,
    y: ground(x, z),
    angle: side === 1 ? 0 : Math.PI,
    type: c.type,
    focus: { x: c.x + [343, 0, 0][c.type], z: c.z + [0, 183, 0][c.type], zoom: [109, 128, 128][c.type] },
  }
}
export function nearDirectory(p) {
  if (p.mode !== 'walk' || p.deck || p.lift || p.derby || p.wet || p.climb || p.cafeSeat) return null
  const x = p.x - shift(p.z),
    j = Math.round(p.z / Z),
    i = Math.round(x / X)
  if (Math.abs(j) > 31 || Math.abs(p.z - Z * j) > 14.62 || Math.abs(x - X * i) > 19.53 || !urban(i, j))
    return null
  const s = streetSign(i, j, p.z < j * Z ? 1 : -1)
  if (s.y < 4.3 || p.y < s.y || p.y > s.y + 3.47) return null
  return Math.hypot(s.x - p.x, s.z - p.z) < 3.718 ? s : null
}
export function wayfinder(B, i, j, side) {
  const { x, y, z, angle, type } = streetSign(i, j, side)
  if (y < 4.3) return
  B.origin(x, y, z, angle)
  B.box(0, 0.128, 0, 1.29, 0.471, 0.47, shade, 14)
  B.box(0, 1.423, 0, 1.185, 2.272, 0.221, shade, 14)
  B.block(0, 1.22, 0, 1.195, 2.88, 0.327)
  for (const s of [-1, 1]) {
    B.box(0.588 * s, 1.43, 0, 0.054, 2.29, 0.21, brass, 14)
    B.box(0.579 * s, 1.456, 0.122, 0.012, 2.157, 0.021, 0x62777b)
    B.box(0.377 * s, 0.58, -0.128, 0.139, 0.023, 0.034, fog)
    B.box(0.377 * s, 2.328, -0.128, 0.139, 0.023, 0.034, fog)
  }
  B.box(0, 2.591, 0, 1.268, 0.094, 0.43, shade, 14)
  B.box(0, 2.539, 0.177, 1.106, 0.027, 0.074, 0xffe0b5, 7)
  B.box(0, 0.413, 0.132, 0.974, 0.035, 0.039, brass)
  B.quad(
    [-0.532, 0.534, 0.119],
    [0.532, 0.534, 0.119],
    [0.532, 2.413, 0.119],
    [-0.532, 2.413, 0.119],
    fog,
    72 + type,
  )
  B.quad(
    [0.541, 0.535, -0.116],
    [-0.541, 0.535, -0.116],
    [-0.541, 2.413, -0.116],
    [0.541, 2.413, -0.116],
    fog,
    72 + type,
  )
}

// Printed route maps are derived from each city's actual block plan.
// Distances are straight-line metres from the centre of the junction.
export function directories() {
  const canvas = document.createElement('canvas')
  canvas.width = 4 * 512
  canvas.height = 896
  const g = canvas.getContext('2d')
  const ink = '#17353b',
    paper = '#f5eedc',
    accent = '#dc8547'
  function lettering(text, x, y, size, color = ink, bold = true, limit = 444) {
    g.font = (bold ? 'bold ' : '') + size + 'px Arial'
    g.fillStyle = color
    g.fillText(text, x, y, limit)
  }
  function disk(x, y, r, col) {
    g.fillStyle = col
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.fill()
  }
  for (const [k, title] of ['Port Aurora', 'Solstice', 'Meridian'].entries()) {
    g.save()
    g.translate(512 * k, 0)
    g.fillStyle = paper
    g.fillRect(0, 0, 512, 896)
    g.fillStyle = ink
    g.fillRect(0, 0, 512, 148)
    lettering('M E R I D I A N     /     ' + (k === 2 ? 'HABITAT' : 'CITY GUIDE'), 31, 45, 21, '#e4b981')
    lettering(title, 29, 116, 61, paper)
    const i = k === 0 ? -15 : 26,
      j = k === 0 ? 19 : 3
    const centre = junction(i, j)
    const { x, z } = centre
    const lx = x + [338, 0, 0][k],
      lz = z + [0, 169, 0][k],
      scale = k === 0 ? 0.514 : 0.655
    const px = (a) => 256 + (a - lx) * scale,
      py = (b) => 352 + (b - lz) * scale
    const marks = []
    if (k < 2) {
      g.save()
      g.beginPath()
      g.rect(0, 148, 512, 410)
      g.clip()
      g.fillStyle = '#87b3ac'
      g.fillRect(0, 148, 512, 410)
      for (let sy = 148; sy < 558; sy += 6)
        for (let sx = 0; sx < 512; sx += 6) {
          const a = lx + (sx - 256) / scale,
            b = lz + (sy - 352) / scale
          const h = ground(a, b)
          if (h < 0.3) continue
          g.fillStyle = h < 2 ? '#d5cca3' : h < 21 ? '#bcc6ab' : '#b4c0a8'
          g.fillRect(sx, sy, 6, 6)
        }
      g.strokeStyle = '#f7f1df'
      g.lineWidth = 2.77
      for (let n = -6; n <= 6; n++) {
        const b = j * Z + n * 56 + 28
        g.beginPath()
        g.moveTo(px(x - 337), py(b))
        g.lineTo(px(x + 355), py(b))
        g.stroke()
        g.beginPath()
        for (let a = -323; a < 350; a += 16) g.lineTo(px(i * X + shift(z + a) + 64 * n + 32), py(z + a))
        g.stroke()
      }
      g.lineWidth = 6.21
      g.beginPath()
      g.moveTo(0, py(z))
      g.lineTo(512, py(z))
      g.stroke()
      g.beginPath()
      for (let a = -533; a < 630; a += 18) g.lineTo(px(i * X + shift(z + a)), py(z + a))
      g.stroke()
      g.fillStyle = '#527473'
      for (const lot of blocksOf(i, j))
        g.fillRect(px(lot.a - lot.w * 0.5), py(lot.b - lot.d * 0.5), lot.w * scale, lot.d * scale)
      const elevator = info(decks[k])
      const add = (name, a, b) => {
        marks.push([name, Math.round(Math.hypot(a - x, b - z))])
        const cx = px(a),
          cy = py(b)
        disk(cx, cy, 14, ink)
        disk(cx, cy, 11.6, accent)
        g.textAlign = 'center'
        lettering(String(marks.length), cx, cy + 6.8, 18, ink)
        g.textAlign = 'start'
      }
      disk(px(x), py(z), 7, ink)
      disk(px(x), py(z), 4, paper)
      add(cafes[k].name, cafes[k].x, cafes[k].z)
      add(k === 0 ? 'Observation lift' : 'Skybridge lift', elevator.x, elevator.z)
      if (k === 0) add('Aurora Quay', piers[1].x, piers[1].z)
      lettering('N', 479, 188, 22, ink)
      g.fillStyle = ink
      g.fillRect(486, 191, 2, 27)
      g.fillRect(25, 533, 100 * scale, 4)
      lettering('100 m', 25, 526, 16, ink)
      g.restore()
      let n = 0
      for (const [name, dist] of marks) {
        const y = 629 + n * 53
        disk(46, y - 10, 17, accent)
        lettering(String(n + 1), 38, y - 2, 24, ink)
        lettering(name, 80, y, 30)
        g.textAlign = 'right'
        lettering(dist + ' m', 478, y, 26, ink, false)
        g.textAlign = 'start'
        n++
      }
      lettering('FROM THE MAIN JUNCTION', 28, 587, 16, '#56716d')
    } else {
      g.strokeStyle = ink
      const x = 256,
        y = 358
      g.lineWidth = 4
      for (let n = 0; n < 6; n++) {
        const r = 143 - 11 * n
        g.beginPath()
        g.ellipse(x, y, r, r, 0.0, 0.0, tau)
        g.stroke()
      }
      for (let n = 0; n < 16; n++) {
        const a = (n * tau) / 16
        g.beginPath()
        g.moveTo(x + Math.cos(a) * 88, y + Math.sin(a) * 88)
        g.lineTo(x + Math.cos(a) * 143, y + Math.sin(a) * 143)
        g.stroke()
      }
      disk(x, y, 23, accent)
      disk(x, y, 14, paper)
      lettering('Habitat map', 32, 586, 51)
      lettering('94.25 km around', 32, 648, 34, ink, false)
      lettering('100 km end to end', 32, 697, 34, ink, false)
    }
    g.fillStyle = ink
    g.fillRect(0, 779, 512, 117)
    lettering('Explore this district', 30, 833, 35, paper)
    lettering('LOCAL MAP    /    WALKING ROUTES', 31, 872, 19, '#e4b981')
    g.restore()
  }
  // Departure board in the fourth column of the wayfinding atlas.
  g.save()
  g.translate(1536, 0)
  g.fillStyle = '#f2eddc'
  g.fillRect(0, 0, 512, 896)
  g.fillStyle = '#193741'
  g.fillRect(0, 0, 512, 181)
  g.fillStyle = '#ebb150'
  g.fillRect(0, 181, 512, 13)
  lettering('M E R I D I A N    /    L A K E S', 28, 48, 24, '#f1c86d')
  lettering('Air Service', 24, 142, 83, paper)
  g.save()
  g.translate(244, 398)
  g.rotate(-0.513)
  disk(0, 0, 158, '#f1b94d')
  for (let y = -81; y < 119; y += 21) {
    const dx = Math.sqrt(158 ** 2 - y * y)
    g.fillStyle = '#e99d41'
    g.fillRect(-dx, y, dx * 2, 8)
  }
  g.fillStyle = '#103039'
  g.beginPath()
  for (const [x, y] of [
    [-191, -14],
    [-26, -38],
    [-22, -98],
    [0, -146],
    [22, -98],
    [26, -38],
    [191, -14],
    [194, 22],
    [23, 16],
    [8, 137],
    [72, 146],
    [73, 170],
    [0, 164],
    [-73, 170],
    [-72, 146],
    [-8, 137],
    [-23, 16],
    [-194, 22],
  ])
    g.lineTo(x, y)
  g.fill()
  for (const s of [-1, 1]) {
    g.fillStyle = paper
    g.fillRect(s * 158 - 6, -10, 11, 28)
    g.fillRect(s * 139 - 2, -13, 5, 30)
  }
  g.restore()
  lettering('Sightseeing flights', 23, 648, 51)
  lettering('01    HAVEN     /     17.0 km', 25, 703, 32, ink)
  lettering('02    AURORA  /     15.0 km', 25, 748, 32, ink)
  g.fillStyle = '#17353b'
  g.fillRect(0, 789, 512, 107)
  lettering('←   BOARD ON PIER', 30, 857, 41, paper)
  g.restore()
  return canvas
}
