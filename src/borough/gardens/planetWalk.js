import { spheres, solarMath, planetPlates } from './ephemeris.js'
import { graphics } from '../engraving.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { M, tau, jewel, circle } from '../../bell/iron.js'
import { S } from '../patina.js'
import { pivot, turned, patch } from '../../craft.js'
import { bm, brass, gold, black, iron, flame } from './works.js'
import { CanvasTexture } from 'three'
const { PI, sin, cos, max } = Math
const pedestal = 0x34474a,
  opal = 0xe9ddbf,
  bead = 0xdeb86b,
  rust = 0xa06532,
  sky = 0x193b4b,
  pale = 0xefe1c3,
  midnight = 0x111c28
export function dialStation(s) {
  const index = s.data,
    planet = spheres[index]
  const size = planet.model
  const reach = index === 5 ? size * 2.448 : size
  const radius = max(2.084, reach + 0.133),
    height = 1.469 + radius
  // An equatorial spindle is set into the terrestrial exhibit. All
  // eight meridian rings carry exactly 72 five-degree divisions.
  const yaw = 0.798 + index * 0.078
  s.post(0, 0, 1.567, 1.256)
  s.post(0, 0, 0.532, height, 1.022)
  s.post(0, 0, reach + 0.032, height + size + 0.126, height - size - 0.12)
  const dx = radius * cos(yaw),
    dz = -radius * sin(yaw)
  s.wall(0, 0, 3.452, 0.336, 2.419, yaw, 1.171)
  for (let e of bm) {
    s.post(e * dx, e * dz, 0.154, height + 0.296, height - 1.145)
    s.shade(e * dx, e * dz, 0.781, 0.513)
    s.light(e * 1.159, 1.615, 0.812, 0.67)
  }
  s.light(0, height + 0.493, 0.66, 0.441)
  s.shade(0, 0, 2.097, 0.632)
  s.place('planetBase', 0, 0, 0, yaw)
  s.place('graduation', 0, height, 0, yaw, 0, 0, 0, 0, 0, radius, radius, radius)
  s.place('spindle', 0, height, 0, yaw - PI * 0.5, -3, 0, planet.axis, 0, 0, 1, radius, 1)
  s.place(
    'orb',
    0,
    height,
    0,
    yaw,
    0,
    planet.axis,
    0.671 * index + 0.062,
    planet.spin,
    index,
    size,
    size * planet.scale,
    size,
  )
  if (index === 5) s.place('division', 0, height, 0, yaw, 0, planet.axis, 0.0, 0.0, index, size, size, size)
  s.place('indexPlate', 0, 0, 0, 0, 0, 0, 0, 0, index)
  s.place('casework')
  s.wall(0, 2.247, 1.64, 0.453, 1.383)
}
function pedestalBase(b, k) {
  const n = [14, 34, 68][k]
  const drum = (shape, c, m) => turned(b, 0, 0, 0, shape, c, m, n)
  drum(
    [
      [1.542, -0.239],
      [1.552, 0.123],
      [1.444, 0.189],
      [1.244, 0.203],
      [1.229, 0.332],
      [1.017, 0.376],
    ],
    pedestal,
    S.marble,
  )
  drum(
    [
      [0.965, 0.312],
      [0.87, 0.464],
      [0.884, 0.961],
      [1.017, 1.061],
      [0.98, 1.171],
      [0.0, 1.171],
    ],
    sky,
    M.paint,
  )
  drum(
    [
      [0.53, 1.172],
      [0.394, 1.374],
      [0.273, 1.497],
      [0.0, 1.534],
    ],
    brass,
    M.brass,
  )
  if (!k) return
  drum(
    [
      [1.321, 0.18],
      [1.321, 0.288],
      [1.247, 0.302],
    ],
    bead,
    M.brass,
  )
  drum(
    [
      [1.028, 0.374],
      [0.913, 0.436],
    ],
    opal,
    S.marble,
  )
  drum(
    [
      [0.908, 0.453],
      [0.909, 0.516],
    ],
    brass,
    M.brass,
  )
  drum(
    [
      [0.887, 0.94],
      [0.938, 0.948],
      [0.966, 1.021],
    ],
    brass,
    M.brass,
  )
  drum(
    [
      [1.018, 1.044],
      [1.019, 1.073],
    ],
    flame,
    M.bulb,
  )
  drum(
    [
      [1.025, 1.113],
      [1.025, 1.188],
      [0.583, 1.198],
    ],
    brass,
    M.brass,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    pivot(b, 0, 0, 0, a, () => {
      b.box(0, 0.736, 0.884, 0.041, 0.407, 0.049, brass, M.brass)
      if (k === 2) {
        jewel(b, 0, 0.719, 0.929, 0.048, 0.048, bead, M.brass, 8, 4)
        b.box(0.193, 0.745, 0.871, 0.073, 0.073, 0.023, iron, M.iron)
        b.box(0, 0.213, 1.301, 0.109, 0.074, 0.091, sky, M.paint)
      }
    })
  }
  for (let e of bm) {
    b.beam([e * 0.415, 1.124, 0], [e * 0.692, 1.6, 0], 0.163, black, M.iron)
    b.beam([e * 0.843, 1.105, 0], [e * 1.321, 1.956, 0], 0.097, brass, M.brass)
    b.beam([0.108 * e, 1.146, 0], [1.094 * e, 1.807, 0], 0.093, pedestal, M.iron)
    if (k === 2) {
      b.tube(e * 0.713, 1.184, 0, 0.094, 0.094, black, M.iron, 9)
      b.box(e * 0.352, 1.173, 0, 0.114, 0.362, 0.284, iron, M.iron)
    }
  }
}
function spindle(b, k) {
  b.tube(0, -1, 0, 0.041, 2, bronzeTone, M.brass, k === 2 ? 13 : 7)
  if (!k) return
  for (let e of bm) {
    b.tube(0, e * 0.934 - 0.037, 0, 0.083, 0.074, iron, M.iron, k === 2 ? 13 : 7)
    b.tube(0, e * 0.913 - 0.018, 0, 0.089, 0.036, bead, M.brass, k === 2 ? 13 : 7)
    jewel(b, 0, 1.021 * e, 0, 0.076, 0.052, brass, M.brass, k === 2 ? 9 : 5, 5)
  }
}
const bronzeTone = 0xad7643
function protractor(b, k) {
  const n = [24, 49, 80][k]
  circle(b, 0, 0, 0, 1, 0.043, 0.072, brass, M.brass, n)
  if (!k) return
  circle(b, 0, 0, 0.029, 0.996, 0.021, 0.033, midnight, M.iron, n)
  circle(b, 0, 0, -0.027, 0.987, 0.012, 0.047, pale, M.iron, n)
  for (let j of bm) {
    jewel(b, 0, j, 0, 0.046, 0.063, gold, M.brass, k === 2 ? 14 : 8, 5)
    b.box(0.993 * j, 0, 0, 0.143, 0.117, 0.127, sky, M.iron)
    jewel(b, 1.037 * j, 0, 0, 0.072, 0.074, brass, M.brass, k === 2 ? 13 : 7, 6)
  }
  if (k === 2)
    for (let i = 0; i < 72; i++) {
      const t = (i * tau) / 72
      const e = i % 6 === 0 ? 0.074 : i % 3 === 0 ? 0.037 : 0.019
      const pt = (a) => [a * sin(t), a * cos(t), 0.043]
      b.beam(pt(0.993), pt(0.993 + e), i % 6 === 0 ? 0.013 : 0.007, bead, M.brass)
      if (i % 6 === 0) jewel(b, ...pt(1.063), 0.012, 0.014, brass, M.brass, 6, 4)
    }
}
const width = 1.43,
  H = 0.715
