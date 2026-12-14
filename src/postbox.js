import * as T from 'three'
import { Batch } from './batch.js'
import { mesh, shader, uni, U } from './render.js'
import { gateBulbs, gateAngle, postOrigin, postHeight, lidAt, mail, flap } from './post.js'
import { smooth } from './land.js'

// Print the enamel destination, brass door plaque and airmail together.
// All the small fittings, rolled edges and the flag are actual geometry.
function enamel() {
  const image = document.createElement('canvas')
  image.width = image.height = 1024
  const g = image.getContext('2d')
  const sand = '#ffeaca',
    ink = '#204841'
  g.fillStyle = ink
  g.fillRect(0, 0, 1024, 1024)
  function label(s, x, y, font, fill = sand) {
    g.fillStyle = fill
    g.font = font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(s, x, y)
  }
  g.strokeStyle = sand
  g.lineWidth = 10
  g.strokeRect(15, 14, 994, 274)
  label('25 184', 512, 162, 'bold 291px Georgia,serif')
  g.fillStyle = '#dbb478'
  g.fillRect(0, 309, 1024, 336)
  g.lineWidth = 11
  g.strokeStyle = '#604628'
  g.strokeRect(19, 331, 986, 289)
  label('M E R I D I A N', 512, 398, 'bold 79px sans-serif', '#3b2619')
  label('POST', 512, 536, 'bold 178px Georgia,serif', '#3b2619')
  for (const t of [-1, 1]) {
    g.fillStyle = '#704627'
    for (let i = 0; i < 4; i++) {
      const w = 141 - 23 * i
      const x = 512 + t * 271
      g.fillRect(x, 478 + i * 31, t * w, 14)
    }
  }
  g.fillStyle = '#f2e6ce'
  g.fillRect(0, 659, 1024, 365)
  g.save()
  g.beginPath()
  g.rect(0, 659, 1024, 365)
  g.clip()
  for (let t = 0; t < 2; t++) {
    g.fillStyle = t ? '#bd4833' : '#224e7a'
    for (let x = -73 + t * 47; x < 1085; x += 94) {
      for (let y of [660, 998]) {
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + 18, y + 23)
        g.lineTo(x + 49, y + 23)
        g.lineTo(x + 31, y)
        g.fill()
      }
    }
  }
  g.restore()
  label('Haven Ridge', 472, 845, 'italic 116px Georgia,serif', '#324654')
  label('I  04    /    25 184', 456, 940, '42px monospace', '#845a3c')
  g.fillStyle = '#64816a'
  g.fillRect(833, 707, 140, 149)
  label('12', 902, 779, 'bold 78px Georgia,serif')
  g.strokeStyle = '#38393c'
  g.lineWidth = 4
  for (let r of [49, 60]) {
    g.beginPath()
    g.arc(809, 799, r, 0, Math.PI * 2)
    g.stroke()
  }
  const inkMap = new T.CanvasTexture(image)
  inkMap.anisotropy = 4
  return inkMap
}

const paint = 0x2e5d50,
  rim = 0x436c5e,
  brass = 0xc0924f,
  bolt = 0xa5a79e,
  inset = 0x162d2c,
  red = 0xc33119,
  ember = 0xe84b29
