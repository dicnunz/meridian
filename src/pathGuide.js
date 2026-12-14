import * as T from 'three'
import { ground, woods } from './land.js'
import { alder, alderDoor, paths, corners, overlook, onPier, meadows, labels } from './alder.js'
import { junctions } from './wayfinding.js'

// All printed information is made from the survey on the first visit.
// The upper half is a trail map. Twelve directional boards share the rest.
export function trailPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  const cream = '#fff3d1',
    green = '#164535',
    ink = '#163831'
  const fill = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  const circle = (x, y, r, col) => {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  function text(s, x, y, f, col = ink, align = 'left', w = 950) {
    c.font = f
    c.fillStyle = col
    c.textAlign = align
    c.fillText(s, x, y, w)
  }
  const stroke = (col, w) => {
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  function map() {
    c.save()
    c.beginPath()
    c.rect(24, 24, 974, 976)
    c.clip()
    const step = 1.39
    const u = (x) => 5 + (x - alder.x) * step,
      v = (z) => 108 + (z - alder.z) * step
    // Point-sampled contours in canvas space follow the same bilinear
    // sea-level and elevation interpolation as the player's footsteps.
    const width = 1000,
      h = 1000
    const data = c.createImageData(width, h),
      buffer = data.data
    let last = new Int16Array(width)
    for (let j = 0; j < h; j++) {
      const z = (j - 108) / step + alder.z
      let prev = 0
      for (let i = 0; i < width; i++) {
        const k = (j * width + i) * 4
        const x = (i - 5) / step + alder.x
        const altitude = ground(x, z),
          contour = Math.floor(altitude / 3)
        const forest = Math.min(1, woods(x, z) * 1.406)
        const boundary = prev !== contour || last[i] !== contour
        const fade = 1 - Math.min(1, Math.abs(altitude) / 27)
        const shade = boundary ? 22 : 0
        if (altitude <= 0) {
          buffer[k] = 88 + 57 * fade - shade
          buffer[k + 1] = 159 + 39 * fade - shade
          buffer[k + 2] = 163 + 38 * fade - shade
        } else {
          buffer[k] = 231 - 63 * forest + 26 * fade - shade
          buffer[k + 1] = 226 - 24 * forest + 15 * fade - shade
          buffer[k + 2] = 184 - 27 * forest + 8 * fade - shade
        }
        last[i] = prev = contour
        buffer[k + 3] = 255
      }
    }
    c.putImageData(data, 0, 0)
    for (const q of meadows) {
      const l = u(q.x),
        b = v(q.z)
      c.beginPath()
      for (let i = 0; i <= 48; i++) {
        const a = (i * Math.PI) / 24,
          r = 1 + 0.06 * Math.sin(i * 2.714) + 0.14 * Math.cos(i * 0.874)
        c.lineTo(l + q.w * step * Math.cos(a) * r, b + q.h * step * Math.sin(a) * r)
      }
      c.fillStyle = '#efedab91'
      c.fill()
    }
    c.beginPath()
    c.moveTo(-2, v(alder.z))
    c.lineTo(1002, v(alder.z))
    stroke('#636358', 25)
    stroke('#fff5d3', 18)
    c.lineCap = c.lineJoin = 'round'
    for (const path of paths) {
      c.beginPath()
      for (const q of path.vertices) c.lineTo(u(q.x), v(q.z))
      if (path.index === 3) {
        let q = onPier(0, overlook.end)
        c.lineTo(u(q.x), v(q.z))
      }
      stroke(ink, 19)
      stroke(path.colour, 11)
    }
    const labelsAt = [
      [0, 69],
      [0, -51],
      [12, -51],
      [-2, 77],
    ]
    for (let i = 0; i < corners.length; i++) {
      let q = corners[i],
        a = u(q.x),
        b = v(q.z)
      circle(a, b, 18, ink)
      circle(a, b, 9, cream)
      let x = a + labelsAt[i][0],
        z = b + labelsAt[i][1]
      c.font = 'bold 28px Arial'
      c.lineWidth = 7
      c.strokeStyle = '#dae3bf'
      c.textAlign = 'center'
      c.strokeText(labels[i], x, z)
      text(labels[i], x, z, 'bold 28px Arial', ink, 'center')
    }
    const q = onPier(0, overlook.end)
    const x = u(q.x),
      z = v(q.z)
    circle(x, z, 13, ink)
    circle(x, z, 7, cream)
    text('Heron lookout', x + 29, z + 4, 'bold 28px Arial')
    const px = u(alderDoor.x),
      py = v(alderDoor.z)
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(px + 41, py - 53)
    c.lineTo(px - 41, py - 53)
    c.fillStyle = '#a74429'
    c.fill()
    circle(px, py, 21, '#aa4327')
    circle(px, py, 10, cream)
    fill(px - 84, 36, 251, 48, '#a74429')
    text('YOU ARE HERE', px + 41, 71, 'bold 28px Arial', cream, 'center')
    fill(62, 873, 242, 88, cream)
    fill(83, 929, 139 * 1.44, 5, ink)
    fill(83, 921, 5, 17, ink)
    fill(279, 921, 5, 17, ink)
    text('0', 83, 909, 'bold 25px Arial')
    text('145 m', 283, 909, 'bold 25px Arial', ink, 'right')
    text('N', 922, 82, 'bold 34px Arial', ink, 'center')
    c.beginPath()
    c.moveTo(922, 93)
    c.lineTo(944, 178)
    c.lineTo(922, 159)
    c.lineTo(900, 178)
    c.closePath()
    c.fillStyle = ink
    c.fill()
    c.restore()
  }

  fill(0, 0, 2048, 1024, green)
  map()
  for (const [x, y, b, d] of [
    [0, 0, 1024, 1024],
    [13, 13, 998, 998],
  ]) {
    c.strokeStyle = green
    c.lineWidth = 21
    c.strokeRect(x, y, b, d)
  }
  c.strokeStyle = '#cdd5a2'
  c.lineWidth = 4
  c.strokeRect(23, 23, 2002, 978)
  c.save()
  c.beginPath()
  c.rect(1026, 29, 995, 955)
  c.clip()
  for (let j = 0; j < 19; j++) {
    c.beginPath()
    for (let a = 0; a <= 64; a++) {
      const t = (a * Math.PI) / 32
      const r = 112 + j * 22 + 28 * Math.sin(t * 3) + 13 * Math.cos(t * 7)
      c.lineTo(2042 + Math.cos(t) * r, 42 + Math.sin(t) * r * 0.86)
    }
    stroke('#a7cb9a32', 2.5)
  }
  c.restore()
  text('M E R I D I A N    /    F O R E S T    R E S E R V E', 1072, 108, 'bold 30px Arial', '#cfdcaf')
  text('Alder Wood', 1060, 260, 'bold 145px Georgia, serif', cream)
  text('Walking trails', 1071, 341, 'italic 57px Georgia, serif', '#dae5bb')
  const extra = overlook.run
  for (let i = 1; i < paths.length; i++) {
    const p = paths[i],
      y = 346 + i * 129
    fill(1072, y - 56, 869, 2, '#92b696')
    fill(1073, y - 12, 51, 51, p.colour)
    text(i === 3 ? 'Heron lookout' : p.name, 1158, y + 28, 'bold 54px Arial', cream)
    const measured =
      i === 1 ? (p.length / 1000).toFixed(2) + ' km' : Math.round(p.length + (i === 3 ? extra : 0)) + ' m'
    text(measured, 1943, y + 28, '53px Arial', cream, 'right')
  }
  fill(1072, 804, 869, 2, '#92b696')
  text('Follow the painted posts. Keep your distance', 1073, 877, '38px Arial', '#e8edc9')
  text('from deer and leave the glades quiet.', 1073, 932, '38px Arial', '#e8edc9')
  for (const q of junctions)
    for (const arm of q.arms) {
      const x = 1024 * (arm.row % 2),
        y = 1024 + Math.floor(arm.row / 2) * 170
      fill(x, y, 1024, 170, ink)
      fill(x + 45, y + 31, 37, 108, paths[arm.type].colour)
      const [name, dist] = arm.caption.split('   ')
      text(name, x + 119, y + 116, 'bold 91px Arial', cream, 'left', 558)
      text(dist, x + 983, y + 115, '78px Arial', cream, 'right', 288)
    }
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
