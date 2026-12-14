import * as T from 'three'
import { U, uni } from './render.js'
import { wrap, ground, woods, clamp, mod, X, Z, shift } from './land.js'
import { sampleAirway, ports, courseLength } from './airroute.js'
const { PI, cos, sin, abs, floor, round, max } = Math
const milk = '#f4ecd4',
  honey = '#efbc62',
  smoke = '#989f99',
  dark = '#132022',
  mint = '#84d393',
  red = '#e76c49',
  tau = PI * 2
const font = (px, bold = 'bold') => bold + ' ' + px + 'px Arial'
const box = (g, x, y, w, h, c) => {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
const arc = (g, r, a, b, w, c) => {
  g.beginPath()
  g.strokeStyle = c
  g.lineWidth = w
  g.arc(0, 0, r, a - PI / 2, b - PI / 2)
  g.stroke()
}
function word(g, line, x, y, size, col = milk, family = 'Arial', weight = 'bold') {
  g.fillStyle = col
  g.font = weight + ' ' + size + 'px ' + family
  g.fillText(line, x, y)
}
function bezel(g, i) {
  const shade = g.createRadialGradient(0, 12, 33, 0, 0, 258)
  shade.addColorStop(0, '#242c2f')
  shade.addColorStop(0.84, '#15191b')
  shade.addColorStop(1, '#080e12')
  box(g, -256, -256, 512, 512, shade)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  arc(g, 252, 0, tau, 2, '#767366')
  const dial = (from, n, step, scale, labels, unit, c = milk) => {
    for (let j = 0; j <= n; j++) {
      const a = from + step * j
      const major = j % scale === 0
      g.save()
      g.rotate(a)
      box(g, major ? -2.5 : -1.52, -238, major ? 5 : 3, major ? 28 : 14, c)
      g.restore()
      if (major) {
        const id = j / scale,
          t = labels[id]
        if (t !== undefined) word(g, t, 179 * sin(a), -179 * cos(a), t.length > 2 ? 33 : 39, c)
      }
    }
    if (unit) word(g, unit, 0, 82, 22, smoke, 'monospace')
  }
  const numbers = (n, k = 1) => Array.from({ length: n + 1 }, (_, i) => String(k * i))
  if (i === 0) {
    arc(g, 230, -1.563, 1.169, 12, mint)
    arc(g, 235, 1.169, 2.158, 11, honey)
    arc(g, 227, 2.159, 2.21, 32, red)
    dial(-2.494, 80, 4.988 / 80, 10, numbers(8, 25), 'KNOTS')
    word(g, 'AIRSPEED', 0, -68, 24)
  } else if (i === 1) {
    for (let j = -6; j <= 6; j++) {
      const major = j % 3 === 0
      g.save()
      g.rotate((j * PI) / 18)
      box(g, -2, -238, 4, major ? 29 : 17, milk)
      g.restore()
    }
    word(g, 'ATT', 0, 205, 19, smoke)
  } else if (i === 2) {
    dial(0, 50, tau / 50, 5, numbers(9), '100 M')
    word(g, 'ALT', 0, -94, 27)
    box(g, -48, -64, 96, 28, '#081516')
    word(g, '1013', 0, -48, 22, '#e4e1cd', 'monospace')
  } else if (i === 3) {
    for (let j = 0; j < 72; j++) {
      const a = (j * PI) / 36
      g.save()
      g.rotate(a)
      box(g, j % 6 === 0 ? -3 : -1.65, -234, j % 6 === 0 ? 6 : 3.3, j % 6 === 0 ? 28 : 16, milk)
      if (j % 6 === 0)
        word(
          g,
          j % 18 === 0 ? ['N', 'E', 'S', 'W'][j / 18] : String(j / 2),
          0,
          -167,
          42,
          j % 18 === 0 ? honey : milk,
        )
      g.restore()
    }
    arc(g, 118, 0, tau, 2, smoke)
  } else if (i === 4) {
    dial(
      -PI * 1.375,
      60,
      (PI * 1.75) / 60,
      5,
      ['30', '25', '20', '15', '10', '5', '0', '5', '10', '15', '20', '25', '30'],
      'M / S',
    )
    word(g, 'UP  ↑', -35, -63, 27)
    word(g, 'VSI', 77, -26, 27, smoke)
  } else if (i === 5) {
    arc(g, 233, -0.302, 1.74, 14, mint)
    arc(g, 228, 1.967, 2.023, 31, red)
    dial(-2.5, 60, 5 / 60, 5, numbers(12, 5), 'RPM × 100')
    word(g, 'ENGINE', 0, -71, 22)
  } else if (i === 6) {
    arc(g, 206, -1.078, 0.972, 19, mint)
    arc(g, 206, 1.106, 1.482, 19, red)
    dial(-1.826, 30, 3.652 / 30, 5, numbers(6, 20), '° C')
    word(g, 'OIL', 0, 137, 32)
  } else if (i === 7) {
    arc(g, 206, -1.663, -1.133, 19, red)
    dial(-1.767, 20, 3.534 / 20, 5, ['E', '¼', '½', '¾', 'F'], 'FUEL')
    word(g, 'L + R', 0, 137, 32)
  }
}
function faces() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1536
  const g = c.getContext('2d')
  for (let i = 0; i < 8; i++) {
    g.save()
    g.translate(((i % 4) + 0.5) * 512, (floor(i / 4) + 0.5) * 512)
    bezel(g, i)
    g.restore()
  }
  g.textAlign = 'center'
  g.save()
  g.translate(0, 1024)
  // Registration, fuselage roundel, metal flight plate, circuit breakers.
  box(g, 0, 0, 1024, 256, '#ebe3d2')
  word(g, 'MR–08', 512, 206, 226, '#193d4a', 'Arial', '900')
  box(g, 0, 256, 1024, 256, '#e9e4d2')
  word(g, 'NORTH  ·  MERIDIAN', 512, 371, 103, '#1d3840')
  word(g, 'M A R I N E   A I R   S E R V I C E', 512, 458, 51, '#38626b')
  box(g, 1024, 0, 512, 512, '#f3aa2b')
  g.save()
  g.translate(1280, 256)
  for (const [r, c] of [
    [247, '#23383c'],
    [226, '#f3ead0'],
    [209, '#234958'],
  ]) {
    g.fillStyle = c
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    g.fill()
  }
  g.rotate(-0.476)
  g.strokeStyle = '#fee0a3'
  g.lineWidth = 13
  g.beginPath()
  g.ellipse(0, 0, 182, 46, 0, 0, tau)
  g.stroke()
  g.beginPath()
  g.arc(0, 0, 88, 0, tau)
  g.stroke()
  g.restore()
  word(g, 'MAS', 1280, 133, 48)
  word(g, '08', 1280, 416, 52)
  box(g, 1536, 0, 512, 512, '#112029')
  word(g, 'L A R K   8', 1792, 75, 49, honey)
  word(g, 'MR–08', 1792, 154, 84)
  box(g, 1571, 185, 442, 4, smoke)
  word(g, 'MAX  178 kt', 1792, 241, 49, milk, 'monospace')
  word(g, 'V ref   62 kt', 1792, 302, 47, milk, 'monospace')
  box(g, 1571, 346, 442, 4, smoke)
  word(g, 'LAND ON WATER', 1792, 417, 45, honey)
  word(g, 'CHECK  ·  FLAPS', 1792, 470, 31)
  g.restore()
  const texture = new T.CanvasTexture(c)
  texture.anisotropy = 4
  uni('flightFaces', texture)
}
function canvas(size, height = size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = height
  return c.getContext('2d')
}
function card(g, dx, dz, s) {
  for (let j = 0; j < 512; j += 4)
    for (let i = 0; i < 512; i += 4) {
      const x = wrap(dx + (i - 256) / s),
        z = dz + (j - 256) / s
      const h = ground(x, z)
      const alt = clamp((h + 32) / 644)
      g.fillStyle =
        h < 0
          ? '#164563'
          : woods(x, z) > 0.63
            ? '#2c5849'
            : 'rgb(' + floor(54 + 131 * alt) + ',' + floor(97 + 55 * alt) + ',' + floor(82 + 41 * alt) + ')'
      g.fillRect(i, j, 4, 4)
    }
  g.beginPath()
  for (let k = Math.round(dx / X) - 6; k < Math.round(dx / X) + 7; k++)
    for (let j = 0; j <= 512; j += 9) {
      const x = (k * X + shift(dz + (j - 256) / s) - dx) * s + 256
      if (j === 0) g.moveTo(x, j)
      else g.lineTo(x, j)
    }
  for (let k = Math.round(dz / Z) - 6; k <= Math.round(dz / Z) + 6; k++) {
    const y = (k * Z - dz) * s + 256
    g.moveTo(0, y)
    g.lineTo(512, y)
  }
  g.strokeStyle = '#cce0c064'
  g.lineWidth = 1
  g.stroke()
  g.strokeStyle = '#fac55e'
  g.lineWidth = 2.34
  for (let d of ports) {
    if (Math.hypot(wrap(d.x - dx), d.z - dz) > 18000) continue
    g.beginPath()
    for (let j = 0; j <= 182; j++) {
      const q = sampleAirway(d.index, (courseLength(d.index) * j) / 182)
      const x = wrap(q.x - dx) * s + 256,
        z = (q.z - dz) * s + 256
      if (!j) g.moveTo(x, z)
      else g.lineTo(x, z)
    }
    g.stroke()
    box(g, wrap(d.x - dx) * s + 251, (d.z - dz) * s + 251, 10, 10, '#ffffff')
  }
}

