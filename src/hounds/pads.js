import * as T from 'three'
import { U, mesh, shader } from '../render.js'
import { clamp } from '../land.js'
import { limbs, legs, breast, pelvis } from './points.js'
const limit = 112
const vertex = `
attribute vec4 shoe;
attribute vec4 slant;
attribute vec3 falloff;
varying vec2 delta;
varying vec3 amount;
void main(){
 delta=position.xz;
 vec2 v=delta*slant.zw;
 float c=cos(shoe.w),s=sin(shoe.w);
 vec2 q=mat2(c,-s,s,c)*v;
 float a=(shoe.x-eye.x+q.x)/R;
 float h=shoe.y+.009+dot(slant.xy,v);
 float k=sin(a*.5);
 vPos=vec3((R-h)*sin(a),h-eye.y+2.*(R-h)*k*k,shoe.z-eye.z+q.y);
 amount=falloff;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}`
const fragment = `
varying vec2 delta;
varying vec3 amount;
void main(){
 float d=dot(delta,delta);
 float core=exp(-d*amount.z);
 float weight=max(0.,1.-d);
 finish(vec3(.039,.027,.019),core*amount.x+amount.y*weight*weight);
}`
export function pressure() {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3))
  g.setIndex([0, 2, 1, 0, 3, 2])
  function field(name, n) {
    const a = new T.InstancedBufferAttribute(new Float32Array(limit * n), n)
    g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const shoe = field('shoe', 4),
    slant = field('slant', 4),
    falloff = field('falloff', 3)
  const obj = mesh(
    g,
    shader(vertex, fragment, { depthWrite: false, transparent: true, forceSinglePass: true }),
    0.848,
  )
  obj.visible = false
  obj.userData.kind = 'paw'
  obj.userData.bays = () => {
    obj.layers.mask = U.mirroring.value ? 0 : 1
  }
  const p = new T.Vector3()
  let n = 0
  function draw(d, ob, distance) {
    if (n + 6 > limit || distance > 34) return
    const m = ob.userData.joints
    const c = Math.cos(d.yaw),
      s = Math.sin(d.yaw)
    const grade = d.bank ?? 0,
      slope = d.grade ?? 0
    const visibility = clamp((34 - distance) * 0.078)
    const mark = (k, v, isBody) => {
      p.fromArray(v)
      if (!isBody) p.z += 0.021
      p.applyMatrix4(m[k])
      const y = d.y + d.size * (grade * p.x + slope * p.z)
      const a = d.x + d.size * (c * p.x + s * p.z),
        b = d.z + d.size * (c * p.z - s * p.x)
      const h = distance < 12 ? d.terrain(a, b) : y
      const lift = p.y - (h - d.y) / d.size
      shoe.setXYZW(n, a, h, b, d.yaw)
      if (isBody) {
        const lean = clamp((0.494 - lift) * 2.26)
        slant.setXYZW(n, grade, slope, d.size * 0.481, d.size * 0.576)
        falloff.setXYZ(n, (0.079 + 0.264 * lean) * visibility, (0.137 + 0.118 * lean) * visibility, 8.174)
      } else {
        const planted = clamp(1.73 - 15 * lift)
        slant.setXYZW(n, grade, slope, d.size * 0.129, d.size * 0.185)
        falloff.setXYZ(
          n,
          0.465 * visibility * planted,
          0.153 * visibility * (0.433 + 0.56 * planted),
          9.073,
        )
      }
      n++
    }
    mark(0, breast, true)
    mark(1, pelvis, true)
    for (let i = 0; i < 4; i++) mark(legs + i * 4 + 3, limbs[i][3], false)
  }
  function ball(d, r, h) {
    if (n >= limit) return
    const touch = clamp(1.19 - 4.373 * (d.y - h - r))
    shoe.setXYZW(n, d.x, h, d.z, 0)
    slant.setXYZW(n, 0, 0, r * 3.163, r * 3.163)
    falloff.setXYZ(n, 0.637 * touch, 0.168 * clamp(0.92 - 0.674 * (d.y - h)), 13.591)
    n++
  }
  function finish() {
    obj.visible = n > 0
    g.instanceCount = n
    if (n) shoe.needsUpdate = slant.needsUpdate = falloff.needsUpdate = true
    n = 0
  }
  return { draw, ball, finish }
}
