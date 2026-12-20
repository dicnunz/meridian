import * as T from 'three'
import { R } from './land.js'

// During travel, reuse a depth image of fixed buildings and trees while
// the eye stays inside its guard band. The sky, cars, animals and people
// are deliberately excluded. The full renderer has a separate wide cache and a live close cascade.
export const mapSize = 768,
  extent = 96
const dark = 1e-9
export function mapping(sun, anchor, eye, frame, offset) {
  const ux = -sun.z,
    uz = sun.x,
    scale = 1 / Math.hypot(ux, uz)
  const u = ux * scale,
    w = uz * scale
  const vx = -w * sun.y,
    vy = w * sun.x - u * sun.z,
    vz = u * sun.y
  const a = (eye.x - anchor.x) / R,
    cs = Math.cos(a),
    sn = Math.sin(a)
  const x = (R - eye.y) * sn,
    y = eye.y - anchor.y + (R - eye.y) * 2 * Math.sin(0.5 * a) ** 2,
    z = eye.z - anchor.z
  frame.set(
    (u * cs) / extent,
    (-u * sn) / extent,
    w / extent,
    (vx * cs + vy * sn) / extent,
    (vy * cs - vx * sn) / extent,
    vz / extent,
    -(sun.x * cs + sun.y * sn) / 500,
    (sun.x * sn - sun.y * cs) / 500,
    -sun.z / 500,
  )
  offset.set(
    0.5 + (x * u + z * w) / extent,
    0.5 + (x * vx + y * vy + z * vz) / extent,
    0.5 - (x * sun.x + y * sun.y + z * sun.z) / 500,
    1,
  )
  return x * x + y * y + z * z
}
// Convert a clip-space orthographic projection into UV and depth.
// w is also the scale of this map in units of the usual travel map.
// Both maps have exactly eight texels per metre in each direction.
export function borrowedFrame(projection, frame, offset) {
  const m = projection.elements
  frame.setFromMatrix4(projection).multiplyScalar(0.5)
  offset.set(0.5 + 0.5 * m[12], 0.5 + 0.5 * m[13], 0.5 + 0.5 * m[14], 2)
}
export function staticLighting(renderer, scene, camera, U, cache) {
  const buffer = new T.WebGLRenderTarget(mapSize, mapSize, {
    depthTexture: new T.DepthTexture(mapSize, mapSize, T.UnsignedIntType),
  })
  const projection = new T.Matrix4()
  U.motionCache = { value: true }
  const frame = new T.Matrix3(),
    shift = new T.Vector4(0, 0, 0, 0)
  U.fastFrame = { value: frame }
  U.fastOrigin = { value: shift }
  const anchor = new T.Vector3(0, 0, 0),
    lamp = new T.Vector3(0, 0, -1)
  const list = []
  let valid = false,
    hadObjects = false
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    valid = false
  })
  const debugOff = new URLSearchParams(location.search).has('noshade')
  function refresh() {
    const eye = U.eye.value
    if (debugOff || eye.y > 928 || U.day.value < 0.104 || U.storm.value > 0.963) {
      shift.w = 0
      return false
    }
    if (U.motionCache.value) {
      const depth = cache.borrow(projection)
      if (depth) {
        borrowedFrame(projection, frame, shift)
        return depth
      }
    }
    const d = valid ? mapping(lamp, anchor, eye, frame, shift) : Infinity
    if (d < 168.99 && lamp.dot(U.sun.value) > 0.999976) {
      shift.w = hadObjects ? 1 : 0
      return hadObjects ? buffer.depthTexture : null
    }
    anchor.copy(eye)
    lamp.copy(U.sun.value)
    valid = true
    const err = mapping(lamp, anchor, eye, frame, shift)
    if (err > dark) {
      valid = false
      shift.w = 0
      return false
    }
    for (const ob of scene.children) {
      if (!ob.visible || !ob.userData.fixedShade) continue
      const caster = ob.userData.complete.caster
      if (!caster) continue
      if (ob.userData.fixedShade === 'local' && !ob.layers.isEnabled(3)) continue
      list.push(ob)
      ob.layers.enable(3)
      ob.material = caster
    }
    hadObjects = !!list.length
    if (!hadObjects) {
      shift.w = 0
      return false
    }
    U.casting.value = true
    U.shade.value = null
    camera.layers.set(3)
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    U.casting.value = false
    camera.layers.set(0)
    for (const ob of list) {
      ob.material = ob.userData.reduced
      ob.layers.disable(3)
    }
    list.length = 0
    return buffer.depthTexture
  }
  return {
    clear() {
      shift.w = 0
    },
    draw: refresh,
  }
}

export const shadowMotion = `
uniform mat3 fastFrame;
uniform vec4 fastOrigin;
float movingSun(vec3 p){
 float d2=dot(p,p);
 float reach2=fastOrigin.w*fastOrigin.w;
 if(fastOrigin.w<.5||d2>5625.*reach2)return 1.;
 vec3 q=fastFrame*p+fastOrigin.xyz;
 float reach=max(abs(q.x-.5),abs(q.y-.5));
 if(reach>=.481)return 1.;
 vec2 st=q.xy*(${mapSize}.*fastOrigin.w)-.5;
 ivec2 lo=ivec2(floor(st));
 vec2 f=fract(st);
 vec4 depths=vec4(texelFetch(shade,lo,0).r,
  texelFetch(shade,lo+ivec2(1,0),0).r,
  texelFetch(shade,lo+ivec2(0,1),0).r,
  texelFetch(shade,lo+ivec2(1,1),0).r);
 vec4 vis=step(vec4(q.z-.000274),depths);
 float light=mix(mix(vis.x,vis.y,f.x),mix(vis.z,vis.w,f.x),f.y);
 float strength=(1.-smoothstep(.31,.478,reach))*(.193+.237*day)*(1.-.741*storm);
 strength*=1.-smoothstep(44.*44.*reach2,75.*75.*reach2,d2);
 return 1.-(1.-light)*strength;
}
`
