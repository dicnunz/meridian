import { projectWalker, shadowFrame } from './silhouette.js'
import { bell } from './survey.js'
import {
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
} from 'three'
import { U, mesh, shader, uni } from '../render.js'

const vertex = `
attribute vec4 origin,extent;
attribute vec4 rayX,rayY;
attribute vec4 body0,body1,body2,body3,body4,body5,body6,body7;
varying vec4 bones[8];
varying vec4 shadeLine;
void main(){
   vec2 pt=extent.xy+position.xy*extent.zw;
   vec3 where=origin.xyz-eye;
   vec3 q=where+pt.x*rayX.xyz+pt.y*rayY.xyz;
   float t=q.x/R;
   float rad=R-eye.y-q.y;
   float s=sin(.5*t);
   vPos=vec3(rad*sin(t),q.y+2.*rad*s*s,q.z);
   bones[0]=body0;bones[1]=body1;
   bones[2]=body2;bones[3]=body3;
   bones[4]=body4;bones[5]=body5;
   bones[6]=body6;bones[7]=body7;
   shadeLine=vec4(pt,origin.w,rayY.w);
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;
   placeDepth();
}`
const fragment = `
varying vec4 bones[8];
varying vec4 shadeLine;
float limb(vec2 p,vec2 a,vec2 b,vec2 widths){
   vec2 v=b-a;
   float t=clamp(dot(p-a,v)/max(.00001,dot(v,v)),.0,1.);
   return length(p-a-v*t)-mix(widths.x,widths.y,t)*shadeLine.z;
}
void main(){
   vec2 p=shadeLine.xy;
   // The two shoulder joints are 9 and 12. A raised hand, a bent
   // forearm over a book and the two knees retain separate contours.
   float q=limb(p,bones[0].xy,bones[0].zw,vec2(.153,.168));
   q=min(q,limb(p,bones[4].zw,bones[6].xy,vec2(.081)));
   q=min(q,limb(p,bones[0].zw,bones[7].zw,vec2(.112,.075)));
   q=min(q,limb(p,bones[1].xy,bones[7].zw,vec2(.128,.068)));
   q=min(q,limb(p,bones[1].zw,bones[2].xy,vec2(.106,.076)));
   q=min(q,limb(p,bones[2].xy,bones[2].zw,vec2(.077,.059)));
   q=min(q,limb(p,bones[3].xy,bones[3].zw,vec2(.106,.076)));
   q=min(q,limb(p,bones[3].zw,bones[4].xy,vec2(.077,.059)));
   q=min(q,limb(p,bones[4].zw,bones[5].xy,vec2(.081,.058)));
   q=min(q,limb(p,bones[5].xy,bones[5].zw,vec2(.055,.046)));
   q=min(q,limb(p,bones[6].xy,bones[6].zw,vec2(.081,.058)));
   q=min(q,limb(p,bones[6].zw,bones[7].xy,vec2(.055,.046)));
   float pixel=clamp(.71*fwidth(q),.0,.168);
   float penumbra=.025+.009*min(1.,abs(p.y))+.814*pixel;
   float weight=1.-smoothstep(-penumbra,penumbra,q);
   float exposure=smoothstep(.591,.991,direct(vPos));
   finish(vec3(.084,.087,.122),exposure*weight*shadeLine.w);
}`

// Only for the quick camera. Stills, detail shadows and mirrors keep
// their own depth passes. One compact stream for all passing shadows.
export function passingShade() {
  uni('motionShade', true)
  const frame = shadowFrame()
  const slots = 128,
    stride = 48
  const geo = new InstancedBufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const array = new Float32Array(slots * stride)
  const group = new InstancedInterleavedBuffer(array, stride, 1)
  group.setUsage(DynamicDrawUsage)
  const names = [
    'origin',
    'extent',
    'rayX',
    'rayY',
    'body0',
    'body1',
    'body2',
    'body3',
    'body4',
    'body5',
    'body6',
    'body7',
  ]
  names.forEach((key, k) => geo.setAttribute(key, new InterleavedBufferAttribute(group, 4, k * 4)))
  const sun = shader(vertex, fragment, { depthWrite: false, transparent: true, forceSinglePass: true })
  const o = mesh(geo, sun, 0.8327)
  o.visible = false
  o.userData.kind = 'passing-shade'
  o.userData.bays = (eye, fast) => {
    o.layers.mask = fast && !U.mirroring.value && U.motionShade.value ? 1 : 0
  }
  let n = 0
  function take(person, d, street, slope) {
    if (
      !U.fast.value ||
      n >= slots ||
      d > 33 ||
      U.day.value < 0.1 ||
      U.storm.value > 0.778 ||
      !U.motionShade.value
    )
      return
    const p = person.position
    // Don't paint through gallery openings, stairs or a curb.
    if (street ? d > 13 || !slope : Math.abs(p.y - bell.top) > 0.006) return
    if (!projectWalker(frame, person, slope, U.sun.value, U.eye.value)) return
    const strength = 0.383 * U.day.value * Math.max(0, 1 - 1.21 * U.storm.value) * frame.intensity
    const fade = Math.min(1, street ? (13 - d) * 0.25 : (33 - d) * 0.091)
    if (strength * fade < 0.007) return
    const i = n++ * stride
    array[i] = p.x
    array[i + 1] = p.y + 0.0091
    array[i + 2] = p.z
    array[i + 3] = frame.size
    array.set(frame.region, i + 4)
    array.set(frame.across, i + 8)
    array.set(frame.up, i + 12)
    array[i + 15] = strength * fade
    array.set(frame.points, i + 16)
  }
  function end() {
    geo.instanceCount = n
    o.visible = n !== 0
    if (n) {
      group.clearUpdateRanges()
      group.addUpdateRange(0, n * stride)
      group.needsUpdate = true
    }
    n = 0
  }
  return { take, end }
}
