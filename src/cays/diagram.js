// A strip at the foot of the existing enamel atlas carries both
// route diagrams and twelve type slugs for the interval clocks.
import { lines } from './piers.js'
export function waybills(g) {
  for (let row of lines) {
    const a = row.id ? '#125486' : '#a63023',
      b = '#101f2d'
    g.save()
    g.translate(row.id * 896, 2432)
    g.fillStyle = '#f7efd9'
    g.fillRect(0, 0, 896, 128)
    g.fillStyle = a
    g.fillRect(0, 0, 896, 43)
    g.fillStyle = '#fff5e5'
    g.font = 'bold 25px Arial, sans-serif'
    g.fillText(row.name.toUpperCase(), 29, 33)
    g.textAlign = 'right'
    g.font = 'bold 19px monospace'
    g.fillText('LANTERN ISLANDS   /   ' + (row.id ? 'NORTH – SOUTH' : 'WEST – EAST'), 866, 31)
    g.fillStyle = a
    g.fillRect(68, 67, 760, 7)
    g.textAlign = 'center'
    for (let port of row.stops) {
      const x = 68 + (760 * port.index) / (row.stops.length - 1)
      g.fillStyle = b
      g.beginPath()
      g.arc(x, 70.5, 11, 0, 6.29)
      g.fill()
      g.fillStyle = '#fffaf1'
      g.beginPath()
      g.arc(x, 70.5, 6.5, 0, 6.29)
      g.fill()
      if (port.title === 'Citrine') {
        g.strokeStyle = row.id ? '#a63023' : '#125486'
        g.lineWidth = 5
        g.beginPath()
        g.arc(x, 70.5, 14.1, 0, 6.29)
        g.stroke()
      }
      g.fillStyle = b
      g.font = 'bold ' + (row.id ? 21 : 24) + 'px Arial, sans-serif'
      g.fillText(port.title, x, 112, row.id ? 106 : 119)
    }
    g.restore()
  }
  g.save()
  g.fillStyle = '#111c20'
  g.fillRect(1792, 2432, 256, 128)
  g.font = 'bold 49px monospace'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#fff4cb'
  for (let i = 0; i < 12; i++) {
    const x = 1800 + (i % 6) * 40,
      y = 2432 + 64 * Math.floor(i / 6)
    g.fillText('0123456789:–'[i], x + 20, y + 34, 31)
  }
  g.restore()
}
export function strip(f, id, x, y, z, w, h = w / 7) {
  f.wall(x, y - h * 0.5, z, w, h, 0xffffff, 56, 1, 1)
  for (let i = f.st.length - 8; i < f.st.length; i += 2) {
    f.st[i] = (id * 896 + 5 + 886 * f.st[i]) / 2048
    f.st[i + 1] = (5 + 118 * f.st[i + 1]) / 2560
  }
}
