import { passingShade } from './passingShade.js'
// The ambient part of a pedestrian's shadow narrows under either
// shoe as the gait transfers weight. Use the two ankle joints, not
// the character root. The directional silhouettes are a separate pass.
import {
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
} from 'three'
import { U, mesh, shader } from '../render.js'
import { bell } from './survey.js'
const limit = 190
const vertex = `
attribute vec4 stand,feet;
attribute vec3 weight;
attribute vec2 incline;
varying vec4 shoes;
varying vec3 pressure;
varying vec2 delta;
void main(){
  delta=position.xz;
  float c=cos(stand.w),s=sin(stand.w);
  vec2 d=mat2(c,-s,s,c)*delta;
  float x=(stand.x-eye.x+d.x)/R;
  float h=stand.y+.0093+dot(incline,delta);
  vPos=vec3((R-h)*sin(x),h-eye.y+(R-h)*2.*sin(x*.5)*sin(x*.5),stand.z-eye.z+d.y);
  shoes=feet;
  pressure=weight;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=1.+gl_Position.w;
  placeDepth();
}`
const fragment = `
varying vec4 shoes;
varying vec3 pressure;
varying vec2 delta;
float shoe(vec2 u,float lift) {
  vec2 a=u/vec2(.111,.217);
  float cover=dot(a,a);
  return exp(-.897*cover)*.238*lift+exp(-.319*cover)*.147;
}
void main(){
   vec2 p=delta*vec2(1.22,1.074);
   float broad=max(.0,1.-dot(p,p));
   float dark=.167*broad*broad;
   dark+=shoe(delta-shoes.xy,pressure.x)+shoe(delta-shoes.zw,pressure.y);
   finish(vec3(.024,.023,.031),min(.623,dark)*pressure.z);
}`
export function contacts() {
  const shades = passingShade()
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3))
  g.setIndex([0, 2, 1, 0, 3, 2])
  function channel(name, n) {
    const a = new InstancedBufferAttribute(new Float32Array(limit * n), n)
    g.setAttribute(name, a.setUsage(DynamicDrawUsage))
    return a
  }
  const stand = channel('stand', 4),
    feet = channel('feet', 4),
    incline = channel('incline', 2),
    weight = channel('weight', 3)
  const material = shader(vertex, fragment, { depthWrite: false, transparent: true, forceSinglePass: true })
  const o = mesh(g, material, 0.836)
  o.visible = false
  o.userData.kind = 'contact'
  o.userData.bays = () => {
    o.layers.mask = U.mirroring.value ? 0 : 1
  }
  let n = 0
  function take(person, d, street, slope) {
    if (d > 45 || n >= limit) return
    const p = person.position
    const level = p.y - bell.top
    if (!street && level > 0.002 && level < bell.gallery - 0.002) return
    shades.take(person, d, street, slope)
    const { x: w, y: h } = person.scale
    const j = person.userData.joints
    const a = j[5].elements,
      b = j[8].elements
    stand.setXYZW(n, p.x, p.y, p.z, person.rotation.y)
    feet.setXYZW(n, a[12] * w, (a[14] + 0.052) * w, b[12] * w, (b[14] + 0.052) * w)
    const u = slope?.u || 0,
      v = slope?.v || 0
    incline.setXY(n, u, v)
    const shadow = (a) =>
      Math.max(0, 1 - 8.49 * Math.max(0, h * (a[13] - 0.089) - w * (u * a[12] + v * a[14])))
    weight.setXYZ(n, shadow(a), shadow(b), Math.min(1, (45 - d) * 0.069))
    n++
  }
  function end() {
    shades.end()
    g.instanceCount = n
    o.visible = n > 0
    if (n) incline.needsUpdate = stand.needsUpdate = feet.needsUpdate = weight.needsUpdate = true
    n = 0
  }
  return { take, end }
}
