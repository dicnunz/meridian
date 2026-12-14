import * as T from 'three'
import { renderer, camera, lens, U, base } from './render.js'
import { egress } from './egress.js'
import { flightDeck } from './pod.js'
import { rotationRate } from './orbit.js'
import { airframe } from './hull.js'
import { metalVertex, metalFragment } from './metal.js'
import { astronomy } from './astronomy.js'

function insignia() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = '#d3d6d0'
  g.fillRect(0, 0, 2048, 512)
  g.fillStyle = '#30383a'
  g.font = 'bold 264px Arial'
  g.fillText('M E R I D I A N', 478, 316, 1484)
  g.font = 'bold 74px monospace'
  g.fillStyle = '#aa431f'
  g.fillText('O R B I T A L   H A B I T A T     /     0 1', 491, 419, 1466)
  g.beginPath()
  g.arc(257, 259, 158, 0, Math.PI * 2)
  g.strokeStyle = '#223238'
  g.lineWidth = 31
  g.stroke()
  g.beginPath()
  g.ellipse(257, 259, 78, 226, 0.663, 0, Math.PI * 2)
  g.strokeStyle = '#be5029'
  g.lineWidth = 25
  g.stroke()
  const t = new T.CanvasTexture(c)
  t.anisotropy = 4
  return t
}
const stellar = `
varying vec3 ray;
${astronomy}
void main(){
  vec3 v=normalize(ray);
  vec3 c=universe(v);
  vec3 l=normalize(vec3(-.326185,.720532,.611911));
  float radius=length(v-l);
  float s=max(0.,dot(v,l));
  float glow=exp(-11.*radius)*.59+exp(-38.*radius)*.874;
  glow+=.032*pow(s,5.);
  float spot=1.-smoothstep(.007,.0086,radius);
  float crossbeam=exp(-414.*abs(v.y-l.y))*pow(s,132.);
  vec3 dusk=vec3(1.,.889,.696)*(glow+.3*crossbeam)+spot*vec3(1.);
  vec2 p=vec2(atan(v.x,-v.z)*.15915494,asin(clamp(v.y,-1.,1.))*.31830989);
  vec3 field=texture2D(vapour,vec2(1.,.5)*p*3.429).rgb;
  float turn=abs(dot(v,normalize(vec3(.088,.628,.744))));
  float veil=exp(-13.4*turn)*(.41+.88*field.r);
  c+=vec3(.051,.066,.095)*veil;
  c+=constellation(p+81.273,1172.,.96-.22*veil,max(.00003,length(fwidth(p))))*(.336+.68*veil);
  gl_FragColor=vec4(c+dusk,1.);
}`
function sky() {
  const material = new T.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `
      varying vec3 ray;
      void main(){
        gl_Position=vec4(position.xy,1.,1.);
        ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
      }`,
    fragmentShader: base + 'uniform sampler2D vapour;' + stellar,
    depthWrite: false,
    depthTest: true,
  })
  const ob = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  ob.frustumCulled = false
  ob.renderOrder = 20
  return ob
}
let current = null
function construct() {
  const scene = new T.Scene()
  const shade = new T.WebGLRenderTarget(1344, 3072, {
    depthTexture: new T.DepthTexture(1344, 3072, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const observer = new T.Vector3(),
    spin = new T.Vector2(1, 0)
  const common = {
    clock: U.clock,
    casting: { value: false },
    fast: { value: false },
    biomes: U.biomes,
    vapour: U.vapour,
    occluder: { value: null },
    badge: { value: insignia() },
    observer: { value: observer },
    bore: { value: new T.Vector3() },
  }
  const programs = [false, true].map((rotating) => {
    const uniforms = { ...common, spin: { value: rotating ? spin : new T.Vector2(1, 0) } }
    return {
      normal: new T.ShaderMaterial({
        vertexShader: metalVertex,
        fragmentShader: metalFragment,
        uniforms,
        side: T.DoubleSide,
      }),
      depth: new T.ShaderMaterial({
        vertexShader: metalVertex,
        fragmentShader: 'void main(){}',
        uniforms,
        colorWrite: false,
        side: T.DoubleSide,
      }),
    }
  })
  const cache = []
  const firmament = sky()
  const scope = flightDeck(),
    tube = egress(scene, common)
  scene.add(firmament)
  function level(simple) {
    const i = Number(simple)
    if (cache[i]) return cache[i]
    let surfaces = airframe(simple)
    let meshes = []
    for (const [k, list] of [surfaces.fixed, surfaces.rotating].entries()) {
      for (let g of list) {
        const program = programs[k],
          m = new T.Mesh(g, program.normal)
        m.userData = program
        m.frustumCulled = false
        m.visible = false
        scene.add(m)
        meshes.push(m)
      }
    }
    cache[i] = meshes
    return meshes
  }
  return (p, time, fast, balanced) => {
    const q = p.pod
    observer.set(q.x, q.y, q.z)
    const t = time * rotationRate
    spin.set(Math.cos(t), Math.sin(t))
    U.volume.value = 0
    U.storm.value = 0
    U.gold.value = 0
    U.day.value = 1
    lens.uniforms.spray.value.set(time, 0, 0)
    U.fast.value = fast
    common.fast.value = fast
    camera.layers.set(0)
    const selected = level(fast)
    for (let model of selected) model.visible = true
    if (!fast) {
      common.casting.value = true
      common.occluder.value = null
      firmament.visible = false
      for (let model of selected) model.material = model.userData.depth
      renderer.setRenderTarget(shade)
      renderer.render(scene, camera)
      common.casting.value = false
      common.occluder.value = shade.depthTexture
      firmament.visible = true
      for (let model of selected) model.material = model.userData.normal
      lens.capture(camera, balanced, false, false)
    } else renderer.setRenderTarget(null)
    tube(q, time, true)
    renderer.render(scene, camera)
    tube(q, time, false)
    scope(renderer, camera, p, time)
    if (!fast) lens.resolve()
    for (let model of selected) model.visible = false
  }
}
export function exterior(p, time, fast, balanced) {
  if (!current) current = construct()
  current(p, time, fast, balanced)
}
