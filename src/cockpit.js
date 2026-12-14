import { rainy } from './tempest.js'
import * as T from 'three'
import { angleAt, pedalPosition } from './pedals.js'
import { drivingHands } from './motoring.js'
import { hub, tilt, rimRadius } from './grip.js'
import { shader, mesh, uni, U } from './render.js'
import { autoColours } from './vehicles.js'
import { Batch } from './objects.js'
import { cluster } from './dash.js'
import { clamp } from './land.js'
const leather = 0x333a40,
  shadow = 0x14191c,
  dark = 0x21282c,
  alloy = 0x89928d,
  rim = 0xb4bab5
const fabric = 0x414545,
  navy = 0x354d5b,
  walnut = 0x79492f,
  stitch = 0xb7ab91

// Millimetre-sized cabin controls stay in the vehicle's local coordinate
// system. This avoids rounding their world positions at the cylinder seam.
function interiorShader() {
  uni('lacquer', new T.Vector3())
  return shader(
    `
  attribute vec4 tint;
  varying vec4 vc;
  varying vec2 st;
  void main(){
    st=uv;
    vc=tint;
    vPos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    depth=gl_Position.w+1.;
    cabinDepth();
  }`,
    `
  varying vec4 vc;
  varying vec2 st;
  uniform vec3 lacquer;
  uniform sampler2D instruments,rearMap,oak_wood_planks;
  void main(){
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    vec3 dir=normalize(vPos);
    if(dot(n,dir)>0.)n=-n;
    vec3 ref=reflect(dir,n);
    float facing=abs(dot(n,dir));
    float fresnel=pow(1.-facing,4.);
    float key=max(.0,dot(n,sun));
    vec3 c=vc.rgb;
    float mat=floor(vc.a+.5);
    float sky=smoothstep(-.32,.71,ref.y);
    float highlights=pow(max(0.,dot(ref,sun)),53.);
    vec3 emission=vec3(.0);
    if(mat==1.||mat==2.){
      vec2 tex=clamp(st,vec2(.002),vec2(.998))*vec2(1.,.5)+vec2(0.,mat==1.?.5:0.);
      vec3 ink=texture2D(instruments,tex).rgb;
      finish(ink*(.96-.17*(1.-day))+(.011+.067*fresnel)*day,1.);return;
    }
    if(mat==3.){
      vec2 q=clamp(st,.0,1.);
      vec3 image=texture2D(rearMap,vec2(1.-q.x,q.y)).rgb;
      float edge=smoothstep(.464,.5,max(abs(q.x-.5),abs(q.y-.5)));
      finish(image*vec3(.82,.89,.97)*(.96-.11*edge)+.031*day,1.);return;
    }
    if(mat==4.){
      c=texture2D(oak_wood_planks,st/.84).rgb*vec3(.85,.78,.68);
      c+=.116*sky+.22*highlights;
    }
    if(mat==5.){
      c=lacquer;
      vec3 env=mix(vec3(.196,.238,.238),air(ref),sky);
      env+=.16*smoothstep(.24,.78,noise(ref.xz*8.+clock*.002));
      c*=.65+.46*key;
      c=mix(c,env,.21+fresnel*.54);
      c+=highlights*vec3(.92,.81,.66);
      if(storm>.62)c+=.21*smoothstep(.79,.88,noise(st*178.));
      finish(lit(c),1.);return;
    }
    if(mat==6.){
      c*=.47+.52*sky+.23*key;
      c+=highlights*.87+fresnel*.21;
    }
    if(mat==7.){
      c*=.94+.12*hash(floor(st*410.));
      c+=.046*sky+fresnel*.056+highlights*.125;
    }
    if(mat==8.)emission=c*(.93-.35*day);
    if(mat==9.)c*=.82+.18*step(.53,fract(st.x*192.));
    float interior=clamp(.95+.31*vPos.y,.51,.99);
    c*=interior*(.76+.28*max(.0,n.y)+.31*key)*(1.-.23*storm);
    c*=mix(vec3(.21,.296,.42),vec3(.99,.996,.977)+vec3(.094,.006,-.146)*gold,day);
    c+=vec3(.036,.061,.066)*exp(-4.*abs(vPos.y+.325))*(1.-day);
    finish(c+emission,1.);
  }`,
  )
}

