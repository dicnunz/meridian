import { Matrix4, Vector2, Vector3, Quaternion, WebGLRenderTarget } from 'three'
import { flyExposure, flyMotion } from './valley/flyLens.js'
import { halfWidth, halfLength, roofHeight } from './motors/platform.js'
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

// Current camera to the shell of a moving car, then from the SAME
// place on that car to the previous clip volume. This keeps mouldings,
// glass and registration marks legible during cornering. Wheel motion
// and impact deformation are still bounded by the per-pixel clamps.
function chaseExposure(uniforms) {
  const local = new Matrix4(),
    previous = new Matrix4(),
    size = new Vector3(),
    surface = new Matrix4(),
    spin = new Matrix4(),
    lean = new Matrix4(),
    old = new Matrix4()
  uniforms.toCoachwork = { value: local }
  uniforms.fromCoachwork = { value: previous }
  uniforms.dieSize = { value: size }
  let shell, type, prior
  function track(obj, id) {
    shell = obj
    type = obj?.userData.cabin ? -1 - id : id
  }
  function meet(eye, camera, projection, accept) {
    size.set(0, 0, 0)
    if (shell && type < 0) {
      // The cabin mesh already lives in the tangent space of the
      // pupil. Its translation is the driver's movement in the seat.
      surface.makeRotationFromQuaternion(shell.quaternion).setPosition(shell.position)
      if (accept && type === prior) {
        size.set(-1, 0, 0)
        local.copy(surface).invert().multiply(camera.matrixWorld)
        previous.multiplyMatrices(projection, old)
      }
      old.copy(surface)
    } else if (shell) {
      // Linearise the capsule map about the axles. Match the affine part
      // of lacquer.js, including the sprung centre 443 mm off the floor.
      const {
        position: at,
        quaternion: q,
        userData: { load },
      } = shell
      eyeBridge(surface, eye, at)
      const scale = 1 - at.y / R
      surface.elements[0] *= scale
      surface.elements[1] *= scale
      surface.multiply(spin.makeRotationFromQuaternion(q))
      if (load) {
        const a = -(load.bodyLean || 0),
          b = load.bodyPitch || 0,
          t = 0.5 * (a * a + b * b)
        surface.multiply(
          lean.set(
            1 - 0.5 * a * a,
            -a,
            -0.5 * a * b,
            0.443 * a,
            a,
            1 - t,
            b,
            (load.heaveLoad || 0) + 0.443 * t,
            -0.5 * a * b,
            -b,
            1 - 0.5 * b * b,
            0.443 * b,
            0,
            0,
            0,
            1,
          ),
        )
      }
      if (accept && type === prior) {
        size.set(halfWidth(type), roofHeight(type), halfLength(type))
        local.copy(surface).invert().multiply(camera.matrixWorld)
        previous.multiplyMatrices(projection, old)
      }
      old.copy(surface)
    }
    prior = shell ? type : null
  }
  return { track, meet }
}

