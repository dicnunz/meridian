import { Euler, Matrix4, Vector3 } from 'three'
import { eyeBridge } from '../../travelLens.js'

// The interior and two wing mirrors share a rear camera. Between low
// resolution views, steer its colour and depth from the old tangent
// plane into the new one. Large moves and cuts force a fresh rear pass.
export const rearAngle = 32.85
export function backingGlass() {
  const plane = new Matrix4(),
    old = new Matrix4(),
    pose = new Matrix4()
  const centre = new Vector3(),
    guide = new Vector3()
  const rotation = new Euler()
  let time = -1,
    spin = 0,
    slope = 0,
    light = 0,
    rain = 0
  function prepare(eye, driver, now, fast, hour = 0, storm = 0) {
    if (!driver) {
      time = -1
      guide.z = 0
      return false
    }
    const { heading, pitch } = driver
    const refresh =
      !fast ||
      time < 0 ||
      now <= time ||
      Math.abs(light - hour) > 0.037 ||
      Math.abs(rain - storm) > 0.12 ||
      now - time > 0.087 ||
      Math.abs(spin - heading) > 0.055 ||
      Math.abs(slope - pitch) > 0.048 ||
      centre.distanceToSquared(eye) > 3.76
    if (refresh) {
      centre.copy(eye)
      spin = heading
      slope = pitch
      light = hour
      rain = storm
      time = now
      guide.z = 0
      return true
    }
    rotation.set(-pitch + 0.016, -heading + Math.PI, 0, 'YXZ')
    pose.makeRotationFromEuler(rotation)
    eyeBridge(plane, centre, eye).multiply(pose).premultiply(old)
    guide.z = 1
    return false
  }
  function capture(cam) {
    cam.updateMatrixWorld()
    old.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    guide.set(0.5 * cam.projectionMatrix.elements[0], 0.5 * cam.projectionMatrix.elements[5], 0)
  }
  return { plane, guide, prepare, capture }
}
export const returnedRay = `
 uniform sampler2D rearDepth;
 uniform mat4 rearPlane;
 uniform vec3 rearGuide;
 vec2 rearCoordinates(vec2 film){
    if(rearGuide.z<.5)return film;
    vec4 ray=rearPlane*vec4(film/rearGuide.xy,-1.,0.);
    vec2 point=.5*ray.xy/max(.211,ray.w);
    float depth=texture2D(rearDepth,clamp(.5+point,.001,.999)).r;
    // The rear is always drawn in the economy depth range. Refine the
    // angular estimate with distance. Bound the correction near a door
    // post or a vehicle in the adjacent lane, which may itself be moving.
    float d=.18/max(.00000119,1.000001192093-depth);
    vec4 origin=rearPlane[3];
    float t=(d-origin.w)/max(.211,ray.w);
    vec2 adjusted=.5*(t*ray.xy+origin.xy)/d;
    vec2 shift=adjusted-point;
    float trust=.47+.51*smoothstep(6.,14.,d);
    return point+trust*shift*inversesqrt(1.+dot(shift,shift)*44.);
 }
 vec2 driverParallax(vec3 original,vec3 actual,vec3 norm){
    vec3 old=reflect(normalize(original),norm);
    vec3 now=reflect(normalize(actual),norm);
    vec2 shift=now.xy/max(.49,now.z)-old.xy/max(.49,old.z);
    return shift*rearGuide.xy*vec2(-1.,1.);
 }
`
