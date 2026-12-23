import { Matrix4, Vector2, Vector3, Quaternion, WebGLRenderTarget } from 'three'
import { R } from './land.js'

// Rotate the current tangent frame into the preceding tangent frame, then
// translate between pupils. A walk east changes *both* position and up.
// Subtract before projection to retain precision on the opposite wall.
export function eyeBridge(out, last, eye) {
  const angle = (eye.x - last.x) / R
  const c = Math.cos(angle),
    s = Math.sin(angle),
    r = R - eye.y
  const y = eye.y - last.y + 2 * r * Math.sin(angle * 0.5) ** 2
  return out.set(c, -s, 0, r * s, s, c, 0, y, 0, 0, 1, eye.z - last.z, 0, 0, 0, 1)
}

const aperture = [
  [-0.375, 0.125],
  [0.125, 0.375],
  [0.375, -0.125],
  [-0.125, -0.375],
  [0.125, -0.375],
  [-0.375, -0.125],
  [-0.125, 0.375],
  [0.375, 0.125],
]

// Keep the jitter strictly within the single main draw. Never displace
// the picking ray, shadow cull, rear view, instrument or a saved frame.
export function travelHistory(uniforms, U) {
  let front = new WebGLRenderTarget(1, 1, { depthBuffer: false }),
    back = front.clone()
  const phase = new Vector2(),
    link = new Matrix4(),
    pupil = new Vector3(),
    orientation = new Quaternion(),
    sun = new Vector3(),
    projection = new Matrix4(),
    forward = new Matrix4(),
    inverse = new Matrix4()
  uniforms.historyProject = { value: link }
  uniforms.historyImage = { value: null }
  uniforms.historyWeight = { value: 0 }
  uniforms.motionPhase = { value: phase }
  uniforms.writeHistory = { value: false }
  uniforms.pixelShift = { value: 0 }
  uniforms.presentation = { value: null }
  uniforms.outputPixel = { value: new Vector2() }
  let clock = -Infinity,
    index = 0,
    cam,
    ready = false,
    accum = false
  let storm = -1,
    volume = -1,
    sx = 0,
    sy = 0,
    fov = 0,
    glow = 0,
    sourceWidth = 0,
    sourceHeight = 0
  function prepare(camera, width, height, sample) {
    const eye = U.eye.value,
      t = U.clock.value,
      dt = t - clock
    const src = U.pixels.value
    const continuing =
      U.motionResolve.value &&
      U.motionHistory.value &&
      dt > 0 &&
      dt <= 0.084 &&
      sx === width &&
      sy === height &&
      src.x === sourceWidth &&
      src.y === sourceHeight &&
      pupil.distanceToSquared(eye) < 9.1 &&
      Math.abs(orientation.dot(camera.quaternion)) > 0.994 &&
      Math.abs(camera.fov - fov) < 2.4 &&
      Math.abs(storm - U.storm.value) < 0.024 &&
      volume === U.volume.value &&
      sun.dot(U.sun.value) > 0.999 &&
      sample === glow

    const accept = continuing && ready
    uniforms.writeHistory.value = continuing
    // At pure yaw, adjacent samples of a fine grille may alternate
    // between stone and sky but still address the same angular pixel.
    // Only penalise a depth discrepancy if it means real parallax.
    uniforms.pixelShift.value = accept
      ? pupil.distanceTo(eye) * 0.5 * height * camera.projectionMatrix.elements[5]
      : 0
    uniforms.historyWeight.value = accept ? Math.min(0.77, 0.855 - dt * 3.2) : 0
    uniforms.historyImage.value = accept ? front.texture : null
    uniforms.presentation.value = null
    phase.set(0, 0)
    if (continuing) {
      if (accept) {
        eyeBridge(link, pupil, eye)
        link.multiply(camera.matrixWorld).premultiply(projection)
      }
      back.setSize(width, height)
      uniforms.outputPixel.value.set(1 / width, 1 / height)
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const [x, y] = aperture[index++ % aperture.length]
      phase.set(x / src.x, y / src.y)
      cam = camera
      forward.copy(camera.projectionMatrix)
      inverse.copy(camera.projectionMatrixInverse)
      camera.projectionMatrix.elements[8] -= phase.x * 2
      camera.projectionMatrix.elements[9] -= phase.y * 2
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    } else index = 0
    ready = false
    accum = continuing
    pupil.copy(eye)
    orientation.copy(camera.quaternion)
    sun.copy(U.sun.value)
    fov = camera.fov
    storm = U.storm.value
    volume = U.volume.value
    clock = t
    glow = sample
    sx = width
    sy = height
    sourceWidth = src.x
    sourceHeight = src.y
  }
  function restore() {
    if (!cam) return
    cam.projectionMatrix.copy(forward)
    cam.projectionMatrixInverse.copy(inverse)
    cam = null
  }
  function swap() {
    if (!accum) return false
    const temp = front
    front = back
    back = temp
    uniforms.presentation.value = front.texture
    ready = true
    return true
  }
  function reset() {
    restore()
    ready = accum = false
    clock = -Infinity
    index = 0
    phase.set(0, 0)
    uniforms.historyImage.value = uniforms.presentation.value = null
    uniforms.historyWeight.value = 0
    uniforms.writeHistory.value = false
  }
  return { prepare, restore, target: () => (accum ? back : null), swap, reset }
}