function roundHead(B, x, y, z, r, w, axis, color, m, corners = 10) {
  const point = (a, t, R) =>
    axis
      ? [x + t, y + R * Math.sin(a), z + R * Math.cos(a)]
      : [x + R * Math.cos(a), y + R * Math.sin(a), z + t]
  for (let j = 0; j < corners; j++) {
    const a = (2 * Math.PI * j) / corners,
      b = a + (2 * Math.PI) / corners
    B.quad(point(a, 0, r), point(b, 0, r), point(b, w * 0.79, r), point(a, w * 0.79, r), color, m)
    B.quad(
      point(a, w * 0.79, r),
      point(b, w * 0.79, r),
      point(b, w, 0.77 * r),
      point(a, w, 0.77 * r),
      color,
      m,
    )
    const p = point(0, w, 0)
    B.quad(point(a, w, 0.77 * r), point(b, w, 0.77 * r), p, p, color, m)
  }
}
export function postboxShape() {
  const B = new Batch()
  const radius = 0.138,
    axis = 1.283
  const band = (i, z, r = radius) => {
    if (i < 0) return [-r, flap.y, z]
    if (i > 20) return [r, flap.y, z]
    const a = ((i - 10) * Math.PI) / 20
    return [Math.sin(a) * r, axis + Math.cos(a) * r, z]
  }
  function roll(a, b, r, t, col, m) {
    for (let i = -1; i <= 20; i++) {
      B.quad(band(i, a, r), band(i + 1, a, r), band(i + 1, b, t), band(i, b, t), col, m)
    }
  }
  function cap(z, r, col, m) {
    const anchor = [0, flap.y, z]
    for (let i = -1; i <= 20; i++) B.quad(band(i, z, r), band(i + 1, z, r), anchor, anchor, col, m)
  }
  // Deep steel shell, double-folded lip at both ends.
  roll(-0.123, 0.451, radius, radius, paint, 1)
  roll(-0.118, 0.456, 0.132, 0.132, inset, 2)
  for (let z of [-0.118, 0.094, 0.407, 0.443]) {
    roll(z - 0.009, z - 0.006, radius, 0.142, rim, 1)
    roll(z - 0.006, z + 0.004, 0.142, 0.142, rim, 1)
    roll(z + 0.004, z + 0.008, 0.142, radius, paint, 1)
  }
  cap(-0.123, radius, paint, 1)
  cap(-0.118, 0.132, 0x0c1714, 2)
  roll(0.451, 0.458, radius, 0.132, rim, 1)
  B.box(0, 1.13, 0.166, 0.278, 0.015, 0.581, 0x23473c, 1)
  // The door pivots on two turned brass pins.
  cap(0.459, 0.14, 0x315148, 11)
  cap(0.469, 0.139, paint, 11)
  roll(0.451, 0.467, 0.147, 0.147, rim, 11)
  roll(0.467, 0.471, 0.147, 0.139, rim, 11)
  roll(0.451, 0.456, 0.147, 0.141, 0x456154, 11)
  roll(0.469, 0.472, 0.114, 0.113, 0x385748, 11)
  B.box(0, 1.131, 0.464, 0.294, 0.013, 0.016, paint, 11)
  for (const s of [-1, 1]) {
    roundHead(B, s * 0.086, 1.133, 0.463, 0.012, s * 0.066, true, brass, 3)
    roundHead(B, s * 0.152, 1.133, 0.463, 0.008, s * 0.005, true, bolt, 3)
    B.box(s * 0.111, 1.147, 0.474, 0.031, 0.041, 0.006, 0x8e6431, 13)
    roundHead(B, s * 0.111, 1.156, 0.476, 0.004, 0.004, false, bolt, 13, 7)
  }
  // Lettering, pressed handle and spring.
  B.box(0, 1.253, 0.472, 0.193, 0.064, 0.005, brass, 13)
  B.quad(
    [-0.095, 1.222, 0.476],
    [0.095, 1.222, 0.476],
    [0.095, 1.284, 0.476],
    [-0.095, 1.284, 0.476],
    0xffffff,
    15,
  )
  for (const s of [-1, 1]) {
    roundHead(B, s * 0.086, 1.252, 0.476, 0.004, 0.003, false, brass, 13, 7)
    B.box(s * 0.039, 1.372, 0.482, 0.016, 0.047, 0.022, brass, 13)
    roundHead(B, s * 0.039, 1.357, 0.493, 0.004, 0.003, false, bolt, 13, 7)
  }
  B.box(0, 1.393, 0.496, 0.098, 0.012, 0.037, 0x916a39, 13)
  B.box(0, 1.396, 0.514, 0.099, 0.011, 0.014, 0xdbad67, 13)
  B.box(0, 1.426, 0.392, 0.037, 0.008, 0.111, bolt, 3)
  B.box(0, 1.416, 0.455, 0.033, 0.027, 0.012, brass, 3)
  roundHead(B, 0, 1.412, 0.464, 0.006, 0.007, false, bolt, 3)

  for (let s of [-1, 1]) {
    for (let z of [-0.095, 0.076, 0.333, 0.422]) {
      roundHead(B, 0.138 * s, 1.149, z, 0.0053, s * 0.0035, true, bolt, 3, 7)
    }
    B.box(0.14 * s, 1.224, 0.266, 0.012, 0.092, 0.282, 0xd7bc83, 3)
    const x = s * 0.147,
      z = 0.266 + 0.136 * s,
      w = 0.266 - 0.136 * s
    B.quad([x, 1.183, z], [x, 1.183, w], [x, 1.265, w], [x, 1.265, z], 0xffffff, 4)
    for (let t of [-1, 1]) roundHead(B, x, 1.222, 0.266 + 0.127 * t, 0.0051, s * 0.004, true, brass, 3, 7)
  }
  // Red semaphore. The offset from the wall leaves clearance for the handle.
  B.box(0.146, 1.241, 0.036, 0.016, 0.096, 0.076, 0x214b42, 1)
  roundHead(B, 0.15, 1.25, 0.034, 0.034, 0.015, true, inset, 2)
  B.box(0.167, 1.371, 0.034, 0.009, 0.292, 0.03, red, 21)
  B.box(0.167, 1.472, 0.082, 0.012, 0.094, 0.117, ember, 21)
  B.box(0.167, 1.472, 0.144, 0.014, 0.097, 0.009, red, 21)
  B.box(0.167, 1.518, 0.081, 0.014, 0.009, 0.128, 0xd24d24, 21)
  roundHead(B, 0.17, 1.25, 0.034, 0.024, 0.009, true, brass, 3)
  roundHead(B, 0.18, 1.25, 0.034, 0.012, 0.006, true, bolt, 3, 6)
  // A bundle just slips through the gap. Keep a visible thickness on
  // the paper edges and stack the envelopes at slightly different angles.
  for (let i = 0; i < 5; i++) {
    const h = 1.14 + i * 0.0052,
      z = 0.328 - 0.008 * i
    B.origin(0.019 * Math.sin(4 * i), h, z, 0.071 * Math.cos(2.38 * i))
    B.box(0, 0, 0, 0.214, 0.005, 0.124, i % 2 ? 0xdbc7a3 : 0xeee1bc, 32)
    B.quad(
      [-0.106, 0.003, 0.06],
      [0.106, 0.003, 0.06],
      [0.106, 0.003, -0.06],
      [-0.106, 0.003, -0.06],
      0xffffff,
      36,
    )
  }
  return B.build()
}