const pathOfExposure = `
uniform mat4 historyProject,toCoachwork,fromCoachwork;
uniform vec3 dieSize;
${flyMotion}
vec4 formerImage(vec3 cameraPoint,float margin){
  if(dieSize.x>0.&&cameraPoint.z>-17.){
    vec4 q=toCoachwork*vec4(cameraPoint,1.);
    if(q.y>.027-margin*.27&&q.y<dieSize.y+.08+margin&&
       abs(q.x)<dieSize.x+.09+margin&&abs(q.z)<dieSize.z+.058+margin){
      return fromCoachwork*q;
    }
  }
  return historyProject*vec4(previousRotor(cameraPoint,margin),1.);
}
`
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
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)')
  const chase = chaseExposure(uniforms)
  const spindle = flyExposure(uniforms,eyeBridge)
  uniforms.nativeExposure = { value: false }
  uniforms.shutterTime = { value: 0 }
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
  function prepare(camera, width, height, sample, native = false) {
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

    const accept = continuing && (ready || native)
    const turning = spindle.prepare(camera,eye,t,clock,accept)
    const moving =
      accept &&
      (pupil.distanceToSquared(eye) > 1e-8 ||
        Math.abs(orientation.dot(camera.quaternion)) < 0.999999999 ||
        Math.abs(camera.fov - fov) > 0.006)
    uniforms.shutterTime.value = (moving || turning) && !reduced?.matches ? Math.min(1, 0.00733 / dt) : 0
    // At native size use the untouched multisampled colour. A rotating
    // camera can still expose it but never jitter, re-filter or accumulate
    // it. A stationary camera only opens near a turning flywheel.
    const nativePrint =
      native &&
      uniforms.shutterTime.value > 0 &&
      (turning || Math.abs(orientation.dot(camera.quaternion)) < 0.99999982 ||
        pupil.distanceToSquared(eye) > 0.00019 ||
        Math.abs(camera.fov - fov) > 0.047)
    if (native && !nativePrint) uniforms.shutterTime.value = 0
    uniforms.nativeExposure.value = nativePrint
    uniforms.writeHistory.value = continuing && !native
    // At pure yaw, adjacent samples of a fine grille may alternate
    // between stone and sky but still address the same angular pixel.
    // Only penalise a depth discrepancy if it means real parallax.
    uniforms.pixelShift.value = accept
      ? pupil.distanceTo(eye) * 0.5 * height * camera.projectionMatrix.elements[5]
      : 0
    uniforms.historyWeight.value = accept && !native ? Math.min(0.77, 0.855 - dt * 3.2) : 0
    uniforms.historyImage.value = accept && !native ? front.texture : null
    uniforms.presentation.value = null
    phase.set(0, 0)
    chase.meet(eye, camera, projection, accept)
    if (continuing || native) {
      if (accept) {
        eyeBridge(link, pupil, eye)
        link.multiply(camera.matrixWorld).premultiply(projection)
      }
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    }
    accum = uniforms.writeHistory.value || nativePrint
    if (accum) {
      back.setSize(width, height)
      uniforms.outputPixel.value.set(1 / width, 1 / height)
    }
    if (uniforms.writeHistory.value) {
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
    if (uniforms.nativeExposure.value) {
      uniforms.presentation.value = back.texture
      return true
    }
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
    uniforms.nativeExposure.value = false
    uniforms.writeHistory.value = false
    uniforms.shutterTime.value = 0
  }
  return { track: chase.track, prepare, restore, target: () => (accum ? back : null), swap, reset }
}