const sign = (u, v) => [(u - 0.5) * width, 0.929 + H * 0.849 * (v - 0.5), 2.256 - H * 0.529 * (v - 0.5)]
function baseLabel(b, k) {
  for (let e of bm) {
    b.tube(0.531 * e, -0.134, 2.129, 0.057, 1.013, pedestal, M.iron, k === 2 ? 13 : 7)
    b.tube(0.531 * e, -0.058, 2.129, 0.138, 0.142, brass, M.brass, k === 2 ? 16 : 7)
    b.beam([0.531 * e, 0.529, 2.129], [0.526 * e, 1.11, 2.018], 0.088, black, M.iron)
    b.beam([0.531 * e, 0.532, 2.129], [0.526 * e, 0.63, 2.322], 0.078, iron, M.iron)
  }
  const p = (u, v, z) => {
    const a = sign(u, v)
    return [a[0], a[1] + 0.529 * z, a[2] + 0.849 * z]
  }
  b.quad(p(0, 0, -0.052), p(1, 0, -0.052), p(1, 1, -0.052), p(0, 1, -0.052), sky, M.iron)
  for (let i of [0, 1]) {
    b.beam(sign(i, 0), sign(i, 1), 0.041, brass, M.brass)
    b.beam(sign(-0.013, i), sign(1.013, i), 0.041, brass, M.brass)
    if (k) {
      for (let j of [0, 1]) jewel(b, ...sign(i, j), 0.039, 0.039, gold, M.brass, k === 2 ? 10 : 6, 4)
    }
  }
}
function plaque(b) {
  patch(b, 1, 1, (u, v) => [sign(u, v), [0, 0.529, 0.849], u, v], opal, 2)
}
function ball(b, k) {
  const n = k === 2 ? 64 : k ? 36 : 18
  patch(
    b,
    n,
    n * 0.5,
    (u, v) => {
      const a = (u - 0.5) * tau,
        w = (v - 0.5) * PI
      const p = [sin(a) * cos(w), sin(w), cos(a) * cos(w)]
      return [p, p, u, v]
    },
    0xffffff,
    0,
  )
}
function band(b, k) {
  patch(
    b,
    k === 2 ? 93 : k ? 52 : 27,
    1,
    (t, v) => {
      const a = t * tau,
        r = 1.061 + 1.37 * v
      return [[r * sin(a), 0, r * cos(a)], [0, 1, 0], r, t]
    },
    0xffffff,
    1,
  )
}
const vary = `
centroid varying vec3 surfaceVector,localNormal,sitePos;
centroid varying vec2 globeUV;
flat varying vec4 world;
flat varying float kind;
`
export const museumVertex =
  streetProjection +
  vary +
  `
attribute vec4 tint,siting,stretch,detail;
attribute vec3 roundNormal;
void main(){
  float a=detail.x,b=siting.w;
  mat2 tilt=mat2(cos(a),-sin(a),sin(a),cos(a));
  mat2 meridian=mat2(cos(b),-sin(b),sin(b),cos(b));
  vec3 at=position*stretch.xyz;
  at.xy=tilt*at.xy;
  at.xz=meridian*at.xz;
  kind=tint.w;
  world=detail;
  globeUV=uv;
  surfaceVector=position;
  localNormal=roundNormal/stretch.xyz;
  localNormal.xy=tilt*localNormal.xy;
  localNormal.xz=meridian*localNormal.xz;
  sitePos=at+siting.xyz;
  streetscape((modelMatrix[3].xyz-eye)+sitePos);
}
`
export const museumSurface =
  vary +
  lux +
  solarMath +
  `
uniform sampler2D catalogue,milkyway;
void main(){
  float id=world.w,d=length(vPos);
  vec3 n=normalize(localNormal);
  vec3 I=vPos/d;
  float night=1.-smoothstep(.15,.86,day);
  vec3 key=normalize(mix(sun,vec3(-.431,.629,.977),.48+.49*night));
  float shade=streetShade(sitePos,n,d);
  float g=max(0.,dot(key,n));
  float u=max(0.,dot(n,-I));
  float rim=pow(1.-u,2.67);
  vec3 c;
  if(kind==3.){
     vec3 dir=-n;
     vec2 uv=longitude(dir,.0);
     vec3 stars=texture2D(milkyway,uv).rgb;
     float t=atan(dir.x,dir.z),r=acos(clamp(dir.y,-1.,1.));
     vec2 net=vec2(t*3.81971863,r*5.0929582);
     vec2 at=abs(fract(net+.5)-.5);
     vec2 width=clamp(fwidth(net),.001,.114);
     vec2 line=1.-smoothstep(width*.15,width*.62+.015,at);
     float trace=max(line.x,line.y)*(1.-smoothstep(32.,91.,d));
     float mid=1.-smoothstep(.0,.004,abs(r-1.04361));
     vec3 fine=stars*stars*.427+stars*.133;
     vec3 gold=vec3(.547,.341,.098);
     c=vec3(.009,.021,.045)+fine+gold*(.19*trace+.283*mid);
     c*=.857+.213*night+.237*shade;
  }else if(kind==2.){
     vec2 tile=vec2(mod(id,4.),1.-floor(id*.25));
     vec2 st=(tile+mix(vec2(.006),vec2(.994),globeUV))*vec2(.25,.5);
     c=texture2D(catalogue,st).rgb;
     c=c*c*(.419+.498*night)+lit(c*c)*shade*(.647+.21*g);
     c+=.067*pow(max(.0,dot(reflect(I,n),sun)),34.)*shade;
  }else if(kind==1.){
     float radius=length(surfaceVector.xz);
     vec4 ring=rings(radius,log2(1.+715.*fwidth(radius)));
     if(ring.a<.24)discard;
     c=mix(vec3(.13,.094,.06),ring.rgb,.62)*(.378+.621*shade);
     c+=.163*night*vec3(.72,.536,.232);
  }else{
     vec2 q=globeUV-vec2(world.y+clock*world.z,.0);
     float lod=safeMip(q);
     vec3 colour=globeMap(id,q,lod);
     if(id==2.){
        float clouds=globeMap(8.,q-vec2(clock*.000282,.0),lod).r;
        vec3 lamps=globeMap(9.,q,lod);
        colour=mix(colour,vec3(.978),min(1.,1.379*clouds));
        colour+=lamps*lamps*(1.-g)*(.231+night*1.933);
     }
     vec3 stone=colour*colour;
     c=lit(stone)*(.21+.618*shade)+stone*(.188+.398*g+.927*night*(.259+.694*g));
     vec3 rimColour=id==2.||id>=6.?vec3(.096,.547,1.):vec3(.872,.631,.339);
     c+=rim*(.016+.176*g+.104*night)*rimColour;
     c+=vec3(.793,.873,1.)*(pow(max(.0,dot(reflect(I,n),key)),122.)*.227+.014*rim);
  }
  finish(atmos(c,vPos),1.);
}
`
export const planetBases = {
  spindle,
  planetBase: pedestalBase,
  graduation: protractor,
  casework: baseLabel,
}
export const planetLight = { orb: ball, division: band, indexPlate: plaque }
export function planetMuseum(draw, uni, shader) {
  const a = document.createElement('canvas')
  a.width = 2048
  a.height = 512
  planetPlates(graphics(a.getContext('2d', { alpha: false })))
  const tx = new CanvasTexture(a)
  tx.anisotropy = 4
  tx.name = 'Solar Walk catalogue'
  uni('catalogue', tx)
  for (let [key, f] of Object.entries(planetBases))
    draw(key, f, [
      [2, 14.772, 6.164, 0, 0],
      [1, 48.196, 21.913, 17.889, 8.321],
      [0, 319, 181, 103, 51],
    ])
  const mat = shader(museumVertex, museumSurface)
  for (let [key, f] of Object.entries(planetLight)) {
    const label = f === plaque
    draw(
      key,
      f,
      label
        ? [[0, 58.1, 27.362, 0, 0]]
        : [
            [2, 11.13, 5.739, 0, 0],
            [1, 39.618, 17.463, 21.62, 8.41],
            [0, 373, 188, 142, 69],
          ],
      mat,
      { pad: label ? 0.097 : 0.839 },
    )
  }
  return mat
}
