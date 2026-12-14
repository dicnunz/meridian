import * as T from 'three'
import { Batch } from './objects.js'
import { mesh, shader, uni, U } from './render.js'
import { homeLight } from './farm.js'
import { tractor as m, distanceBetweenAxles as axles, eyeLevel } from './tiller.js'
import { wrap } from './land.js'
const tau = 2 * Math.PI
const black = 0x101111,
  copper = 0xc17741,
  red = 0xa42c1d,
  cream = 0xe9dcb3,
  orange = 0xffae39,
  graphite = 0x394143,
  carbon = 0x232525
const metal = 0x8e999b,
  bronze = 0xb57e4e,
  tyre = 0x222322,
  dust = 0x303230
const sides = [-1, 1]

// The dial faces are painted once, with live needles in their own shader.
function plates() {
  uni('implementPose', new T.Vector4())
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 768
  const g = c.getContext('2d')
  g.textAlign = 'center'
  for (let i = 0; i < 2; i++) {
    g.save()
    g.translate(256 + 512 * i, 256)
    g.fillStyle = '#131818'
    g.fillRect(-256, -256, 512, 512)
    for (let [r, col] of [
      [247, '#3d4040'],
      [240, '#cab698'],
      [235, '#16221f'],
      [204, '#20292b'],
    ]) {
      g.beginPath()
      g.arc(0, 0, r, 0, tau)
      g.fillStyle = col
      g.fill()
    }
    const ticks = i === 0 ? 50 : 30
    for (let j = 0; j <= ticks; j++) {
      const a = 2.23 + (5.0 * j) / ticks
      const x = Math.cos(a),
        y = Math.sin(a)
      const major = j % 5 === 0
      const hot = i === 1 && j > 24
      g.strokeStyle = hot ? '#e55832' : '#e2d6b8'
      g.lineWidth = major ? 6 : 3.2
      g.beginPath()
      g.moveTo(x * 224, y * 224)
      g.lineTo(x * (major ? 192 : 207), y * (major ? 192 : 207))
      g.stroke()
      if (major) {
        g.fillStyle = hot ? '#ec7243' : '#f2ede1'
        g.font = '600 33px monospace'
        g.fillText(String(j), x * 157, y * 157 + 11)
      }
    }
    g.fillStyle = '#e4d5ae'
    g.font = '600 27px monospace'
    g.fillText(i === 0 ? 'KM/H' : 'RPM ×100', 0, 98)
    g.font = 'italic bold 39px Georgia'
    g.fillText('Briar', 0, -58)
    g.fillStyle = '#98a7a3'
    g.font = '19px monospace'
    g.fillText('MERIDIAN', 0, 179)
    g.restore()
  }
  g.fillStyle = '#d6c8aa'
  g.fillRect(0, 512, 1024, 256)
  g.fillStyle = '#932619'
  g.fillRect(8, 520, 1008, 240)
  g.fillStyle = '#f7e6bc'
  g.font = 'italic bold 160px Georgia'
  g.fillText('Briar', 364, 705)
  g.font = 'bold 146px monospace'
  g.fillText('28', 786, 700)
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  uni('dialPlate', tex)
  uni('tiller', new T.Vector3())
}
function finish() {
  return shader(
    `
    attribute vec4 tint;
    varying vec4 pigment;
    varying vec2 st;
    varying vec3 local;
    void main(){
      pigment=tint;
      st=uv;
      local=position;
      project((modelMatrix*vec4(position,1.)).xyz);
    }`,
    homeLight +
      `
    varying vec4 pigment;
    varying vec2 st;
    varying vec3 local;
    uniform sampler2D dialPlate,asphalt_02;
    uniform vec3 tiller;
    void main(){
      float id=floor(pigment.w+.5);
      vec3 c=pigment.rgb;
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 view=normalize(vPos);
      if(dot(n,view)>.0)n=-n;
      vec3 ray=reflect(view,n);
      float sky=smoothstep(-.23,.61,ray.y);
      float fresnel=pow(1.-clamp(abs(dot(n,view)),.0,1.),3.);
      float rim=pow(max(.0,dot(ray,sun)),57.);
      float diffuse=.71+.36*max(.0,dot(n,sun))+.093*n.y;
      vec3 glow=vec3(.0);
      if(id==4.||id==5.){
        vec2 d=st-.5;
        if(length(d)>.489)discard;
        float q=id==4.?tiller.x:tiller.y;
        vec2 tex=vec2(st.x*.5+.5*(id-4.),st.y*.66666+.33333);
        c=texture2D(dialPlate,tex).rgb;
        float a=2.23+5.*clamp(q,.0,1.);
        vec2 v=vec2(cos(a),-sin(a));
        vec2 s=vec2(dot(v,d),dot(vec2(-v.y,v.x),d));
        float line=1.-smoothstep(.006,.011,abs(s.y)+.009*s.x);
        line*=1.-step(.407,s.x)-step(s.x,-.07);
        c=mix(c,vec3(1.,.296,.067),line);
        c=mix(c,vec3(.74,.61,.47),1.-smoothstep(.029,.036,length(d)));
        float reflection=(.28+.72*sky)*(.13+fresnel*.35);
        finish(c*(.72+.27*day)+air(ray)*reflection,1.);
        return;
      }
      if(id==6.)c=texture2D(dialPlate,vec2(.002+st.x*.996,.003+st.y*.326)).rgb;
      float grain=texture2D(asphalt_02,st*1.3).r-.42;
      float grit=noise(local.xz*5.+local.yy*7.)+.47*grain;
      if(id==3.){
         // Raised rubber and compacted earth on the lugs.
         c*=.73+grain*.461+.211*grit;
         c=mix(c,vec3(.194,.159,.125),smoothstep(.61,.85,grit)*.54);
         c+=.035*rim+.029*sky*fresnel;
      }else if(id==7.){
         glow=c*(.29+1.25*(1.-day));
         if(tiller.z>.5)glow+=c*.64;
      }else if(id==8.){
         float stepLine=abs(fract(st.x*63.)-.5);
         c*=.24+.76*smoothstep(.32,.41,stepLine);
      }else{
         float iron=id==2.?1.:.0;
         c*=.979+.106*grain;
         vec3 reflection=mix(vec3(.191,.192,.109),air(ray),sky);
         if(iron>.5)c=mix(c,reflection,.41+.33*fresnel);
         else c=mix(c,reflection,(.05+.21*fresnel)*(.26+.74*sky));
         c+=rim*(.24+.44*iron);
         float wear=smoothstep(.82,.95,grit)*(1.-smoothstep(-.27,.866,local.y));
         c=mix(c,vec3(.302,.2,.103),wear*.41);
      }
      c*=diffuse;
      float shade=direct(vPos);
      vec3 pos=vPos+eye;
      if(abs(pos.x-40.)<9.&&abs(pos.z-home+76.)<14.)homestead(pos,c,glow,shade,.0);
      if(tiller.z>.5)glow+=c*vec3(.19,.132,.063)*exp(-length(vPos)*.644)*(1.-day);
      finish(atmos(lit(c)*shade+glow,vPos),1.);
    }`,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}

function revolve(B, ring, col, m, n = 32) {
  function point(a, [x, r]) {
    return [x, r * Math.cos(a), r * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    let a = (tau * i) / n,
      b = (tau * (i + 1)) / n
    let shade = 0.93 + 0.049 * Math.cos(a * 7)
    for (let j = 1; j < ring.length; j++) {
      let [f, g] = [ring[j - 1], ring[j]]
      B.quad(
        point(a, f),
        point(b, f),
        point(b, g),
        point(a, g),
        col,
        m,
        (f[1] * tau) / n,
        Math.hypot(g[0] - f[0], g[1] - f[1]),
        shade,
      )
    }
  }
}
const rearRadius = 0.832,
  frontRadius = 0.526
function tire(front) {
  const B = new Batch(),
    r = front ? frontRadius : rearRadius,
    w = front ? 0.14 : 0.221,
    hub = r * 0.53
  const n = front ? 26 : 36
  for (let t of sides) {
    revolve(
      B,
      [
        [0, 0.951 * r],
        [0.686 * w * t, 0.942 * r],
        [w * t, 0.904 * r],
        [1.076 * w * t, 0.769 * r],
        [1.03 * w * t, 0.61 * r],
        [w * t, hub],
      ],
      tyre,
      3,
      n,
    )
    revolve(
      B,
      [
        [w * t, hub],
        [1.07 * w * t, hub],
        [1.08 * w * t, hub * 0.927],
        [0.76 * w * t, hub * 0.872],
        [0.62 * w * t, hub * 0.411],
        [0.841 * w * t, hub * 0.36],
        [0.85 * w * t, 0.0],
      ],
      cream,
      1,
      24,
    )
    revolve(
      B,
      [
        [0.873 * w * t, 0.155 * r],
        [1.181 * w * t, 0.153 * r],
        [1.221 * w * t, 0.116 * r],
        [1.221 * w * t, 0],
      ],
      red,
      1,
      16,
    )
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8
      B.box(
        t * w * 0.82,
        0.237 * r * Math.sin(a),
        0.237 * r * Math.cos(a),
        0.097 * r,
        0.046 * r,
        0.046 * r,
        graphite,
        2,
      )
    }
  }
  // Herringbone tire profile. Each lug follows the round shoulder of
  // the tire over two radial strips, with a short overhang at the edge.
  for (let s of sides)
    for (let j = 0; j < 16; j++) {
      const a = ((j + (s > 0 ? 0.48 : 0)) * tau) / 16
      const tread = (t, u, top) => {
        let angle = a + 0.244 * t + u * 0.048
        let h = (top ? 1 : 0.938) - 0.087 * t * t * t
        return [s * w * t, h * r * Math.cos(angle), h * r * Math.sin(angle)]
      }
      for (let k = 0; k < 2; k++) {
        const a = k * 0.531,
          b = a + 0.537
        B.quad(tread(a, -1, 1), tread(a, 1, 1), tread(b, 1, 1), tread(b, -1, 1), dust, 3, 0.105, w * 0.5)
        for (let p of sides) {
          B.quad(tread(a, p, 1), tread(a, p, 0), tread(b, p, 0), tread(b, p, 1), tyre, 3, 0.073, w * 0.5)
        }
      }
      for (let t of [0, 1.068]) {
        B.quad(tread(t, -1, 0), tread(t, 1, 0), tread(t, 1, 1), tread(t, -1, 1), tyre, 3, 0.09, 0.07)
      }
    }
  return B.build()
}

function cab() {
  let B = new Batch()
  // Power train, gearbox, differential, draw bar.
  B.box(0, 0.677, 0.996, 0.623, 0.319, 3.244, graphite)
  B.box(0, 0.677, -0.624, 0.353, 0.121, 0.696, graphite)
  B.tube(0, 0.56, -0.879, 0.046, 0.307, metal, 2, 9)
  B.box(0, 0.81, 0, 1.95, 0.216, 0.213, graphite)
  B.box(0, 0.926, 0.384, 1.328, 0.096, 1.77, graphite)
  B.box(0, 0.857, 1.636, 0.744, 0.728, 1.876, carbon)
  B.box(0, 0.99, 2.366, 0.417, 0.722, 0.664, graphite)
  B.box(0, 0.514, axles, 1.701, 0.112, 0.137, graphite)
  B.box(0, 1.321, 1.778, 0.872, 0.416, 2.051, red, 1)
  B.box(0, 1.37, 2.762, 0.833, 0.254, 0.111, red, 1)
  B.box(0, 1.189, 2.809, 0.737, 0.634, 0.094, metal, 8)
  B.box(0, 1.178, 2.856, 0.641, 0.043, 0.034, cream, 1)
  B.box(0, 1.171, 2.889, 0.159, 0.158, 0.036, copper, 2)
  B.box(0, 0.783, 2.817, 1.258, 0.146, 0.258, graphite)
  B.box(0, 0.717, 2.979, 0.809, 0.171, 0.168, metal, 2)
  for (let i = -3; i <= 3; i++) B.box(i * 0.118, 0.661, 3.003, 0.103, 0.31, 0.24, 0x454542)
  const round = (s, a, z) => [s * (0.346 + 0.094 * Math.cos(a)), 1.529 + 0.103 * Math.sin(a), z]
  for (let s of sides) {
    for (let i = 0; i < 9; i++) {
      let a = (i * tau) / 36,
        b = ((i + 1) * tau) / 36
      B.quad(
        round(s, a, 0.76),
        round(s, a, 2.811),
        round(s, b, 2.811),
        round(s, b, 0.76),
        red,
        1,
        2.05,
        0.026,
        0.94 + 0.122 * Math.cos(a),
      )
      B.quad(
        round(s, a, 2.812),
        round(s, b, 2.812),
        [s * 0.345, 1.528, 2.812],
        [s * 0.345, 1.528, 2.812],
        red,
      )
    }
    B.box(s * 0.441, 1.412, 1.789, 0.015, 0.056, 2.031, cream)
    B.box(s * 0.437, 1.337, 1.789, 0.016, 0.022, 2.032, orange)
    B.box(s * 0.441, 1.436, 1.656, 0.036, 0.289, 1.017, red)
    const corner = (u, v) => [s * 0.462, 1.436 + 0.115 * v, 1.655 - s * u * 0.457]
    B.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), cream, 6)
    B.box(s * 0.481, 1.323, 2.617, 0.136, 0.09, 0.081, graphite)
    B.box(s * 0.563, 1.401, 2.635, 0.222, 0.223, 0.161, graphite)
    B.box(s * 0.564, 1.401, 2.731, 0.197, 0.2, 0.038, 0xffe3aa, 7)
    B.box(s * 0.426, 0.878, 1.508, 0.163, 0.317, 1.248, red)
    B.box(s * 0.469, 0.887, 1.568, 0.116, 0.243, 1.119, graphite)
    for (let i = 0; i < 9; i++) {
      B.box(s * 0.544, 0.888, 1.111 + i * 0.117, 0.049, 0.272, 0.049, metal, 2)
      B.tube(s * 0.443, 0.978, 1.111 + i * 0.117, 0.047, 0.118, red, 1, 8)
      B.box(s * 0.461, 1.254, 1.012 + i * 0.077, 0.017, 0.108, 0.023, carbon)
    }
    B.beam([s * 0.567, 0.781, 0.611], [s * 0.57, 0.512, 1.945], 0.046, metal, 2)
    B.beam([s * 0.576, 0.512, 1.938], [s * 0.728, 0.518, axles], 0.039, metal, 2)
    B.box(s * 0.618, 0.827, 0.426, 0.084, 0.724, 1.53, red, 1)
    for (let n = 0; n < 10; n++) B.box(s * 0.51, 0.982, 0.459 + 0.034 * n, 0.279, 0.019, 0.013, metal)
    B.box(s * 0.794, 0.633, 0.986, 0.481, 0.057, 0.321, graphite)
    B.box(s * 0.846, 0.369, 1.016, 0.349, 0.061, 0.24, graphite)
    B.box(s * 0.737, 0.49, 0.998, 0.041, 0.442, 0.082, carbon)
    // Arched wheel guards and the grab bars sit over the full suspension travel.
    const shape = (a, u) => [s * u, 0.822 + 0.945 * Math.cos(a), 0.958 * Math.sin(a)]
    for (let i = 0; i < 17; i++) {
      const a = -1.23 + i * 0.127,
        b = a + 0.127
      B.quad(shape(a, 0.6), shape(a, 1.196), shape(b, 1.196), shape(b, 0.6), red, 1, 0.59, 0.116)
      for (let t of [0.624, 1.178]) B.beam(shape(a, t), shape(b, t), 0.043, red, 1)
      B.quad(shape(a, 0.621), shape(b, 0.621), [0.621 * s, 0.815, 0], [0.621 * s, 0.815, 0], red, 1)
    }
    B.box(s * 0.967, 1.346, -0.902, 0.263, 0.109, 0.079, 0xd53318, 7)
    B.box(s * 0.967, 1.494, -0.801, 0.188, 0.08, 0.112, orange)
    B.box(s * 0.614, 1.229, -0.383, 0.065, 0.784, 0.097, metal, 2)
    B.tube(s * 0.669, 1.478, -0.451, 0.031, 0.464, graphite, 0, 8)
    B.tube(s * 0.669, 1.921, -0.451, 0.047, 0.131, black, 0, 8)
    B.beam([s * 0.669, 1.914, -0.451], [s * 0.669, 1.914, -0.018], 0.041, metal, 2)
    B.tube(s * 0.669, 1.773, -0.016, 0.032, 0.161, metal, 2, 8)
    // Linkage arms at the rear.
    B.beam([s * 0.37, 0.624, -0.156], [s * 0.568, 0.431, -0.994], 0.095, graphite)
    B.beam([s * 0.42, 0.956, -0.348], [s * 0.489, 0.514, -0.732], 0.056, metal, 2)
  }
  B.box(0, 1.541, 1.781, 0.701, 0.179, 2.048, red, 1)
  B.box(0, 1.637, 1.711, 0.061, 0.018, 1.894, metal, 2)
  B.tube(0, 1.643, 1.517, 0.117, 0.038, graphite, 0, 20)
  B.tube(0, 1.68, 1.517, 0.103, 0.018, metal, 2, 20)
  // Exhaust behind the left headlamp and intake cap opposite it.
  B.tube(0.257, 1.621, 2.293, 0.064, 1.038, graphite, 0, 14)
  B.tube(0.257, 1.759, 2.293, 0.087, 0.631, 0x453a34, 0, 16)
  for (let y of [1.629, 1.761, 2.368, 2.595]) B.tube(0.257, y, 2.293, 0.095, 0.043, metal, 2, 14)
  B.tube(0.257, 2.659, 2.293, 0.052, 0.003, black, 0, 12)
  B.tube(-0.233, 1.623, 2.19, 0.052, 0.258, carbon)
  B.tube(-0.233, 1.852, 2.19, 0.114, 0.123, graphite, 0, 16)
  B.tube(-0.233, 1.97, 2.19, 0.131, 0.039, carbon, 0, 16, 0.1)
  return B
}

