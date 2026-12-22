import { retainingWalls } from './cays/soundings.js'
import * as T from 'three'
import { tileWidth, tileDepth, bed, nearby, tau } from './seabed.js'
import { C, X, wrap, rng, mod } from './land.js'
import { rings, supportX } from './viaduct.js'
import { lakeVertex, lakeSurface } from './lakeLight.js'
import { library } from './props.js'

// Only upload on a change of grid cell. Reuse the overlapping bathymetry
// tiles, including a halo of elevations for continuous vertex normals.
function sediment() {
  const span = 112,
    side = span + 1
  const dx = tileWidth / 16,
    dz = tileDepth / 16
  const g = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(3 * side * side), 3)
  const normals = new T.BufferAttribute(new Float32Array(3 * side * side), 3)
  const index = []
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const n = i + j * side
      positions.setXYZ(n, (i - span * 0.5) * dx, 0, (j - span * 0.5) * dz)
      if (i < span && j < span) index.push(n, n + side, n + 1, n + 1, n + side, n + side + 1)
    }
  g.setAttribute('position', positions.setUsage(T.DynamicDrawUsage))
  g.setAttribute('normal', normals.setUsage(T.DynamicDrawUsage))
  g.setIndex(index)
  const cache = new Map()
  function tile(a, b) {
    let code = mod(a, 6144) * 8192 + b
    let heights = cache.get(code)
    if (heights) return heights
    heights = new Float32Array(256)
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) heights[i + j * 16] = bed(a * tileWidth + i * dx, b * tileDepth + j * dz)
    if (cache.size > 256) cache.delete(cache.keys().next().value)
    cache.set(code, heights)
    return heights
  }
  const width = side + 2,
    resident = new Float32Array(width * width)
  return {
    g,
    update(x, z) {
      const a0 = Math.round(x / dx) - span / 2 - 1,
        b0 = Math.round(z / dz) - span / 2 - 1
      for (let j = 0; j < width; j++) {
        const y = j + b0,
          b = y >> 4
        for (let i = 0; i < width;) {
          const u = a0 + i,
            a = u >> 4,
            k = u & 15
          const h = tile(a, b),
            len = Math.min(16 - k, width - i)
          const offset = k + 16 * (y & 15)
          for (let ii = 0; ii < len; ii++) resident[j * width + i + ii] = h[ii + offset]
          i += len
        }
      }
      for (let j = 0; j < side; j++)
        for (let i = 0; i < side; i++) {
          const p = (j + 1) * width + (i + 1),
            n = j * side + i
          positions.setY(n, resident[p])
          const u = (resident[p - 1] - resident[p + 1]) / (2 * dx)
          const v = (resident[p - width] - resident[p + width]) / (2 * dz)
          const mag = 1 / Math.sqrt(1 + u * u + v * v)
          normals.setXYZ(n, u * mag, mag, v * mag)
        }
      positions.needsUpdate = normals.needsUpdate = true
    },
  }
}
const floorVertex =
  lakeVertex +
  `
void main(){
  send(position+offset,normal);
}
`
const floorFrag =
  lakeSurface +
  `
uniform sampler2D soil,roughed;
vec3 sampleBed(vec2 q,vec2 block,inout vec3 normal,float weight){
  vec2 uv=(block+.025+.95*fract(q))*.25;
  vec2 dx=dFdx(q)*.2375,dy=dFdy(q)*.2375;
  vec3 v=textureGrad(soil,uv,dx,dy).rgb;
  vec3 n=textureGrad(roughed,uv,dx,dy).rgb*2.-1.;
  normal.xz+=n.xy*weight;
  return v*(.794+.284*n.z);
}
void main(){
  vec3 n=normalize(N);
  vec2 q=point.xz+eye.xz;
  vec3 grain=texture2D(ripples,q*.036).rgb;
  vec3 wash=texture2D(ripples,q*.00637).rgb;
  float ripple=sin(q.x*31.+q.y*7.77+grain.r*4.71+wash.y*13.);
  float mixture=smoothstep(.264,.891,grain.g*.812+wash.r*.574+.2*(1.-n.y));
  vec2 w=q+grain.rg*.186;
  vec2 anchor=floor(eye.xz/32.)*32.;
  vec2 local=point.xz+(eye.xz-anchor)+grain.rg*.186;
  vec3 sand=sampleBed((local+mod(anchor,2.18))/2.18,vec2(1.,2.),n,.634*(1.-mixture));
  vec3 pebble=sampleBed((local+mod(anchor,1.52))/1.52,vec2(2.,2.),n,.927*mixture);
  n.x+=ripple*.074*(1.-mixture);
  vec3 body=mix(sand*vec3(1.238,1.14,1.),pebble*vec3(.894,.878,.812),mixture);
  body*=.73+.48*wash.g+.063*ripple*(1.-mixture);
  submerged(body,n,.019,.0,vec3(.0));
}
`

