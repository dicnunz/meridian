import { local as inPort } from './cays/book.js'
import { waterPlot } from './cays/seaPaper.js'
// North-up navigation chart. The bottom contour grid is sampled from
// the lake, with a sliding window tracked in metres between rebuilds.
import * as T from 'three'
import { raw, ground, piers, wrap, mod } from './land.js'
import { streets } from './roads/state.js'
import { nearby } from './roads/tiles.js'
import { metre } from './roads/chain.js'
import { fleetNear } from './valley/keel/traffic.js'
import { shoreline, apron } from './works/bounds.js'
import { rim } from './works/pierWay.js'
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
    // Ink the actual surveyed links, including diagonal connections,
    // once per tile. The chart used to invent two straight bridges
    // even over open water. Unwrap each point into this tile.
    const net = streets()
    if (net) {
      const links = new Set()
      const collect = (e) => links.add(e)
      for (let u = 0; u <= side; u += 13)
        for (let v = 0; v <= side; v += 13) nearby(net, wrap(ox + u * step), oz + v * step, collect)
      map.beginPath()
      const q = {}
      for (const line of links) {
        const n = Math.ceil(line.length / 6)
        for (let j = 0; j <= n; j++) {
          metre(line, (line.length * j) / n, 0, q)
          const a = wrap(q.x - ox) / step + 0.5,
            b = (q.z - oz) / step + 0.5
          if (!j) map.moveTo(a, b)
          else map.lineTo(a, b)
        }
      }
      map.lineWidth = 1.91
      map.strokeStyle = '#e4d6a4'
      map.stroke()
    }
  }
  namePlate()
  compass(0)
  return (p, t) => {
    const course = mod(Math.round(p.heading * degrees), 360)
    const knots = Math.abs(p.v) * 1.94384
    const depth = Math.max(0, -ground(p.x, p.z))
    const canal = inPort(p.x, p.z, 260)
    const signal = [
      Math.floor(t * (canal ? 4.93 : 2.76)),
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
    if (Math.abs(p.x - shoreline.x) < 332 && Math.abs(p.z - shoreline.z) < 314) {
      const X = x(shoreline.x),
        Z = y(shoreline.z)
      ctx.fillStyle = '#c4a66d'
      ctx.fillRect(
        X + m * apron.west,
        Z + m * apron.top,
        m * (apron.east - apron.west),
        m * (apron.bottom - apron.top),
      )
      ctx.strokeStyle = '#e2cf91'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (let j = 0; j <= 12; j++) {
        const [a, , b] = rim(j / 12)
        ctx.lineTo(X + a * m, Z + b * m)
      }
      ctx.stroke()
    }
    for (const pier of piers) {
      const a = cx + m * wrap(pier.x - p.x),
        b = y(pier.z)
      if (Math.abs(a - cx) > 295 || Math.abs(b - cy) > 231) continue
      line(a, b, a + 58 * m * pier.u, b + 58 * m * pier.v, '#f2c87d', 8)
      const u = a + 34 * m * pier.u,
        v = b + 34 * m * pier.v
      line(u - 26 * m * pier.v, v + 26 * m * pier.u, u + 26 * m * pier.v, v - 26 * m * pier.u, '#f2c87d', 4)
      disk(a, b, 14, '#1b3036')
      disk(a, b, 8, brass)
      // Keep the vessel's symbol and the first fifty metres of
      // the course line unobstructed, even while tied alongside.
      const label = Math.max(103, Math.min(409, a))
      let h = b > 347 ? b - 23 : b + 47
      if (Math.abs(label - cx) < 135 && Math.abs(h - cy) < 79) h = b >= cy ? cy + 98 : cy - 87
      h = Math.max(39, Math.min(428, h))
      line(a, b, label, h - 8, '#efcd8fcc', 2)
      ctx.fillStyle = '#0b2733dc'
      ctx.fillRect(label - 99, h - 25, 198, 34)
      text(pier.name.toUpperCase(), label, h, 21, '#f8eed5', 'center')
    }
    if (canal) waterPlot(ctx, p, x, y, m)
    fleetNear(p.x, p.z, t, 331, (q) => {
      const u = x(q.x),
        v = y(q.z)
      if (q.raised) {
        line(u, v, u + q.speed * q.dx * 6.4, v + q.speed * q.dz * 6.4, '#a5efde', 2.1)
        disk(u, v, 6.3, '#104653')
        disk(u, v, 4.3, '#76f7d2')
      } else disk(u, v, 3.33, '#538886')
    })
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
    vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*position;
    float a=rel.x/R,hs=sin(.5*a),r=R-rel.y-eye.y;
    vPos=vec3(r*sin(a),rel.y+2.*r*hs*hs,rel.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    depth=1.+gl_Position.w;
    placeDepth();
  }`,
    `
  uniform sampler2D marineChart;
  uniform vec4 marineMotion;
  varying vec2 st;
  void main(){
    vec3 c=texture2D(marineChart,st).rgb;
    if(st.y>=.419){
       vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
       vec3 ray=normalize(vPos);
       vec3 r=reflect(ray,n);
       float glare=pow(max(dot(sun,r),.0),181.);
       float sky=smoothstep(-.23,.64,r.y);
       float f=1.-min(1.,abs(dot(ray,n)));
       vec3 glass=vec3(.084,.113,.128)*(.24+.76*day)*(.51+.667*sky);
       glass+=vec3(.93,.896,.737)*glare*day*(1.-storm);
       c=c*(.574+.393*day)*marineMotion.z*(.971-.446*f*f)+glass;
    }else c=c*(.386+.547*day)+.017*day;
    finish(atmos(c,vPos),1.);
  }`,
  )
}