export function ruralPost() {
  uni('gateBulbs', new T.Vector4(...gateBulbs()))
  uni('postInk', enamel())
  uni('delivery', new T.Vector3())
  const material = shader(
    `
 attribute vec4 tint;
 uniform vec3 delivery;
 varying vec3 local;
 varying vec4 pigment;
 varying vec2 printUV;
 vec2 turnPair(vec2 p,vec2 h,float t){
    float u=cos(t),v=sin(t);
    return h+mat2(u,v,-v,u)*(p-h);
 }
 void main(){
   vec3 a=position;
   float layer=floor(tint.w/10.);
   if(layer==1.)a.yz=turnPair(a.yz,vec2(${flap.y},${flap.z}),delivery.x);
   if(layer==2.)a.yz=turnPair(a.yz,vec2(1.25,.034),delivery.y);
   if(layer==3.){
     a.z+=delivery.z;
     a.y-=.037*max(.0,a.z-.463);
   }
   local=a;
   pigment=vec4(tint.rgb,mod(tint.w,10.));
   printUV=uv;
   vec3 world=(modelMatrix*vec4(a,1.)).xyz;
   project(world);
 }`,
    `
 uniform sampler2D postInk;
 uniform mat4 modelMatrix;
 varying vec3 local;
 varying vec4 pigment;
 varying vec2 printUV;
 void main(){
  int m=int(pigment.w+.5);
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 ray=normalize(vPos);
  if(dot(n,ray)>0.)n=-n;
  vec3 c=pigment.rgb;
  vec2 uv=printUV;
  if(m>3){
    uv.y=m==4?.711+uv.y*.284:m==5?.375+.324*uv.y:.009+.341*uv.y;
    c=texture2D(postInk,uv).rgb;
  }
  vec2 st=local.xy+vec2(.937,.693)*local.z;
  float tarnish=noise(71.*st),age=noise(238.*st.yx);
  float fleck=noise(st*911.);
  float scraped=smoothstep(.56,.868,tarnish*age)*smoothstep(.566,.94,fleck);
  c*=.932+.083*age+.081*fleck-.108*storm;
  if(m==1)c=mix(c,vec3(.71,.67,.574),scraped*.84);
  float k=clamp(dot(n,sun),0.,1.);
  float f=.723+.174*n.y+.285*k;
  vec3 col=lit(c)*f;
  if(m!=6&&m!=2){
    vec3 reflection=reflect(ray,n);
    float sheen=pow(max(0.,1.+dot(n,ray)),3.);
    float gloss=pow(max(0.,dot(reflection,sun)),mix(29.,186.,age));
    float alloy=(m==3||m==5)?1.:.56;
    float strength=.066+.474*sheen;
    col+=mix(vec3(.353,.279,.141),vec3(.628,.721,.818),smoothstep(-.137,.43,reflection.y))
      *strength*alloy*(.172+.828*day);
    col+=vec3(1.,.942,.796)*day*(1.-storm)*gloss*alloy*.419;
  }
  float inner=1.-smoothstep(.401,.471,local.z);
  if(m==2||m==6)col*=1.-inner*.571;
  vec3 warm=vec3(1.,.694,.39)*(.113+.65*(1.-day));
  vec3 lamp=vec3(.639,1.753,-.275)-local;
  col+=warm*c*(.161+max(.0,dot(n,normalize(mat3(modelMatrix)*lamp))))/(.619+dot(lamp,lamp));
  finish(atmos(col*mix(.087,1.,direct(vPos)),vPos),1.);
 }`,
  )
  const model = mesh(postboxShape(), material, 0)
  model.userData.rigidRadius = 1.192
  model.userData.kind = 'post'
  model.position.set(postOrigin.x, postHeight(), postOrigin.z)
  model.rotation.y = gateAngle
  return (p, t) => {
    model.visible =
      Math.abs(p.x - postOrigin.x) < 78 &&
      Math.abs(p.z - postOrigin.z) < 78 &&
      Math.abs(p.y - model.position.y) < 78
    if (!model.visible) return
    const part = lidAt(t)
    const spring = Math.sin(23.7 * (t - mail.changed)) * Math.max(0, 1 - (t - mail.changed) / 0.808)
    const tilt = part * 1.609 + spring * 0.047 * part
    const flag = mail.read ? -1.63 * smooth(0.03, 0.546, t - mail.received) : 0
    U.delivery.value.set(tilt, flag, smooth(0.681, 1, part) * 0.179)
  }
}