function bonnet(B, drop = 0) {
  // Shape the hood from longitudinal ribs, with two pressed creases.
  const vertex = (side, t, u) => {
    const a = u * 0.19
    let crease = Math.exp(-68 * (a - 0.74) ** 2)
    return [
      0.338 + side * a * (1 - 0.064 * t),
      -0.361 - drop - 0.142 * t - 0.056 * a * a + 0.027 * crease,
      -1.111 - t * 1.225 + 0.21 * t * a * a,
    ]
  }
  for (let side of [-1, 1]) {
    for (let u = 0; u < 5; u++)
      for (let j = 0; j < 4; j++) {
        let s = j / 4,
          v = s + 0.25
        B.quad(
          vertex(side, s, u),
          vertex(side, v, u),
          vertex(side, v, u + 1),
          vertex(side, s, u + 1),
          navy,
          5,
          0.3,
          0.19,
        )
      }
    B.beam(vertex(side, 0, 4), vertex(side, 1, 4), 0.003, 0x253136)
    B.beam(vertex(side, 0.88, 4.4), vertex(side, 0.99, 4.87), 0.021, rim, 6)
  }
}
function screen(B, x, y, z, w, h, m, tilt = 0) {
  const at = (i, j) => [x + i * w * 0.5, y + j * h * 0.5, z - j * tilt]
  B.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), 0xffffff, m)
}
function beamArc(B, path, n, w, col, m) {
  for (let i = 0; i < n; i++) B.beam(path(i / n), path((i + 1) / n), w, col, m)
}
function interior(B) {
  // Wraparound dash and upper cowl. The driver is seated on the left.
  const lip = (i, v) => {
    let u = i * 2 - 1
    let x = 0.336 + u * 1.01
    let y = -0.264 - 0.054 * u * u + 0.061 * Math.exp(-36 * x * x)
    return [x, y - v * 0.102, -0.933 + 0.172 * u * u + v * 0.302]
  }
  for (let i = 0; i < 64; i++) {
    let s = i / 64,
      t = (i + 1) / 64
    let p = lip(s, 0),
      q = lip(t, 0),
      m = lip(s, 0.47),
      n = lip(t, 0.47),
      r = lip(t, 1),
      l = lip(s, 1)
    let base = (v) => [v[0], -0.744, v[2] + 0.023]
    let back = (v) => [v[0], -0.365, -1.171]
    B.quad(back(p), back(q), q, p, dark, 7, 0.032, 0.29)
    B.quad(p, q, n, m, leather, 7, 0.032, 0.15)
    B.quad(m, n, r, l, leather, 7, 0.032, 0.15, 0.84)
    B.quad(l, r, base(r), base(l), dark, 7, 0.032, 0.36)
    B.beam(p, q, 0.012, shadow)
    B.beam(l, r, 0.011, alloy, 6)
    B.beam(lip(s, 0.82), lip(t, 0.82), 0.0025, stitch)
  }
  B.box(0.346, -0.556, -0.841, 1.967, 0.393, 0.422, shadow)
  B.box(0.347, -0.461, -0.618, 1.925, 0.036, 0.022, walnut, 4)
  B.box(0.347, -0.447, -0.603, 1.925, 0.0021, 0.013, 0x65a8ab, 8)
  B.box(0.34, -0.648, -0.641, 1.86, 0.143, 0.171, leather, 7)
  for (let i = 0; i < 2; i++) {
    let x = i === 0 ? -0.381 : 0.885
    B.box(x, -0.402, -0.598, 0.229, 0.074, 0.048, alloy, 6)
    B.box(x, -0.402, -0.565, 0.217, 0.068, 0.016, shadow)
    for (let j = 0; j < 6; j++) B.box(x, -0.43 + 0.0111 * j, -0.558, 0.215, 0.0044, 0.0085, leather, 6)
    B.box(x, -0.404, -0.548, 0.027, 0.013, 0.018, rim, 6)
  }
  // Instrument binnacle with a raised, double-layer stitched brow.
  const top = (t, front = 0) => {
    let x = (t - 0.5) * 0.47
    return [x, -0.192 - 0.063 * Math.pow(Math.abs(2 * t - 1), 4), -0.847 + front * 0.216]
  }
  for (let i = 0; i < 32; i++) {
    let s = i / 32,
      t = (i + 1) / 32
    let a = top(s, 1),
      b = top(t, 1)
    B.quad(top(s), top(t), b, a, dark, 7, 0.0147, 0.216)
    B.beam(a, b, 0.018, leather, 7)
    B.quad(a, b, [b[0], -0.443, b[2]], [a[0], -0.443, a[2]], shadow)
  }
  B.box(0, -0.325, -0.616, 0.423, 0.163, 0.019, 0x484e4d, 6)
  B.box(0, -0.325, -0.604, 0.409, 0.154, 0.008, 0x071012)
  screen(B, 0, -0.325, -0.598, 0.398, 0.143, 1)
  B.box(0.416, -0.369, -0.622, 0.347, 0.149, 0.062, shadow)
  B.box(0.416, -0.369, -0.586, 0.332, 0.136, 0.019, rim, 6)
  B.box(0.416, -0.369, -0.574, 0.327, 0.131, 0.011, shadow)
  screen(B, 0.416, -0.369, -0.567, 0.31, 0.112, 2)
  for (let i = -3; i <= 3; i++) {
    let x = 0.416 + i * 0.043
    B.box(x, -0.465, -0.58, 0.036, 0.025, 0.048, dark, 7)
    B.box(x, -0.463, -0.553, 0.016, 0.002, 0.003, i === 0 ? 0xff622b : alloy, i % 2 ? 6 : 8)
  }
  for (let i of [-1, 1]) {
    let x = 0.417 + i * 0.119
    B.beam([x, -0.51, -0.59], [x, -0.51, -0.535], 0.035, leather, 7)
    B.box(x, -0.51, -0.53, 0.032, 0.032, 0.007, rim, 6)
    B.box(x, -0.51, -0.526, 0.026, 0.026, 0.006, dark)
  }
  // A-pillars, roof seal, window sills, door latches and armrests.
  for (let k of [-1, 1]) {
    let x = 0.34 + k * 0.938,
      topX = 0.34 + k * 0.833
    const low = [x, -0.342, -1.114],
      high = [topX, 0.369, -0.298]
    B.beam(low, high, 0.079, fabric, 7)
    B.beam([x - k * 0.052, -0.342, -1.114], [topX - k * 0.052, 0.369, -0.298], 0.019, shadow)
    B.beam([topX, 0.374, -0.31], [topX, 0.374, 1.01], 0.102, fabric, 7)
    B.box(x, -0.666, 0.13, 0.125, 0.817, 1.86, leather, 7)
    B.box(x, -0.261, 0.088, 0.139, 0.052, 1.77, dark, 7)
    B.box(x, -0.234, 0.079, 0.106, 0.013, 1.71, rim, 6)
    B.box(x - k * 0.069, -0.388, 0.094, 0.02, 0.085, 1.57, walnut, 4)
    B.box(x - k * 0.082, -0.421, 0.08, 0.011, 0.003, 1.52, 0x538587, 8)
    B.box(x - k * 0.074, -0.492, -0.127, 0.034, 0.071, 0.23, shadow)
    B.box(x - k * 0.093, -0.49, -0.127, 0.017, 0.021, 0.178, alloy, 6)
    B.box(x - k * 0.148, -0.571, 0.16, 0.203, 0.092, 0.73, dark, 7)
    B.beam([x, 0.365, 0.298], [x, -0.282, 0.318], 0.128, fabric, 7)
    // Exterior side mirrors.
    B.beam([x, -0.21, -0.706], [x + k * 0.141, -0.176, -0.676], 0.034, dark)
    B.box(x + k * 0.188, -0.161, -0.696, 0.202, 0.104, 0.069, navy, 5)
    B.box(x + k * 0.188, -0.161, -0.656, 0.192, 0.098, 0.025, dark)
    screen(B, x + k * 0.188, -0.161, -0.641, 0.181, 0.087, 3)
  }
  B.box(0.34, 0.409, 0.318, 1.79, 0.099, 1.42, fabric, 7)
  B.box(0.34, 0.359, -0.349, 1.71, 0.021, 0.091, shadow)
  // Rear-view mirror.
  B.beam([0.353, 0.386, -0.351], [0.353, 0.361, -0.687], 0.019, shadow)
  B.beam([0.353, 0.361, -0.687], [0.353, 0.261, -0.669], 0.022, shadow)
  B.box(0.353, 0.264, -0.657, 0.288, 0.094, 0.033, dark)
  B.box(0.353, 0.264, -0.639, 0.287, 0.089, 0.008, shadow)
  screen(B, 0.353, 0.264, -0.633, 0.277, 0.08, 3)
  B.box(0.353, 0.216, -0.649, 0.049, 0.012, 0.014, leather)
  B.box(0.239, 0.216, -0.641, 0.009, 0.004, 0.013, 0x82cea1, 8)
  B.box(0.34, -1.084, 0.189, 1.91, 0.186, 2.62, shadow, 7)
  B.box(0.34, -0.805, -1.016, 1.96, 0.61, 0.273, dark, 7)
  B.box(0.013, -0.994, -0.455, 0.691, 0.012, 0.786, leather, 9)
  B.box(0.34, -0.298, 0.746, 1.87, 1.095, 0.17, leather, 7)
  B.box(0.748, -0.933, 0.153, 0.472, 0.221, 0.584, dark)
  B.box(0.748, -0.759, 0.025, 0.59, 0.189, 0.628, fabric, 7)
  for (let k of [-1, 1]) {
    B.box(0.748 + k * 0.259, -0.676, 0.027, 0.087, 0.144, 0.587, leather, 7)
    B.box(0.748 + k * 0.257, -0.311, 0.278, 0.083, 0.782, 0.144, leather, 7)
    B.beam([0.748 + k * 0.224, -0.59, 0.205], [0.748 + k * 0.224, 0.069, 0.205], 0.0023, stitch)
    B.beam([0.748 + k * 0.223, -0.602, -0.23], [0.748 + k * 0.223, -0.602, 0.153], 0.0023, stitch)
    B.beam([0.748 + k * 0.089, -0.057, 0.355], [0.748 + k * 0.089, 0.107, 0.355], 0.018, alloy, 6)
  }
  B.box(0.478, -0.609, 0.09, 0.052, 0.16, 0.071, shadow, 7)
  B.box(0.48, -0.518, 0.09, 0.044, 0.027, 0.061, 0x9c352d)
  B.box(0.748, -0.317, 0.351, 0.586, 0.81, 0.185, leather, 7)
  for (let i = 0; i < 9; i++)
    B.box(0.748 + i * 0.046 - 0.185, -0.325, 0.252, 0.043, 0.605, 0.016, fabric, 7)
  B.box(0.748, 0.116, 0.361, 0.309, 0.224, 0.165, leather, 7)
  B.box(0.385, -0.712, 0.061, 0.239, 0.139, 0.726, leather, 7)
  B.box(0.385, -0.636, 0.083, 0.226, 0.033, 0.588, dark)
  B.box(0.38, -0.612, -0.088, 0.204, 0.02, 0.202, shadow)
  B.tube(0.38, -0.601, -0.104, 0.046, 0.038, alloy, 6, 32)
  B.tube(0.38, -0.564, -0.104, 0.046, 0.01, leather, 7, 32)
  B.box(0.38, -0.556, -0.139, 0.006, 0.003, 0.018, 0x9bf3f4, 8)
  for (let j of [-1, 1]) {
    B.tube(0.385, -0.621, 0.102 + j * 0.088, 0.084, 0.011, alloy, 6, 30)
    B.tube(0.385, -0.608, 0.102 + j * 0.088, 0.08, 0.008, shadow, 7, 30)
    B.beam([j * 0.11, -0.377, -0.541], [j * 0.19, -0.371, -0.518], 0.012, dark)
    B.box(j * 0.184, -0.371, -0.518, 0.056, 0.019, 0.024, leather, 7)
    for (let k = 0; k < 5; k++)
      B.box(j * (0.186 + k * 0.004), -0.371, -0.518, 0.0019, 0.021, 0.026, alloy, 6)
  }
  B.box(0, -0.399, -0.572, 0.131, 0.11, 0.161, shadow)
  B.box(0, -0.879, 0.073, 0.497, 0.226, 0.521, leather, 7)
}
function footplate(B, i) {
  const w = [0.116, 0.112, 0.078][i]
  B.box(0, -0.014, -0.216, w, 0.024, 0.153, alloy, 6)
  B.box(0, -0.011, -0.216, w - 0.012, 0.017, 0.14, shadow, 9)
  for (let k = -4; k <= 4; k++) B.box(0, -0.003, -0.216 + k * 0.015, w - 0.019, 0.005, 0.009, leather, 7)
  if (i) B.beam([0, -0.023, -0.216], [0, -0.114, -0.42], 0.021, dark)
}
function steering(B) {
  // Form the rim from elliptical cross-sections, with a thicker grip at
  // nine and three o'clock and a band of fine stitching on the inner rim.
  const tau = 2 * Math.PI
  function point(a, b) {
    let r = rimRadius,
      thick = 0.0169 + 0.0047 * Math.exp(-11 * Math.sin(a) ** 2)
    return [
      Math.cos(a) * (r + thick * Math.cos(b)),
      Math.sin(a) * (r + thick * Math.cos(b)),
      Math.sin(b) * thick * 1.18,
    ]
  }
  for (let i = 0; i < 88; i++) {
    let a = (tau * i) / 88,
      u = (tau * (i + 1)) / 88
    for (let j = 0; j < 12; j++) {
      let b = (tau * j) / 12,
        v = (tau * (j + 1)) / 12
      let colour = i === 21 || i === 22 ? 0xaf7950 : j === 5 ? 0x303434 : 0x272c2f
      B.quad(
        point(a, b),
        point(u, b),
        point(u, v),
        point(a, v),
        colour,
        7,
        0.018,
        0.009,
        0.87 + 0.22 * Math.cos(b - 1.2),
      )
    }
    B.beam(point(a, 2.29), point(a + 0.037, 2.22), 0.00121, 0xb49b81)
  }
  B.box(0, 0, -0.022, 0.142, 0.107, 0.065, shadow, 7)
  B.box(0, 0, 0.011, 0.133, 0.098, 0.029, dark, 7)
  B.box(0, 0, 0.027, 0.103, 0.039, 0.003, leather, 7)
  for (let k of [-1, 1]) {
    let anchor = [k * 0.065, -0.009, -0.01]
    B.beam(anchor, [k * 0.18, 0.014, -0.011], 0.041, shadow)
    B.beam([k * 0.064, -0.023, 0.011], [k * 0.175, -0.002, 0.01], 0.008, rim, 6)
    B.box(k * 0.112, 0.003, 0.012, 0.062, 0.041, 0.012, leather, 7)
    for (let i = -1; i <= 1; i++) {
      B.box(k * (0.113 + i * 0.017), 0.003, 0.019, 0.0154, 0.022, 0.005, shadow)
      B.box(k * (0.113 + i * 0.017), 0.003, 0.022, 0.007, 0.002, 0.003, i === 0 ? alloy : rim, 8)
    }
    B.beam([k * 0.038, -0.046, -0.007], [k * 0.018, -0.18, 0], 0.024, dark, 7)
    B.beam([k * 0.034, -0.046, 0.006], [k * 0.017, -0.179, 0.012], 0.004, rim, 6)
  }
  beamArc(B, (t) => [0.014 * Math.cos(t * tau), 0.014 * Math.sin(t * tau), 0.031], 27, 0.0019, rim, 6)
  B.beam([-0.014, -0.009, 0.032], [0.013, 0.009, 0.032], 0.0022, rim, 6)
}
function wiper(B, length) {
  B.box(-0.15, 0.014, 0, 0.303, 0.014, 0.013, dark)
  B.box(-0.325, 0.018, 0.001, 0.083, 0.021, 0.017, leather)
  B.box(-0.304, 0.016, 0.01, 0.019, 0.017, 0.018, alloy)
  B.box(-length * 0.7, 0.017, 0.009, length * 0.53, 0.008, 0.013, shadow)
  B.box(-length * 0.7, 0.017, 0.002, length * 0.63, 0.014, 0.005, dark)
}
export function cockpit() {
  const mat = interiorShader(),
    change = cluster(),
    glass = windscreen(),
    hold = drivingHands()
  const part = (draw) => {
    const B = new Batch()
    draw(B)
    const ob = mesh(B.build(), mat, 0)
    ob.userData.always = true
    ob.userData.cabin = true
    ob.userData.kind = 'cabin'
    ob.visible = false
    return ob
  }
  const body = part(interior),
    bonnetMesh = part((B) => bonnet(B)),
    wheel = part(steering)
  const wipers = [part((B) => wiper(B, 0.648)), part((B) => wiper(B, 0.708))]
  const q = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  const pedals = [0, 1, 2].map((i) => part((B) => footplate(B, i)))
  const options = [body, bonnetMesh, wheel, ...wipers, ...pedals]
  const angle = new T.Quaternion(),
    localEuler = new T.Euler()
  return (p, hour, t, pitch, weather) => {
    const active = p.mode === 'drive' && p.driveCam < 2
    const inside = active && p.driveCam === 0
    for (let ob of options) ob.visible = inside
    bonnetMesh.visible = active
    const rains = rainy(weather)
    glass.visible = inside && rains
    q.setFromEuler(euler.set(pitch, -p.heading, p.roll * 0.81, 'YXZ'))
    hold(inside, q, p.steer, p.switchFoot, p.pressGas)
    if (!active) return
    const paint = autoColours[p.paint]
    U.lacquer.value.set((paint >> 16) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255)
    function local(obj, x, y, z, tilt = 0, turn = 0) {
      obj.position.set(x, y, z).applyQuaternion(q)
      obj.quaternion.copy(q).multiply(angle.setFromEuler(localEuler.set(tilt, 0, turn, 'XYZ')))
    }
    local(bonnetMesh, inside ? 0 : -0.265, inside ? 0 : -0.363, inside ? 0 : 0.26)
    if (!inside) return
    change(p, hour, t)
    for (let i = 0; i < 3; i++)
      local(pedals[i], ...pedalPosition(i), angleAt(i, p.switchFoot || 0, p.pressGas || 0))
    local(body, 0, 0, 0)
    local(glass, 0, 0, 0)
    local(wheel, ...hub, tilt, -p.steer * 1.21)
    const sweep = rains ? Math.pow(0.5 - 0.5 * Math.cos(t * 6.23), 1.17) * 1.307 : 0
    for (let i = 0; i < 2; i++) local(wipers[i], 0.16 + i * 0.75, -0.329, -1.105, 0.682, -0.017 - sweep)
  }
}

