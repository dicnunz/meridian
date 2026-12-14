import * as T from 'three'
import { Frame } from './airframe.js'
import { mesh, uni, U, camera, shader } from './render.js'
import { smooth } from './land.js'
import { gloveMaterial } from './motoring.js'
import { drivingGear } from './gloves.js'
import { Figure } from './figure.js'
import { portrait } from './face.js'
import {
  helmHub,
  seatEye,
  helmRadius,
  helmTilt,
  deckRig,
  wheelPose,
  steerAngle,
  followSkiff,
} from './helmPose.js'
import { chartplotter, panelMaterial } from './soundings.js'

const shell = 0xf0e9d5,
  alloy = 0xa4a9aa,
  teak = 0x8d5438,
  vinyl = 0x223137
const dark = 0x142126,
  brass = 0xcea56a,
  ink = 0x192023,
  blue = 0x204451
const sides = [-1, 1],
  x = helmHub[0]
const wheelAt = new T.Vector3(...helmHub),
  offset = new T.Vector3(),
  leverAt = new T.Vector3(0.745, 0.864, -0.372)
const trim = new T.Quaternion(),
  turn = new T.Quaternion(),
  angles = new T.Euler()
function compassCard(B) {
  const a = 0.46,
    y = 1.284,
    z = -0.78,
    r = 0.061
  for (let i = 0; i < 40; i++) {
    const point = (t, k) => [a + Math.sin(t) * r * k, y, z - Math.cos(t) * r * k]
    const uv = (t, k) => [0.5 + 0.5 * k * Math.sin(t), 0.5 + 0.5 * k * Math.cos(t)]
    const lo = (i * Math.PI) / 20,
      hi = lo + Math.PI / 20
    const s = B.p.length / 3
    B.vertex(point(lo, 1), 0xffffff, 2, ...uv(lo, 1))
    B.vertex(point(hi, 1), 0xffffff, 2, ...uv(hi, 1))
    B.vertex(point(hi, 0), 0xffffff, 2, 0.5, 0.5)
    B.i.push(s, s + 1, s + 2)
  }
}
// Fixed hardware remains with the deck. More than one device can be read
// without the HUD, even when the camera is free to orbit in photo mode.
function cabinet() {
  const B = new Frame(),
    screens = new Frame()
  B.rod([x, 0.32, 0.275], [x, 0.839, 0.275], 0.049, alloy, 0, 16)
  B.rod([x, 0.33, 0.275], [x, 0.367, 0.275], 0.156, alloy, 0, 18)
  B.bead(x, 0.867, 0.25, 0.301, 0.105, 0.281, 0xededdd, 13, 24, 14)
  B.bead(x, 1.076, 0.469, 0.299, 0.369, 0.077, 0xe4e2d8, 13, 28, 14)
  for (const s of sides) {
    B.rod([x + s * 0.239, 0.781, 0.254], [x + s * 0.239, 0.882, 0.46], 0.027, alloy, 0, 9)
    B.rod([x + s * 0.239, 0.882, 0.46], [x + s * 0.239, 1.266, 0.49], 0.027, alloy, 0, 9)
    B.bead(x + 0.296 * s, 1.059, 0.45, 0.044, 0.31, 0.061, blue, 13)
  }
  B.rod([x, 1.039, -0.507], helmHub, 0.065, vinyl, 0, 22, 0.047)
  B.rod([x, 1.139, -0.39], helmHub, 0.047, alloy, 0, 22, 0.042)
  // Rubbed brass compass housing with a luminous lubber mark.
  B.tube(0.46, 1.27, -0.78, 0.074, 0.014, brass, 0, 36, 0.069)
  B.tube(0.46, 1.284, -0.852, 0.003, 0.01, 0xff794a, 7, 8)
  compassCard(screens)
  // A tilted chart plotter with a dark surround and soft-key row.
  const a = 0.32,
    b = 1.112,
    c = -0.437,
    w = 0.212,
    h = 0.1235
  const at = (u, v, z = 0) => [a + u, b + v + z * 0.367, c - v * 0.367 + z]
  for (let s of sides) {
    B.rod(
      at(s * (w + 0.018), -h - 0.019, -0.017),
      at(s * (w + 0.018), h + 0.021, -0.017),
      0.026,
      vinyl,
      0,
      10,
    )
    B.rod(
      at(-w - 0.021, s * (h + 0.021), -0.017),
      at(w + 0.021, s * (h + 0.021), -0.017),
      0.026,
      vinyl,
      0,
      10,
    )
    B.bead(...at(s * (w + 0.019), -h - 0.022, -0.017), 0.027, 0.023, 0.03, ink, 0, 10, 8)
    B.bead(...at(s * (w + 0.019), h + 0.021, -0.017), 0.028, 0.023, 0.03, ink, 0, 10, 8)
    B.rod(at(s * 0.18, -h - 0.034, -0.034), [a + s * 0.18, 0.876, -0.578], 0.026, alloy, 0, 9)
  }
  B.quad(at(-w, -h, -0.023), at(w, -h, -0.023), at(w, h, -0.023), at(-w, h, -0.023), ink)
  for (let i = 0; i < 6; i++) {
    B.bead(
      ...at((i - 2.5) * 0.052, -h - 0.021, 0.006),
      0.018,
      0.008,
      0.005,
      i === 5 ? 0xc64924 : 0x52646b,
      0,
      8,
      4,
    )
  }
  B.bead(...at(-w - 0.019, -0.089, 0.006), 0.006, 0.006, 0.003, 0x6bd0b2, 7)
  B.bead(...at(w + 0.018, -0.081, 0.008), 0.017, 0.017, 0.012, 0x43575e, 0)
  screens.quad(at(-w, -h, 0.008), at(w, -h, 0.008), at(w, h, 0.008), at(-w, h, 0.008), 0xffffff, 1)
  // Stainless throttle quadrant. The slot and lanyard stay fixed.
  B.box(0.745, 0.849, -0.426, 0.181, 0.137, 0.191, blue)
  B.box(0.745, 0.916, -0.433, 0.173, 0.019, 0.218, alloy)
  B.box(0.745, 0.928, -0.41, 0.066, 0.008, 0.156, dark)
  for (const s of sides) {
    for (let t of sides)
      B.bead(0.745 + s * 0.071, 0.93, -0.43 + t * 0.082, 0.006, 0.004, 0.006, 0x5c6b71, 0, 8, 5)
    B.rod([0.745 + 0.055 * s, 0.791, -0.47], [0.745 + 0.055 * s, 0.717, -0.536], 0.011, alloy, 0)
    for (let i = 0; i < 7; i++)
      B.box(0.745 + s * 0.046, 0.928, -0.489 + i * 0.022, 0.016, 0.006, 0.003, i === 3 ? 0xcf632c : ink)
  }
  const spring = (j) => [
    0.741 + 0.014 * Math.cos(0.551 * j),
    0.817 - 0.003 * j,
    -0.314 + 0.014 * Math.sin(0.551 * j),
  ]
  B.bead(0.741, 0.827, -0.329, 0.022, 0.022, 0.025, 0xbd3b1b, 0)
  for (let i = 0; i < 71; i++) B.rod(spring(i), spring(i + 1), 0.0033, 0xe26032, 0, 5)
  for (let i = -5; i <= 5; i++) {
    B.rod([i * 0.155, 0.923, 1.831], [i * 0.155, 0.622, 1.831], 0.006, 0x957e65, 0, 6)
    B.rod([i * 0.155, 0.704, 1.824], [i * 0.155, 0.704, 1.253], 0.0043, 0x988570, 0, 6)
  }
  B.rod([-0.894, 0.701, 1.237], [0.894, 0.701, 1.237], 0.011, teak, 0, 8)
  // Strakes, aft rub rail and the brass-framed maker's plate.
  for (let k of sides) {
    B.rod([k * 0.847, 0.78, 2.291], [k * 0.847, 0.075, 2.291], 0.028, alloy, 0, 12)
    B.rod([k * 0.43, 0.79, 2.286], [k * 0.827, 0.79, 2.286], 0.027, alloy, 0, 12)
    B.rod([k * 0.683, 0.824, 2.153], [k * 0.683, 1.024, 2.153], 0.019, alloy, 0, 10)
    B.bead(k * 0.683, 1.034, 2.153, 0.041, 0.021, 0.042, shell, 7)
    B.box(k * 0.648, 0.529, 2.288, 0.399, 0.211, 0.013, brass)
    const u = k * 0.648 - 0.188
    screens.quad(
      [u, 0.437, 2.299],
      [u + 0.376, 0.437, 2.299],
      [u + 0.376, 0.621, 2.299],
      [u, 0.621, 2.299],
      shell,
      3,
    )
    B.box(k * 0.418, 0.925, 2.239, 0.085, 0.076, 0.086, vinyl)
    B.bead(k * 0.418, 0.925, 2.283, 0.029, 0.026, 0.014, 0xfff3d1, 7)
  }
  B.box(0, 0.438, 2.613, 0.55, 0.051, 0.043, 0xbb4636)
  B.box(0, 0.579, 2.64, 0.503, 0.137, 0.034, blue)
  for (let k = -5; k <= 5; k++) B.box(k * 0.039, 0.584, 2.665, 0.024, 0.095, 0.018, ink)
  return { cabinet: B.build(), plot: screens.build() }
}
function helmWheel() {
  const B = new Frame(),
    r = helmRadius
  B.patch(
    64,
    10,
    (u, v) => {
      const q = Math.PI * 2 * u,
        p = Math.PI * 2 * v
      const grip = 0.016 + 0.00261 * Math.cos(14 * q)
      return [
        (r + grip * Math.cos(p)) * Math.cos(q),
        (r + grip * Math.cos(p)) * Math.sin(q),
        grip * Math.sin(p),
      ]
    },
    (u, v) => (v < 0.069 ? 0xcc9769 : teak),
    2,
  )
  for (let i = 0; i < 3; i++) {
    const t = -Math.PI * 0.5 + (2 * Math.PI * i) / 3
    const tip = [r * Math.cos(t), r * Math.sin(t), 0]
    B.rod([0.022 * Math.cos(t), 0.022 * Math.sin(t), 0], tip, 0.016, alloy, 3, 10, 0.011)
    for (let k = 0; k < 3; k++) {
      const a = 0.368 + 0.128 * k
      B.bead(tip[0] * a, tip[1] * a, 0.014, 0.0045, 0.0045, 0.003, ink, 0, 9, 6)
    }
  }
  B.rod([0, 0, -0.068], [0, 0, 0.02], 0.053, vinyl, 0, 24, 0.05)
  B.rod([0, 0, 0.021], [0, 0, 0.029], 0.048, brass, 3, 24, 0.042)
  B.rod([0, 0, 0.03], [0, 0, 0.033], 0.04, ink, 0, 24, 0.04)
  for (let s of sides) {
    B.rod([0.003 * s, -0.015, 0.036], [0.023 * s, 0.011, 0.036], 0.003, brass, 0)
    B.rod([0.023 * s, 0.011, 0.036], [0.003 * s, 0.004, 0.036], 0.003, brass, 0)
  }
  return B.build()
}
function skipper() {
  const head = new Figure(2),
    B = new Frame(),
    bib = new Frame()
  const skin = 0xae7551,
    coat = 0xe47736,
    trim = 0xff9a44
  portrait(head, 17, skin, 0x332522, blue, 0)
  for (let i = 0; i < head.pos.length / 3; i++) {
    const p = head.pos
    B.p.push(x - p[i * 3], 1.524 + p[i * 3 + 1], 0.172 - p[i * 3 + 2])
    B.c.push(head.tint[i * 4], head.tint[i * 4 + 1], head.tint[i * 4 + 2], 0)
    B.st.push(0, 0)
  }
  for (const i of head.index) B.i.push(i)
  B.rod([x, 1.477, 0.206], [x, 1.602, 0.167], 0.072, skin, 0, 16, 0.061)
  for (const s of sides) {
    B.bead(x + 0.043 * s, 1.675, 0.077, 0.05, 0.029, 0.012, 0x22333b, 0, 18, 9)
    B.rod([x + 0.086 * s, 1.682, 0.084], [x + 0.101 * s, 1.68, 0.183], 0.005, 0x171b22, 0)
    bib.bead(x + s * 0.119, 1.295, 0.116, 0.129, 0.254, 0.112, coat, 13, 22, 14)
    bib.bead(x + s * 0.143, 1.492, 0.196, 0.094, 0.066, 0.133, trim, 13, 21, 11)
    bib.bead(x + s * 0.118, 1.441, 0.048, 0.059, 0.058, 0.021, shell, 13, 14, 8)
    for (let y of [1.142, 1.217]) {
      bib.rod([x + 0.021 * s, y, 0.016], [x + s * 0.203, y, 0.056], 0.021, dark, 0, 12)
    }
  }
  B.rod([x - 0.023, 1.681, 0.073], [x + 0.023, 1.681, 0.073], 0.004, ink, 0)
  bib.bead(x, 1.331, 0.327, 0.237, 0.197, 0.094, coat, 13, 24, 10)
  bib.box(x, 1.466, 0.394, 0.154, 0.063, 0.019, shell)
  for (let y of [1.142, 1.217]) bib.box(x, y, 0.021, 0.049, 0.052, 0.035, 0x162025)
  return { spencer: bib.build(), sailor: B.build() }
}
export function skipperView(mat) {
  const pieces = {}
  let chart, rig
  function init() {
    chart = chartplotter()
    rig = deckRig()
    uni('skipperRig', rig)
    const polish = fittings()
    const group = {
      ...cabinet(),
      ...skipper(),
      wheel: helmWheel(),
      lever: throttle(),
      hands: drivingGear(true),
    }
    for (let [name, geometry] of Object.entries(group)) {
      const m =
        name === 'plot'
          ? panelMaterial()
          : name === 'hands'
            ? gloveMaterial(true)
            : name === 'wheel' || name === 'lever'
              ? polish
              : mat
      const part = mesh(geometry, m, 1)
      part.userData.always = true
      part.userData.kind = 'skiff-' + name
      if (name !== 'plot') part.layers.enable(1)
      pieces[name] = part
    }
  }
  return (boat, p, time) => {
    if (!boat.visible) {
      for (const part of Object.values(pieces)) part.visible = false
      return
    }
    if (!chart) init()
    const q = p.boat
    chart(p, time)
    wheelPose(rig, q.steer)
    for (const [name, part] of Object.entries(pieces)) {
      part.visible = name !== 'sailor' || !!q.view
      part.position.copy(boat.position)
      part.quaternion.copy(boat.quaternion)
    }
    const wheel = pieces.wheel
    offset.copy(wheelAt).applyQuaternion(boat.quaternion)
    wheel.position.add(offset)
    trim.setFromEuler(angles.set(helmTilt, 0, steerAngle(q.steer), 'XYZ'))
    wheel.quaternion.multiply(trim)
    const lever = pieces.lever
    lever.position.add(offset.copy(leverAt).applyQuaternion(boat.quaternion))
    lever.rotateX(0.309 - 0.642 * (q.throttle || 0))
    if (q.view) {
      const pose = followSkiff(p, camera.aspect, camera.fov)
      U.eye.value.set(pose.x, pose.y, pose.z)
      camera.rotation.set(pose.pitch, -pose.yaw, pose.roll, 'YXZ')
    } else {
      // The eyes orbit the neck when looking aft. Lean a little closer
      // to see the footwell when the player looks straight down.
      const head = p.yaw - p.heading,
        behind = smooth(0.806, 2.9, Math.abs(head))
      const lean = smooth(1.016, 1.5, -p.pitch)
      offset.set(...seatEye)
      offset.x += Math.sin(head) * (0.153 * behind + 0.063 * lean)
      offset.z += 0.473 * behind - 0.208 * lean * Math.cos(head)
      offset.y += 0.044 * behind - 0.014 * lean
      offset.applyQuaternion(boat.quaternion)
      U.eye.value.copy(boat.position).add(offset)
      turn.setFromEuler(angles.set(p.pitch, p.heading - p.yaw, 0, 'YXZ'))
      camera.quaternion.copy(boat.quaternion).multiply(turn)
    }
  }
}

