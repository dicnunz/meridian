import { local as inPort } from './cays/book.js'
import { waterPlot } from './cays/seaPaper.js'
// North-up navigation chart. The bottom contour grid is sampled from
// the lake, with a sliding window tracked in metres between rebuilds.
import * as T from 'three'
import { raw, ground, piers, wrap, shift, X, Z, mod } from './land.js'
import { shader, uni } from './render.js'
const degrees = 180 / Math.PI
const width = 768,
  height = 768
const sky = '#a2d8e3',
  brass = '#ffc465'
const step = 5,
  side = 208
export function chartplotter() {
  const plot = document.createElement('canvas')
  plot.width = width
  plot.height = height
  const ctx = plot.getContext('2d')
  const tile = document.createElement('canvas')
  tile.width = tile.height = side
  const map = tile.getContext('2d')
  const tx = new T.CanvasTexture(plot)
  tx.anisotropy = 4
  uni('marineChart', tx)
  const text = (word, x, y, size, colour = '#fff', align = 'left', style = '600', family = 'Arial') => {
    ctx.fillStyle = colour
    ctx.textAlign = align
    ctx.font = style + ' ' + size + 'px ' + family
    ctx.fillText(word, x, y)
  }
  const line = (x, y, u, v, colour, width = 2) => {
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  const disk = (x, y, r, c) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  function namePlate() {
    ctx.fillStyle = '#1a3138'
    ctx.fillRect(0, 450, 768, 318)
    text('P E T R E L', 527, 569, 57, '#faecd3', 'center', '500', 'Georgia')
    line(368, 602, 682, 602, '#d9a05d', 3)
    disk(525, 602, 9, '#d9a05d')
    text('H A V E N   •   2 4', 528, 658, 28, '#f3c692', 'center', '600')
  }
  function compass(heading) {
    ctx.save()
    ctx.translate(154, 610)
    disk(0, 0, 151, '#152933')
    ctx.rotate(-heading)
    for (let i = 0; i < 72; i++) {
      const big = i % 9 === 0,
        major = i % 3 === 0
      line(0, -140, 0, big ? -107 : major ? -116 : -128, big ? brass : '#e8ebe0', major ? 5 : 3)
      if (big)
        text(
          'N E S W'.split(' ')[i / 18] || '◆',
          0,
          -73,
          i % 18 === 0 ? 34 : 13,
          i === 0 ? '#f98055' : '#e8ebe0',
          'center',
        )
      ctx.rotate(Math.PI / 36)
    }
    ctx.beginPath()
    ctx.moveTo(0, -61)
    ctx.lineTo(-11, 0)
    ctx.lineTo(11, 0)
    ctx.fillStyle = '#fe674a'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, 61)
    ctx.lineTo(-11, 0)
    ctx.lineTo(11, 0)
    ctx.fillStyle = '#d3dddf'
    ctx.fill()
    disk(0, 0, 8, '#bb9559')
    ctx.restore()
  }
  const bitmap = map.createImageData(side, side)
  let ox,
    oz,
    last = -1,
    code = ''
  function survey(x, z) {
    ox = Math.round(x / 160) * 160 - (step * side) / 2
    oz = Math.round(z / 160) * 160 - (step * side) / 2
    for (let j = 0; j < side; j++)
      for (let i = 0; i < side; i++) {
        const d = -raw(ox + i * step, oz + j * step)
        const k = (j * side + i) * 4,
          b = bitmap.data
        const q = Math.exp(-Math.max(0, d) * 0.076)
        const edge = d > 0 && d < 83 && mod(d + 0.23, 10) < 0.38 ? 27 : 0
        b[k] = d < 0 ? 202 : 31 + 22 * q + edge
        b[k + 1] = d < 0 ? 187 : 95 + 71 * q + edge
        b[k + 2] = d < 0 ? 131 : 124 + 55 * q + edge
        b[k + 3] = 255
      }
    map.putImageData(bitmap, 0, 0)
  }
  namePlate()
  return (p, t) => {
    const course = mod(Math.round(p.heading * degrees), 360)
    const knots = Math.abs(p.v) * 1.94384
    const depth = Math.max(0, -ground(p.x, p.z))
    const canal = inPort(p.x, p.z, 260)
    const signal = [
      canal ? Math.floor(t * 4.93) : 0,
      course,
      knots.toFixed(1),
      depth.toFixed(1),
      Math.round(p.x),
      Math.round(p.z),
    ].join()
    if (signal === code || (t >= last && t - last < 0.095)) return
    last = t
    code = signal
    if (
      ox === undefined ||
      Math.abs(p.x - ox - (step * side) / 2) > 175 ||
      Math.abs(p.z - oz - (step * side) / 2) > 175
    )
      survey(p.x, p.z)
    const cx = 256,
      cy = 224,
      m = 1.05
    ctx.fillStyle = '#0c2530'
    ctx.fillRect(0, 0, 768, 448)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 512, 448)
    ctx.clip()
    const x = (u) => cx + m * (u - p.x),
      y = (v) => cy + m * (v - p.z)
    ctx.drawImage(tile, x(ox - step * 0.5), y(oz - step * 0.5), side * step * m, side * step * m)
    for (let i = 0; i < 6; i++) {
      const a = Math.floor((p.x - 252) / 100) * 100 + i * 100,
        b = Math.floor((p.z - 212) / 100) * 100 + i * 100
      line(x(a), 0, x(a), 448, '#bce1ea32', 2)
      line(0, y(b), 512, y(b), '#bce1ea32', 2)
    }
    const east = Math.round(p.z / Z) * Z,
      west = X * Math.round((p.x - shift(p.z)) / X)
    line(0, y(east), 512, y(east), '#dacb9b', 8)
    for (let i = -240; i < 251; i += 10) {
      let z = p.z + i
      line(x(west + shift(z)), y(z), x(west + shift(z + 10)), y(z + 10), '#dacb9b', 8)
    }
    for (const pier of piers) {
      const a = cx + m * wrap(pier.x - p.x),
        b = y(pier.z)
      if (Math.abs(a - cx) > 295 || Math.abs(b - cy) > 231) continue
      line(a, b, a + 58 * m * pier.u, b + 58 * m * pier.v, '#f2c87d', 8)
      disk(a, b, 14, '#1b3036')
      disk(a, b, 8, brass)
      const label = Math.max(101, Math.min(414, a))
      const h = Math.max(32, b - 23)
      ctx.fillStyle = '#0b2733b0'
      ctx.fillRect(label - 99, h - 25, 198, 34)
      text(pier.name.toUpperCase(), label, h, 21, '#f8eed5', 'center')
    }
    if (canal) waterPlot(ctx, p, x, y, m)
    ctx.strokeStyle = '#d3edf87a'
    ctx.lineWidth = 2
    for (const r of [105, 210]) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, 2 * Math.PI)
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(p.heading)
    ctx.setLineDash([10, 8])
    line(0, -326, 0, -31, '#ffffffb0', 3)
    ctx.setLineDash([])
    ctx.fillStyle = '#ffd069'
    ctx.strokeStyle = '#143443'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, -29)
    ctx.lineTo(16, 19)
    ctx.lineTo(0, 12)
    ctx.lineTo(-16, 19)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    line(25, 418, 130, 418, '#e3fbff', 4)
    text('100 m', 78, 407, 21, '#e3fbff', 'center')
    text('N', 36, 46, 27, brass, 'center')
    ctx.restore()
    const data = [
      ['COURSE', String(course).padStart(3, '0'), '°'],
      ['SPEED', knots.toFixed(1), 'kt'],
      ['DEPTH', depth.toFixed(depth > 99 ? 0 : 1), 'm'],
    ]
    for (let i = 0; i < 3; i++) {
      const y = i * 149,
        entry = data[i]
      text(entry[0], 540, y + 42, 24, sky)
      const hue = i === 2 && depth < 3.5 ? '#fba86d' : i === 0 ? brass : '#faf5e9'
      text(entry[1], 538, y + 111, 64, hue)
      text(entry[2], 746, y + 110, entry[2] === '°' ? 50 : 29, sky, 'right')
      if (i < 2) line(542, y + 141, 739, y + 141, '#3b5660', 2)
    }
    compass(p.heading)
    tx.needsUpdate = true
  }
}
export function panelMaterial() {
  return shader(
    `
  varying vec2 st;
  attribute vec4 tint;
  void main(){
    vec2 q=uv;
    if(tint.w==1.)st=mix(vec2(0.,.41927),vec2(.999,.999),q);
    else if(tint.w==2.)st=mix(vec2(.012,.017),vec2(.388,.393),q);
    else st=mix(vec2(.408,.063),vec2(.969,.355),q);
    project((modelMatrix*vec4(position,1.)).xyz);
  }`,
    `
  uniform sampler2D marineChart;
  varying vec2 st;
  void main(){
    vec3 c=texture2D(marineChart,st).rgb;
    finish(atmos(c*(.834+.166*day)+.029*day,vPos),1.);
  }`,
  )
}