function rock(type, low) {
  const m = library()[type],
    g = new T.BufferGeometry()
  const index = low ? m.indices.subarray(m.near) : m.indices.subarray(0, m.near)
  const pos = new T.BufferAttribute(m.positions.slice(), 3)
  const n = new T.BufferAttribute(m.normal.slice(), 3, true)
  const [w, h, d] = m.dims
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, (pos.getX(i) * 2) / w, pos.getY(i) / h, (pos.getZ(i) * 2) / d)
    const x = (n.getX(i) * w) / 2,
      y = n.getY(i) * h,
      z = (n.getZ(i) * d) / 2
    const mag = 1 / Math.max(0.0001, Math.hypot(x, y, z))
    n.setXYZ(i, x * mag, y * mag, z * mag)
  }
  g.setAttribute('position', pos)
  g.setAttribute('normal', n)
  g.setAttribute('uv', new T.BufferAttribute(m.uv, 2, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}
const hardVertex =
  lakeVertex +
  `
attribute vec4 base,param;
void main(){
  vec3 scale=vec3(param.z,base.w,param.w);
  mat2 spin=mat2(param.x,-param.y,param.y,param.x);
  vec3 q=position*scale;
  vec3 n=normal/scale;
  q.xz=spin*q.xz;
  n.xz=spin*n.xz;
  mark=vec4(position.y,base.w,position.x,position.z);
  st=uv;
  send(q+base.xyz+offset,normalize(n));
}
`
const rockLight =
  lakeSurface +
  `
uniform sampler2D soil,roughed;
vec4 stone(vec2 q){
  vec2 uv=(vec2(2.,1.)+.025+.95*fract(q))*.25;
  vec2 dx=dFdx(q)*.2375,dy=dFdy(q)*.2375;
  vec3 pigment=textureGrad(soil,uv,dx,dy).rgb;
  vec3 relief=textureGrad(roughed,uv,dx,dy).rgb*2.-1.;
  return vec4(pigment,.965+.323*relief.x+.264*relief.y);
}
void main(){
  vec3 w=point+mod(eye,2.473);
  w/=2.473;
  vec3 weights=pow(abs(N),vec3(4.361));
  weights/=max(.00001,weights.x+weights.y+weights.z);
  vec4 albedo=stone(w.yz)*weights.x+stone(w.xz)*weights.y+stone(w.xy)*weights.z;
  vec3 c=albedo.rgb*albedo.a*1.317;
  vec3 flow=texture2D(ripples,(point.xz+eye.xz)*.1).rgb;
  vec3 n=normalize(N);
  float lichen=smoothstep(.31,1.12,flow.g+flow.r*.19+n.y*.39);
  c*=mix(vec3(1.081,.983,.936),vec3(.647,.822,.538),lichen);
  c*=.64+.44*smoothstep(.19,.58,mark.x);
  submerged(c,n,.058,.0,vec3(.0));
}
`
const columnLight =
  lakeSurface +
  `
uniform sampler2D soil;
varying vec4 material;
void main(){
  vec3 n=normalize(N);
  vec3 w=point+eye;
  vec2 p=vec2(dot(w.xz,abs(n.zx)),w.y);
  bool timber=material.x>3.5&&material.x<4.5;
  bool masonry=material.x>4.5;
  if(masonry)p=vec2(dot(w.xz,vec2(n.z,-n.x)),w.y);
  vec2 q=p*(timber?vec2(1.378,.531):vec2(.33,.22));
  vec2 tile=timber?vec2(3.,0.):vec2(2.,1.);
  vec3 c=textureGrad(soil,(tile+.025+.95*fract(q))*.25,dFdx(q)*.2375,dFdy(q)*.2375).rgb;
  float mixture=texture2D(ripples,p*.062).g;
  if(timber)c*=vec3(.624,.463,.324);
  else{
    float seam=smoothstep(.479,.494,abs(fract(p.y*.25)-.5));
    c*=vec3(1.167,1.17,1.07)*(1.-seam*.57);
  }
  if(masonry){
    vec2 line=p*vec2(.841,1.749);
    line.x+=mod(floor(line.y),2.)*.5;
    vec2 seams=abs(fract(line)-.5);
    float mortar=smoothstep(.427,.495,max(seams.x,seams.y));
    vec3 stone=material.x>5.5?vec3(.626,.622,.594):vec3(.914,.706,.486);
    c=(c+stone*.376)*(.977-.424*mortar);
    float mark=smoothstep(.324,.725,mixture+.119*cos(p.x*17.71+p.y*6.28));
    c*=mix(vec3(1.),vec3(.396,.574,.248),mark);
  }
  c*=mix(vec3(1.),vec3(.417,.589,.307),mixture*.82);
  submerged(c,n,.046,.0,vec3(.0));
}
`
function grassCluster(tall, far) {
  const g = new T.BufferGeometry()
  const random = rng(tall ? 1836 : 461),
    position = [],
    normal = [],
    uv = [],
    index = []
  const blades = far ? (tall ? 3 : 5) : tall ? 6 : 13
  const count = far ? 3 : tall ? 14 : 7
  for (let i = 0; i < blades; i++) {
    const a = tau * random()
    const h = i === 0 ? 1 : 0.44 + random() * 0.58
    const bend = (tall ? 0.236 : 0.511) * (0.23 + random())
    const r = (random() - 0.32) * (tall ? 0.133 : 0.216)
    const width = (tall ? 0.077 : 0.041) * (0.69 + random() * 0.63) * (far ? 1.6 : 1)
    const seed = random()
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const w = width * (1 - t ** (tall ? 8 : 3)) * (tall ? 0.352 + 0.648 * Math.sin(0.148 + t * 2.84) : 1)
      const twist = t * (tall ? 7.3 : 1.39) + a
      const shift = Math.sin(t * 13.212 + seed * 6.28) * (tall ? 0.049 : 0.019) * t
      let x = Math.cos(a) * (r + t * t * bend) + shift,
        z = Math.sin(a) * (r + t * t * bend) - shift
      const first = position.length / 3
      for (let s of [-1, 1]) {
        const edge = s * w * (1 + (tall ? 0.322 : 0.063) * Math.cos(t * 36 + s * 5.14))
        position.push(x - edge * Math.sin(twist), h * t * (1 - 0.19 * t * bend), z + edge * Math.cos(twist))
        normal.push(Math.cos(twist), -2 * bend * t, Math.sin(twist))
        uv.push(s * (1 + seed), t)
      }
      if (j) index.push(first - 2, first - 1, first, first - 1, first + 1, first)
    }
  }
  for (let [k, a, w] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(a, w))
  g.setIndex(index)
  return g
}
const leafVertex =
  lakeVertex +
  `
attribute vec4 base,param;
void main(){
  vec3 q=position;
  mat2 spin=mat2(param.x,-param.y,param.y,param.x);
  float h=base.w;
  float t=uv.y;
  float spread=.436+.564*sqrt(h);
  q.xz=spin*q.xz*spread;
  q.y*=h;
  float phi=base.x*1.058+base.z*.726+clock*1.93;
  float wave=.152*sin(phi+q.y*2.31)+.094*cos(phi*.437-q.y*3.78);
  q.x+=q.y*t*(.23+wave);
  q.z+=q.y*t*.117*cos(phi*.52+q.y);
  vec3 n=normal;
  n.xz=spin*n.xz;
  n.y-=t*(n.x*(.46+wave)+n.z*.12);
  st=uv;
  mark=vec4(param.z,param.w,sign(uv.x),h);
  send(q+base.xyz+offset,normalize(n));
}
`
const leafLight =
  lakeSurface +
  `
void main(){
  vec3 n=normalize(N);
  float t=st.y;
  if(dot(n,point)>.0)n=-n;
  float shade=.74+.26*mark.x;
  float rib=pow(1.-min(1.,.64*abs(st.x)),12.);
  shade*=1.-.063*sin(st.x*14.+st.y*3.)+.21*rib;
  vec3 colour=mix(vec3(.179,.348,.175),vec3(.748,.791,.34),mark.x);
  if(mark.y>.5)colour=mix(vec3(.334,.286,.074),vec3(.635,.607,.207),mark.x);
  colour*=shade*(.42+.65*t);
  submerged(colour,n,.084,.85,vec3(0.));
}
`