// Steel, varnished mahogany and the darker rubber bellows on the lever.
function fittings() {
  return shader(
    `
    attribute vec4 tint;
    varying vec4 paint;
    varying vec3 axis;
    varying vec2 st;
    void main(){
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*position;
      float a=rel.x/R,halfSin=sin(a*.5),r=R-rel.y-eye.y;
      vPos=vec3(r*sin(a),rel.y+2.*r*halfSin*halfSin,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
      depth=1.+gl_Position.w;
      axis=mat3(modelMatrix)*normal;
      st=uv;paint=tint;
      placeDepth();
    }`,
    `
    varying vec4 paint;
    varying vec3 axis;
    varying vec2 st;
    void main(){
      vec3 n=normalize(axis),ray=normalize(vPos);
      if(dot(n,ray)>0.)n=-n;
      vec3 ref=reflect(ray,n);
      vec3 pigment=paint.rgb;
      float rim=pow(1.-max(0.,-dot(ray,n)),3.);
      float high=pow(max(.0,dot(ref,sun)),67.);
      float sky=smoothstep(.214,.31,ref.y);
      vec3 light=mix(vec3(.149,.197,.184),vec3(.74,.821,.87),sky);
      light+=.094*noise(ref.xy*9.);
      float shine=.198+.123*rim;
      if(paint.w==2.){
        vec2 grain=st*vec2(16.,93.);
        grain.y+=.492*sin(st.x*21.991);
        pigment*=.836+.31*noise(grain)+.17*noise(grain*vec2(.073,.336));
        shine=.112+.391*rim;
      }else if(paint.w==3.){
        shine=.636+.327*rim;
        light*=.432+.722*pigment;
      }else if(paint.w==4.)shine=.039;
      float shade=.614+.27*n.y+.219*max(.0,dot(n,sun));
      vec3 result=mix(pigment*shade,light,shine);
      result+=vec3(1.,.93,.78)*(.643+rim)*high;
      vec3 emit=vec3(.035,.061,.074)*(.37+shine)*(1.-day);
      finish(atmos(lit(result)*direct(vPos)+emit,vPos),1.);
    }`,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}
function throttle() {
  const B = new Frame()
  B.rod([0, 0.0, 0], [0, 0.206, 0], 0.014, alloy, 3, 18, 0.01)
  B.bead(0, 0.002, 0, 0.055, 0.041, 0.047, dark, 4, 16, 11)
  for (let i = 0; i < 4; i++)
    B.rod(
      [0, 0.036 + i * 0.012, 0],
      [0, 0.05 + i * 0.012, 0],
      0.049 - i * 0.006,
      vinyl,
      4,
      19,
      0.032 - i * 0.005,
    )
  B.rod([-0.059, 0.218, 0], [0.064, 0.218, 0], 0.031, teak, 2, 23, 0.035)
  for (let s of sides) {
    B.bead(s * 0.061, 0.218, 0, 0.019, 0.035, 0.035, alloy, 3, 18, 13)
    B.bead(s * 0.073, 0.218, 0, 0.01, 0.021, 0.021, ink, 4, 16, 11)
    B.bead(s * 0.081, 0.218, 0, 0.006, 0.011, 0.011, s > 0 ? brass : 0xcc4630, 0, 12, 9)
  }
  return B.build()
}
