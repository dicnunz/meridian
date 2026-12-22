import * as T from 'three'
import { packed as houndModel } from '../../src/hounds/packing.js'
import { vertex, fragment } from '../../src/hounds/fibre.js'
import { pose } from '../../src/hounds/stride.js'
import { bones, limbs, legs, muzzle } from '../../src/hounds/points.js'
const base = `
varying vec3 vPos;
varying float depth;
uniform float clock,day;
uniform vec3 eye,sun;
const float R=15000.;
const bool casting=false;
`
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
export function studio(w, h) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(w, h)
  document.body.replaceChildren(renderer.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x859397)
  const camera = new T.PerspectiveCamera(32, w / h, 0.016, 99)
  const joints = Array.from({ length: bones }, () => new T.Matrix4())
  const light = new T.Vector3(1, 0.73, 0.436).normalize()
  const uniforms = {
    clock: { value: 0 },
    day: { value: 1 },
    variation: { value: new T.Vector4(0, 0, 0, 0) },
    joints: { value: joints },
    sun: { value: light },
    eye: { value: new T.Vector3() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vs,
    fragmentShader: fs,
    side: T.DoubleSide,
  })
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
        float dim=.961-.35*exp(-dot(r,r)*6.);
        for(int i=0;i<4;i++){
            vec2 d=world.xz-paws[i].xz;
            d.y-=.024;
            dim*=1.-.741*exp(-dot(d*d,vec2(344.,217.))-abs(paws[i].y-.04)*16.);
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
      range = 1.88,
      focus = [0, 0.414, 0],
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
    const k = shape * 10 + level
    if (!objects.has(k)) objects.set(k, houndModel(shape, level))
    model.geometry = objects.get(k)
    uniforms.variation.value.set(seed, shape, d.perk || 0, d.blink || 0)
    uniforms.clock.value = time
    const pant = pose(joints, { ...d, shape, seed }, time, () => 0)
    for (let i = 0; i < 4; i++) paws[i].fromArray(limbs[i][3]).applyMatrix4(joints[legs + i * 4 + 3])
    if (d.ball) {
      if (!window.previewBall) {
        const mesh = (window.previewBall = new T.Mesh(
          new T.SphereGeometry(0.0327, 36, 16),
          new T.MeshBasicMaterial({ color: 0xced652 }),
        ))
        scene.add(mesh)
      }
      const ball = window.previewBall
      ball.visible = true
      ball.position.set(0, 0.602, 0.561).applyMatrix4(joints[3]).sub(eye)
    } else if (window.previewBall) window.previewBall.visible = false
    renderer.render(scene, camera)
    return {
      pant,
      triangles: renderer.info.render.triangles,
      image: renderer.domElement.toDataURL('image/jpeg', 0.956).split(',')[1],
    }
  }
}
