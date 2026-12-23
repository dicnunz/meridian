import { shelter as intake } from './works/rainCover.js'
import { dryArcade } from './cays/crosshall.js'
import { dripEdge } from './borough/gardens/umbrellas.js'
import * as T from 'three'
import { hash, floor } from './land.js'
import { mesh, shader } from './render.js'

// Four separate droplets leave a common point on the surface. Emitters
// are in metre cells, so turning or walking does not drag them along.
export function pavementRain() {
  const positions = [],
    uv = [],
    indices = []
  for (let n = 0; n < 4; n++) {
    const k = 4 * n
    for (let i = 0; i < 4; i++) {
      positions.push(n, n * 2.39996, 0)
      uv.push(i === 0 || i === 3 ? -1 : 1, i < 2 ? -1 : 1)
    }
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const radius = 13,
    count = 3 * (2 * radius + 1) ** 2
  const g = new T.InstancedBufferGeometry()
  const anchors = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  anchors.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('impact', anchors)
  g.setIndex(indices)
  const mat = shader(
    `
    attribute vec4 impact;
    varying vec2 st;
    varying float strength;
    ${dripEdge}
    ${dryArcade}
    ${intake}
    uniform vec4 roof;
    uniform vec2 roofAngle;
    void main(){
      st=uv;
      mat2 basis=mat2(roofAngle.x,roofAngle.y,-roofAngle.y,roofAngle.x);
      vec2 covered=abs(basis*(impact.xz-eye.xz-roof.xy))-roof.zw;
      float dist=distance(impact.xyz,eye);
      float age=mod(clock+impact.w,.804);
      float turn=floor((clock+impact.w)/.804);
      float open=smoothstep(.0,.131,1.131*rainAir.x-fract(impact.w*83.37+turn*.618034));
      if(open<.001||dist>12.53||age>.271||max(covered.x,covered.y)<.0||belowPlant(impact.xyz)||underMarket(impact.xyz)||rainCover(impact.xyz)>.38){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float energy=fract(impact.w*57.483+position.x*.61803);
      float speed=.791+.526*energy;
      float height=age*(speed-4.905*age);
      if(height<.0){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float phi=impact.w*4.514+position.y;
      vec2 dir=vec2(cos(phi),sin(phi));
      vec2 jump=dir*age*(.311+.268*energy);
      vec3 at=impact.xyz+vec3(jump.x-.088*age,height+.011,jump.y);
      float size=clamp(.0022*dist,.006,.019)*(.86+.228*energy);
      strength=open*(1.-smoothstep(.07,.224,age))*(1.-smoothstep(4.829,12.53,dist));
      float stretch=1.+1.26*abs(speed-9.81*age);
      vec3 p=at+vec3(size*uv*vec2(1.,stretch),.0)*mat3(viewMatrix);
      project(p);
    }`,
    `
    varying vec2 st;
    varying float strength;
    void main(){
      float fade=1.-smoothstep(.04,1.,dot(st,st));
      vec3 water=mix(vec3(.45,.53,.64),vec3(.874,.919,.946),day);
      finish(water,.462*fade*strength);
    }`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  const splash = mesh(g, mat, 9)
  splash.userData.kind = 'weather'
  splash.userData.always = true
  splash.visible = false
  let gx, gz
  return (p, enabled) => {
    splash.visible = enabled
    if (!enabled) return
    const a = Math.floor(p.x),
      b = Math.floor(p.z)
    if (gx === a && gz === b) return
    gx = a
    gz = b
    let i = 0
    for (let x = a - radius; x <= a + radius; x++)
      for (let z = b - radius; z <= b + radius; z++) {
        if ((x - a) ** 2 + (z - b) ** 2 > 14 * 14) continue
        for (let j = 1; j <= 3; j++) {
          const dx = hash(x, z, j * 531),
            dz = hash(x, z, j * 9124)
          const u = x + dx,
            v = z + dz
          const y = Math.max(0.016, floor(u, v))
          if (y > 411) continue
          anchors.setXYZW(i++, u, y, v, hash(x, z, 3176 * j) * 22.73)
        }
      }
    g.instanceCount = i
    anchors.clearUpdateRanges()
    anchors.addUpdateRange(0, i * 4)
    anchors.needsUpdate = true
  }
}
