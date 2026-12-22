import * as fibre from '../../../src/hounds/fibre.js'
import { pose } from '../../../src/hounds/stride.js'
import { model as dogModel } from '../../../src/hounds/packing.js'
import { bones, legs, limbs as pads } from '../../../src/hounds/points.js'
import * as T from 'three'
import { bovine } from '../../../src/cattle.js'
import { deerModel } from '../../../src/doe.js'
import { poseBovine } from '../../../src/gait.js'
import { poseDeer } from '../../../src/deerGait.js'
import { limbs } from '../../../src/range.js'
import { legJoints, articular } from '../../../src/deerBones.js'
import * as hart from '../../../src/valley/fauna/hart.js'
import * as calico from '../../../src/valley/fauna/calico.js'
const base = `
varying vec3 vPos;
varying float depth;
uniform float clock,day;
uniform vec3 eye,sun;
const float R=15000.;
const bool casting=false;
`
function program({ vertex, fragment }, uniforms) {
  const vs =
    base +
    `
vec4 shadowClip(vec3 p){return vec4(p,1.);}
void placeDepth(){}
` +
    vertex
  const fs =
    base +
    `
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 air(vec3 v){return mix(vec3(.18,.213,.173),vec3(.75,.794,.858),smoothstep(-.16,.45,v.y));}
vec3 lit(vec3 c){return c*vec3(1.,.99,.949);}
float direct(vec3 v){return .94;}
vec3 atmos(vec3 c,vec3 v){return c;}
vec3 passingLights(vec3 v){return vec3(0.);}
void finish(vec3 c,float a){gl_FragColor=vec4((1.16*c-.02)/(1.+.118*c*c),a);}
` +
    fragment
  return new T.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, side: T.DoubleSide })
}
export function studio(w, h) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(w, h)
  document.body.replaceChildren(renderer.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x859397)
  const camera = new T.PerspectiveCamera(32, w / h, 0.016, 99)
  const joints = Array.from({ length: Math.max(bones, articular) }, () => new T.Matrix4())
  const light = new T.Vector3(1, 0.73, 0.436).normalize()
  const uniforms = {
    clock: { value: 0 },
    day: { value: 1 },
    variation: { value: new T.Vector4(0, 0, 0, 0) },
    joints: { value: joints },
    sun: { value: light },
    eye: { value: new T.Vector3() },
  }
  uniforms.hideInfo = { value: new T.Vector2() }
  const coats = [program(calico, uniforms), program(hart, uniforms), program(fibre, uniforms)],
    material = coats[0]
  const model = new T.Mesh(new T.BufferGeometry(), material)
  model.frustumCulled = false
  scene.add(model)
  const objects = new Map()
  const paws = Array.from({ length: 4 }, () => new T.Vector3())
  const floor = new T.Mesh(
    new T.PlaneGeometry(600, 600),
    new T.ShaderMaterial({
      uniforms: { eye: uniforms.eye, paws: { value: paws } },
      vertexShader: `
      varying vec3 world;
      uniform vec3 eye;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world-eye,1.);}`,
      fragmentShader: `
      varying vec3 world;
      uniform vec3 paws[4];
      void main(){
        vec2 r=world.xz;
        float dim=.961-.45*exp(-dot(r*vec2(1.7,.8),r*vec2(1.7,.8))*2.);
        for(int i=0;i<4;i++){
            vec2 d=world.xz-paws[i].xz;
            d.y-=.024;
            dim*=1.-.741*exp(-dot(d*d,vec2(128.,62.))-abs(paws[i].y-.04)*16.);
        }
        float t=.31+.77*exp(-.136*length(world.xz));
        gl_FragColor=vec4(dim*t*vec3(.587,.633,.64),1.);
      }
   `,
    }),
  )
  floor.rotation.x = -Math.PI * 0.5
  floor.frustumCulled = false
  scene.add(floor)
  window.go = (d) => {
    const {
      shape = 0,
      seed = 0.5,
      time = 4,
      level = 2,
      az = 1.19,
      el = 0.04,
      range = 4.3,
      focus = [0, 0.858, 0.141],
      sun = [0.441, 0.716, 0.541],
      fov = 32,
    } = d
    light.fromArray(sun).normalize()
    const zoom = range
    const eye = uniforms.eye.value
      .setFromSphericalCoords(zoom, Math.PI * 0.5 - el, az)
      .add(new T.Vector3(...focus))
    camera.position.copy(eye)
    camera.lookAt(...focus)
    camera.position.set(0, 0, 0)
    camera.fov = fov
    camera.updateProjectionMatrix()

    const roe = d.canine ? 2 : d.roe ? 1 : 0
    const k = roe * 100 + shape * 10 + level
    if (!objects.has(k))
      objects.set(k, roe === 2 ? dogModel(shape, level) : roe ? deerModel(shape, level) : bovine(level))
    model.material = coats[roe]
    model.geometry = objects.get(k)
    uniforms.hideInfo.value.set(seed, shape)
    uniforms.variation.value.set(
      seed,
      shape,
      d.perk || d.alarm || 0,
      d.canine ? d.blink || 0 : d.speed || 0,
    )
    uniforms.clock.value = time
    const a = {
      x: 0,
      y: 0,
      z: 0,
      size: 1,
      yaw: 0,
      speed: 0,
      phase: 0.08,
      travelling: 1,
      alarm: 0,
      turn: 0,
      attention: 0,
      feed: 0,
      ...d,
      seed,
    }
    const p = d.observer ? new T.Vector3(...d.observer) : new T.Vector3(0, 1.55, 20)
    if (roe === 2) pose(joints, a, time)
    else if (roe) poseDeer(joints, a, time)
    else poseBovine(joints, p, a, time)
    if (d.still) for (let m of joints) m.identity()
    for (let j = 0; j < 4; j++) {
      paws[j]
        .fromArray(roe === 2 ? pads[j][3] : roe ? legJoints[j][3] : limbs(j)[2])
        .applyMatrix4(joints[roe === 2 ? legs + j * 4 + 3 : roe ? 10 + j * 4 : 15 + j])
    }
    renderer.render(scene, camera)
    return {
      triangles: renderer.info.render.triangles,
      image: renderer.domElement.toDataURL('image/jpeg', 0.961).split(',')[1],
    }
  }
}