export function flightInstruments() {
  faces()
  const map = canvas(512),
    g = canvas(512, 352)
  const tile = new T.CanvasTexture(g.canvas)
  tile.generateMipmaps = false
  tile.minFilter = T.LinearFilter
  uni('flightMap', tile)
  uni('flightPose', new T.Vector4())
  uni('flightMotor', new T.Vector4())
  uni('flightSpeed', new T.Vector4())
  const s = 0.039
  let next = -1,
    dx = 1e6,
    dz = 1e6,
    last = ''
  return (p, t) => {
    const q = p.plane
    if (!q) {
      U.flightPose.value.set(0, 0, 0, 0)
      U.flightMotor.value.set(0.083, 0, 0, 0)
      U.flightSpeed.value.set(0, 0, 0, 0)
      return
    }
    const hdg = mod(p.heading, tau)
    U.flightPose.value.set(q.pitch, p.roll, hdg, q.vertical)
    U.flightMotor.value.set(q.shaft, q.rpm, q.power, q.aileron)
    U.flightSpeed.value.set(1.94384 * p.v, q.h, q.pull, q.outside ? 1 : 2)
    if (q.outside || (next > t && t > next - 0.21)) return
    next = t + 0.124
    if (abs(dx - p.x) > 103 / s || abs(dz - p.z) > 92 / s) {
      dx = p.x
      dz = p.z
      card(map, dx, dz, s)
    }
    const port = ports[q.port],
      x = wrap(port.x - p.x),
      z = port.z - p.z
    const km = Math.hypot(x, z) * 0.001
    const bearing = mod(Math.atan2(x, -z), tau)
    const bearingText =
      String(round(((km < 0.005 ? hdg : bearing) * 180) / PI) % 360).padStart(3, '0') + '°'
    const ox = (p.x - dx) * s,
      oz = (p.z - dz) * s
    const now = [
      hdg.toFixed(3),
      floor(p.v),
      round(ox),
      round(oz),
      q.port,
      floor(q.h),
      q.course === null,
    ].join('/')
    if (now === last) return
    last = now
    box(g, 0, 0, 512, 352, '#0a1824')
    g.save()
    g.beginPath()
    g.rect(8, 9, 307, 333)
    g.clip()
    g.translate(162, 177)
    g.drawImage(map.canvas, -256 - ox, -256 - oz)
    arc(g, 81, 0, tau, 1, '#e8fbf885')
    arc(g, 148, 0, tau, 1.4, '#e8fbf885')
    g.rotate(bearing)
    const distance = Math.hypot(x, z) * s
    if (distance > 25) {
      g.beginPath()
      g.moveTo(0, -18)
      g.lineTo(0, -distance)
      g.strokeStyle = '#fff6bd'
      g.setLineDash([7, 7])
      g.lineWidth = 2.5
      g.stroke()
    }
    g.rotate(hdg - bearing)
    g.fillStyle = '#ffffff'
    g.lineWidth = 1.6
    g.strokeStyle = '#0b2530'
    g.setLineDash([])
    g.beginPath()
    for (const [a, b] of [
      [0, -23],
      [3, -17],
      [3, -6],
      [20, 1],
      [20, 6],
      [3, 3],
      [2, 14],
      [9, 19],
      [9, 22],
      [0, 20],
      [-9, 22],
      [-9, 19],
      [-2, 14],
      [-3, 3],
      [-20, 6],
      [-20, 1],
      [-3, -6],
      [-3, -17],
      [0, -23],
    ])
      g.lineTo(a, b)
    g.fill()
    g.stroke()
    g.restore()
    word(g, 'N  ↑', 21, 45, 28)
    box(g, 21, 318, 77, 4, milk)
    word(g, '2 km', 21, 310, 21)
    g.textAlign = 'center'
    word(g, port.field.toUpperCase(), 414, 42, 33, honey)
    word(g, 'AIR DOCK', 414, 70, 20, smoke)
    word(g, bearingText, 414, 117, 43, milk, 'monospace')
    word(g, km.toFixed(1) + ' km', 414, 153, 28, milk, 'monospace')
    box(g, 335, 174, 154, 2, smoke)
    word(g, 'ALT    M', 414, 202, 21, mint)
    word(g, String(round(q.h)), 414, 241, 44, milk, 'monospace')
    word(g, q.course == null ? 'LOCAL' : 'CIRCUIT', 414, 286, 24, honey)
    word(g, round(p.v * 1.94384) + ' kt', 414, 326, 34, mint, 'monospace')
    tile.needsUpdate = true
  }
}
export const flightReadout = `
uniform sampler2D flightMap,flightFaces;
uniform vec4 flightPose,flightSpeed,flightMotor;
const float pi=3.14159265;
vec2 rotateInPlane(vec2 p,float a){
  return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);
}
float stripeGauge(float w,float d,float aa){
  return 1.-smoothstep(w-aa,w+aa,abs(d));
}
vec3 clockFace(int dial,vec2 coord){
  vec2 v=coord-.5;
  float r=length(v);
  float aa=max(.001,fwidth(r)*.583);
  vec2 p=v;
  if(dial==3)p=rotateInPlane(v,-flightPose.z);
  vec2 tile=vec2(mod(float(dial),4.),2.-floor(float(dial)/4.));
  vec3 ink=texture2D(flightFaces,(tile+clamp(.5+p,.002,.998))/vec2(4.,3.)).rgb;
  vec3 cream=vec3(.97,.912,.719);
  vec3 yellow=vec3(.987,.637,.149);
  if(dial==1){
    vec2 q=rotateInPlane(v,flightPose.y);
    if(r<.361){
      float line=q.y+.462*flightPose.x;
      ink=mix(vec3(.608,.322,.198),vec3(.116,.412,.574),smoothstep(-aa,aa,line));
      ink=mix(ink,cream,stripeGauge(.008,line,aa));
      float rung=abs(fract(line/.08+.5)-.5)*.08;
      float steps=stripeGauge(.003,rung,aa)*stripeGauge(.139,q.x,aa);
      ink=mix(ink,cream,steps);
      float wing=min(max(abs(abs(v.x)-.254)-.083,abs(v.y)-.011),length(v)-.019);
      wing=min(wing,max(abs(v.x)-.071,abs(v.y+abs(v.x)*.528)-.012));
      ink=mix(ink,yellow,1.-smoothstep(-aa,aa,wing));
    }
    if(q.y>.32&&q.y<.405&&abs(q.x)<.61*(.407-q.y))ink=yellow;
  }else if(dial==3){
    float plane=min(max(abs(v.x)-.017,abs(v.y)-.242),max(abs(v.y-.054)-.012,abs(v.x)-.197));
    plane=min(plane,max(abs(v.y+.181)-.012,abs(v.x)-.091));
    ink=mix(ink,yellow,1.-smoothstep(-aa,aa,plane));
    if(v.y>.407&&abs(v.x)<.559*(v.y-.405))ink=yellow;
  }else{
    float a=dial==0?mix(-2.494,2.494,clamp(flightSpeed.x/200.,0.,1.)):
      dial==2?flightSpeed.y*.006283185:
      dial==4?-pi*.5+clamp(flightPose.w,-30.,30.)*.09162979:
      dial==5?-2.5+flightMotor.y/600.:
      dial==6?-.82+flightMotor.z*1.351:1.107;
    // A long hand with a short counterweight above the hub.
    vec2 q=rotateInPlane(v,a);
    float w=mix(.021,.005,clamp(q.y*2.471,.0,1.));
    float hand=max(abs(q.x)-w,max(q.y-.423,-.112-q.y));
    ink=mix(ink,cream,1.-smoothstep(-aa,aa,hand));
    if(dial==2){
      q=rotateInPlane(v,a*.1);
      ink=mix(ink,cream,1.-smoothstep(-aa,aa,max(abs(q.x)-.031,max(q.y-.228,-q.y))));
    }
    ink=mix(ink,vec3(.226,.234,.247),1.-smoothstep(.027-aa,.027+aa,r));
  }
  return ink*(.928-.182*r);
}
`