function cockpit(B) {
  B.box(0, 1.231, 0.73, 0.822, 0.788, 0.194, red, 1)
  B.box(0, 1.436, 0.624, 0.761, 0.357, 0.048, 0x242b2b)
  for (let t of sides) {
    const x = t * 0.163
    B.box(x, 1.455, 0.59, 0.283, 0.271, 0.036, graphite)
    const corner = (u, v) => [x - 0.13 * u, 1.46 + 0.13 * v, 0.562]
    B.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), cream, t > 0 ? 4 : 5)
    B.tube(t * 0.38, 1.621, 0.752, 0.028, 0.043, bronze, 2, 8)
    B.box(t * 0.316, 1.168, 0.57, 0.07, 0.29, 0.11, carbon)
    B.box(t * 0.316, 1.169, 0.51, 0.024, 0.267, 0.013, metal, 2)
    B.box(t * 0.263, 1.265, 0.586, 0.08, 0.023, 0.043, t > 0 ? orange : cream, 7)
    B.box(t * 0.281, 1.119, 0.221, 0.061, 0.269, 0.071, carbon)
    B.box(t * 0.28, 1.236, 0.197, 0.152, 0.063, 0.134, graphite)
    for (let a of sides) B.box(t * 0.28 + a * 0.026, 1.27, 0.163, 0.017, 0.009, 0.063, metal)
    B.box(t * 0.33, 1.256, -0.189, 0.073, 0.119, 0.394, 0x3d332b, 3)
  }
  B.beam([0, 1.31, 0.641], [0, 1.602, 0.466], 0.066, graphite)
  B.tube(0, 0.927, -0.098, 0.141, 0.211, graphite, 0, 14)
  B.box(0, 1.176, -0.067, 0.718, 0.127, 0.557, 0x443329, 3)
  B.box(0, 1.402, -0.341, 0.711, 0.518, 0.125, 0x473c36, 3)
  B.box(0, 1.371, -0.418, 0.461, 0.289, 0.057, red, 1)
  B.box(0, 1.001, -0.456, 0.236, 0.188, 0.226, metal)
  B.beam([-0.389, 0.983, 0.359], [-0.427, 1.441, 0.162], 0.033, metal, 2)
  B.tube(-0.426, 1.403, 0.169, 0.054, 0.086, carbon, 3, 11, 0.053)
  B.tube(-0.426, 1.483, 0.169, 0.05, 0.016, cream, 0, 11, 0.03)
}
function wheel() {
  const B = new Batch()
  for (let i = 0; i < 40; i++) {
    const at = (a) => [0.247 * Math.cos(a), 0, 0.247 * Math.sin(a)]
    let a = (tau * i) / 40
    B.beam(at(a), at(a + tau / 40), 0.034, 0x232321, 3)
    if (i % 10 === 0) B.beam([0, -0.035, 0], at(a), 0.031, metal, 2)
  }
  B.tube(0, -0.062, 0, 0.061, 0.079, carbon, 0, 18)
  B.tube(0, 0.017, 0, 0.044, 0.019, red, 1, 18)
  B.tube(0, 0.035, 0, 0.018, 0.006, cream, 1, 12)
  return B.build()
}

