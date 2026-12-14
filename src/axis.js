import * as T from 'three'
import { R, C, mod } from './land.js'
import { Batch } from './objects.js'
import { mesh, scene, shader, uni, U, trimBatch } from './render.js'
const tau = Math.PI * 2
const paper = 0xd2d7d5,
  aluminum = 0x8b989e,
  paint = 0xe8e4d7,
  ink = 0x26343e
const graphite = 0x47545c,
  rust = 0xc0582c,
  honey = 0xe7ac59,
  copper = 0x996642
const alloy = 0xa4afaf
const glass = 0x8eb7c8,
  lamp = 0xffe0a4,
  cyan = 0x6dd4eb,
  white = 0xfffbec

function placards() {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 768
  const ctx = c.getContext('2d')
  for (let i = 0; i < 16; i++) {
    ctx.save()
    ctx.translate(384 * (i % 4), 192 * (i >> 2))
    ctx.fillStyle = '#172b35'
    ctx.fillRect(0, 0, 384, 192)
    ctx.fillStyle = '#ca6731'
    ctx.fillRect(0, 0, 17, 192)
    ctx.fillStyle = '#efd9a6'
    ctx.font = 'bold 21px Arial'
    ctx.fillText('H E L I O S     /     R I N G', 40, 38)
    ctx.fillStyle = '#f4f8ee'
    ctx.font = '600 91px Arial'
    ctx.fillText(String(i + 1).padStart(2, '0'), 36, 134)
    ctx.font = '600 31px Arial'
    ctx.fillText('SPINDLE', 174, 93)
    ctx.fillStyle = '#a5d8df'
    ctx.font = '23px Arial'
    ctx.fillText('LOW GRAVITY', 174, 125)
    ctx.font = 'bold 16px monospace'
    ctx.fillText('14 460 M    /    OBSERVATION WALK', 40, 170)
    ctx.restore()
  }
  const tex = new T.CanvasTexture(c)
  uni('placard', tex)
  uni('beltTravel', 0)
}

