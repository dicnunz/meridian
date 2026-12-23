import * as T from 'three'
import { articulation } from './sweep.js'
import { swingIn } from './hinge.js'

// A dedicated small light camera resolves the steering rim, keycaps,
// hands and the shadow of the windscreen header. Its depth is measured
// only across the car, even on a bridge several kilometres from datum.
export function sunshine(U, renderer, uni) {
  const canvas = new T.WebGLRenderTarget(768, 768, {
    depthTexture: new T.DepthTexture(768, 768, T.UnsignedIntType),
    stencilBuffer: false,
  })
  const projection = new T.Matrix4(),
    worldToLocal = new T.Matrix3()
  uni('cabinProjection', projection)
  uni('cabinOccluders', null)
  uni('pilotFrame', worldToLocal)
  const light = new T.OrthographicCamera(-1.417, 1.417, 1.417, -1.417, 0.1, 7.4)
  const scene = new T.Scene(),
    slots = []
  const front = new T.Vector3(),
    turn = new T.Matrix4()
  const material = (hands) =>
    new T.ShaderMaterial({
      uniforms: U,
      side: T.DoubleSide,
      depthWrite: true,
      colorWrite: false,
      vertexShader: hands
        ? `
      attribute float joint;
      uniform mat4 gloves[13];
      void main(){gl_Position=projectionMatrix*viewMatrix*gloves[int(joint+.5)]*vec4(position,1.);}`
        : `
      attribute vec4 tint;
      ${swingIn}
      ${articulation}
      void main(){
        vec3 p=position, n=normal;
        float code=tint.a*255.;
        layRubber(p,n,code);
        if(tint.a>.25&&tint.a<.5)leaf(p,n);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
    })
  const shell = material(false),
    driver = material(true)
  function add(ob, hands = false) {
    const shadow = new T.Mesh(ob.geometry, hands ? driver : shell)
    shadow.frustumCulled = false
    shadow.matrixAutoUpdate = false
    scene.add(shadow)
    slots.push({ shadow, ob })
  }
  const oldSun = new T.Vector3(2, 0, 0),
    direction = new T.Vector3()
  const currentInverse = new T.Matrix4(),
    oldTransform = new T.Matrix4()
  const qScale = new T.Vector3(1, 1, 1)
  let lastRubber = -1,
    steering = 11,
    last = -1,
    model = -1
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    model = -1
  })
  // Compare the local sun, so driving a long straight under the
  // same light can reuse its interior map between steering changes.
  function expose(attitude, p, posture) {
    turn.makeRotationFromQuaternion(attitude)
    worldToLocal.setFromMatrix4(turn).transpose()
    const sun = U.sun.value
    direction.copy(sun).applyMatrix3(worldToLocal)
    if (U.day.value < 0.004 || U.storm.value > 0.989) {
      model = -1
      return
    }
    const steer = p.steer || 0
    const delta = direction.distanceToSquared(oldSun)
    if (
      !p.carStep &&
      model === p.model &&
      p.now >= last &&
      delta < 0.0000021 &&
      Math.abs(lastRubber - U.bladeBow.value.w) < 0.004 &&
      Math.abs(steering - steer) < 0.0071
    ) {
      // Rotate the frozen projection with the vehicle between redraws.
      // The camera also leans under braking and cornering. Keep the cached
      // light projection attached to the car while the driver's eye moves.
      currentInverse.compose(posture, attitude, qScale).invert()
      projection
        .multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
        .multiply(oldTransform)
        .multiply(currentInverse)
      return
    }
    oldSun.copy(direction)
    lastRubber = U.bladeBow.value.w
    steering = steer
    model = p.carStep ? -1 : p.model
    oldTransform.compose(posture, attitude, qScale)
    last = p.now
    front.set(0.295, -0.168, -0.371).applyQuaternion(attitude).add(posture)
    light.position.copy(front).addScaledVector(sun, 3.591)
    light.lookAt(front)
    light.updateMatrixWorld()
    projection.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    for (const { shadow, ob } of slots) {
      // A cropped colour pass must never crop the next shadow map.
      shadow.geometry = ob.geometry
      shadow.geometry.setDrawRange(0, Infinity)
      shadow.visible = ob.visible
      ob.updateMatrix()
      shadow.matrix.copy(ob.matrix)
      shadow.matrixWorldNeedsUpdate = true
    }
    const target = renderer.getRenderTarget()
    U.cabinOccluders.value = null
    renderer.setRenderTarget(canvas)
    renderer.render(scene, light)
    renderer.setRenderTarget(target)
    U.cabinOccluders.value = canvas.depthTexture
  }
  return { add, expose, shell, driver }
}
export const lightInCabin = `
uniform mat4 cabinProjection;
uniform sampler2D cabinOccluders;
uniform mat3 pilotFrame;
float cabinShadow(vec3 where){
 vec3 clip=(cabinProjection*vec4(where,1.)).xyz;
 vec3 q=clip*.5+.5;
 vec3 plane=cross(dFdx(q),dFdy(q));
 vec2 slope=abs(plane.z)<1.e-12?vec2(.0):clamp(-plane.xy/plane.z,vec2(-1.3),vec2(1.3));
 if(max(abs(clip.x),abs(clip.y))>.989||day<.004||storm>.989)return 1.;
 vec2 centre=q.xy*768.-.5;
 vec2 ij=floor(centre+.5);
 vec2 d=ij-centre;
 float vis=0.;
 for(int y=-1;y<=1;++y)for(int x=-1;x<=1;++x){
   vec2 k=vec2(x,y),delta=d+k;
   float z=texture2D(cabinOccluders,(ij+.5+k)/768.).r;
   vec2 tent=max(vec2(.0),vec2(1.5)-abs(delta));
   vec2 w=mix(.75-delta*delta,.5*tent*tent,step(vec2(.5),abs(delta)));
   vis+=w.x*w.y*step(q.z+dot(slope,delta)/768.-.000104,z);
 }
 return vis;
}
float throughGlass(vec3 where){
 float tree=direct(where);
 float local=cabinShadow(where);
 return clamp((tree-.533)/.454,0.,1.)*local*day*(1.-.97*storm);
}
vec3 cabinTint(){
 return mix(vec3(1.03,.964,.855),vec3(1.33,.819,.489),gold);
}`