const orientation = new T.Euler(),
  base = new T.Matrix4(),
  local = new T.Matrix4(),
  turn = new T.Matrix4(),
  driver = new T.Vector3()
export function farming() {
  plates()
  const mat = finish()
  function piece(geo) {
    const o = mesh(geo, mat, 1)
    o.userData.always = true
    o.userData.kind = 'tractor'
    o.layers.enable(1)
    o.matrixAutoUpdate = false
    return o
  }
  const B = cab()
  cockpit(B)
  const body = piece(B.build()),
    wheelRing = piece(wheel())
  const wheels = [false, true].flatMap((front) => {
    const geo = tire(front)
    return sides.map((t) => ({ front, t, model: piece(geo) }))
  })
  function place(model, pose) {
    model.matrix.multiplyMatrices(base, pose)
    model.matrixWorldNeedsUpdate = true
  }
  return (p, t, fast) => {
    const active = p.mode === 'tractor'
    const d = Math.hypot(wrap(p.x - m.x), p.z - m.z, p.y - m.y)
    body.visible = d < (fast ? 67 : 156)
    wheelRing.visible = body.visible && d < 40
    for (let { model } of wheels) model.visible = body.visible
    U.implementPose.value.set(m.x, m.z, Math.sin(m.heading), -Math.cos(m.heading))
    if (!body.visible) return
    const rpm = active ? 0.232 + m.load * 0.597 + 0.012 * Math.sin(t * 32) : 0
    U.tiller.value.set(active ? Math.abs(p.v) * 0.072 : 0, rpm, active ? 1 : 0)
    orientation.set(-m.slope, Math.PI - m.heading, m.lean, 'YXZ')
    base.makeRotationFromEuler(orientation).setPosition(m.x, m.y, m.z)
    body.matrix.copy(base)
    body.matrixWorldNeedsUpdate = true
    const a = active ? 0.654 * clampSteer(p.v) : 0.654
    local.makeRotationX(-0.589).multiply(turn.makeRotationY(-m.steer * 2.72))
    local.setPosition(0, 1.601, 0.466)
    place(wheelRing, local)
    for (let { front, t: side, model } of wheels) {
      const r = front ? frontRadius : rearRadius
      local.makeRotationY(front ? -a * m.steer : 0)
      local.multiply(turn.makeRotationX(m.rotation / r))
      const x = side * (front ? 0.831 : 0.905)
      local.setPosition(x, r + (front ? x * (m.pivot || 0) : 0), front ? axles : 0)
      place(model, local)
    }
    if (active) {
      driver.set(0, eyeLevel + m.bounce, 0).applyMatrix4(base)
      U.eye.value.copy(driver)
    }
  }
}
function clampSteer(v) {
  return Math.max(0.43, Math.min(1, 6 / Math.max(Math.abs(v), 0.2)))
}