export const resolveHistory = `
uniform sampler2D historyImage;
uniform bool nativeExposure;
${pathOfExposure}
uniform float historyWeight,pixelShift;
uniform bool writeHistory;
uniform vec2 motionPhase,tanHalf;
float packDistance(float z){ return min(1.,log2(1.+z)/17.4); }
vec3 stableMotion(vec3 colourNow,vec3 bias,float z) {
   if(historyWeight<=.0||z>125000.)return colourNow;
   // Cabin geometry uses a reserved depth interval. Invert cabinDepth
   // for each of the three projection modes, before reprojecting through
   // the sprung driving seat. The ordinary road transform has substantial
   // parallax at this distance even at parking speeds.
   if(z<.42){
     if(dieSize.x>=0.)return colourNow;
     float depth=compactDepth?.0105*z/max(.000001,.18-.769001192093*z):
       inverseZ?.0151*z/max(.000001,.061-.416*z):z/.036;
     if(depth<.036||depth>4.23)return colourNow;
     vec4 point=vec4(vec3((st*2.-1.)*tanHalf,-1.)*depth,1.);
     vec4 clip=fromCoachwork*(toCoachwork*point);
     if(clip.w<.042)return colourNow;
     vec2 pos=.5+.5*clip.xy/clip.w;
     if(min(min(pos.x,pos.y),min(1.-pos.x,1.-pos.y))<.002)return colourNow;
     vec4 prev=texture2D(historyImage,pos);
     if(prev.a>.038)return colourNow;
     // Needles, water, wheel, hands and the reflected road can move
     // relative to the dashboard. Reject a dissimilar colour quickly.
     vec3 safe=clamp(prev.rgb,enclosingLow+bias-.038,enclosingHigh+bias+.038);
     vec3 spill=abs(prev.rgb-safe);
     float match=1.-smoothstep(.042,.331,max(max(spill.x,spill.y),spill.z));
     return mix(colourNow,safe,historyWeight*match);
   }
   vec3 cameraPoint=vec3((st*2.-1.)*tanHalf,-1.)*z;
   vec4 oldClip=formerImage(cameraPoint,.0);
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

// Resolve the exposure on the display. Never feed the exposure or the
// unsharp mask back into history. The same angular velocity traces the same
// arc at 30 and 120 Hz, capped by a single frame on faster displays.
export const travelPrint = `
varying vec2 st;
uniform sampler2D presentation;
uniform vec2 outputPixel,tanHalf;
uniform float shutterTime,pixelShift;
uniform bool nativeExposure;
${pathOfExposure}
vec4 gather(vec2 pos,float weight,float depth,float parallax){
  vec4 other=texture2D(presentation,pos);
  // Leave a hand, instrument or passing car in front of the street.
  weight*=smoothstep(.05,.08,other.a)*(1.-parallax*smoothstep(.014,.097,abs(depth-other.a)));
  return vec4(mix(other.rgb,other.rgb*other.rgb,.66),1.)*weight;
}
vec3 expose(vec3 c,vec2 stepRay,float depth,float parallax){
  vec4 sum=vec4(mix(c,c*c,.66),1.);
  sum+=gather(st+stepRay,.944,depth,parallax)+gather(st-stepRay,.944,depth,parallax);
  sum+=gather(st+2.*stepRay,.811,depth,parallax)+gather(st-2.*stepRay,.811,depth,parallax);
  sum+=gather(st+3.*stepRay,.492,depth,parallax)+gather(st-3.*stepRay,.492,depth,parallax);
  return (sqrt(.1156+2.64*sum.rgb/sum.a)-.34)/1.32;
}
void main(){
  vec2 d=outputPixel;
  vec4 sampleNow=texture2D(presentation,st);
  vec3 c=sampleNow.rgb;
  float clarity=.47;
  if(shutterTime>.0&&sampleNow.a>.053){
    float z=exp2(17.4*sampleNow.a)-1.;
    vec3 cameraPoint=vec3((st*2.-1.)*tanHalf,-1.)*z;
    // The 8-bit log depth has a half step of about 2.4%.
    vec4 clip=formerImage(cameraPoint,.024*(1.+z));
    vec2 from=.5+.5*clip.xy/max(.14,clip.w);
    vec2 falloff=(st-.5)*vec2(d.y/d.x,1.);
    float rim=smoothstep(.083,.817,length(falloff));
    vec2 trail=(st-from)/d*mix(.556,.964,rim)*shutterTime*smoothstep(.896,1.81,z);
    float radius=length(trail);
    clarity*=1.-smoothstep(.217,.824,radius);
    if(radius>.824&&clip.w>.42){
      trail*=min(1.,.0125/(d.y*radius));
      // Rotating in place gives matching vectors on either side of
      // thin railings. Translation introduces depth-dependent parallax.
      float parallax=smoothstep(.67,3.41,pixelShift*shutterTime/min(z,4.));
      vec3 image=expose(c,.146*trail*d,sampleNow.a,parallax);
      gl_FragColor=vec4(mix(c,image,smoothstep(.824,2.67,radius)),1.);
      return;
    }
  }
  if(nativeExposure){gl_FragColor=vec4(c,1.);return;}
  vec3 b=.25*(texture2D(presentation,st+vec2(d.x,0.)).rgb+
    texture2D(presentation,st-vec2(d.x,0.)).rgb+
    texture2D(presentation,st+vec2(0.,d.y)).rgb+
    texture2D(presentation,st-vec2(0.,d.y)).rgb);
  gl_FragColor=vec4(c+clamp(clarity*(c-b),vec3(-.035),vec3(.035)),1.);
}
`
