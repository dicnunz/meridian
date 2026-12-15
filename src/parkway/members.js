import { BufferGeometry, Float32BufferAttribute } from 'three'
import { livery, seal } from './macadam.js'
import { envelope } from './swath.js'

// Reusable formwork. End widths differ in both axes so deep supports
// can flare out towards either the road or the footing. The same draw
// can carry a pencil-thin suspension cable and a 400 metre tall pier.
export const members = ['heel', 'headOfSpan', 'section', 'pigment']
const { max, min, hypot } = Math
export const pierGrey = 0xa5a29a,
  facing = 0xc7c2b7,
  iron = 0x3c4448,
  zinc = 0x999f9f,
  plate = 0x536262,
  dark = 0x212a30,
  snow = 0xe1e1d9,
  navy = 0x263952
export const inks = [0xee9b27, 0x258f83, 0x187ca9, 0xd14d26]

export function barSection(shape) {
  const p = [],
    n = [],
    uv = [],
    index = []
  function line(a, b, normalA, normalB) {
    const i = p.length / 3
    for (let [f, c, k] of [
      [0, a, normalA],
      [0, b, normalB],
      [1, b, normalB],
      [1, a, normalA],
    ]) {
      p.push(c[0], f, c[1])
      n.push(k[0], 0, k[1])
      uv.push(c[0], c[1])
    }
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const square = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const q = 0.755
  const oct = [
    [-q, -1],
    [q, -1],
    [1, -q],
    [1, q],
    [q, 1],
    [-q, 1],
    [-1, q],
    [-1, -q],
  ]
  const points = shape === 0 ? oct : square
  if (shape === 3) {
    // Shared corners, intentionally smooth at long distance.
    for (let y = 0; y < 2; y++) {
      for (let [x, z] of points) {
        p.push(x, y, z)
        n.push(x * 0.707, 0, z * 0.707)
        uv.push(x, z)
      }
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      index.push(i, j, j + 4, j + 4, i + 4, i)
    }
  } else {
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const x = b[1] - a[1],
        z = a[0] - b[0]
      const m = 1 / hypot(x, z)
      const normal = [x * m, z * m]
      line(a, b, normal, normal)
    }
    if (shape < 2)
      for (let y of [0, 1]) {
        const i = p.length / 3
        for (let [x, z] of points) {
          p.push(x, y, z)
          n.push(0, y === 0 ? -1 : 1, 0)
          uv.push(x, z)
        }
        for (let j = 2; j < points.length; j++) index.push(i, i + j - 1, i + j)
      }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}

export function putBar(
  sink,
  ax,
  ay,
  az,
  bx,
  by,
  bz,
  w,
  d,
  color,
  material = 0,
  tx = 0,
  tz = 0,
  ww = w,
  dd = d,
) {
  const v = sink.reserve(1)
  let k = sink.at
  v[k++] = ax
  v[k++] = ay
  v[k++] = az
  v[k++] = w * 0.5
  v[k++] = bx
  v[k++] = by
  v[k++] = bz
  v[k++] = ww * 0.5
  v[k++] = d * 0.5
  v[k++] = dd * 0.5
  v[k++] = tx
  v[k++] = tz
  v[k++] = (color >> 16) / 255
  v[k++] = ((color >> 8) & 255) / 255
  v[k++] = (color & 255) / 255
  v[k++] = material
}
export function beam(sink, a, b, w, color, material = 2, d = w) {
  putBar(sink, a.x, a.y, a.z, b.x, b.y, b.z, w, d, color, material)
}
// In local (transverse, elevation, forward) coordinates about sheathing
// p. Consecutive calls reuse the same transform and output offset.
export function form(sink, p) {
  const { x, y, z, dx, dz } = p
  function locate(u, h, v = 0) {
    return { x: x - dz * u + dx * v, y: y + h, z: z + dx * u + dz * v }
  }
  function pillar(u, h, v, U, H, V, w, d, color, material = 0, ww = w, dd = d) {
    putBar(
      sink,
      x - dz * u + dx * v,
      y + h,
      z + dx * u + dz * v,
      x - dz * U + dx * V,
      y + H,
      z + dx * U + dz * V,
      w,
      d,
      color,
      material,
      dx,
      dz,
      ww,
      dd,
    )
  }
  function box(u, h, v, w, t, d, color, material = 0) {
    pillar(u, h - t * 0.5, v, u, h + t * 0.5, v, w, d, color, material)
  }
  function strut(u, h, v, U, H, V, w, d, color, material = 2) {
    putBar(
      sink,
      x - dz * u + dx * v,
      y + h,
      z + dx * u + dz * v,
      x - dz * U + dx * V,
      y + H,
      z + dx * U + dz * V,
      w,
      d,
      color,
      material,
    )
  }
  return { box, pillar, strut, locate }
}
export function extendBounds(zone, lower, higher, margin = 0) {
  if (!zone.standard) zone.standard = zone.bounds
  const b = zone.standard
  zone.minY = min(zone.minY ?? b.y - 9, lower)
  zone.maxY = max(zone.maxY ?? b.y + 13, higher)
  zone.cover = max(zone.cover || 0, margin)
  const y = 0.5 * (zone.minY + zone.maxY)
  const d = hypot(b.radius + zone.cover, 0.5 * (zone.maxY - zone.minY))
  zone.bounds = envelope(b.x, y, b.z, d)
}

const common = `
centroid varying vec3 facing;
centroid varying vec4 metal;
centroid varying vec4 dimensions;
`
export const formVertex =
  common +
  livery +
  `
attribute vec4 heel,headOfSpan,section,pigment;
void main(){
    vec3 diff=headOfSpan.xyz-heel.xyz;
    float span=max(length(diff),.002);
    vec3 line=diff/span;
    bool upright=dot(section.zw,section.zw)>.1;
    vec2 dir=upright?section.zw:line.xz;
    if(!upright)dir=abs(line.y)>.999?vec2(1.,0.):normalize(dir);
    vec3 side=vec3(-dir.y,0.,dir.x);
    vec3 forward=upright?vec3(dir.x,0.,dir.y):normalize(cross(side,line));
    float f=position.y;
    vec3 core=mix(heel.xyz,headOfSpan.xyz,f);
    core.x-=C*floor((core.x-eye.x)/C+.5);
    vec2 size=mix(vec2(heel.w,section.x),vec2(headOfSpan.w,section.y),f);
    float d=length(core-eye);
    // Keep small tie rods and light emitters legible at a distance.
    vec2 actual=max(size,min(size*2.81,vec2(d*(pigment.w>3.5?.000467:.000238))));
    if(pigment.w<-.5)actual=size;
    vec3 origin=core+side*position.x*actual.x+forward*position.z*actual.y;
    vec3 up=upright?vec3(0.,1.,0.):line;
    vec2 edge=vec2(headOfSpan.w-heel.w,section.y-section.x);
    float adjust=dot(normal.xz,edge*position.xz)/span;
    vec3 n=normal.x*side+normal.z*forward+(normal.y-adjust)*up;
    facing=turnNormal(n,(origin.x-eye.x)/R);
    project(origin);
    float u=abs(normal.z)>.5?position.x*size.x:position.z*size.y;
    dimensions=vec4(u,f*span,span,abs(normal.y));
    metal=vec4(pigment.xyz,abs(pigment.w));
}
`

// Materials. -1 sign back (physical depth), 0 formed concrete, 1 painted steel, 2 exposed metal,
// 3 wire, 4 ivory light, 5 orange beacon, 6 inert rubber, 7 taper,
// 8 red/white frequency beacon, 9 navigation light.
export const formSurface =
  common +
  seal +
  `
uniform sampler2D asphalt_02;
void main(){
   float d=length(vPos);
   vec3 n=normalize(facing);
   vec3 i=vPos/max(.001,d);
   vec2 st=dimensions.xy;
   vec2 aa=max(fwidth(st),vec2(.003));
   vec3 c=metal.rgb,emission=vec3(.0);
   float kind=floor(metal.a+.5);
   float glare=clamp(dot(n,sun),0.,1.);
   vec3 ray=reflect(i,n);
   float spec=max(.0,dot(ray,sun));
   float night=1.-smoothstep(.04,.91,day);
   float sky=clamp(.615+.385*n.y,.0,1.);
   if(kind<.5){
       if(d<613.){
          float e=min(st.y,dimensions.z-st.y);
          float stain=noise(st*vec2(.752,.18));
          float dye=noise(st*vec2(2.154,.122));
          float fade=1.-smoothstep(7.,431.,d);
          c*=.698+.304*smoothstep(.04,2.973,e);
          c*=.871+.143*stain+.119*dye;
          if(d<190.&&dimensions.w<.5){
             float speck=texture2D(asphalt_02,st/4.).g-.369;
             float panel=tick(st.x,.019,1.32,aa.x)+tick(st.y,.027,2.48,aa.y);
             float pin=tick(st.x+.064,.054,.66,aa.x)*tick(st.y,.059,.62,aa.y);
             float grit=noise(st*vec2(14.116,1.76));
             c*=1.+fade*(.077*(grit-.5)+.734*speck-.158*panel-.381*pin);
          }
       }
       c*=1.-.153*storm;
   }else if(kind<3.5){
       float sheen=kind<1.5?.158:kind<2.5?.294:.129;
       float burnish=pow(spec,kind<1.5?47.:29.);
       c*=.918+.116*n.y;
       if(d<86.&&kind<2.5){
           float patina=noise(st*vec2(8.2,.916));
           c*=.951+.113*patina-.12*tick(st.y,.016,6.,aa.y);
       }
       emission=day*sheen*(burnish+vec3(.387,.483,.56)*(.329+.63*max(.0,ray.y)));
   }else if(kind<5.5||kind>7.5){
       float blink=(kind==8.)?smoothstep(.331,.466,sin(clock*3.486+1.)):1.;
       float gain=kind==8.?.87*blink:kind==4.?.981:kind==9.?.716:.79;
       emission+=(.139+night*2.68)*gain*c;
   }else if(kind>6.5){
       float mark=tick(st.y-.79*st.x,.279,.55,max(aa.y,aa.x));
       c=mix(c,vec3(.056,.071,.087),mark);
       emission+=c*.171*night;
   }
   float shadow=1.;
   if(d<269.){
      float angle=smoothstep(.04,.18,glare);
      shadow=mix(.872,direct(vPos+n*(.016+.046*(1.-angle))),angle);
   }
   float lowLight=.491+sky*.221+.588*glare;
   vec3 col=lit(c*(lowLight*shadow));
   if(d<86.&&night>.0){
      col+=c*(passingLights(vPos)+vec3(1.,.929,.841)*spill(vPos.xz,car.xy)*car.z*night);
   }
   finish(atmos(col+emission,vPos),1.);
}
`

export const lightSection =
  common +
  `
void main(){
   vec3 N=normalize(facing);
   vec3 c=metal.rgb;
   float night=1.-smoothstep(.03,.912,day);
   float lamp=((metal.a>3.5&&metal.a<5.5)||metal.a>7.5)?1.:0.;
   vec3 daylight=lit(c*(.611+.534*max(.0,dot(N,sun))));
   vec3 emission=c*night*lamp*1.97;
   finish(atmos(daylight+emission,vPos),1.);
}
`