export const resolveHistory = `
uniform sampler2D historyImage;
uniform mat4 historyProject;
uniform float historyWeight,pixelShift;
uniform bool writeHistory;
uniform vec2 motionPhase,tanHalf;
float packDistance(float z){ return min(1.,log2(1.+z)/17.4); }
vec3 stableMotion(vec3 colourNow,vec3 bias,float z) {
   // Reserved near depth is the cab. Its movement is in vehicle space.
   if(historyWeight<=.0||z<.42||z>125000.)return colourNow;
   vec3 cameraPoint=vec3((st*2.-1.)*tanHalf,-1.)*z;
   vec4 oldClip=historyProject*vec4(cameraPoint,1.);
   if(oldClip.w<.45)return colourNow;
   vec2 coord=.5+.5*oldClip.xy/oldClip.w;
   if(min(min(coord.x,coord.y),min(1.-coord.x,1.-coord.y))<.001)return colourNow;
   vec4 prior=texture2D(historyImage,coord);
   // Store logarithmic eye depth in the history alpha. A newly uncovered
   // surface must not inherit the colour of the foreground.
   float error=abs(prior.a-packDistance(oldClip.w))*17.4;
   float oldZ=max(.21,exp2(prior.a*17.4)-1.);
   float parallax=pixelShift*abs(1./oldZ-1./oldClip.w);
   float nearWeight=1.-smoothstep(3.,12.,min(oldZ,oldClip.w));
   float clue=max(smoothstep(.37,1.86,parallax),.793*nearWeight);
   float reliability=1.-clue*smoothstep(.071,.276,error);
   vec3 low=enclosingLow+bias, high=enclosingHigh+bias;
   float span=.021+.073*(1.-clue);
   vec3 safe=clamp(prior.rgb,low-span,high+span);
   vec3 spill=abs(prior.rgb-safe);
   float miss=max(spill.r,max(spill.g,spill.b));
   reliability*=1.-smoothstep(.024,.256,miss);
   return mix(colourNow,safe,historyWeight*reliability);
}
`

// A short, limited unsharp mask is applied only to the displayed image.
// Feeding that feedback into the next frame makes bright edges grow.
export const travelPrint = `
varying vec2 st;
uniform sampler2D presentation;
uniform vec2 outputPixel;
void main(){
  vec2 d=outputPixel;
  vec3 c=texture2D(presentation,st).rgb;
  vec3 b=.25*(texture2D(presentation,st+vec2(d.x,0.)).rgb+
    texture2D(presentation,st-vec2(d.x,0.)).rgb+
    texture2D(presentation,st+vec2(0.,d.y)).rgb+
    texture2D(presentation,st-vec2(0.,d.y)).rgb);
  gl_FragColor=vec4(c+clamp(.47*(c-b),vec3(-.035),vec3(.035)),1.);
}
`