function windscreen() {
  const B = new Batch()
  // Sloped glass shares the plane of the articulated wiper blades.
  B.quad(
    [-0.645, -0.348, -1.121],
    [1.318, -0.348, -1.121],
    [1.222, 0.348, -0.555],
    [-0.546, 0.348, -0.555],
    0xffffff,
  )
  const mat = shader(
    `
    varying vec2 pane;
    void main(){
      pane=vec2(position.x,(position.y+.329)/.776);
      vPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      depth=gl_Position.w+1.;
      cabinDepth();
    }`,
    `
    varying vec2 pane;
    float wiperAge(vec2 p,float radius){
      const float tau=6.283185;
      float theta=atan(p.y,-p.x);
      float r=length(p);
      if(theta<0.||theta>1.324||r<radius*.378||r>radius*1.019)return 1.5;
      float phase=acos(1.-2.*pow(clamp((theta-.017)/1.307,0.,1.),1./1.17));
      return min(mod(clock*6.23-phase,tau),mod(clock*6.23+phase,tau))/6.23;
    }
    vec2 bead(vec2 p,float age,float seed){
      vec2 grid=floor(p);
      float h=hash(grid+seed);
      float k=fract(clock*(.48+.83*h)+h*136.);
      vec2 centre=vec2(.21+.58*hash(grid+14.),.39+.45*hash(grid+2.)-.271*k*k);
      vec2 q=(fract(p)-centre)*vec2(1.,.78+.19*h);
      float r=.04+.12*h+.063*k;
      float d=length(q)/r;
      float activeDrop=smoothstep(.01,.15,k)*(1.-smoothstep(.74,1.,k))*step(k,min(.89,age*1.84));
      float edge=1.-smoothstep(.72,1.,d);
      float v=smoothstep(.0,.7,-q.y/r+.23*q.x/r)+.31*smoothstep(.63,.83,d);
      return vec2(v,edge*activeDrop);
    }
    void main(){
      float age=min(wiperAge(pane-vec2(.16,0.),.648),wiperAge(pane-vec2(.91,0.),.708));
      vec2 a=bead(pane*47.,age,4.),b=bead(pane*88.,age,19.);
      vec2 t=b.y>a.y?b:a;
      if(t.y<.02)discard;
      float l=.21+.85*t.x;
      finish(vec3(.95,1.,1.06)*l*(.57+.39*day),t.y*.52);
    }`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  const glass = mesh(B.build(), mat, 11)
  Object.assign(glass.userData, { always: true, cabin: true, kind: 'windshield' })
  return glass
}