// Geometry near the axis is expressed in an inertial Cartesian frame.
// Rotate it into the observer's local frame, including while walking
// the inside of the suspended viewing ring.
const vertex = `
attribute vec4 tint;
varying vec4 pigment;
varying vec2 st;
varying vec3 station;
void main(){
  station=(modelMatrix*vec4(position,1.)).xyz;
  float phi=eye.x/R;
  vec2 xy=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*station.xy;
  vPos=vec3(xy+vec2(0.,R-eye.y),station.z-eye.z);
  pigment=tint;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=gl_Position.w+1.;
  placeDepth();
}`
function opaque() {
  return shader(
    vertex,
    `
  varying vec4 pigment;
  varying vec2 st;
  varying vec3 station;
  uniform sampler2D asphalt_02,placard;
  uniform float beltTravel;
  void main(){
    float m=floor(pigment.w+.5);
    float d=length(vPos);
    vec3 c=pigment.rgb;
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    vec3 dir=normalize(vPos);
    if(dot(n,dir)>0.)n=-n;
    vec3 toShaft=normalize(vec3(-vPos.x,R-eye.y-vPos.y,.01));
    float key=max(.0,dot(n,toShaft));
    float sheen=pow(1.-abs(dot(dir,n)),3.);
    float gloss=pow(max(.0,dot(reflect(dir,n),toShaft)),81.);
    vec3 glow=vec3(0.);
    float phi=atan(station.x,-station.y);
    if(m==1.){
      float seam=abs(fract(phi*7.639437)-.5);
      float axial=abs(fract(station.z/137.)-.5);
      float fine=1.-smoothstep(1200.,6100.,d);
      float width=max(.005,fwidth(axial)*.5);
      float rails=smoothstep(.449,.489,seam)*fine*(1.-smoothstep(.036,.12,fwidth(phi)*7.639437));
      float rib=smoothstep(.46-width,.47+width,axial)*(.54+.46*fine);
      float ports=step(.79,hash(vec2(floor(station.z/137.),floor(phi*7.6394))));
      vec3 metal=vec3(.49,.55,.56);
      float cover=clamp(rails+rib,.0,1.);
      float intensity=1.-.074*ports;
      float louver=1.-.11*abs(sin(station.z*.48))*fine;
      vec3 sunLamp=vec3(1.68,1.47,1.084)*intensity*louver*(1.-storm*.49);
      vec3 dim=vec3(.062,.095,.147)+vec3(.183,.167,.133)*ports*.44;
      vec3 fire=mix(dim,sunLamp,day);
      c=mix(fire,lit(metal)*(.63+.25*sheen),cover);
      c+=vec3(.98,.687,.311)*step(.49,axial)*.59;
      finish(atmos(c,vPos),1.);
      return;
    }
    if(m==2.||m==3.||m==4.){
      float grain=0.;
      if(d<153.)grain=texture2D(asphalt_02,st/2.8).r-.31;
      vec2 uv=st;
      if(m==2.)uv.x-=beltTravel;
      float plate=abs(fract(uv.x/1.32536)-.5);
      float gap=1.-smoothstep(.46,.499,plate);
      float fine=1.-smoothstep(32.,127.,d);
      c*=1.+grain*.55-(1.-gap)*fine*.59;
      if(m==2.){
        c*=1.-.32*smoothstep(.27,.48,abs(fract(uv.y*44.)-.5))*(1.-smoothstep(4.,22.,d));
        float stripe=1.-smoothstep(.021,.038,abs(abs(st.y-2.1)-1.715));
        c=mix(c,vec3(.96,.66,.32),stripe);
        float aa=clamp(fwidth(st.x)*.42,.012,.24);
        float arrow=1.-smoothstep(.073-aa,.073+aa,abs(mod(st.x+2.65,5.30144)-2.65+.71*abs(st.y-2.1)-.36));
        c=mix(c,vec3(.74,.778,.74),arrow*(1.-step(.75,abs(st.y-2.1)))*fine);
        glow+=stripe*vec3(.43,.29,.1)*(1.-day);
      }else{
        float screw=1.-smoothstep(.009,.016,length(vec2(abs(plate-.43)*1.325,abs(st.y-.076))));
        c=mix(c,vec3(.19,.215,.217),screw*fine);
        if(m==4.)c=mix(c,vec3(.106,.144,.162),step(.54,fract(uv.x*1.35+uv.y*1.22)));
      }
    }
    if(m==5.)glow=pigment.rgb*(1.19-.37*day);
    if(m==6.){
      float seam=abs(fract(st.x/7.84)-.5);
      c*=.92-.23*smoothstep(.472,.5,seam)+.054*noise(st*3.);
    }
    if(m>=40.&&m<56.){
      vec2 tile=vec2(mod(m-40.,4.),3.-floor((m-40.)*.25));
      vec3 art=texture2D(placard,(tile+mix(vec2(.004),vec2(.996),st))*.25).rgb;
      c=art*.43;
      glow=art*.67;
    }
    float light=.43+.5*key+.17*sheen;
    vec3 ambient=mix(vec3(.246,.328,.443),vec3(1.,.99,.951),day);
    c*=ambient*light;
    c+=vec3(1.,.83,.61)*(.09*sheen+.37*gloss)*(.29+.71*day);
    if(d<93.){
      float s=abs(station.z);
      float panel=exp(-.49*abs(s-7.8));
      c+=vec3(.156,.102,.06)*panel*(1.-.79*day);
    }
    finish(atmos(c+glow,vPos),1.);
  }`,
  )
}
function glazing() {
  return shader(
    vertex,
    `
    varying vec4 pigment;
    varying vec2 st;
    varying vec3 station;
    void main(){
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 dir=normalize(vPos);
      float edge=pow(1.-abs(dot(n,dir)),3.);
      if(pigment.w>19.){
        float facing=abs(dot(n,dir));
        float a=pow(facing,18.)*.24+pow(facing,3.)*.059;
        a*=smoothstep(748.,1850.,R-eye.y)*(.09+.91*day)*(1.-storm*.87);
        finish(vec3(1.,.864,.59),a);
        return;
      }
      vec3 ref=reflect(dir,n);
      vec3 shine=air(ref);
      float marks=step(.78,fract(st.x*4.))*step(.91,fract(st.y*10.));
      float tint=.073+.23*edge+.052*marks;
      finish(mix(pigment.rgb*.77,shine,.45),tint);
    }
  `,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
}
const at = (a, r, z) => [r * Math.sin(a), -r * Math.cos(a), z]
function strip(B, a, b, r, z, R, Z, c, m = 0) {
  B.quad(at(a, r, z), at(b, r, z), at(b, R, Z), at(a, R, Z), c, m, (b - a) * r, Math.hypot(R - r, Z - z))
}
function sleeve(B, count, r, z, R, Z, c, m = 0) {
  for (let i = 0; i < count; i++) strip(B, (tau * i) / count, (tau * (i + 1)) / count, r, z, R, Z, c, m)
}
class RingBatch extends Batch {
  anchor(a, r, z = 0) {
    this.co = Math.cos(a)
    this.si = Math.sin(a)
    this.radius = r
    this.z0 = z
    this.origin(0, 0, 0)
  }
  point(x, y, z) {
    let [u, v, w] = super.point(x, y, z)
    return [
      this.si * (this.radius - v) + this.co * u,
      -this.co * (this.radius - v) + this.si * u,
      w + this.z0,
    ]
  }
}
function drawAxis(g, mat, order = 0) {
  let o = mesh(g, mat, order)
  Object.assign(o.userData, { always: true, kind: 'spine' })
  if (g.index.count > 2300) trimBatch(o, 125, 2, 'axis')
  return o
}
function lampLine() {
  const B = new Batch()
  for (let j = -10; j < 10; j++) {
    const z = j * 5000
    sleeve(B, 80, 107, z, 107, z + 5000, white, 1)
    for (let k of [-1, 1]) {
      sleeve(B, 48, 107, z + k * 141, 159, z + k * 46, aluminum, 6)
      sleeve(B, 48, 159, z + k * 46, 159, z + k * 9, graphite)
      sleeve(B, 48, 158, z + k * 74, 159, z + k * 59, rust)
    }
    sleeve(B, 48, 160, z - 11, 160, z + 11, lamp, 5)
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        b = a + tau / 16
      B.beam(at(a, 117, z - 244), at(a, 207, z), 7, ink)
      B.beam(at(a, 207, z), at(a, 117, z + 244), 7, ink)
      B.beam(at(a, 207, z), at(b, 207, z), 11, aluminum)
      B.beam(at(a, 218, z), at(b, 218, z), 4, copper)
    }
  }
  return B.build()
}
function gantry() {
  const B = new Batch()
  sleeve(B, 80, 202, -52, 202, 52, graphite, 6)
  for (let k of [-1, 1]) {
    sleeve(B, 80, 206, k * 52, 211, k * 58, honey, 5)
    sleeve(B, 80, 206, k * 63, 173, k * 84, ink)
    sleeve(B, 64, 189, k * 99, 189, k * 119, paper)
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    for (let k of [-1, 1]) {
      const A = at(a, 546, k * 11),
        B1 = at(a, 356, k * 32),
        C = at(a, 193, k * 117)
      B.beam(A, B1, 5.1, paint)
      B.beam(B1, C, 5.1, paint)
      for (let t of [-1, 1]) {
        const P = at(a + t * 0.133, 544, k * 10)
        B.beam(P, B1, 2.4, aluminum)
        B.beam(B1, at(a + t * 0.122, 191, k * 83), 3.4, rust)
        B.beam(at(a, 460, k * 20.47), at(a + t * 0.043, 455, k * 21), 1.2, graphite)
      }
      B.beam(at(a, 209, k * 165), at(a, 280, k * 83), 1.7, copper)
      B.beam(A, at(a, 403, k * 35), 1.2, honey, 5)
      B.beam(at(a, 344, k * 32), at(a, 344, k * 19), 5.8, graphite)
    }
    B.beam(at(a, 546, -12), at(a, 546, 12), 4.8, graphite)
    B.beam(at(a, 553, -10), at(a, 553, 10), 2.2, honey, 5)
  }
  return B.build()
}
function promenade(B, G, a, b) {
  strip(B, a, b, 540, -2.1, 540, 2.1, graphite, 2)
  strip(B, a, b, 540, 2.1, 542, 2.38, ink)
  strip(B, a, b, 540, -2.1, 542, -2.38, ink)
  strip(B, a, b, 542, 2.38, 542, -2.38, ink, 6)
  for (let k of [-1, 1]) {
    strip(B, a, b, 539.98, 2.1 * k, 539.98, 2.23 * k, alloy, 6)
    strip(B, a, b, 540, 2.23 * k, 540, 2.3 * k, cyan, 5)
    strip(G, a, b, 540, 2.3 * k, 540, 5.61 * k, glass)
    strip(B, a, b, 540, 5.61 * k, 540, 7.63 * k, aluminum, 3)
    strip(B, a, b, 540, 7.63 * k, 540, 7.91 * k, honey, 4)
    strip(B, a, b, 540, 7.91 * k, 540, 8.6 * k, graphite)
    strip(B, a, b, 540, 8.6 * k, 542, 8.6 * k, paper)
    strip(B, a, b, 542, 8.6 * k, 542, 5.61 * k, ink)
    strip(B, a, b, 540, 5.61 * k, 542, 5.61 * k, graphite)
    strip(B, a, b, 539.93, k * 7.95, 539.93, k * 8.08, lamp, 5)
    strip(G, a, b, 539.88, k * 8.21, 538.89, k * 8.21, glass)
    strip(B, a, b, 538.89, k * 8.17, 538.81, k * 8.17, ink)
    strip(B, a, b, 538.81, k * 8.17, 538.81, k * 8.29, copper)
    B.beam(at(a, 540.1, 2.31 * k), at(a, 540.1, 5.61 * k), 0.21, graphite)
    B.beam(at(a, 541.2, 2.27 * k), at(a, 541.2, 5.62 * k), 0.22, ink)
    B.beam(at(a, 540, 8.2 * k), at(a, 538.82, 8.2 * k), 0.095, ink)
  }
}
function wayfinding(B, i) {
  const index = mod(i, 128)
  const a = (tau * i) / 128
  B.anchor(a, 540)
  for (let k of [-1, 1]) {
    const z = k * 8.33
    B.box(0, 0.24, z, 0.54, 0.48, 0.55, ink)
    B.box(0, 1.66, z, 0.236, 3.65, 0.26, aluminum)
    B.box(0, 2.04, z - k * 0.142, 0.101, 2.23, 0.047, cyan, 5)
    B.box(0, 3.4, z, 0.31, 0.238, 0.31, ink)
    B.beam([0, 3.51, z], [0, 4.14, z - k * 1.47], 0.17, paper)
    B.box(0, 4.11, z - k * 1.97, 0.32, 0.161, 1.47, graphite)
    B.box(0, 4.012, z - k * 1.97, 0.25, 0.051, 1.33, white, 5)
    for (let side of [-1, 1]) B.box(side * 0.109, 0.773, z, 0.079, 0.112, 0.363, rust)
    if (index % 2 === 0) {
      const x = k * 6.37
      B.box(0, 3.35, x, 0.183, 1.24, 2.37, graphite)
      B.box(0, 3.99, x, 0.26, 0.064, 2.52, aluminum)
      B.box(0, 2.729, x, 0.25, 0.057, 2.45, lamp, 5)
      B.box(0, 3.65, z - k * 1.07, 0.132, 0.152, 1.01, ink)
      for (let side of [-1, 1]) {
        const corner = (u, v) => [side * 0.097, 3.35 + v * 0.565, x - side * u * 1.13]
        B.quad(
          corner(-1, -1),
          corner(1, -1),
          corner(1, 1),
          corner(-1, 1),
          paper,
          40 + (Math.floor((index + 4) / 8) % 16),
        )
      }
    }
    if (index % 8 === 0) {
      B.box(0, 1.113, z + k * 0.26, 1.28, 2.21, 0.47, graphite)
      B.box(0, 1.211, z - k * 0.004, 1.15, 1.79, 0.093, aluminum, 6)
      for (let j = 0; j < 11; j++) B.box(0, 0.55 + j * 0.0654, z - k * 0.064, 0.869, 0.027, 0.054, ink)
      B.box(0, 1.588, z - k * 0.065, 0.84, 0.488, 0.082, ink)
      for (let j = 0; j < 8; j++)
        B.box(-0.34 + j * 0.097, 1.601, z - k * 0.117, 0.058, 0.221, 0.055, j === 4 ? honey : cyan, 5)
      for (let s of [-1, 1]) {
        B.box(s * 2.22, 0.271, z + k * 0.03, 2.88, 0.512, 0.36, paint)
        B.box(s * 2.22, 0.231, z - k * 0.18, 2.65, 0.197, 0.062, rust)
        B.box(s * 2.22, 1.014, z - k * 0.15, 2.58, 0.124, 0.064, alloy)
      }
    }
  }
}
function servicePod() {
  const B = new Batch()
  B.box(0, 0, 0, 17, 9, 44, paint, 6)
  B.box(0, 0, 0, 18.1, 4.94, 41, ink)
  B.box(0, 0, 0, 18.4, 0.84, 35, honey, 5)
  B.box(0, 0, 0, 13, 8.41, 48, graphite)
  for (let k of [-1, 1]) {
    B.box(k * 21, 0.06, 0, 24, 0.92, 21, ink)
    for (let j = 0; j < 5; j++) {
      B.box(k * 21, 0, 4.2 * (j - 2), 23.34, 1.22, 3.92, 0x2e4d63)
      B.box(k * 21, 0, 4.2 * (j - 2), 0.41, 1.26, 3.92, alloy)
    }
    B.box(k * 33, 0, 0, 0.66, 1.07, 22, rust)
    B.box(k * 33, 0, -10, 0.83, 1.39, 1.25, k > 0 ? 0x38daa8 : 0xf16d49, 5)
    B.box(k * 5.97, -0.3, 24.02, 1.58, 1.82, 0.21, cyan, 5)
  }
  return B.build()
}
export function solarAxis() {
  placards()
  const paint = opaque(),
    clear = glazing()
  const lamps = drawAxis(lampLine(), paint)
  const tiny = new Batch()
  for (let i = -10; i < 10; i++) {
    let z = i * 5000
    sleeve(tiny, 12, 107, z, 107, z + 5000, white, 1)
    sleeve(tiny, 12, 162, z - 90, 162, z + 90, graphite)
  }
  const line = drawAxis(tiny.build(), paint)
  const frame = drawAxis(gantry(), paint)
  const far = new Batch()
  sleeve(far, 176, 540, -8.6, 540, 8.6, aluminum)
  sleeve(far, 176, 542, -8.6, 542, 8.6, graphite)
  for (let k of [-1, 1]) sleeve(far, 176, 539, 8.6 * k, 542, 8.6 * k, honey, 5)
  const shell = drawAxis(far.build(), paint)
  const halo = new Batch()
  sleeve(halo, 64, 731, -50000, 731, 50000, white, 24)
  const flare = glazing()
  flare.blending = T.AdditiveBlending
  flare.side = T.FrontSide
  const radiance = drawAxis(halo.build(), flare, 5)
  let bridge = null,
    panes = null,
    local = new Map()
  function closer() {
    const B = new Batch(),
      G = new Batch()
    for (let i = 0; i < 640; i++) promenade(B, G, (tau * i) / 640, (tau * (i + 1)) / 640)
    bridge = drawAxis(B.build(), paint)
    panes = drawAxis(G.build(), clear, 4.8)
  }
  const pod = servicePod()
  let shuttles = Array.from({ length: 4 }, () => drawAxis(pod, paint))
  let last = -1
  let travel = 0
  return (p, t, fast) => {
    if (p.belt && last >= 0) travel += Math.max(0, t - last) * p.belt * 10.5 * (540 / 538.28)
    last = t
    U.beltTravel.value = mod(travel, 5.30144)
    const radius = R - p.y
    const distance = Math.hypot(radius - 540, p.z)
    lamps.visible = !fast || radius < 3500
    line.visible = !lamps.visible
    const near = distance < 1180
    if (near && !bridge) closer()
    if (bridge) {
      bridge.visible = near
      panes.visible = near
    }
    shell.visible = !near
    radiance.visible = !fast && radius > 740
    frame.visible = distance < (fast ? 6850 : 33500)
    for (let i = 0; i < 4; i++) {
      const obj = shuttles[i]
      const a = i * tau * 0.25 + 0.46 + 0.0085 * t
      let z = mod(t * (i % 2 === 0 ? 58 : -51) + i * 24970 + 48000, 99400) - 49700
      // Cargo vehicles pass the ring at a safe radial offset.
      obj.visible = radius < 5900 && Math.abs(z - p.z) < 7600
      if (obj.visible) {
        obj.position.set(752 * Math.sin(a), -752 * Math.cos(a), z)
        obj.rotation.set(0, i % 2 ? Math.PI : 0, a, 'ZYX')
      }
    }
    const next = new Map()
    if (near) {
      const count = fast ? 6 : 13
      const n = Math.round((p.x / C) * 128)
      for (let j = n - count; j <= n + count; j++) {
        let id = mod(j, 128)
        let model = local.get(id)
        if (!model) {
          const b = new RingBatch()
          wayfinding(b, j)
          model = drawAxis(b.build(), paint)
        }
        next.set(id, model)
      }
    }
    for (const [id, obj] of local)
      if (!next.has(id)) {
        scene.remove(obj)
        obj.geometry.dispose()
      }
    local = next
  }
}
