import { dais, orrery } from './orrery.js'
import * as T from 'three'
import { gallery, info } from './decks.js'
import { Batch } from './objects.js'
import { R, mod, rng } from './land.js'
import { mesh, shader, uni, U } from './render.js'
import { astronomy } from './astronomy.js'

const ink = 0x162430,
  graphite = 0x39454b,
  metal = 0xa0aaaa,
  porcelain = 0xe0ddd1,
  cinnamon = 0xb15a31
const aqua = 0x65c9d4,
  gold = 0xc49a5f,
  lamp = 0xffd090,
  leather = 0x215255,
  wood = 0xc79a6e
const tau = Math.PI * 2
const vertex = `
  attribute vec4 tint;
  varying vec4 hue;
  varying vec2 st;
  varying vec3 place;
  void main(){
    place=(modelMatrix*vec4(position,1.)).xyz;
    hue=tint;
    st=uv;
    // Local horizontal measurements refer to the actual floor. Each part
    // of the 9 km lift has a different radius and corresponding map scale.
    float y=${gallery.top}.+place.y;
    float u=${gallery.x}+place.x*R/(R-y);
    project(vec3(u,y,${gallery.z}.+place.z));
  }`
function material() {
  return shader(
    vertex,
    `
  varying vec4 hue;
  varying vec2 st;
  varying vec3 place;
  uniform sampler2D asphalt_02,oak_wood_planks,polarSigns;
  #ifndef ECONOMY
    ${astronomy}
  #endif
  float edge(vec2 q,vec2 halfSize){
    return length(max(vec2(.0),abs(q)-halfSize));
  }
  float beam(float v,float size,float fade){
    return 1.-smoothstep(size,size+fade,abs(v));
  }
  void main(){
    float m=floor(hue.a+.5);
    vec3 c=hue.rgb,glow=vec3(.0);
    vec3 view=normalize(vPos);
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    if(dot(view,n)>.0)n=-n;
    float d=length(vPos);
    vec2 u=place.xz;
    float x=abs(u.x);
    float s=abs(u.y);
    vec3 ray=reflect(view,n);
    float fresnel=pow(1.-abs(dot(view,n)),3.);
    vec3 key=normalize(vec3(-.31,.48,-.81));
    float diff=max(0.,dot(key,n));
    float focus=pow(max(0.,dot(ray,key)),61.);
    float dayLamp=mix(.25,1.,day);
    float directLight=.47+.18*n.y+.37*diff;
    vec3 base=mix(vec3(.31,.408,.51),vec3(.847,.869,.911),day);
    vec3 sky=mix(vec3(.012,.027,.057),air(ray),smoothstep(-.37,.72,ray.z));
    float attenuation=1.-smoothstep(.0,600.,d);
    float tile=1.-smoothstep(.0,66.,d);
    float side=exp(-.42*abs(s-20.7));
    float warm=side+.41*exp(-.29*abs(s-10.6))+.41*exp(-.21*abs(x-71.44));
    float illumination=clamp(.18+.21*warm+.31*max(.0,-n.y),.0,.74);
    vec3 gold=vec3(1.,.756,.48);
    if(m==1.){
      vec3 timber=texture2D(oak_wood_planks,st*.47).rgb*vec3(1.45,1.95,2.61);
      c*=timber;
      c*=.89+.11*sin(3.4*st.x);
    }
    if(m==2.){
      vec2 uv=place.xz;
      float aa=clamp(length(fwidth(uv))*.42,.003,.285);
      float rough=texture2D(asphalt_02,uv/4.5).r-.374;
      vec2 seams=abs(mod(uv+1.5,3.)-1.5);
      float joint=beam(min(seams.x,seams.y),.008,aa);
      float rim=max(beam(s-19.87,.064,aa),beam(s-18.83,.033,aa));
      float r=length(u-vec2(.0,10.6));
      float plate=max(beam(r-5.01,.064,aa),beam(r-5.37,.022,aa));
      plate=max(plate,beam(x-22.9,.046,aa));
      float track=max(beam(x-2.642,.044,aa)*step(14.8,u.y),rim);
      c=mix(c,vec3(.162,.21,.235),step(.5,mod(floor(x*.33),2.))*.34);
      c+=rough*.29+.064*noise(uv*1.14)+.013*hash(floor(uv/3.));
      c*=1.-joint*.45*tile;
      c=mix(c,vec3(.78,.578,.282),max(plate,track));
      float seat=edge(vec2(x,u.y)-vec2(32.,3.6),vec2(4.73,.81));
      seat=min(seat,edge(vec2(x,u.y)-vec2(56.,11.1),vec2(4.77,.81)));
      seat=min(seat,edge(vec2(x,u.y)-vec2(55.8,-11.4),vec2(4.77,.81)));
      float planter=min(length(vec2(x,u.y)-vec2(53.,1.5))-1.71,length(vec2(x,u.y)-vec2(17.,10.))-1.2);
      float occ=.51+.49*smoothstep(-.071,.82,min(min(seat,planter),min(20.74-s,r-3.64)));
      float phase=atan(u.x,u.y-10.6);
      float tick=beam(fract(phase*19.09859)-.5,.081,aa);
      c=mix(c,vec3(.78,.556,.29),tick*beam(r-5.28,.093,aa));
      glow+=.42*gold*exp(-.91*abs(r-3.63));
      glow+=.37*gold*exp(-1.56*abs(s-20.36));
      vec3 shine=ray+vec3(rough,.59*rough,0.)*.033;
      float depthToGlass=(-21.-u.y)/min(-.0001,ray.z);
      vec2 hit=place.xy+shine.xy*depthToGlass;
      float window=step(.0,hit.y)*step(hit.y,14.27)*step(abs(hit.x),72.)*step(ray.z,-.001);
      float mullion=beam(mod(hit.x+7.2,14.4)-7.2,.21,.13)*step(7.2,abs(hit.x));
      float amount=(.22+fresnel*.52)*(1.-.23*joint)*occ;
      #ifndef ECONOMY
        if(window>.5&&amount>.05){
          float phi=eye.x/R;
          vec2 uv=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*shine.xy;
          vec3 planet=universe(normalize(vec3(uv,shine.z)));
          glow+=planet*amount*(1.-mullion)*.73;
        }
      #endif
      float top=17.4/max(.01,shine.y);
      vec2 roof=u+shine.xz*top;
      float strip=beam(abs(roof.y)-10.5,.091,.29)*step(abs(roof.x),72.);
      strip+=beam(abs(hit.y)-.93,.061,.071)*window;
      glow+=(gold*strip+vec3(.064,.097,.139)*window)*amount;
      c*=occ;
      directLight*=.87+.13*max(.0,ray.z);
      focus*=.29;
    }
    if(m==3.)glow=c*1.18;
    if(m==4.){
      float brush=texture2D(asphalt_02,st*vec2(.044,.52)).r;
      c*=.72+.57*brush;
      glow+=c*(.133+.72*focus+.3*fresnel)+sky*.28;
    }
    if(m==5.){
      float groove=abs(fract(st.x*.69444)-.5);
      c*=.847+.09*noise(st*.27)-.124*smoothstep(.454,.482,groove);
    }
    if(m==6.){
      float score=beam(fract(st.y*.625)-.5,.018,.006);
      c*=.86+.12*noise(st*.76)-.231*score;
    }
    if(m==7.){
      float stem=beam(st.x-.5,.028,.009);
      c*=.87+.14*noise(st*19.)+.37*stem;
      directLight=.72+.24*abs(dot(key,n));
    }
    if(m==8.)glow+=c*.37+vec3(.26,.32,.36)*fresnel;
    if(m>=10.&&m<18.){
      vec2 tile=vec2(mod(m-10.,2.),3.-floor((m-10.)*.5));
      vec3 printColour=texture2D(polarSigns,(tile+mix(vec2(.002),vec2(.998),st))*vec2(.5,.25)).rgb;
      c=printColour*.24;
      glow+=printColour*.85;
    }
    vec3 light=base*directLight+gold*illumination+vec3(.066,.087,.104)*max(.0,-n.z);
    vec3 col=c*light+glow+vec3(1.,.86,.596)*(.23*focus+.05*fresnel);
    if(place.y< -5.)col=mix(lit(c)*.81+glow,col,.23);
    finish(atmos(col,vPos),1.);
  }`,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}
function glass() {
  return shader(
    vertex,
    `
    varying vec3 place;
    varying vec4 hue;
    varying vec2 st;
    void main(){
      vec3 dir=normalize(vPos);
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      float rim=pow(1.-abs(dot(dir,n)),3.);
      float frame=1.-smoothstep(.0,.14,min(st.x,1.-st.x)*8.);
      float fringe=.19*rim+.056*frame;
      vec3 source=mix(hue.rgb,air(reflect(dir,n)),.53);
      finish(source,hue.a+fringe);
    }`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
}
function wayfinding() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  const almond = '#efd0a0',
    cream = '#f4f4eb',
    ice = '#8bcfd6'
  const text = (str, x, y, size = 22, tone = cream, weight = '400', family = 'Arial') => {
    c.fillStyle = tone
    c.font = weight + ' ' + size + 'px ' + family
    c.fillText(str, x, y)
  }
  const line = (x, y, u, v, width = 2, color = almond) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const orbit = (x, y, r, h, tilt, paint = almond, width = 2, fill = false) => {
    c.beginPath()
    c.ellipse(x, y, r, h, tilt, 0, tau)
    if (fill) {
      c.fillStyle = paint
      c.fill()
    } else {
      c.strokeStyle = paint
      c.lineWidth = width
      c.stroke()
    }
  }
  const cards = [
    ['Cassini Hall', 'NORTH APERTURE', 'Observation gallery', '9 380 m   /   Deck 01'],
    [
      'The rings',
      '01    /    EQUATORIAL PLANE',
      'A thin disk of ice and dust.',
      'The dark lane divides the A and B rings.',
    ],
    [
      'A world inside',
      '02    /    MERIDIAN',
      'The ground curves overhead.',
      'The nearest opposite field is 30 km away.',
    ],
    ['Radial lift', '03    /    NORTH LOCK', 'Surface concourse', 'Glass car     •     X to ride'],
    [
      'Titan',
      '04    /    SATELLITES',
      'A moon with rivers and seas.',
      'Liquid methane falls through orange haze.',
    ],
    [
      'Artificial gravity',
      '05    /    ROTATION',
      'The station turns once in 246 seconds.',
      'At this radius, you weigh 37% as much.',
    ],
    [
      'Orrery',
      '06    /    MOTION',
      'Watch the moons trace different paths.',
      'Speeds and distances are illustrative.',
    ],
    [
      'North window',
      '07    /    TELESCOPE',
      'Look for the shadow on the rings.',
      'Use the wheel to change magnification.',
    ],
  ]
  for (let j = 0; j < 8; j++) {
    c.save()
    c.translate(1024 * (j % 2), 512 * Math.floor(j / 2))
    c.fillStyle = '#102631'
    c.fillRect(0, 0, 1024, 512)
    c.fillStyle = '#bd7544'
    c.fillRect(0, 0, 16, 512)
    const [title, over, line1, line2] = cards[j]
    text('M E R I D I A N      /      A S T R O N O M Y', 53, 64, 21, almond, 'bold')
    line(53, 97, 972, 97, 2, '#60818b')
    text(over, 53, 165, 24, ice, 'bold', 'monospace')
    text(title, 50, 261, j === 5 ? 69 : 82, cream, 'bold')
    text(line1, 53, 342, 28, cream)
    text(line2, 53, 388, 27, cream)
    line(52, 426, 970, 426, 2, '#60818b')
    text('N   •   49.95 KM                 O B S E R V A T O R Y', 52, 474, 21, almond, 'bold', 'monospace')
    text(String(j + 1).padStart(2, '0'), 917, 479, 37, ice, 'bold', 'monospace')
    const x = 812,
      y = 267
    if (j === 0 || j === 1 || j === 7) {
      orbit(x, y, 132, 39, 0.43, almond, 22)
      orbit(x, y, 158, 48, 0.43, cream, 4)
      orbit(x, y, 111, 31, 0.43, ice, 3)
      c.save()
      c.beginPath()
      c.arc(x, y, 74, 0, tau)
      c.clip()
      c.fillStyle = '#c89765'
      c.fillRect(x - 76, y - 76, 152, 152)
      for (let k = -7; k <= 7; k++)
        line(x - 91, y + k * 13 - 41, x + 91, y + k * 13 + 41, 10, k % 2 ? almond : cream)
      c.restore()
      c.beginPath()
      c.ellipse(x, y, 132, 39, 0.43, 0, Math.PI)
      c.strokeStyle = '#ebbf83'
      c.lineWidth = 16
      c.stroke()
    } else if (j === 2 || j === 5) {
      for (let r of [121, 112, 46, 11]) orbit(x, y, r, r, 0, r < 50 ? ice : almond, r === 11 ? 10 : 3)
      for (let k = 0; k < 16; k++) {
        let a = (k * tau) / 16
        let t = Math.sin(a),
          u = Math.cos(a)
        line(x + t * 52, y + u * 52, x + t * 111, y + u * 111, 1.5, ice)
        line(x + t * 126, y + u * 126, x + t * 134, y + u * 134, 3, ice)
      }
      orbit(x - 43, y + 18, 8, 8, 0, cream, 3, true)
    } else if (j === 4 || j === 6) {
      for (let r of [57, 87, 123]) orbit(x, y, r, r, 0, ice, 2.1)
      orbit(x, y, 34, 34, 0, almond, 2, true)
      for (let a of [
        [-34, 46, 8],
        [61, -62, 11],
        [84, 90, 18],
      ])
        orbit(x + a[0], y + a[1], a[2], a[2], 0, cream, 3, true)
    } else {
      for (let s of [-1, 1]) {
        let a = x + 56 * s
        line(a, y - 92 * s, a, y + 92 * s, 12)
        line(a, y + 92 * s, a - 43, y + 49 * s, 12)
        line(a, y + 92 * s, a + 43, y + 49 * s, 12)
      }
    }
    c.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  uni('polarSigns', tex)
}
function sign(B, x, y, z, width, index, side = 1) {
  const h = width * 0.5
  B.box(x, y, z - side * 0.103, width + 0.2, h + 0.21, 0.189, ink)
  B.box(x, y + h * 0.5 + 0.07, z, width + 0.24, 0.093, 0.24, gold, 4)
  B.quad(
    [x - side * width * 0.5, y - h * 0.5, z],
    [x + side * width * 0.5, y - h * 0.5, z],
    [x + side * width * 0.5, y + h * 0.5, z],
    [x - side * width * 0.5, y + h * 0.5, z],
    0xffffff,
    10 + index,
  )
}
function rail(B, x0, x1, z) {
  const width = x1 - x0,
    mid = (x0 + x1) / 2
  B.box(mid, 0.098, z, width, 0.197, 0.246, ink)
  B.box(mid, 0.204, z, width, 0.052, 0.141, lamp, 3)
  B.box(mid, 0.988, z, width, 0.076, 0.118, gold, 4)
  B.box(mid, 0.494, z, width, 0.023, 0.045, metal)
  const n = Math.round(width / 3.3)
  for (let i = 0; i <= n; i++) B.box(x0 + (i * width) / n, 0.531, z, 0.061, 0.919, 0.094, graphite)
}
function hall(B, G) {
  const roof = (z) => 14.8 + 5.56 * (1 - (z / 21) ** 2)
  for (let t = -12; t < 12; t++) {
    const x = t * 6 + 3
    B.box(x, -1.64, 0, 6.002, 3.09, 42.47, graphite, 5)
    B.box(x, -0.092, 0, 6.001, 0.184, 42, 0x3e4950, 2)
    for (let k of [-1, 1]) {
      B.box(x, -1.06, k * 21.31, 6, 0.462, 0.14, porcelain)
      B.box(x, -1.683, k * 21.31, 6, 0.11, 0.18, aqua, 3)
      B.box(x, -2.32, k * 21.31, 6, 0.441, 0.21, gold, 4)
    }
  }
  for (let k of [-1, 1]) {
    let z = k * 21
    B.box(0, 14.69, z, 144, 1.21, 1.03, graphite)
    B.box(0, 14.16, z - k * 0.46, 144, 0.29, 0.29, gold, 4)
    B.box(0, 14.04, z - k * 0.37, 144, 0.057, 0.37, lamp, 3)
    for (let j = -10; j < 10; j++) {
      const u = j * 7.2,
        v = u + 7.2
      if (k > 0 && j >= -1 && j < 1) continue
      B.box(u + 3.6, 0.23, z, 7.2, 0.6, 0.46, graphite)
      B.box(u + 3.6, 0.54, z, 7.2, 0.13, 0.49, porcelain)
      G.quad([u, 0.5, z], [v, 0.5, z], [v, 14.4, z], [u, 14.4, z], 0x729ea9, k > 0 ? 0.064 : 0.023)
      if (Math.abs(u) > 9 && Math.abs(u) < 71 && j % 2) B.box(u, 7.11, z, 0.088, 14.23, 0.14, metal)
    }
    if (k < 0) rail(B, -71.9, 71.9, -20.69)
    else {
      for (let s of [-1, 1]) {
        const v = 2.11 * s,
          w = 7.2 * s
        G.quad([v, 0.0, z], [w, 0.0, z], [w, 14.3, z], [v, 14.3, z], 0x75a5bc, 0.061)
        rail(B, s < 0 ? -71.87 : v, s < 0 ? v : 71.87, z - 0.29)
        B.box(v, 2.53, z, 0.29, 5.08, 0.52, graphite)
        B.box(v + s * 0.27, 2.3, z, 0.077, 4.6, 0.31, lamp, 3)
        B.box(v, 8.93, z, 0.12, 10.16, 0.23, metal)
      }
      G.quad([-2.1, 5, z], [2.1, 5, z], [2.1, 14.4, z], [-2.1, 14.4, z], 0x74a3be, 0.066)
      sign(B, 0, 5.02, z + 0.33, 4.73, 0)
      sign(B, 0, 5.02, z - 0.37, 4.73, 3, -1)
    }
    for (let j = -5; j <= 5; j++) {
      let x = j * 14.4
      if (j === 0) continue
      B.box(x, 7.151, z, 0.457, 14.36, 0.86, graphite, 6)
      B.box(x + 0.155, 7.167, z - 0.32 * k, 0.266, 14.41, 0.66, metal)
      B.box(x - 0.16, 7.167, z - 0.45 * k, 0.074, 14.41, 0.14, gold, 4)
      B.box(x + 0.281, 6.86, z - k * 0.591, 0.041, 12.97, 0.08, lamp, 3)
      B.box(x, 0.76, z, 0.724, 1.56, 0.994, graphite)
    }
  }
  // A double row of arched ribs transfers the vault load into the two sills.
  for (let j = -5; j <= 5; j++) {
    if (j === 0) continue
    let x = j * 14.4
    for (let k = -10; k < 10; k++) {
      let z = k * 2.1,
        w = z + 2.1,
        y = roof(z),
        h = roof(w)
      B.beam([x, y - 0.19, z], [x, h - 0.19, w], 0.723, porcelain)
      B.beam([x, y - 1.27, z], [x, h - 1.27, w], 0.174, gold, 4)
      B.beam([x, y - (k % 2 ? 1.23 : 0.45), z], [x, h - (k % 2 ? 0.48 : 1.24), w], 0.114, metal)
      B.beam([x - 0.23, y - 0.57, z], [x - 0.23, h - 0.57, w], 0.071, lamp, 3)
    }
    for (let s of [-1, 1]) {
      B.beam([x, 8.93, s * 20.91], [x, roof(15) - 0.51, s * 15], 0.22, gold, 4)
      B.beam([x, 8.93, s * 20.91], [x, roof(17) - 0.51, s * 17], 0.33, metal)
    }
  }
  for (let j = -5; j < 5; j++) {
    let x = j * 14.4,
      u = x + 14.4
    for (let k = -10; k < 10; k++) {
      let z = k * 2.1,
        w = z + 2.1,
        y = roof(z),
        h = roof(w)
      let skylight = Math.abs(z + 1.05) < 6.3
      let Q = skylight ? G : B
      Q.quad(
        [x, y, z],
        [u, y, z],
        [u, h, w],
        [x, h, w],
        skylight ? 0x7aa9b7 : porcelain,
        skylight ? 0.172 : 5,
        14.4,
        2.11,
      )
      B.box(x + 7.2, y - 0.031, z, 14.43, 0.167, 0.18, skylight ? graphite : gold, skylight ? 0 : 4)
      if (Math.abs(k) === 5) B.box(x + 7.2, y - 0.136, z, 14.2, 0.073, 0.168, lamp, 3)
      if (!skylight) {
        let pitch = (h - y) / 6
        for (let l = 1; l <= 5; l++) {
          B.box(x + 7.2, y + pitch * l - 0.079, z + 0.35 * l, 14.39, 0.17, 0.13, wood, 1)
        }
      }
    }
  }
  // Curated exhibits in each of the two end bays.
  for (let k of [-1, 1]) {
    B.origin(k * 71.82, 0, 0, k > 0 ? -Math.PI / 2 : Math.PI / 2)
    B.box(0, 7.4, 0, 42, 14.8, 0.64, ink, 6)
    for (let j = -9; j <= 9; j++) {
      const h = roof(j * 2.1)
      B.box(j * 2.1, (14 + h) * 0.5, 0, 2.1, h - 14, 0.64, graphite, 5)
      B.box(j * 2.1, h * 0.5, 0.316, 0.18, h, 0.148, j % 4 ? gold : lamp, j % 4 ? 4 : 3)
    }
    B.box(0, 0.42, 0.53, 38, 0.77, 0.25, wood, 1)
    sign(B, 0, 7.21, 0.659, 10.12, k === 1 ? 0 : 2)
    for (let n of [-1, 1]) {
      sign(B, n * 12.55, 3.48, 0.677, 5.46, k === 1 ? (n === 1 ? 1 : 7) : n === 1 ? 4 : 5)
      B.box(n * 12.55, 5.1, 0.87, 6.57, 0.33, 1.21, wood, 1)
      B.box(n * 12.55, 4.89, 1.33, 5.73, 0.052, 0.105, lamp, 3)
    }
    B.box(0, 0.51, 1.71, 11, 1.149, 2.05, wood, 1)
    B.box(0, 1.133, 1.7, 11.18, 0.122, 2.23, metal)
    for (let j of [-1, 0, 1]) sign(B, j * 3.52, 1.97, 2.3, 2.46, (k > 0 ? 4 : 1) + j + 1)
  }
  B.origin(0, 0, 0)
}
function seat(B, x, w) {
  B.origin(x, 0, w)
  B.box(0, 0.15, 0, 9.24, 0.34, 1.25, ink)
  B.box(0, 0.299, 0, 9.44, 0.269, 1.61, wood, 1)
  B.box(0, 0.724, 0, 9.48, 0.645, 0.23, wood, 1)
  B.box(0, 1.066, 0, 9.43, 0.088, 0.21, gold, 4)
  for (let j = -4; j <= 4; j++) {
    for (let s of [-1, 1]) {
      B.box(j * 1.045, 0.46, s * 0.469, 1.021, 0.179, 0.692, leather, 6)
      B.box(j * 1.045, 0.794, s * 0.181, 1.018, 0.519, 0.181, leather, 6)
      B.box(j * 1.045, 0.134, s * 0.625, 0.994, 0.043, 0.037, lamp, 3)
    }
  }
  for (let i = -3; i <= 3; i += 2) {
    B.box(i * 1.565, 0.58, 0, 0.071, 0.49, 1.57, graphite)
    B.box(i * 1.565, 0.801, 0, 0.127, 0.051, 1.621, gold, 4)
  }
}
// Palm fronds are bent ribbons with paired tapered leaflets. Their profile
// changes along the rachis so the plants read from both ends of the room.
function palm(B, x, z, r, seed) {
  B.origin(x, 0, z)
  const random = rng(seed)
  B.tube(0, 0.011, 0, r * 0.781, 0.13, graphite, 0, 20)
  B.tube(0, 0.14, 0, r * 0.816, 0.076, lamp, 3, 20)
  B.tube(0, 0.211, 0, r * 0.806, 0.634, porcelain, 5, 20, r)
  B.tube(0, 0.85, 0, r * 1.04, 0.121, gold, 4, 24)
  B.tube(0, 0.972, 0, r * 0.959, 0.014, 0x372c23, 0, 24)
  const top = 1.04 + r * 1.79
  let trunk = [0, 0.84, 0]
  for (let i = 0; i < 11; i++) {
    const k = (i + 1) / 11
    const p = [Math.sin(k * 4.3) * 0.16, 0.84 + (top - 0.84) * k, k * 0.14]
    B.beam(trunk, p, 0.293 - 0.1 * k, 0x755039, 1)
    B.tube(p[0], p[1], p[2], 0.19 - 0.055 * k, 0.067, 0x553a2c, 0, 9)
    trunk = p
  }
  for (let j = 0; j < 16; j++) {
    const a = j * 2.39996
    const cos = Math.cos(a),
      sin = Math.sin(a)
    let height = 1.01 + random() * 1.41
    let span = (0.91 + random() * 0.75) * r * (1 - (0.38 * j) / 16)
    const tint = [0x517532, 0x426334, 0x406b49, 0x839449, 0x3c6132][j % 5]
    const at = (f, v = 0, o = 0) => [
      trunk[0] + cos * f * span - sin * v,
      top + Math.sin(f * 2.91) * 1.08 + f * (height + j * 0.126 - 2.57) + o,
      trunk[2] + sin * f * span + cos * v,
    ]
    for (let k = 0; k < 13; k++) {
      let t = k / 13
      const width = 0.19 * Math.sin(t * Math.PI) + 0.059
      B.beam(at(t), at(t + 1 / 13), 0.046 * (1 - t) * r, 0x648331, 7)
      if (k < 2) continue
      B.quad(at(t, -width), at(t, width), at(t + 0.12, width * 0.84), at(t + 0.12, -width * 0.84), tint, 7)
      for (let s of [-1, 1]) {
        let v = width * (2.15 + random() * 0.598) * s
        let h = 0.26 * random() + 0.13
        B.quad(at(t), at(t + 0.061), at(t + 0.266, v, -h), at(t + 0.173, v * 0.83, -h * 0.57), tint, 7)
      }
    }
  }
  for (let j = 0; j < 38; j++) {
    let a = 2.4 * j,
      p = random() * 0.68 * r
    let at = (f, o) => [
      (p + f * 0.38) * Math.cos(a) + o * Math.sin(a),
      0.926 + 0.56 * Math.sin(f * 2.5),
      (p + f * 0.38) * Math.sin(a) - o * Math.cos(a),
    ]
    B.quad(at(0, 0), at(0.49, 0.24), at(1, 0.0), at(0.42, -0.19), j % 2 ? 0x617737 : 0x345740, 7)
  }
}
function instrument(B, x) {
  B.origin(x, 0, -17.7, Math.PI + 0.313)
  B.tube(0, 0.0, 0, 0.482, 0.123, ink, 0, 16)
  B.tube(0, 0.121, 0, 0.336, 0.071, gold, 4, 16)
  B.tube(0, 0.191, 0, 0.223, 0.812, graphite, 6, 16, 0.163)
  B.tube(0, 0.986, 0, 0.256, 0.131, metal, 0, 16)
  B.tube(0, 1.119, 0, 0.231, 0.031, lamp, 3, 16)
  for (let s of [-1, 1]) {
    B.box(s * 0.235, 1.292, 0, 0.088, 0.541, 0.141, gold, 4)
    B.box(s * 0.21, 1.526, 0, 0.176, 0.205, 0.211, graphite)
    B.box(s * 0.32, 1.529, 0, 0.054, 0.174, 0.113, porcelain)
  }
  const tube = (f, g, r, R, c, m = 0) => {
    const point = (z, t, R) => [
      R * Math.cos(t),
      1.56 + 0.943 * R * Math.sin(t) + 0.335 * z,
      0.943 * z - 0.335 * R * Math.sin(t),
    ]
    for (let j = 0; j < 16; j++) {
      let t = (j * tau) / 16,
        n = t + tau / 16
      B.quad(point(f, t, r), point(f, n, r), point(g, n, R), point(g, t, R), c, m)
    }
  }
  tube(-0.462, 0.561, 0.147, 0.198, porcelain)
  tube(-0.56, -0.461, 0.087, 0.149, ink)
  tube(-0.706, -0.564, 0.048, 0.077, graphite)
  tube(-0.714, -0.706, 0.002, 0.048, 0x478c95, 8)
  tube(0.55, 0.598, 0.207, 0.203, gold, 4)
  tube(0.602, 0.671, 0.188, 0.194, ink)
  tube(0.67, 0.659, 0.182, 0, 0x358497, 8)
  for (let j = 0; j < 3; j++) tube(0.414 - j * 0.056, 0.442 - j * 0.056, 0.203, 0.204, graphite)
  for (let s of [-1, 1]) {
    B.beam([s * 0.18, 1.347, -0.09], [s * 0.28, 1.086, -0.51], 0.038, graphite)
    B.beam([s * 0.283, 1.086, -0.51], [s * 0.28, 1.29, -0.566], 0.064, 0x774323, 1)
  }
}
function furnishings(B) {
  for (let side of [-1, 1]) {
    seat(B, side * 32, 3.6)
    seat(B, side * 56, 11.1)
    seat(B, side * 55.8, -11.4)
    palm(B, side * 53, 1.5, 1.63, 411 + side)
    palm(B, side * 17, 10, 1.16, 591 + side)
    instrument(B, side * 11.46)
    instrument(B, side * 36)
  }
  B.origin(0, 0, 0)
}
function shaft(B) {
  const { bottom, top } = info(gallery)
  const low = bottom - top,
    dz = gallery.offset
  B.box(0, low - 0.91, dz, 15, 1.82, 9, graphite, 5)
  B.box(0, low - 0.049, dz, 15.22, 0.092, 9.34, metal, 6)
  for (let s of [-1, 1]) {
    B.box(s * 2.337, low * 0.5 + 1, dz - 1.62, 0.437, 2 - low, 0.684, ink, 6)
    B.box(s * 2.289, low * 0.5 + 2.31, dz - 1.246, 0.113, 4.62 - low, 0.117, aqua, 3)
    B.box(s * 2.761, low * 0.5 + 2.31, dz - 1.956, 0.413, 4.62 - low, 0.722, metal)
    B.box(s * 2.63, low * 0.5 + 2.31, dz - 1.58, 0.069, 4.62 - low, 0.088, gold, 4)
    B.box(s * 5.82, low * 0.5, 20, 3.18, -low, 5.07, graphite, 5)
    B.box(s * 5.82, low * 0.5, 22.53, 2.71, -low, 0.127, porcelain)
    B.box(s * 6.77, low * 0.5, 22.67, 0.12, -low, 0.153, lamp, 3)
    B.box(s * 3.09, low + 2.5, dz - 1.81, 1.17, 5.7, 0.132, graphite)
    B.box(s * 1.96, 0.472, 23.26, 0.083, 1.04, 5.66, gold, 4)
    B.box(s * 1.96, 0.983, 23.26, 0.137, 0.097, 5.66, graphite)
    B.box(s * 1.931, 0.143, 23.26, 0.109, 0.08, 5.66, aqua, 3)
    B.box(s * 34.4, -2.48, -10.9, 5.31, 4.11, 33.5, ink)
    B.beam([s * 33, -1, 19], [s * 5, -59, 20], 2.31, metal, 6)
    B.beam([s * 33, -1, -17], [s * 5, -59, 18.8], 2.31, metal, 6)
  }
  B.box(0, -0.487, 23.16, 4.07, 0.941, 5.68, metal, 6)
  for (let h = low + 12, id = 0; h < -3; h += 63, id++) {
    for (let k of [-1, 1]) {
      B.box(k * 4.63, h, 22.63, 5.53, 2.06, 6.31, metal, 5)
      B.box(k * 4.65, h - 0.84, 25.87, 5.34, 0.288, 0.31, id % 5 ? cinnamon : aqua, id % 5 ? 0 : 3)
    }
    if (id % 7 === 2) {
      B.box(0, h - 3, 1, 12, 7, 42.01, graphite)
      B.box(0, h + 0.34, -31, 17.66, 10.47, 34, metal, 5)
      for (let side of [-1, 1]) {
        B.beam([side * 5, h - 43, 20.2], [side * 5, h, -34], 2.46, graphite)
        B.box(side * 5.98, h + 2.1, 1, 1.02, 1.07, 42.01, gold, 4)
      }
    }
  }
  for (let h of [0, low]) {
    B.box(0, h + 4.62, dz - 1.91, 5.85, 1.16, 1.18, graphite)
    B.box(0, h + 5.27, dz - 1.91, 6.23, 0.29, 1.37, cinnamon)
    B.box(0, h + 3.98, dz - 1.52, 4.57, 0.084, 0.176, lamp, 3)
  }
  sign(B, 0, low + 3.27, dz - 1.171, 3.61, 3)
}
function draw(g, m, order = 1) {
  const obj = mesh(g, m, order)
  obj.userData.always = true
  obj.userData.kind = 'gallery'
  return obj
}
export function observatory() {
  let model, panes, tower, m, mechanism
  return (p, t, fast) => {
    let a = ((p.x - gallery.x) * (R - p.y)) / R
    let w = p.z - gallery.z
    let d = Math.hypot(a, w),
      height = p.y - gallery.top
    const see = d < 14760
    const near = Math.hypot(d, height) < 3400
    if (see && !tower) {
      wayfinding()
      m = material()
      let b = new Batch()
      shaft(b)
      tower = draw(b.build(), m)
    }
    if (tower) tower.visible = see
    if (near && !model) {
      let b = new Batch(),
        g = new Batch()
      hall(b, g)
      furnishings(b)
      dais(b, sign)
      mechanism = orrery(draw, m)
      model = draw(b.build(), m)
      panes = draw(g.build(), glass(), 5)
    }
    if (model) {
      mechanism(t, Math.hypot(d, height) < 270)
      model.visible = near
      panes.visible = near && !fast
    }
  }
}
