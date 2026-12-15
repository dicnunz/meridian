// Sign lettering. Cache one white mask for each word, for every
// signed direction. The layout table chooses the position and colour
// on each face, including the closely spaced signs on a loop ramp.
import {
  DataTexture,
  RedFormat,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  RGBAFormat,
  FloatType,
} from 'three'

const { sin, cos, PI, max, min, ceil } = Math
function icon(g, name) {
  const box = (x, y, w, h) => g.fillRect(x, y, w, h)
  const draw = (fill, width, ...points) => {
    g.beginPath()
    for (let [x, y] of points) g.lineTo(x, y)
    if (fill) g.fill()
    else {
      g.lineWidth = width
      g.stroke()
    }
  }
  const rod = (...v) => draw(false, 5, ...v)
  g.lineJoin = 'round'
  if (name === '#down' || name === '#take' || name === '#up' || name === '#side') {
    g.save()
    g.translate(50, 50)
    g.rotate(name === '#down' ? PI : name === '#side' ? PI * 0.5 : name === '#take' ? PI * 0.25 : 0)
    draw(
      true,
      1,
      [-11, 48],
      [-11, -7],
      [-37, 13],
      [-47, 3],
      [0, -49],
      [47, 3],
      [37, 13],
      [11, -7],
      [11, 48],
    )
    g.restore()
  } else if (name === '#then') {
    draw(true, 1, [98, 99], [77, 99], [77, 62], [43, 62], [43, 92], [1, 49], [43, 5], [43, 39], [98, 39])
  } else if (name === '#giveWay') {
    draw(true, 1, [50, 99], [1, 2], [99, 2])
  } else if (name === '#chevron') {
    draw(true, 1, [8, 3], [49, 3], [95, 50], [49, 97], [8, 97], [48, 50])
  } else if (name === '#arrow') {
    draw(true, 1, [4, 35], [54, 35], [54, 4], [97, 50], [54, 96], [54, 65], [4, 65])
  } else if (name === '#local') {
    box(9, 72, 82, 9)
    box(14, 41, 15, 29)
    box(34, 23, 16, 47)
    box(55, 13, 19, 57)
    box(79, 36, 9, 34)
  } else {
    box(1, 69, 98, 6)
    for (let k of [20, 75]) {
      box(k, 60, 6, 31)
      box(k - 5, 87, 16, 6)
    }
    if (name === '#bow') {
      g.beginPath()
      g.arc(50, 68, 41, PI, 2 * PI)
      g.lineWidth = 6
      g.stroke()
      for (let i = -3; i < 4; i++) {
        const y = 68 - Math.sqrt(41 ** 2 - (i * 10) ** 2)
        box(49 + i * 10, y, 3, 68 - y)
      }
    } else if (name === '#harp') {
      box(47, 8, 6, 61)
      for (let k = 0; k < 5; k++) {
        for (let s of [-1, 1]) draw(false, 3, [50, 12 + k * 10], [50 + s * (48 - k * 9), 70])
      }
    } else {
      g.beginPath()
      g.moveTo(2, 62)
      g.lineTo(23, 16)
      g.quadraticCurveTo(50, 93, 78, 16)
      g.lineTo(98, 62)
      g.lineWidth = 4
      g.stroke()
      box(20, 10, 6, 60)
      box(75, 10, 6, 60)
      for (let j = 0; j < 6; j++) {
        const u = (j + 0.5) / 6,
          y = 19 + 154 * u * (1 - u)
        box(24 + u * 52, y, 2.4, 70 - y)
      }
    }
  }
}

function characters(list, width, size) {
  const measure = document.createElement('canvas').getContext('2d')
  const font = 'bold ' + size + 'px Arial, Helvetica, sans-serif'
  measure.font = font
  const entries = new Map()
  const pad = 7
  for (let label of list) {
    if (!label || entries.has(label)) continue
    const glyph = label[0] === '#'
    const extent = glyph ? null : measure.measureText(label)
    const h = glyph
      ? ceil(size * 1.183)
      : ceil(extent.actualBoundingBoxAscent + extent.actualBoundingBoxDescent)
    const w = glyph ? h : ceil(extent.actualBoundingBoxLeft + extent.actualBoundingBoxRight)
    if (w < 1 || h < 1 || w > width - 2 * pad) throw Error('Lettering does not fit: ' + label)
    entries.set(label, { glyph, label, h, w, extent })
  }
  // Stable height-sorted shelves. Left and bottom bearings come
  // from the glyph outlines, not a browser-dependent line box.
  const all = [...entries.values()].sort((a, b) => b.h - a.h || b.w - a.w)
  let x = pad,
    y = pad,
    row = 0
  for (let item of all) {
    if (x + item.w + pad > width) {
      x = pad
      y += row + 2 * pad
      row = 0
    }
    item.x = x
    item.y = y
    row = max(row, item.h)
    x += item.w + pad * 2
  }
  const height = ceil((y + row + pad) / 32) * 32
  if (height > 3072 && size > 50) return characters(list, width, size - 7)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.fillStyle = 'black'
  g.fillRect(0, 0, width, height)
  g.fillStyle = g.strokeStyle = 'white'
  g.font = font
  for (let q of all) {
    if (q.glyph) {
      g.save()
      g.translate(q.x, q.y)
      g.scale(q.w * 0.01, q.h * 0.01)
      icon(g, q.label)
      g.restore()
    } else g.fillText(q.label, q.x + q.extent.actualBoundingBoxLeft, q.y + q.extent.actualBoundingBoxAscent)
    q.rect = [q.x / width, (q.y + q.h) / height, q.w / width, -q.h / height]
  }
  const pixels = g.getImageData(0, 0, width, height).data
  const red = new Uint8Array(width * height)
  for (let i = 0; i < red.length; i++) red[i] = pixels[i * 4]
  const texture = new DataTexture(red, width, height, RedFormat)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = 2
  texture.needsUpdate = true
  return { entries, texture, size }
}

export const slots = 12
export function typesetPanels(panels) {
  const list = ['#side', '#take', '#down', '#up', '#local', '#chevron', '#hang', '#harp', '#bow']
  for (let panel of panels) for (let layer of panel.layers) list.push(layer.word)
  const words = characters(list, 2048, 77)
  const pages = Math.ceil(panels.length / 4)
  const w = slots * 3 * 4
  const data = new Float32Array(w * pages * 4)
  // Three texels per entry. The hot rectangle test avoids a second
  // lookup for words that cannot cover this fragment.
  for (let [id, panel] of panels.entries()) {
    panel.index = id
    const text = panel.layers
    let k = id * slots * 12
    if (text.length > slots) throw Error('Too much text on ' + panel.style)
    for (let item of text) {
      const tag = words.entries.get(item.word)
      let h = item.h,
        w = item.w
      if (tag && !tag.glyph) w = min(w, ((h * tag.w) / tag.h) * 1.01)
      const x = item.x + (item.align || 0) * (w - item.w) * 0.5
      item.bounds = { x, y: item.y, w, h }
      const flip = item.flip ? -1 : 1
      data.set([x, item.y, w, h], k)
      if (tag) {
        let [u, v, a, b] = tag.rect
        if (flip === -1) {
          u += a
          a *= -1
        }
        data.set([u, v, a, b], k + 4)
      }
      const c = item.ink
      data.set([(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, item.radius || 0], k + 8)
      k += 12
    }
  }
  const layout = new DataTexture(data, w, pages, RGBAFormat, FloatType)
  layout.minFilter = layout.magFilter = NearestFilter
  layout.needsUpdate = true
  return { map: words.texture, layout, count: words.entries.size, em: words.size }
}
