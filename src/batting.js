import * as T from 'three'
import { audience } from './spectators.js'
import { U, shader, mesh, camera } from './render.js'
import { library } from './props.js'
import { Figure } from './figure.js'
import { park } from './ballpark.js'
import { scoreboard } from './scoreboard.js'
import { smooth, mix, clamp } from './land.js'
function equipment(id) {
  const a = library()[id]
  const g = new T.BufferGeometry()
  const n = a.positions.length / 3
  let positions = a.positions.slice()
  if (id === 32) for (let i = 1; i < positions.length; i += 3) positions[i] -= 0.0376
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.BufferAttribute(a.normal, 3, true))
  g.setAttribute('uv', new T.BufferAttribute(a.uv, 2, true))
  g.setAttribute('tint', new T.BufferAttribute(new Uint8Array(n * 4), 4))
  g.setIndex(new T.BufferAttribute(a.indices.slice(0, a.near), 1))
  return g
}
function gloves() {
  const b = new Figure(2)
  const cream = 0xe9e2cb,
    leather = 0xd9cbb4,
    red = 0x962b20,
    blue = 0x1f343a,
    steel = 0x6b726e
  for (let k = 0; k < 2; k++) {
    const h = 0.116 + k * 0.123
    const s = k === 0 ? 1 : -1
    b.rest(0, h, 0, 0, s * 0.634, 0)
    b.ellipse(0.006, 0, -0.017, 0.057, 0.066, 0.053, cream, 1)
    b.ellipse(0.008, 0.008, -0.056, 0.046, 0.044, 0.022, blue, 1)
    b.ellipse(0.008, 0.008, -0.062, 0.039, 0.037, 0.019, cream, 1)
    for (let i = 0; i < 4; i++) {
      b.ellipse(-0.023, 0.025 * i - 0.037, 0, 0.035 - 0.003 * i, 0.015, 0.046, leather, 1)
      b.ellipse(-0.013, 0.025 * i - 0.037, 0.038, 0.026, 0.014, 0.017, cream, 1)
      b.ellipse(-0.041, 0.025 * i - 0.037, 0.006, 0.014, 0.009, 0.021, red, 1)
    }
    b.ellipse(0.031, 0.021, 0.018, 0.024, 0.044, 0.037, cream, 1)
    b.ellipse(0.023, 0.041, 0.033, 0.018, 0.026, 0.027, leather, 1)
    b.box(0.008, 0.008, -0.081, 0.023, 0.038, 0.006, red, 1)
    b.rest(0.022, h - 0.043, -0.031, 0.71, 0.227, -0.875)
    b.shell(
      [
        [-0.163, 0.051, 0.054],
        [-0.143, 0.053, 0.061],
        [-0.091, 0.049, 0.052],
        [-0.05, 0.045, 0.046],
        [-0.021, 0.048, 0.042],
        [0.02, 0.046, 0.036],
      ],
      cream,
      1,
    )
    b.shell(
      [
        [-0.151, 0.054, 0.062],
        [-0.148, 0.056, 0.064],
        [-0.137, 0.057, 0.061],
        [-0.131, 0.054, 0.061],
      ],
      red,
      1,
    )
    b.shell(
      [
        [-0.074, 0.052, 0.054],
        [-0.071, 0.053, 0.055],
        [-0.043, 0.053, 0.054],
        [-0.041, 0.05, 0.051],
      ],
      blue,
      1,
    )
    b.ellipse(0.004, -0.057, 0.051, 0.024, 0.013, 0.005, steel, 1)
  }
  const g = b.finish()
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  return g
}
function gameMaterial() {
  return shader(
    `
    attribute vec4 tint;
    varying vec2 st;
    varying vec3 shadeDir,local;
    varying vec4 paint;
    void main(){
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*position;
      float a=rel.x/R;
      float r=R-eye.y-rel.y;
      float h=sin(a*.5);
      vPos=vec3(r*sin(a),rel.y+2.*r*h*h,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
      st=uv;
      local=position;
      shadeDir=mat3(modelMatrix)*normal;
      paint=tint;
    }`,
    `
    uniform sampler2D things;
    varying vec2 st;
    varying vec3 shadeDir,local;
    varying vec4 paint;
    void main(){
      vec3 colour;
      vec3 n=normalize(shadeDir);
      vec3 view=normalize(-vPos);
      if(dot(view,n)<0.)n=-n;
      if(paint.w>.5){
        colour=paint.rgb*(.863+.23*noise(vec2(local.x+local.z*.68,local.y)*976.));
        colour*=.819+.181*smoothstep(.023,.06,length(local.xz));
      }else colour=texture2D(things,st).rgb;
      float light=.725+.18*n.y+.416*max(.0,dot(n,sun));
      float highlight=.141*pow(max(.0,dot(n,normalize(view+sun))),48.);
      vec3 result=lit(colour*light+highlight)*direct(vPos);
      result+=colour*(1.-day)*.666;
      finish(atmos(result,vPos),1.);
    }`,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}
const vector = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
const wrist = new T.Vector3(),
  root = new T.Vector3(),
  axis = new T.Vector3()
const cuff = new T.Euler()
function sleeve() {
  const b = new Figure(2)
  b.shell(
    [
      [-0.15, 0.091, 0.093],
      [0.09, 0.096, 0.089],
      [0.19, 0.091, 0.092],
      [0.36, 0.089, 0.084],
      [0.47, 0.083, 0.078],
      [0.656, 0.073, 0.073],
      [0.789, 0.061, 0.066],
      [0.9, 0.058, 0.058],
      [0.98, 0.053, 0.052],
      [1.05, 0.049, 0.049],
    ],
    0x273c42,
    1,
  )
  for (let t of [0.751, 0.806, 0.91]) {
    const w = 0.074 - (t - 0.751) * 0.064
    b.shell(
      [
        [t, w, w],
        [t + 0.026, w - 0.001, w - 0.001],
      ],
      t > 0.799 && t < 0.85 ? 0xad3933 : 0xefe7cd,
      1,
    )
  }
  const g = b.finish()
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  return g
}
function connectSleeve(bat, arm, k, p) {
  const side = k ? 1 : -1
  wrist.set(0, -0.127, 0).applyEuler(cuff.set(0.71, 0.227, -0.875, 'YXZ'))
  wrist.add(vector.set(0.022, 0.116 + k * 0.123 - 0.043, -0.031)).applyQuaternion(bat.quaternion)
  wrist.add(bat.position)
  root.set(p.x - 0.406 + side * 0.28, p.y - 0.782, p.z + 0.09)
  axis.subVectors(wrist, root)
  arm.scale.set(1, axis.length(), 1)
  arm.position.copy(root)
  arm.quaternion.setFromUnitVectors(up, axis.normalize())
}
function carry(o, a, t) {
  // The swing accelerates into the zone, continues through it, and
  // unwinds outside the strike path. The hands share the bat's transform.
  let swing = a.swingAt === null ? 0 : clamp(a.swing / 0.137, 0, 1)
  const through = smooth(0.137, 0.369, a.swing)
  const rewind = smooth(0.52, 0.927, a.swing)
  const stride = smooth(0.0, 1, swing) * (1 - rewind)
  const fin = through * (1 - rewind)
  const breath = 0.017 * Math.sin(3.31 * t)
  const span = clamp((camera.aspect * Math.tan((camera.fov * Math.PI) / 360)) / 0.964, 0.21, 1)
  const x = mix(0.179 - 0.477 * span, -0.713 + a.endX, stride) + 0.837 * fin
  const y = mix(1.267 + breath, a.endY + 0.081, stride) + 0.322 * fin
  const z = mix(-0.816, 0.027, stride) - 0.077 * fin
  const vx = mix(-0.23 * span + breath, 0.994, stride) - 0.866 * fin
  const vy = mix(0.929, -0.091, stride) + 0.649 * fin
  const vz = mix(0.321, 0.097, stride) - 0.926 * fin - 0.227 * Math.sin(swing * Math.PI)
  vector.set(vx, vy, vz).normalize()
  o.position.set(park.x + x, park.y + y, park.z + z)
  o.quaternion.setFromUnitVectors(up, vector)
}
export function batting() {
  const board = scoreboard(),
    crowd = audience(),
    mat = gameMaterial()
  function gear(g, tag) {
    const o = mesh(g, mat, 1)
    o.userData.kind = tag
    o.userData.always = true
    o.visible = false
    o.layers.enable(1)
    return o
  }
  let baseball = gear(equipment(32), 'baseball'),
    bat = gear(equipment(33), 'bat'),
    fingers = gear(gloves(), 'gloves')
  const uniform = sleeve()
  const sleeves = [gear(uniform, 'sleeve'), gear(uniform, 'sleeve')]
  return (p, t) => {
    board(p)
    camera.updateMatrixWorld()
    crowd(p, t)
    for (let obj of sleeves) obj.visible = false
    const a = p.derby
    baseball.visible = bat.visible = fingers.visible = false
    U.leatherBall.value.set(0, 6, -140)
    if (!a) return
    bat.visible = fingers.visible =
      a.stage === 'pitch' || a.stage === 'done' || (a.swingAt !== null && a.swing < 0.57)
    if (bat.visible) {
      carry(bat, a, t)
      fingers.quaternion.copy(bat.quaternion)
      fingers.position.copy(bat.position)
      sleeves.forEach((o, k) => {
        o.visible = true
        connectSleeve(bat, o, k, p)
      })
    }
    const b = a.ball
    baseball.visible = a.stage === 'pitch' ? a.time >= 0 : !!a.hit && a.stage !== 'done'
    if (!baseball.visible) return
    baseball.position.set(park.x + b.x, park.y + b.y, park.z + b.z)
    baseball.rotation.set(t * 64.613, t * 21.4, 1.29)
    U.leatherBall.value.set(b.x, b.y, b.z)
  }
}
