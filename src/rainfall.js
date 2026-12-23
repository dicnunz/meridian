import { shelter as intake } from './works/rainCover.js'
import { dryArcade } from './cays/crosshall.js'
import { dripEdge } from './borough/gardens/umbrellas.js'
import * as T from 'three'
import { floor,wrap } from './land.js'
import { Shower,rainTempo } from './valley/cloudburst.js'
import { mesh, shader, U } from './render.js'

// A crown and four airborne droplets share the point and time of
// impact with the outgoing rings on puddles and lakes.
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
  // A conical sheet connects the scattered first drops for the first
  // 90 ms. Its rim tears in five places as the cavity collapses.
  const slices=10
  for (let j=0;j<slices;j++) {
    const a=j*2*Math.PI/slices
    const k=16+2*j,l=16+2*((j+1)%slices)
    for (let tip=0;tip<2;tip++) {
      positions.push(4+(j%2),a,tip)
      uv.push(j%2,tip)
    }
    indices.push(k,l,k+1,l,l+1,k+1)
  }
  const source = new Shower()
  const g = new T.InstancedBufferGeometry()
  const anchors = new T.InstancedBufferAttribute(source.anchors,4)
  g.instanceCount = anchors.count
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
    varying float crown;
    ${dripEdge}
    ${dryArcade}
    ${intake}
    ${rainTempo}
    uniform vec4 roof;
    uniform vec2 roofAngle;
    void main(){
      st=uv;
      mat2 basis=mat2(roofAngle.x,roofAngle.y,-roofAngle.y,roofAngle.x);
      vec2 covered=abs(basis*(impact.xz-eye.xz-roof.xy))-roof.zw;
      float dist=distance(impact.xyz,eye);
      vec2 ageOpen=splashTime(impact.w);
      float age=ageOpen.x;
      float open=ageOpen.y;
      crown=step(3.5,position.x);
      if((crown>.5&&(age>.094||dist>6.5))||open<.001||dist>12.53||age>.271||max(covered.x,covered.y)<.0||belowPlant(impact.xyz)||underMarket(impact.xyz)||rainCover(impact.xyz)>.38){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float energy=fract(impact.w*57.483+position.x*.61803);
      float angle=impact.w*117.371+fract(clock-age)*37.41+position.y;
      vec2 dir=vec2(cos(angle),sin(angle));
      if(crown>.5){
        float s=clamp(age/.094,.0,1.);
        float z=position.z;
        float lift=4.*s*(1.-s);
        float h=lift*z*(position.x>4.5?.027:.011)*(.81+.36*energy);
        float r=.009+.031*sqrt(s)+.011*z;
        strength=open*(1.-smoothstep(.23,1.,s))*(1.-smoothstep(2.7,6.5,dist));
        project(impact.xyz+vec3(dir.x*r-.088*age,h+.006,r*dir.y));
        return;
      }
      float speed=.652+.524*energy;
      float height=age*(speed-4.905*age);
      if(height<.0){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      vec2 jump=dir*age*(.311+.268*energy);
      vec3 at=impact.xyz+vec3(jump.x-.088*age,height+.014,jump.y);
      float size=clamp(.00119*dist,.0038,.012)*(.86+.228*energy);
      strength=open*(1.-smoothstep(.07,.224,age))*(1.-smoothstep(4.829,12.53,dist));
      float stretch=1.+1.26*abs(speed-9.81*age);
      vec3 p=at+vec3(size*uv*vec2(1.,stretch),.0)*mat3(viewMatrix);
      project(p);
    }`,
    `
    varying vec2 st;
    varying float strength;
    varying float crown;
    void main(){
      float fade=1.-smoothstep(.04,1.,dot(st,st));
      if(crown>.5)fade=.26+.46*st.x+.58*smoothstep(.59,1.,st.y);
      vec3 water=mix(vec3(.45,.53,.64),vec3(.874,.919,.946),day);
      finish(water,(.173+.254*day)*fade*strength);
    }`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  const splash = mesh(g, mat, 9)
  splash.userData.kind = 'weather'
  splash.userData.always = true
  splash.visible = false
  const height=(x,z)=>floor(wrap(x),z)
  return (p, enabled) => {
    splash.visible = enabled
    if (!enabled) return
    if (source.update(U.eye.value.x,U.eye.value.z,height)) anchors.needsUpdate=true
  }
}