export function benthos(mesh, group, offset) {
  const ground = sediment()
  mesh(ground.g, floorVertex, floorFrag)
  const rocks = [],
    grass = []
  for (let t = 0; t < 2; t++) {
    for (let far of [false, true]) {
      rocks.push(group(rock(24 + t, far), hardVertex, rockLight, far ? 998 : 137))
      grass.push(group(grassCluster(!!t, far), leafVertex, leafLight, far ? 3086 : 1188))
    }
  }
  const bridgeVertex = hardVertex.replace(
    'void main(){',
    'attribute vec4 motion; varying vec4 material; void main(){material=motion;',
  )
  const posts = group(new T.BoxGeometry(2, 1, 2).translate(0, 0.5, 0), bridgeVertex, columnLight, 234)
  let previous = [Infinity, Infinity, null]
  return (p, fast) => {
    const x = wrap(Math.round((p.x * 2) / tileWidth) * tileWidth * 0.5)
    const z = Math.round((p.z * 2) / tileDepth) * tileDepth * 0.5
    offset.set(wrap(x - p.x), -p.y - p.bob, z - p.z)
    if (previous[0] === x && previous[1] === z && previous[2] === fast) return
    previous = [x, z, fast]
    ground.update(x, z)
    retainingWalls(x, z, posts)
    nearby(x, z, 4, (bank) => {
      for (const v of bank.rocks) {
        let a = wrap(v.x - x),
          b = v.z - z,
          d2 = a * a + b * b
        if (d2 > (fast ? 1260 : 2274)) continue
        const far = d2 > (fast ? 41 : 244)
        const k = (v.type - 24) * 2 + Number(far)
        rocks[k].add(a, v.y, b, v.h, v.c, v.s, v.u, v.v)
      }
      for (const v of bank.grass) {
        let a = wrap(v.x - x),
          b = v.z - z,
          d2 = a * a + b * b
        if (d2 > (fast ? 464 : 1412)) continue
        const far = d2 > (fast ? 59 : 242)
        const k = v.kind * 2 + Number(far)
        grass[k].add(a, v.y, b, v.h, Math.cos(v.a), Math.sin(v.a), v.seed, v.kind)
      }
      for (const v of bank.stands) {
        posts.add(wrap(v.x - x), v.y, v.z - z, 0.29 - v.y, v.c ?? 1, v.s ?? 0, v.u, v.v, v.material)
      }
    })
    const index = Math.round(0.5 * (x / X - 0.5))
    const wall = wrap(supportX(index) - x)
    if (Math.abs(wall) < 153) {
      for (const ring of rings) {
        if (Math.abs(ring - z) > 306) continue
        posts.add(wall, -350, ring - z, 353, 1, 0, 82, 204.5, 3)
      }
    }
    for (let g of [...rocks, ...grass, posts]) g.send()
  }
}
