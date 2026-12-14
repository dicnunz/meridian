import * as T from 'three'
import { aerodrome } from './fairground.js'
const midnight = '#132c32',
  ivory = '#f0e5c9',
  gold = '#d1a566'
const pi = Math.PI
export function cabinArt() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')
  g.fillStyle = midnight
  g.fillRect(0, 0, 1024, 1024)
  function text(s, x, y, size, color = ivory, family = 'sans-serif', weight = 600) {
    g.font = weight + ' ' + size + 'px ' + family
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = color
    g.fillText(s, x, y)
  }
  function disc(x, y, r, color) {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, 2 * pi)
    g.fill()
  }
  function line(x, y, u, v, w = 1, c = ivory) {
    g.lineWidth = w
    g.strokeStyle = c
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  function star(x, y, s, color) {
    g.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8,
        r = s * (i % 2 ? 0.156 : i % 4 ? 0.489 : 1)
      g.lineTo(x + Math.sin(a) * r, y + Math.cos(a) * r)
    }
    g.fillStyle = color
    g.closePath()
    g.fill()
  }
  for (let n of [13, 23]) {
    g.lineWidth = n === 13 ? 4 : 1.7
    g.strokeStyle = gold
    g.strokeRect(n, n, 1024 - 2 * n, 512 - 2 * n)
  }
  for (const u of [39, 985])
    for (const v of [39, 473]) {
      disc(u, v, 7, gold)
      line(u - 4, v + 4, u + 4, v - 4, 2, midnight)
    }
  star(512, 81, 43, gold)
  line(201, 81, 422, 81, 2, gold)
  line(602, 81, 823, 81, 2, gold)
  text('H A V E N', 512, 215, 168, ivory, 'serif')
  text('O B S E R V A T I O N   B A L L O O N', 512, 339, 42)
  text('S E R V I C E    0 7       •       6 1 2    M E T R E S', 512, 429, 30, gold)
  // Height above the mooring field. The needle is drawn in the shader.
  g.save()
  g.translate(256, 768)
  disc(0, 0, 242, gold)
  disc(0, 0, 233, '#50422b')
  disc(0, 0, 226, ivory)
  for (let k = 0; k <= 62; k++) {
    const a = ((k * 10) / 620 - 0.5) * 4.92
    const u = Math.sin(a),
      v = -Math.cos(a)
    const r = k % 5 === 0 ? 171 : 194
    line(u * r, v * r, u * 213, v * 213, k % 5 === 0 ? 6 : 3, k > 60 ? '#96290e' : midnight)
    if (k % 10 === 0) text(String(k * 10), u * 130, v * 130, 36, midnight)
  }
  text('HEIGHT', 0, -64, 21, midnight)
  text('m', 0, 69, 33, midnight, 'serif')
  text('H A V E N', 0, 164, 24, '#684426', 'serif')
  star(0, 116, 21, '#b38342')
  g.restore()
  g.save()
  g.translate(768, 768)
  disc(0, 0, 256, '#f4dd9c')
  disc(0, 0, 243, midnight)
  disc(0, 0, 229, gold)
  disc(0, 0, 226, midnight)
  for (let i = 0; i < 36; i++) {
    const angle = (i * pi) / 18
    disc(Math.cos(angle) * 211, Math.sin(angle) * 211, 3, gold)
  }
  star(0, -105, 71, ivory)
  text('07', 0, 53, 184, ivory, 'serif')
  text('H A V E N', 0, 155, 30, gold)
  g.restore()
  const t = new T.CanvasTexture(canvas)
  t.anisotropy = 2
  return t
}
export const altitudeDial = `
uniform float basketAltitude;
vec3 dialFace(vec2 uv){
  vec3 dial=texture2D(balloonLabel,uv*.493+.0034).rgb;
  vec2 v=uv-.5;
  float angle=(clamp(basketAltitude,.0,${aerodrome.line}.)/620.-.5)*4.92;
  vec2 dir=vec2(sin(angle),cos(angle));
  float t=dot(v,dir);
  vec2 delta=v-dir*clamp(t,-.083,.371);
  float line=length(delta);
  float w=.0118-.013*t;
  float shadow=length(delta+vec2(-.009,.012));
  float glass=.083*pow(max(.0,1.-abs(dot(v,vec2(.67,-.746))+.238)),9.);
  dial*=1.-.51*(1.-smoothstep(.017,.028,shadow));
  dial=mix(dial,vec3(.607,.074,.029),1.-smoothstep(w,w+.003,line));
  dial=mix(dial,vec3(.254,.188,.117),1.-smoothstep(.027,.033,length(v)));
  return dial+glass;
}
`
