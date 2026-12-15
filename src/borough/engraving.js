import { paintSkyHall } from './gardens/rotunda.js'
import { boatWindows } from './gardens/pennant.js'
import { paintGables } from './gardens/works.js'
import { promise } from './gardens/victory.js'
import { inscription } from './gardens/castings.js'
import { gardenSigns } from './gardens/signage.js'
import { printDial } from './dawn/sunPrint.js'
import { CanvasTexture } from 'three'
import { remap } from '../bell/iron.js'
import { S } from './patina.js'
import { directory } from './dawn/graphics.js'
const { min, max, round, floor, PI } = Math
// Common grid for 3D enamel signs, illustrated diagrams and small
// programme cards. The measuring frame is 512 by 256. Draw upright,
// then express the entire card in the object's local front plane.
export function graphics(g) {
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const circle = (x, y, r, c, size = 0, begin = 0, end = 2 * PI) => {
    g.beginPath()
    g.arc(x, y, r, begin, end)
    if (size) {
      g.lineWidth = size
      g.strokeStyle = c
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  const outline = (x, y, w, h, r, c, size) => {
    g.lineWidth = size
    g.strokeStyle = c
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.stroke()
  }
  const poly = (points, c, size = 0) => {
    g.beginPath()
    for (let [x, y] of points) g.lineTo(x, y)
    if (size) {
      g.lineWidth = size
      g.strokeStyle = c
      g.stroke()
    } else {
      g.closePath()
      g.fillStyle = c
      g.fill()
    }
  }
  const type = (
    name,
    x,
    y,
    size,
    c,
    face = 'Arial',
    weight = 500,
    w = 492,
    tracking = 0,
    alignment = 'center',
  ) => {
    g.font = weight + ' ' + size + 'px ' + face
    g.fillStyle = c
    g.letterSpacing = tracking + 'px'
    g.textAlign = alignment
    g.fillText(name, x, y, w)
  }
  const local = (x, y, sx, sy, fn, angle = 0) => {
    g.save()
    g.translate(x, y)
    if (angle) g.rotate(angle)
    g.scale(sx, sy)
    fn()
    g.restore()
  }
  const sheet = (i, style, fn, w = 1, h = 1) => {
    const x = (i % 4) * 512,
      y = floor(i / 4) * 256
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, 512 * w, 256 * h)
    g.clip()
    rect(0, 0, 512 * w, 256 * h, style)
    fn(i)
    g.restore()
  }
  return { g, rect, circle, outline, poly, type, local, sheet }
}
export function cityGraphics() {
  const a = document.createElement('canvas')
  a.width = 2048
  a.height = 4096
  const graph = graphics(a.getContext('2d', { alpha: false }))
  graph.rect(0, 0, 2048, 4096, '#1b272b')
  directory(graph)
  printDial(graph)
  gardenSigns(graph)
  inscription(graph)
  promise(graph)
  paintGables(graph)
  boatWindows(graph)
  paintSkyHall(graph)
  const texture = new CanvasTexture(a)
  texture.anisotropy = 8
  texture.name = 'City engravings'
  return texture
}
export function panelUV(B, i, cols = 1, rows = 1, pad = 6) {
  const x = (512 * (i % 4) + pad) / 2048,
    y = 1 - (floor(i / 4) * 256 + pad) / 4096
  const u = x + (cols * 512 - 2 * pad) / 2048,
    v = y - (rows * 256 - 2 * pad) / 4096
  remap(B, x, v, u, v, u, y, x, y)
}
export function board(B, i, x, y, z, w, h, light = false, cols = 1, rows = 1) {
  const a = x - 0.5 * w,
    c = x + 0.5 * w,
    b = y - 0.5 * h,
    d = y + 0.5 * h
  B.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], 0xffffff, light ? S.cityLight : S.city, w, h)
  panelUV(B, i, cols, rows)
}
