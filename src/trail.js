import * as T from 'three'
import { falls, trail, walkway, ledge, brook, breadth, sourceLevel } from './ravine.js'
import { ground, rng, hash, mix } from './land.js'
import { geo, mesh, shader, uni } from './render.js'

const { x, z } = falls
const signs = [
  [45.75, -53.18, 'JUNIPER FALLS', '←   Upper spring', 'Cliff walk   →', '136 m', '68 m'],
  [-46.79, -53.27, 'WEST BANK', '←   Cliff walk', 'Haven Pier   →', '52 m', '371 m'],
  [65.4, 83.34, 'JUNIPER SPRING', '←   High trail', 'Pool   →', '124 m', '42 m'],
]
function trailMarkers() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1536
  const g = c.getContext('2d')
  const ivory = '#f3eace',
    gold = '#e9b464'
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(0, i * 512)
    g.fillStyle = '#1e413f'
    g.fillRect(0, 0, 1024, 512)
    g.lineWidth = 6
    g.strokeStyle = '#e8d8a2'
    g.beginPath()
    g.roundRect(22, 22, 980, 468, 25)
    g.stroke()
    g.fillStyle = '#e4c990'
    g.font = 'bold 29px sans-serif'
    g.textAlign = 'left'
    g.fillText('H A V E N     /     N A T U R E   R E S E R V E', 64, 90)
    g.strokeStyle = gold
    g.lineWidth = 9
    g.beginPath()
    g.arc(890, 126, 77, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(822, 149)
    g.lineTo(878, 86)
    g.lineTo(920, 145)
    g.stroke()
    g.beginPath()
    g.moveTo(889, 162)
    g.lineTo(932, 114)
    g.lineTo(965, 153)
    g.stroke()
    g.fillStyle = ivory
    g.font = 'bold 76px sans-serif'
    g.fillText(signs[i][2], 62, 193, 721)
    g.fillRect(63, 239, 897, 4)
    for (let j = 0; j < 2; j++) {
      g.textAlign = j ? 'right' : 'left'
      g.fillStyle = j ? ivory : gold
      g.font = 'bold 52px sans-serif'
      g.fillText(signs[i][3 + j], j ? 959 : 62, 345)
      g.font = '36px monospace'
      g.fillStyle = ivory
      g.fillText(signs[i][5 + j], j ? 955 : 64, 419)
    }
    g.restore()
  }
  const t = new T.CanvasTexture(c)
  t.anisotropy = 4
  uni('wayfinding', t)
  const p = [],
    uv = [],
    idx = []
  signs.forEach(([u, v], i) => {
    const y = ground(x + u, z + v) + 1.598
    const k = 4 * i
    for (let [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(x + u + 1.23 - a * 2.46, y - 0.615 + b * 1.23, z + v - 0.113)
      uv.push(a, (2 - i + b) / 3)
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const ob = mesh(
    geo({ position: [p, 3], uv: [uv, 2] }, idx),
    shader(
      `
    varying vec2 at;
    void main(){at=uv;project(position);}
  `,
      `
    uniform sampler2D wayfinding;
    varying vec2 at;
    void main(){
      vec3 c=texture2D(wayfinding,at).rgb;
      float grain=noise(vec2(at.x*19.,at.y*614.));
      float edge=1.-smoothstep(.49,.501,max(abs(at.x-.5),abs(fract(3.*at.y)-.5)));
      c*=edge*(.89+.13*grain)+.022;
      vec2 s=vec2(at.x-.5,fract(3.*at.y)-1.);
      float spot=.91*exp(-2.62*dot(s,s));
      vec3 lamp=c*vec3(1.,.782,.461)*(.227+spot)*(1.-day);
      finish(atmos(lit(c)*direct(vPos)+lamp,vPos),1.);
    }
  `,
    ),
  )
  ob.userData.limit = 328
  ob.userData.kind = 'trail'
}

export function footpath(B, detail) {
  const wood = 0x795133,
    grey = 0x545454,
    metal = 0x423934
  if (detail) trailMarkers()
  for (const [u, v] of signs) {
    B.origin(x + u, ground(x + u, z + v), z + v)
    for (const s of [-1, 1]) {
      B.box(s * 0.843, 1.036, 0, 0.16, 2.734, 0.173, wood, 51)
      B.box(s * 0.843, 0.14, 0, 0.267, 0.452, 0.257, grey, 61)
      B.box(s * 1.266, 1.598, -0.05, 0.078, 1.31, 0.185, wood, 51)
    }
    B.box(0, 1.598, -0.012, 2.522, 1.293, 0.183, 0x2c4847, 52)
    for (let h of [0.927, 2.252]) B.box(0, h, 0, 2.676, 0.097, 0.292, wood, 51)
    B.box(0, 2.375, 0, 2.858, 0.158, 0.539, metal, 14)
    B.box(0, 2.286, -0.232, 0.723, 0.047, 0.049, 0xffdb84, 5)
  }
  for (let i = 0; i < 9; i++) {
    let v = -43.6 + 14.117 * i,
      u = trail(v) + 1.673
    B.origin(x + u, ground(x + u, z + v), z + v)
    B.box(0, 0.41, 0, 0.143, 1.487, 0.161, wood, 51)
    B.box(0, 0.928, 0, 0.155, 0.158, 0.176, 0xc98733, 14)
    B.box(0, 0.928, -0.094, 0.098, 0.091, 0.019, 0xffcf85, 5)
    B.box(0, 1.16, 0, 0.185, 0.058, 0.204, metal, 14)
  }
  B.origin(x, ledge, z)
  const edge = walkway - 1.893
  for (let s of [-1, 1]) {
    for (let j = 0; j <= 11; j++) {
      const x = s * (2.03 + 2.78 * j)
      B.box(x, 0.3, edge, 0.135, 1.695, 0.141, wood, 51)
      B.box(x, 1.171, edge, 0.181, 0.083, 0.184, metal, 14)
      if (j % 3 === 0 || j === 11) {
        B.box(x, 1.264, edge, 0.124, 0.182, 0.129, 0xffe2ac, 5)
        B.box(x, 1.381, edge, 0.197, 0.071, 0.182, metal, 14)
      }
      if (j === 11) continue
      B.box(x + 1.39 * s, -0.067, edge, 2.77, 0.192, 0.209, wood, 51)
      for (const height of [0.53, 0.981]) {
        const point = (t) => [x + s * 2.78 * t, height - 0.071 * Math.sin(3.142 * t), edge]
        const count = detail ? 6 : 1
        for (let i = 1; i <= count; i++)
          B.beam(point((i - 1) / count), point(i / count), 0.038, 0x8d714b, 14)
      }
    }
  }
  if (!detail) return
  for (let i = 0; i < 70; i++) {
    const a = -35 + i
    const b = walkway
    const tone = [0x6e6558, 0x675f57, 0x746f65, 0x696363, 0x776a5b][Math.floor(hash(i, 8) * 5)]
    for (let s of [-1, 1]) {
      const m = s * 0.487 + hash(i, 16) * 0.03
      B.box(a + (s > 0 ? 0.335 : 0.0), -0.033, b + m, 0.978, 0.083, 0.952, tone, 61)
    }
  }
}
export function riverside(set) {
  const rnd = rng(174941)
  const plant = (key, x, z, s, y = ground(x, z)) => set(key, x, y - 0.022, z, rnd() * 6.283, s)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 80; i++) {
      const u = x + s * rnd() * 41,
        v = z + walkway + 1.48 + rnd() * 0.728
      if (i % 3 === 0) plant('boulder', u, v, 0.098 + 0.613 * rnd(), ledge - 0.194)
      else plant('shrub', u, v, 1.117 + rnd() * 4.73)
    }
    for (let i = 0; i < 48; i++) {
      let v = 3 + rnd() * 120
      let u = brook(v) + s * (breadth(v) + 2.823 + 7.201 * rnd())
      const y = ground(u + x, z + v)
      if (y < sourceLevel(v) || Math.abs(u - trail(v)) < 2.61 || Math.hypot(u - 36.48, v - 87.44) < 3.4)
        continue
      plant('shrub', x + u, z + v, 4.89 + 7.11 * rnd())
      if (i % 2) plant('rock', x + u + 0.261, z + v + 0.3, 3.82 + 2.81 * rnd(), y - 0.33)
    }
    for (let i = 0; i < 67; i++) {
      let v = rnd() * 116 - 45
      let u = trail(v) + s * (1.91 + rnd() * 3.427)
      if (u < 42.13 && v < -32) continue
      if (i % 3 === 0) plant('rock', x + u, z + v, 1.19 + 3.841 * rnd())
      else plant(i % 4 ? 'shrub' : 'periwinkle', x + u, z + v, 2.031 + 4.57 * rnd())
    }
  }
}
