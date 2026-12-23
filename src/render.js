import { rearAngle, backingGlass } from './motors/cabin/mirror.js'
import { sheet as canalSheet, canalWater } from './cays/edgewater.js'
import { groundCharts } from './surveyPaper.js'
import { railLight } from './railLight.js'
import { dishShade } from './dishShade.js'
import { poseVisible } from './poseBounds.js'
import { skyLight } from './skyLight.js'
import { cells } from './valley/cells.js'
import { cityScreen } from './borough/occlusion.js'
import {seesWater} from './valley/lakes.js'
import { deckBottom, trimMirror } from './mirrorGate.js'
import { texturePlan, decodeMaps, fitMap } from './texturePlan.js'
import { shaderLibrary } from './shaderLibrary.js'
import { visiblePrograms, shadowPrograms, gatherEye, incomingPrograms, queuePrograms, preflight } from './firstLight.js'
import { beamProfile } from './valley/lowBeam.js'
import { lampUniforms, reflectors } from './valley/projection.js'
import { dippedLights } from './dipped.js'
import { lineCount } from './counties/windowLight.js'
import { illuminated } from './counties/light.js'
import { landscapeShadow } from './parkway/shade.js'
import { lightVolume } from './bell/radiance.js'
import { bell, inGarden } from './bell/survey.js'
import { softLight } from './penumbra.js'
import { viewInstances } from './viewInstances.js'
import { depthBuffer, sunCache } from './sunCache.js'
import { heightLimits, lattice, fieldSelection } from './lattice.js'
import { readRelief, library } from './archive.js'
import { forView, shadowBounds } from './cluster.js'
import { staticLighting, shadowMotion } from './rollingShade.js'
import { architecturalGlass, architecturalSkin, stencil, windowHaze } from './pressure.js'
import { pathAtlas } from './alder.js'
import { waterSurface } from './swell.js'
import { temperatureInversion, bridgeLamp, inversionNoise } from './afterdark.js'
import { wetReach } from './valley/footWave.js'
import { imprintCount } from './footfall.js'
import { streetReflections } from './reflection.js'
import { cityFinish } from './cityFinish.js'
import { geo } from './batch.js'
export { geo } from './batch.js'
import { ruts } from './ruts.js'
import { south } from './south.js'
import { paving, reflections, mirrorStreet, reflectScene, restoreScene } from './paving.js'
import { padShader } from './fairground.js'
import { surveyBlocks } from './district.js'
import { roadBook } from './roads/book.js'
import { streets } from './roads/state.js'
import { gardenSurvey } from './parcels.js'
import { falls, ravineTile, shapeTile } from './ravine.js'
import {privateSurface} from './lanes/gardens.js'
import {streetFinish} from './lanes/paint.js'
import { surfaces } from './surfaces.js'
import { park, trenchDepth } from './ballpark.js'
import { astronomy } from './astronomy.js'
import * as T from 'three'
import { optics } from './optics.js'
import { quickTerrain } from './economy.js'
import { landCover } from './landcover.js'
import { C, L, R, homeZ, setHeightMap, ground, estate, barnFill } from './land.js'
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(65, 1, 0.03, 150000),
  U = {}
export const renderer = new T.WebGLRenderer({
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
})
// A floating-point reversed depth buffer preserves precision at both ends
// of the 100 km interior while letting the GPU reject hidden surfaces.
// Leave mirrors, shadow maps and the exterior spacecraft on their own
// projections. Fall back to logarithmic depth on older devices.
function nativeSupport() {
  if (new URLSearchParams(location.search).has('logdepth')) return false
  const gl = renderer.getContext()
  return (
    renderer.extensions.has('EXT_clip_control') &&
    gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, gl.SAMPLES).includes(4)
  )
}
const inverseZ = nativeSupport()
const floatingCamera = new T.PerspectiveCamera()
document.body.prepend(renderer.domElement)
renderer.domElement.id = 'game'
export function uni(name, value) {
  U[name] = { value }
}
canalSheet(uni, T.Vector4)
uni('reflectedOrigin', new T.Vector3())
uni('silverLight', new T.Vector4())
uni('leatherBall', new T.Vector3(120, 4, -15))
uni('focusHouse', new T.Vector4(0, -803, 0, 0))
uni('homePlan', new T.Vector4())
uni('arcade', new T.Vector4(0, -813, 0, 0))
uni('hallSpan', new T.Vector4())
uni('roofLine', new T.Vector4(0, -813, 0, 0))
uni('roofDepth', 0)
uni('portal', new T.Vector4())
uni('porchMotion', new T.Vector4(0, -1000, 0, 0))
Object.assign(U, lampUniforms())
uni('torch', new T.Vector4())
uni('torchRay', new T.Vector3())
uni('boat', new T.Vector3())
uni('skiff', new T.Vector4())
uni('mirroring', false)
uni('deckMirror', false)
uni('mirrorMap', null)
uni('mirrorCrop', true)
uni('lakeCull',true)
uni('crowdContours', true)
uni('poseCull', true)
uni('tramContours', true)
uni('reflectance', 0)
uni('wetMirror', 0)
uni('pondMirror', 0)
uni('pixels', new T.Vector2())
uni('motionResolve', !new URLSearchParams(location.search).has('rawmotion'))
uni('motionSize', new T.Vector2(1, 1))
uni('motionSamples', new URLSearchParams(location.search).has('msaamotion'))
uni('floorEye', 0)
uni('motionGlass', true)
uni('motionFoliage', true)
uni('motionFinish', true)
uni('motionClouds', true)
uni('viaductShade', true)
uni('motionPaving', true)
uni('motionWater', true)
uni('motionSurvey', true)
uni('fieldAtlas', true)
uni('motionTowns', true)
uni('motionHarbour', true)
uni('motionLens', !new URLSearchParams(location.search).has('quicklens'))
uni('movingLens', false)
uni('motionHistory', !new URLSearchParams(location.search).has('nohistory'))
uni('balancedHistory', true)
const leafMasks = []
uni('aboard', 0)
uni('eye', new T.Vector3())
uni('landfall', new T.Vector4())
uni('clock', 0)
uni('civicHour', 0)
uni('shoeBox', new T.Vector4())
uni('shoeCount', 0)
uni('wakeCount', 0)
uni('heelMark', new Float32Array(wetReach * 4))
uni('toeMark', new Float32Array(wetReach * 4))
uni('walker', new T.Vector4())
uni(
  'shoeData',
  Array.from({ length: imprintCount }, () => new T.Vector4()),
)
uni('cloudNoise', null)
uni('uplight', null)
uni('volume', 0)
uni(
  'beams',
  Array.from({ length: 6 }, () => new T.Vector4()),
)
uni('beamCount', 0)
uni(
  'beamCut',
  Array.from({ length: 6 }, () => new T.Vector3(49, 0, 0)),
)
uni('autoCount', 0)
uni(
  'roadScale',
  Array.from({ length: 12 }, () => new T.Vector4(1, 1, 999, 0)),
)
uni(
  'beamHeight',
  Array.from({ length: 6 }, () => new T.Vector3()),
)
uni(
  'roadReflect',
  Array.from({ length: 12 }, () => new T.Vector4()),
)
uni(
  'autoPose',
  Array.from({ length: 12 }, () => new T.Vector4()),
)
uni(
  'streetEmitters',
  Array.from({ length: 8 }, () => new T.Vector4()),
)
uni('streetLights', new T.Vector2())
uni('litCount', 0)
uni('litGlazing', Array.from({ length: lineCount * 2 }, () => new T.Vector4()))
uni('wardMap', new T.Vector3())
uni('day', 1)
uni('gold', 0.28)
uni('storm', 0)
uni('stormPulse', new T.Vector4(0, 1, 0, 0))
// Drops in the air, road saturation, spectral scatter, receding bank.
uni('rainAir', new T.Vector4())
uni('voltage', 0)
uni('sun', new T.Vector3(0.69, 0.55, -0.48).normalize())
// The streets and contour survey only need the height field. Decode
// it first and allow their workers to build while the other images load.
export function landscape() {
  return loadTexture(['height.png', files['height.png']])
}
const materials = texturePlan(
  new URLSearchParams(location.search).get('textures'),
  navigator.deviceMemory,
  window.matchMedia('(pointer: coarse)').matches,
)
async function loadTexture([n, url]) {
  if (n === 'height.png' && Array.isArray(url)) {
    const bytes = await readRelief(url)
    setHeightMap(bytes)
    if (url[4]) {
      const glow = new T.DataTexture(library(url[4]), 256, 256, T.RedFormat)
      glow.magFilter = glow.minFilter = T.LinearFilter
      glow.wrapT = T.ClampToEdgeWrapping
      glow.wrapS = T.RepeatWrapping
      glow.needsUpdate = true
      U.uplight.value = glow
    }
    const tx = new T.DataTexture(bytes, url[1], url[2])
    tx.magFilter = tx.minFilter = T.LinearFilter
    tx.wrapT = T.ClampToEdgeWrapping
    tx.wrapS = T.RepeatWrapping
    tx.needsUpdate = true
    uni('height', tx)
    return
  }
  let im = new Image()
  im.src = url
  await im.decode()
  if (n === 'hallField.webp') {
    uni('hallField', lightVolume(im))
    return
  }
  let tx = new T.Texture(fitMap(im, n, materials))
  if (n === 'cumulus.png') {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 1024
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(im, 0, 0)
    const pixels = ctx.getImageData(0, 0, 2048, 1024).data
    // Density, billow and curl are sampled at the same point. The native
    // four-byte layout avoids repacking or allocating a second volume.
    const field = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
    const cloud = new T.Data3DTexture(cells(field), 128, 128, 128)
    cloud.format = T.RGBAFormat
    cloud.magFilter = cloud.minFilter = T.LinearFilter
    cloud.wrapS = cloud.wrapT = cloud.wrapR = T.RepeatWrapping
    cloud.needsUpdate = true
    U.cloudNoise.value = cloud
    return
  }
  if (n === 'height.png') {
    let cvs = document.createElement('canvas')
    cvs.width = cvs.height = 2048
    let c = cvs.getContext('2d', { willReadFrequently: true })
    c.drawImage(im, 0, 0)
    let ar = c.getImageData(0, 0, 2048, 2048).data
    setHeightMap(ar)
    tx = new T.DataTexture(new Uint8Array(ar.buffer), 2048, 2048)
    tx.magFilter = tx.minFilter = T.LinearFilter
    tx.wrapT = T.ClampToEdgeWrapping
  } else {
    tx.wrapT = T.RepeatWrapping
    tx.anisotropy =
      n.endsWith('.png') ||
      n === 'vapour.jpg' ||
      n === 'biomes.jpg' ||
      n === 'canopy.jpg' ||
      n === 'stand.webp' ||
      n === 'overstory.webp'
        ? 1
        : Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
  }
  if (n === 'lintel.webp' || n === 'shophands.webp') {
    tx.anisotropy = 1
    tx.format = T.RedFormat
  }
  if (n === 'biomes.jpg') tx.wrapT = T.ClampToEdgeWrapping
  // Average colour and coverage together. Without this, fully
  // transparent texels create a black edge around each tiny leaf.
  if (n === 'boughs.webp' || n === 'stand.webp' || n === 'overstory.webp') tx.premultiplyAlpha = true
  if (n === 'prairie.webp' || n === 'hothouse.webp' || n === 'flats.webp') {
    tx.anisotropy = 1
    tx.premultiplyAlpha = true
  }
  if (n === 'hangar.webp' || n === 'indirect.webp' || n === 'atrium.webp' || n === 'hollis.webp') {
    tx.anisotropy = 1
    tx.generateMipmaps = false
    tx.minFilter = T.LinearFilter
  }
  tx.wrapS = T.RepeatWrapping
  tx.needsUpdate = true
  uni(n.split('.')[0], tx)
}
export async function textures() {
  await decodeMaps(files, materials, loadTexture)
  // Paired textures have matching dimensions through every quality tier.
  // Reuse the alpha of the opaque RGB map so solid walls and terrain
  // both fit the WebGL2 minimum of sixteen fragment samplers.
  packChannel('grass_ground', 'aerial_grass_rock')
  packChannel('asphalt_02', 'grey_roof_01')
  // Isolated character tools don't include any outdoor paving textures.
  if (U.bentgrass && U.gravel_road) packChannel('gravel_road', 'bentgrass')
}
function packChannel(base, channel) {
  const image = U[base].value
  const detail = U[channel].value
  const canvas = document.createElement('canvas')
  const { width, height } = image.image
  canvas.width = width
  canvas.height = height
  const surface = canvas.getContext('2d', { willReadFrequently: true })
  function read(texture) {
    surface.drawImage(texture.image, 0, 0, width, height)
    return surface.getImageData(0, 0, width, height).data
  }
  const rgba = read(image),
    red = read(detail)
  for (let i = 0; i < rgba.length; i += 4) rgba[i + 3] = red[i]
  const packed = new T.DataTexture(new Uint8Array(rgba.buffer), width, height)
  packed.generateMipmaps = true
  packed.minFilter = image.minFilter
  packed.magFilter = image.magFilter
  packed.wrapT = packed.wrapS = T.RepeatWrapping
  packed.flipY = true
  packed.anisotropy = image.anisotropy
  packed.needsUpdate = true
  U[base].value = packed
  delete U[channel]
}
export const base = `
uniform vec3 eye,sun,boat;
uniform vec4 skiff;
uniform vec4 lightGrid;
uniform mat4 sunProjection;
uniform bool detailCast,hasDetail,lampCast;
uniform mat4 lampView;
uniform vec4 implementPose;
uniform vec4 autoPose[12];
uniform int autoCount;
uniform vec4 roadScale[12];
float roadContact(vec3 point){
 point.x/=max(.5,1.-eye.y/15000.);
 float shade=1.;
 for(int i=0;i<12;i++){
  if(i>=autoCount)break;
  vec2 q=point.xz-autoPose[i].xy;
  if(dot(q,q)>58.)continue;
  vec2 dir=autoPose[i].zw;
  vec4 span=roadScale[i];
  vec2 aligned=vec2(dot(q,vec2(dir.y,-dir.x)),dot(q,dir));
  if(span.z<981.&&abs(point.y-span.z-span.w*aligned.y)>1.411)continue;
  vec2 u=abs(aligned)/span.xy;
  float hull=length(max(vec2(0.),u-vec2(.63,1.698)));
  float rubber=length(max(vec2(0.),abs(u-vec2(.864,1.44))-vec2(.089,.133)));
  float chassis=.438+.562*smoothstep(.003,.854,hull);
  float wheel=.146+.854*smoothstep(.012,.289,rubber);
  shade*=chassis*wheel;
 }
 return shade;
}
float tractorAO(vec2 point){
 vec2 q=point-implementPose.xy;
 if(dot(q,q)>23.)return 1.;
 vec2 u=vec2(abs(dot(q,vec2(implementPose.w,-implementPose.z))),dot(q,implementPose.zw));
 float hull=smoothstep(.12,1.01,length(max(vec2(0.),abs(u-vec2(0.,1.06))-vec2(.59,1.508))));
 vec2 rear=max(vec2(0.),abs(u-vec2(.905,0.))-vec2(.186,.236));
 vec2 front=max(vec2(0.),abs(u-vec2(.831,2.357))-vec2(.113,.157));
 float tire=smoothstep(.021,.394,min(length(rear),length(front)));
 return (.51+.49*hull)*(.17+.83*tire);
}
// Specialise code already separated by pass. A coverage mask is the
// only program used by that material when rendering from the sun.
#if defined(ECONOMY)
 const bool casting=false,fast=true;
 uniform bool mirroring;
#elif defined(SUN_PASS)
 const bool casting=true,mirroring=false;
 uniform bool fast;
#elif defined(DETAIL_PASS)
 const bool fast=false,mirroring=false;
 #ifdef SEPARATE_MASK
  const bool casting=false;
 #else
  uniform bool casting;
 #endif
#else
 uniform bool casting,fast,mirroring;
#endif
uniform float wetMirror,pondMirror;
vec3 sunSpace(vec3 p){
 vec3 right=normalize(cross(sun,vec3(0,1,0)));
 return vec3(dot(right,p),dot(cross(right,sun),p),-dot(p,sun)/250.);
}
vec3 shadowLoc(vec3 p){
 if(!fast&&!detailCast)return (sunProjection*vec4(p,1.)).xyz;
 vec3 rel=sunSpace(p);
 vec2 clip=fast?rel.xy/48.:(rel.xy+lightGrid.zw)/9.;
 return vec3(clip,rel.z);
}
vec4 shadowClip(vec3 p){
 if(lampCast)return lampView*vec4(p,1.);
 return vec4(shadowLoc(p),1.);
}
uniform float clock,day,gold,storm;
uniform vec4 stormPulse,rainAir;
const float R=15000.,C=${C},X=C/64.,Z=1562.5,home=${homeZ}.0;
uniform highp sampler2D height;
vec3 bend(vec3 p){
 float a=(p.x-eye.x)/R;
 float halfSin=sin(a*.5);
 return vec3((R-p.y)*sin(a),p.y-eye.y+2.*(R-p.y)*halfSin*halfSin,p.z-eye.z);
}
float laneShift(float z){float t=z-home;return 57.*sin(t*.0027)+16.*sin(t*.009)+7.*sin(t*.017);}
vec2 roads(vec2 p){return mod(p-vec2(laneShift(p.y),0.)+vec2(X,Z)*.5,vec2(X,Z))-vec2(X,Z)*.5;}
${padShader}
${bridgeLamp}
// Decode the integer and fractional height channels at the four taps
// before mixing. Some GPUs round an interpolated RGBA8 sample back to
// eight bits per channel. At four metres per step that changes the grade.
vec2 terrainTap(ivec2 p){
 vec3 d=texelFetch(height,ivec2(p.x & 2047,clamp(p.y,0,2047)),0).rgb;
 return vec2(dot(d.rg,vec2(1020.,255./64.))-256.,d.b);
}
vec2 elevation(vec2 p){
 vec2 grid=(p/vec2(C,100000.)+.5)*2048.;
 ivec2 at=ivec2(floor(grid));
 vec2 t=fract(grid);
 return mix(mix(terrainTap(at),terrainTap(at+ivec2(1,0)),t.x),
            mix(terrainTap(at+ivec2(0,1)),terrainTap(at+ivec2(1,1)),t.x),t.y);
}
float autumn(vec2 p){
 return smoothstep(.23,.77,.64*sin((p.x/C*6.+p.y/41000.)*6.2831853)+.38*cos(p.y*.00041));
}
float frost(float h){
 return smoothstep(415.,575.,h);
}
vec3 foliage(vec3 c,vec3 p){
 float season=autumn(p.xz);
 c=mix(c,c*vec3(1.74,.78,.56)+vec3(.06,.01,.0),season*.88);
 return mix(c,vec3(.35,.45,.53)+.92*c.g,frost(p.y)*smoothstep(.17,.47,c.g));
}
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
const shadow = depthBuffer(1536)
export const cascadeCache = sunCache(renderer, scene, camera, U, shadow)
const detailMap = depthBuffer(1152)
uni('lightRadius', 0.00574)
uni('closeShadows', !new URLSearchParams(location.search).has('singleShadow'))
const rightLight = new T.Vector3(),
  upLight = new T.Vector3()
function alignLight() {
  const dir = U.sun.value,
    eye = U.eye.value
  rightLight.set(-dir.z, 0, dir.x).normalize()
  upLight.crossVectors(rightLight, dir)
  const u = eye.dot(rightLight),
    v = eye.dot(upLight)
  // Stabilise both orthographic projections on whole shadow texels.
  const snap = (v, units) => v - Math.round(v * units) / units
  U.lightGrid.value.set(snap(u, 8), snap(v, 8), snap(u, 64), snap(v, 64))
}
const mirror = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
const rear = new T.WebGLRenderTarget(640, 144, {
  depthBuffer: true,
  depthTexture: new T.DepthTexture(640, 144, T.UnsignedIntType),
})
const rearView = backingGlass()
uni('rearMap', null)
uni('rearDepth', null)
uni('rearPlane', rearView.plane)
uni('rearGuide', rearView.guide)
uni('shade', null)
uni('casting', false)
uni('lightGrid', new T.Vector4())
uni('detailCast', false)
uni('hasDetail', false)
uni('detailShade', null)
uni('fast', false)
uni('coverage', false)
const frustum = new T.Frustum(),
  vp = new T.Matrix4(),
  sphere = new T.Sphere()
export const lens = optics(renderer, U, inverseZ)
let fine, coarse, canyonMesh, backdrop
// Draw solid buildings and vehicle cabins before running the expensive
// surface and end-window shading. Foliage still comes after the ground.
uni('opaqueFirst', true)
uni('instanceCull', true)
const instanceView = viewInstances(scene)
function surfaceOrder(fast) {
  const after = U.opaqueFirst.value && (fast || inverseZ)
  if (canyonMesh) canyonMesh.renderOrder = after ? 0.31 : -6
  fine.renderOrder = coarse.renderOrder = after ? 0.32 : -5
  if (backdrop) backdrop.renderOrder = after ? 0.33 : -4
}
function inWideLight() {
  const edge = 106.2 + sphere.radius
  return Math.abs(rightLight.dot(sphere.center)) < edge && Math.abs(upLight.dot(sphere.center)) < edge
}
function closeCaster(ob) {
  const edge = 9.25 + sphere.radius
  if (Math.abs(rightLight.dot(sphere.center)) <= edge && Math.abs(upLight.dot(sphere.center)) <= edge)
    ob.layers.enable(2)
}
function visibility(fast, strip = 0) {
  surfaceOrder(fast)
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  if (strip > 0) trimMirror(frustum, vp, strip)
  let eye = U.eye.value
  const streets = cityScreen(U)
  for (let ob of scene.children) {
    ob.material = fast ? ob.userData.reduced : ob.userData.complete
    if (ob.userData.bays) {
      ob.userData.bays(eye, fast, frustum, sphere, streets)
      continue
    }
    if (ob.userData.spring) {
      ob.visible = Math.abs(eye.x - falls.x) < 480 && Math.abs(eye.z - falls.z) < 480 && eye.y < 370
      continue
    }
    if (ob.userData.fine) ob.visible = !fast
    if (ob.userData.coarse) ob.visible = fast
    if (ob.userData.rigidRadius) {
      const c = ob.position,
        a = (c.x - eye.x) / R
      sphere.center.set((R - c.y) * Math.sin(a), c.y - eye.y + (R - c.y) * (1 - Math.cos(a)), c.z - eye.z)
      sphere.radius = ob.userData.rigidRadius
      ob.layers.mask =
        !fast &&
        !ob.userData.noCast &&
        !ob.material.transparent &&
        sphere.center.lengthSq() < 175 * 175 &&
        inWideLight()
          ? 2
          : 0
      if (ob.layers.mask && U.hasDetail.value) closeCaster(ob)
      if (
        (!ob.userData.shadowOnly || U.mirroring.value) &&
        frustum.intersectsSphere(sphere) &&
        !streets?.covered(sphere, 0.451) &&
        (!ob.userData.boundPose || !U.poseCull.value || poseVisible(ob, eye, frustum))
      )
        ob.layers.enable(0)
      continue
    }
    if (ob.renderOrder < 0 || ob.renderOrder === 4 || ob.userData.always) {
      if (U.hasDetail.value && ob.layers.isEnabled(1)) ob.layers.enable(2)
      continue
    }
    let g = ob.userData.near || ob.geometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    let { center: c, radius: r } = g.boundingSphere,
      a = (c.x - eye.x) / R
    sphere.center.set((R - c.y) * Math.sin(a), c.y - eye.y + (R - c.y) * (1 - Math.cos(a)), c.z - eye.z)
    sphere.radius = r + 4 + (ob.renderOrder === 1 ? 30 : 0)
    let distance = sphere.center.length() - r
    if (ob.userData.near) {
      const limit = fast ? ob.userData.fastNear : ob.userData.highNear
      ob.geometry = distance > limit ? ob.userData.far : g
    }
    let cast = (ob.userData.cast ??= ob.layers.isEnabled(1))
    if (distance > (ob.userData.limit ?? Infinity)) {
      ob.layers.mask = 0
      continue
    }
    ob.layers.mask = cast && !fast && distance < 225 && inWideLight() ? 2 : 0
    if (fast && distance < 119 && ob.userData.fixedShade === 'local' && ob.userData.complete.caster)
      ob.layers.enable(3)
    if (ob.layers.mask && U.hasDetail.value) closeCaster(ob)
    if (
      fast &&
      ((ob.renderOrder === 3 && distance > 3) ||
        (ob.renderOrder === 1 && distance > 425) ||
        (ob.renderOrder === 0 && distance > (ob.userData.fastLimit ?? 975)))
    )
      continue
    if (frustum.intersectsSphere(sphere)) ob.layers.enable(0)
  }
}
const lowBeams = reflectors(renderer, scene, camera, U, instanceView)
scene.userData.reflectors = lowBeams.stats
const movingShadows = staticLighting(renderer, scene, camera, U, cascadeCache)
const polish = streetReflections(U, camera, scene, renderer, visibility)
export function firstView(fast, data = null) {
  fine.visible = !fast
  coarse.visible = fast
  U.fast.value = fast
  U.hasDetail.value = U.closeShadows.value && !fast
  if (!fast) alignLight()
  camera.layers.set(0)
  visibility(fast)
  const sun = shadowPrograms(scene, fast)
  scene.userData.valley?.prepare(sun)
  scene.userData.pumphouse?.prepare(sun)
  if (!fast) planar(null, null, sun)
  const incoming = incomingPrograms(scene)
  if (U.instanceCull.value) instanceView.select(frustum, U.eye.value, 0, cityScreen(U))
  try {
    scene.onBeforeRender(renderer, scene, camera, null)
    return { ...visiblePrograms(scene, fast, sun, data, incoming), fast }
  } finally {
    scene.onAfterRender(renderer, scene, camera)
    instanceView.restore()
  }
}
// The waterline and the pressure vessel are present at every outdoor
// arrival. Start linking them as soon as the terrain is available. Never
// query program status or texture locations here. The next step can
// immediately continue to build buildings and plant streets on the CPU.
export function prepareHorizon(walls) {
  const view = new Map([
    [fine.userData.complete, fine.geometry],
    [backdrop.userData.complete, backdrop.geometry],
    [walls, fine.geometry],
  ])
  // The lake below the intake always uses the compact world for its
  // mirror, even when moving at full quality on a discrete graphics card.
  const sun = new Map([
    [walls.caster, fine.geometry],
    [coarse.userData.reduced, coarse.geometry],
    [backdrop.userData.reduced, backdrop.geometry],
    [walls.economy, fine.geometry],
  ])
  queuePrograms(renderer, camera, [{ view, sun }], inverseZ, true)
}
export function primeViews(lists) {
  const volume = U.volume.value > 0
  const jobs = lists.concat(lists.map(({ fast }) => lens.firstExposure(fast, volume)))
  return preflight(renderer, camera, jobs, inverseZ, volume || U.motionResolve.value)
}
// Preflight the *actual* stop, after updated positions, streamed details
// and occluders have been applied. Ignore the thousands of other objects
// in this district as well as already used full-quality materials.
export function primeStop() {
  const list = firstView(false)
  for (const materials of [list.sun, list.view]) {
    for (const m of materials.keys()) {
      if (renderer.properties.get(m).currentProgram?.program) materials.delete(m)
    }
  }
  if (!list.sun.size && !list.view.size) return null
  return preflight(renderer, camera, [list], inverseZ, true)
}
export function draw(fast = false, balanced = false, driver = null) {
  movingShadows.clear()
  U.coverage.value = false
  U.lampMap.value.set(0, 0, 0, 0)
  scene.userData.valley?.draw(fast)
  scene.userData.pumphouse?.draw(fast)
  fine.visible = !fast
  coarse.visible = fast
  U.fast.value = fast
  U.deckMirror.value = false
  U.reflectance.value = 0
  U.wetMirror.value = 0
  U.pondMirror.value = 0
  U.mirrorMap.value = null
  if (fast && U.motionResolve.value) U.pixels.value.copy(U.motionSize.value)
  else U.pixels.value.set(renderer.domElement.width, renderer.domElement.height)
  // The mirror follows the car's heading, independently of free look.
  const hiding = []
  const hideCabin = () => {
    for (const ob of scene.children)
      if (ob.visible && ob.userData.cabin) {
        hiding.push(ob)
        ob.visible = false
      }
  }
  const showCabin = () => {
    for (let ob of hiding) ob.visible = true
    hiding.length = 0
  }
  if (rearView.prepare(U.eye.value, driver, U.clock.value, fast, U.civicHour.value, U.storm.value)) {
    let aspect = camera.aspect,
      fov = camera.fov,
      rot = camera.rotation.clone()
    camera.aspect = rear.width / rear.height
    camera.fov = rearAngle
    camera.rotation.set(-driver.pitch + 0.016, -driver.heading + Math.PI, 0, 'YXZ')
    camera.updateProjectionMatrix()
    hideCabin()
    U.rearDepth.value = U.rearMap.value = null
    U.fast.value = true
    fine.visible = false
    coarse.visible = true
    camera.layers.set(0)
    visibility(true)
    renderer.setRenderTarget(rear)
    renderer.render(scene, camera)
    U.rearMap.value = rear.texture
    U.rearDepth.value = rear.depthTexture
    rearView.capture(camera)
    showCabin()
    camera.aspect = aspect
    camera.fov = fov
    camera.rotation.copy(rot)
    camera.updateProjectionMatrix()
    fine.visible = !fast
    coarse.visible = fast
    U.fast.value = fast
  }
  polish(!balanced && !fast && !driver)
  const headlights = U.lampPower.value.x + U.lampPower.value.y > .0001 && U.pierce.value
  U.hasDetail.value = U.closeShadows.value && !balanced && !fast && !headlights
  if (!fast) alignLight()
  visibility(fast)
  if (!fast) {
    camera.layers.set(1)
    U.casting.value = true
    U.shade.value = null
    U.detailShade.value = null
    const changed = []
    for (const obj of scene.children) {
      if (!obj.visible || !obj.layers.isEnabled(1) || !obj.material.caster) continue
      changed.push(obj)
      obj.material = obj.material.caster
    }
    cascadeCache.draw()
    if (U.hasDetail.value) {
      camera.layers.set(2)
      renderer.setRenderTarget(detailMap)
      U.detailCast.value = true
      if (U.instanceCull.value)
        instanceView.select(shadowBounds(U.sun.value, U.lightGrid.value, true, false), U.eye.value, 2)
      renderer.render(scene, camera)
      instanceView.restore()
      U.detailCast.value = false
    }
    for (const obj of changed) obj.material = obj.userData.complete
  }
  camera.layers.set(0)
  U.casting.value = false
  U.shade.value = shadow.depthTexture
  U.detailShade.value = U.hasDetail.value ? detailMap.depthTexture : headlights ? lowBeams.draw(fast) : null
  const eye = U.eye.value
  if (!fast) planar(hideCabin, showCabin)
  if (fast) U.shade.value = movingShadows.draw() || shadow.depthTexture
  // When neither the near sun nor a headlamp uses this slot, the shader
  // does not read it. Keep a real depth view bound so changing cameras
  // does not specialise the same code again for an RGBA placeholder.
  if (!U.detailShade.value) U.detailShade.value = U.shade.value
  if (U.guildWindow?.value > 0) scene.userData.guildMirror?.(frustum, inverseZ && !fast, fast)
  const motionPass = fast && (U.volume.value > 0 || U.motionResolve.value)
  if (motionPass) {
    if (
      U.motionGlass.value &&
      U.motionResolve.value &&
      inGarden(eye.x, eye.z, 13) &&
      eye.y > bell.top + 0.26 &&
      eye.y < bell.top + 17
    )
      U.floorEye.value = eye.y - bell.top
    lens.captureMotion(camera)
    if (U.coverage.value) for (const material of leafMasks) material.alphaToCoverage = true
  } else if (fast) renderer.setRenderTarget(null)
  else lens.capture(camera, balanced, inverseZ)
  if (U.instanceCull.value) instanceView.select(frustum, U.eye.value, 0, cityScreen(U))
  if (!fast && inverseZ) {
    floatingCamera.copy(camera, false)
    renderer.state.buffers.depth.setReversed(true)
    renderer.render(scene, floatingCamera)
    renderer.state.buffers.depth.setReversed(false)
  } else renderer.render(scene, camera)
  instanceView.restore()
  if (motionPass) {
    if (U.coverage.value) for (const material of leafMasks) material.alphaToCoverage = false
    lens.finishMotion()
    U.floorEye.value = 0
    U.coverage.value = false
  } else if (!fast) lens.resolve()
}
// The real and preparatory passes must agree on visibility, including
// the sky and shoreline behind the eye. Compiling a missing proxy while
// drawing a mirror would force a readback of the whole preceding frame.
function planar(hideCabin, showCabin, collect = null) {
  const eye = U.eye.value
  const atrium = inGarden(eye.x, eye.z, 12) && eye.y > bell.top + 0.225 && eye.y < bell.top + 15
  // Reuse the one planar pass while beside the raised model basin.
  // Its water level stays horizontal across the slope of the towpath.
  const pond = scene.userData.basinReflection?.(eye) || 0
  const wetRoad = atrium || pond ? 0 : mirrorStreet(eye, U.rainAir.value.y)
  const terminal =
    Math.abs(eye.x - south.x) < 93 &&
    Math.abs(eye.z - south.z) < 54 &&
    eye.y > south.top + 0.251 &&
    eye.y < south.top + 18
  if (pond || terminal || atrium || wetRoad || (eye.y < 13 && ground(eye.x, eye.z) < 11 && (!U.lakeCull.value || seesWater(eye,frustum)))) {
    // A local tangent-plane mirror is accurate at the dock. Fade back to
    // the curved-surface sky reflection as the water bends away.
    const width = collect ? renderer.domElement.width : U.pixels.value.x
    const height = collect ? renderer.domElement.height : U.pixels.value.y
    const ratio = Math.min(0.69, 1024 / width, 768 / height)
    const mirrorHeight = Math.max(1, Math.round(height * ratio))
    if (!collect) mirror.setSize(Math.max(1, Math.round(width * ratio)), mirrorHeight)
    const crop = atrium && !pond && eye.y > bell.top + 0.94 && U.mirrorCrop.value
    hideCabin?.()
    U.mirroring.value = true
    U.fast.value = true
    U.wetMirror.value = wetRoad || atrium ? 1 : 0
    U.pondMirror.value = pond
    reflectScene(
      eye,
      camera,
      pond || (atrium ? bell.top : terminal ? south.top : wetRoad),
      !!pond || terminal || atrium,
    )
    fine.visible = false
    coarse.visible = true
    let bottom = 0
    if (crop) {
      camera.updateMatrixWorld()
      bottom = deckBottom(camera, mirrorHeight)
    }
    if (bottom < mirrorHeight) {
      if (!collect) {
        mirror.scissorTest = bottom > 0
        mirror.scissor.set(0, bottom, mirror.width, mirrorHeight - bottom)
        renderer.setRenderTarget(mirror)
      }
      visibility(true, bottom / mirrorHeight)
      // From below a lake the tangent-plane view can miss the curved
      // shoreline altogether. Preserve coverage, including fine silhouettes
      // and the filtered edge of the horizon, for the water shader.
      if (U.instanceCull.value) instanceView.select(frustum, U.eye.value, 0, atrium ? cityScreen(U) : null)
      if (collect) {
        try {
          scene.onBeforeRender(renderer, scene, camera, null)
          gatherEye(scene, collect)
        } finally {
          scene.onAfterRender(renderer, scene, camera)
        }
      } else {
        const clearAlpha = renderer.getClearAlpha()
        if (!pond && !terminal && !wetRoad && !atrium) renderer.setClearAlpha(0)
        renderer.render(scene, camera)
        renderer.setClearAlpha(clearAlpha)
      }
      instanceView.restore()
    }
    if (atrium || collect) U.wetMirror.value = 0
    if (collect) U.pondMirror.value = 0
    restoreScene(eye, camera)
    showCabin?.()
    U.mirroring.value = false
    U.fast.value = false
    fine.visible = true
    coarse.visible = false
    if (!collect) {
      U.mirrorMap.value = bottom < mirror.height ? mirror.texture : null
      U.deckMirror.value = bottom < mirror.height && (terminal || atrium)
      if (!pond && !wetRoad && !terminal && !atrium) U.reflectance.value = Math.min(1, (13 - eye.y) / 5)
    }
    visibility(false)
  }
}
const vert =
  base +
  `
varying vec3 vPos;
varying float depth;
void placeDepth(){
 #if defined(INVERSE_Z)
 gl_Position.z=.061;
 #elif defined(ECONOMY)
 gl_Position.z=gl_Position.w*1.0000024-.36;
 #else
 gl_Position.z=0.;
 #endif
}
// Reserve a narrow depth range for the cabin to keep world scenery from
// clipping through the interior. Keep view-space coordinates at real scale.
void cabinDepth(){
 #if defined(INVERSE_Z)
 gl_Position.z=.416*gl_Position.w+.0151;
 #elif defined(ECONOMY)
 gl_Position.z=-.538*gl_Position.w-.021;
 #else
 gl_Position.z=0.;
 depth=1.+gl_Position.w*.036;
 #endif
}
void project(vec3 p){
 vPos=bend(p);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
 depth=1.+gl_Position.w;
 placeDepth();
}
`
const frag =
  base +
  `
varying vec3 vPos;
varying float depth;
uniform sampler2D shade,detailShade;
uniform bool movingLens;
float filteredSun(sampler2D map,vec3 q,float size,float bias,vec2 slope){
 // Compare to the receiving plane at each sampled texel, not to the
 // center depth. This avoids repeating bands on grazing surfaces.
 vec2 centerOffset=.5-fract(q.xy*size);
 float o=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 offset=(centerOffset+vec2(i,j))/size;
  // Quadratic B-spline weights make the comparison continuous across texels.
  vec2 k=abs(centerOffset+vec2(i,j));
  vec2 side=1.5-k;
  vec2 kernel=mix(.75-k*k,.5*side*side,step(vec2(.5),k));
  o+=kernel.x*kernel.y*step(q.z+dot(offset,slope)-bias,texture2D(map,q.xy+offset).x);
 }
 return o;
}
${softLight}
${shadowMotion}
${landscapeShadow}
${railLight}
float direct(vec3 p){
 if(casting)return 1.;
 if(fast)return movingSun(p);
 vec3 light=sunSpace(p);
 vec3 q=(sunProjection*vec4(p,1.)).xyz*.5+.5;
 // Flying high places the water beyond the light's depth interval.
 // The back wall must fade as gently as the four sides. Sampling past
 // it otherwise paints a square underneath the camera at low sun.
 float fade=smoothstep(.4,.49,max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5)));
 vec3 plane=cross(dFdx(q),dFdy(q));
 vec2 slope=abs(plane.z)>1.e-15?clamp(-plane.xy/plane.z,vec2(-3.),vec2(3.)):vec2(0.);
 if(fade>=1.)return 1.;
 float o=1.;
 vec2 nearPoint=(light.xy+lightGrid.zw)/18.;
 float blend=hasDetail?smoothstep(.358,.495,max(abs(nearPoint.x),abs(nearPoint.y))):1.;
 if(blend>0.)o=filteredSun(shade,q,1536.,.00012,slope);
 if(blend<1.){
   float fine=closeSun(vec3(nearPoint+.5,light.z*.5+.5),slope*.09375);
   o=mix(fine,o,blend);
 }
 return mix(1.,.506+.494*o,(1.-fade)*(.6+.4*day)*(1.-storm*.76));
}
${skyLight}
${inversionNoise}
vec3 atmos(vec3 col,vec3 p){
 float d=max(.001,length(p));vec3 dir=p/d;
 float thick=mix(1.,.53,smoothstep(0.,7000.,eye.y));
 thick*=1.-.52*smoothstep(153.,1530.,eye.y)*smoothstep(.24,.91,-dir.y);
 float a=(.000057*d+.63*(1.-exp(-d*.00063))*exp(-max(dir.y,0.)*6.))*thick*(1.+storm*2.3);
 // A clear axial corridor. Travelling above the weather reduces the
 // depth of low-altitude aerosol between the camera and the far side.
 float high=smoothstep(174.,4930.,eye.y);
 float clear=day*(1.-smoothstep(.19,.756,storm))*(1.-.43*gold);
 float thinning=.071+.231*high+.163*smoothstep(1160.,18730.,d);
 a*=1.-thinning*clear;
 vec3 haze=air(dir);
 haze*=mix(vec3(1.),vec3(.886,.944,1.024),clear*smoothstep(196.,3207.,d));
 ${temperatureInversion}
 return mix(col,haze,min(.965+.032*smoothstep(.57,.99,storm),1.-exp(-a)));
}
${beamProfile}
uniform vec4 torch;
uniform vec3 torchRay;
vec3 lit(vec3 c){
 vec3 diffuse=mix(vec3(.125,.18,.29),vec3(1.04,1.,.94)+gold*vec3(.11,.005,-.13),day)*(1.-.34*storm);
 diffuse*=mix(vec3(1.),vec3(.749,.864,.996),day*smoothstep(.413,.875,storm));
 diffuse+=stormPulse.w*vec3(.267,.31,.471);
 vec3 flux=photometric(vPos);
 return c*(diffuse+flux/(1.+.31*flux));
}
uniform vec4 beams[6];
uniform vec3 beamHeight[6];
uniform int beamCount;
uniform vec2 streetLights;
 ${illuminated}
 ${dippedLights}
void finish(vec3 rgb,float a){
 if(mirroring&&vPos.y+eye.y<max(.013,pondMirror))discard;
 #if !defined(ECONOMY) && !defined(INVERSE_Z)
 gl_FragDepth=casting?gl_FragCoord.z:log2(max(depth,.000001))*.0581575;
 #endif
 #ifdef ECONOMY
 if(!movingLens&&day<.51&&eye.y>=0.){
   vec3 k=clamp(1.-rgb,0.,1.);
   rgb*=1.+(1.-smoothstep(.084,.51,day))*k*k*vec3(.592,.532,.423);
 }
 #endif
 gl_FragColor=vec4(rgb,a);
}
`
const vertexProgram = shaderLibrary(vert)
const fragmentProgram = shaderLibrary(frag)
const maskProgram = shaderLibrary(base)
export function shader(v, f, opts = {}) {
  const vertexShader = vertexProgram(v)
  const { simple = f, mask = null, ...params } = opts
  const make = (source, defines) =>
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader,
      fragmentShader: fragmentProgram(source),
      side: T.DoubleSide,
      defines,
      ...params,
    })
  const flags = { DETAIL_PASS: 1 }
  if (inverseZ) flags.INVERSE_Z = 1
  if (mask) flags.SEPARATE_MASK = 1
  const full = make(f, flags)
  full.userData.lightClip = vertexShader.includes('shadowClip(')
  full.economy = make(simple, { ECONOMY: 1 })
  if (full.economy.alphaToCoverage) leafMasks.push(full.economy)
  full.economy.alphaToCoverage = false
  // From the light only the silhouette matters. Specialised materials
  // still test cutout alpha for tree crowns, leaves and grain.
  if (mask)
    full.caster = new T.ShaderMaterial({
      uniforms: U,
      vertexShader,
      fragmentShader: maskProgram(mask),
      defines: { SUN_PASS: 1 },
      side: T.DoubleSide,
      depthWrite: true,
      colorWrite: false,
    })
  return full
}
export function mesh(g, m, order = 0) {
  const obj = new T.Mesh(g, m)
  obj.frustumCulled = false
  obj.userData.complete = m
  obj.userData.reduced = m.economy || m
  obj.renderOrder = order
  scene.add(obj)
  return obj
}
// Apply the test on each draw, including the separate driver's mirror.
// The wide and fine shadow maps use their own orthographic volumes.
const visibleParts = new WeakMap()
uni('clusterView', true)
uni('boxSections', true)
uni('motionMesh', true)
export function trimBatch(ob, span = 14, padding = 1.96, deck = null) {
  ob.onBeforeRender = (renderer, scene, cam, g) => {
    let parts = visibleParts.get(g)
    if (!U.clusterView.value || g.index.count < 1896) {
      if (parts) parts.restore()
      return
    }
    if (!parts) {
      parts = forView(g, span, padding, deck)
      visibleParts.set(g, parts)
    }
    const volume = U.lampCast.value ? lowBeams.volume : U.casting.value
      ? !U.fast.value && !U.detailCast.value
        ? cascadeCache.bounds
        : shadowBounds(U.sun.value, U.lightGrid.value, U.detailCast.value, U.fast.value)
      : frustum
    parts.select(
      U.eye.value,
      volume,
      ob.matrixWorld,
      ob.userData.reach,
      U.boxSections.value,
      deck ? null : cityScreen(U),
    )
  }
  return ob
}
export function terrain() {
  const maps=roadBook(streets(),surveyBlocks())
  let t = new T.DataTexture(maps,2048,maps.length/(2048*4),T.RGBAFormat)
  t.wrapS = T.RepeatWrapping
  t.needsUpdate = true
  uni('towns', t)
  // Quarter-metre distance field preserves both tyre ruts as the view
  // moves between the fine and compact surface meshes.
  const atlas = pathAtlas(ruts())
  uni('track', groundCharts(atlas, ravineTile(), renderer))
  const levels = heightLimits(U.height.value.image.data)
  fine = makeGrid(50, 2, levels)
  // Keep a two-metre first ring on compact renderers so that the
  // roadside, lake surface and ground plants share one root height.
  coarse = makeGrid(16, 2, levels, true)
  // Extra 1 m lattice on the narrow ledge. The two-metre margins
  // extend under the world grid and turn down to form a closed skirt.
  const vertices = [],
    indices = [],
    xs = [],
    zs = []
  for (let u = -124; u <= 124; u += u >= -68 && u < 72 ? 1 : 2) xs.push(u)
  for (let v = -122; v <= 158; v += v >= -66 && v < 14 ? 1 : 2) zs.push(v)
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const k = vertices.length / 3
      vertices.push(falls.x + xs[i], -1, falls.z + zs[j])
      if (i && j) indices.push(k - xs.length - 1, k - 1, k - xs.length, k - xs.length, k - 1, k)
    }
  const local = mesh(geo({ position: [vertices, 3] }, indices), fine.material, -6)
  local.userData.reduced = coarse.material.economy
  local.userData.spring = true
  canyonMesh = local
}
uni('landCull', true)
function makeGrid(n, min, levels, compact = false) {
  const { pts, indices, tiles } = lattice(n, min)
  let g = geo({ position: [pts, 3] }, indices)
  const vertex = `
 ${waterSurface}
 ${shapeTile}
 ${gardenSurvey}
 varying vec2 uvw;
 varying vec2 terr;
 void main(){
 vec2 p=position.xz;float s=position.y;
 float fade=smoothstep(${Math.floor(0.74 * n)}.,${n - 1}.,max(abs(p.x),abs(p.y))/s);
 vec2 anchor=floor(eye.xz/s)*s;
 vec2 a=anchor+p,b=floor(a/(s*2.))*s*2.;
 // Move boundary onto the coarser lattice and match its origin exactly.
 b=floor(eye.xz/(2.*s))*2.*s+floor(p/(2.*s))*2.*s;
 uvw=s<0.?position.xz:mix(a,b,fade);
 uvw=clamp(uvw,vec2(eye.x-C*.5,-50000.),vec2(eye.x+C*.5,50000.));
 terr=elevation(uvw);
 canyon(uvw,terr);
 if(abs(uvw.y-winchSite.y)<24.){
   vec2 pad=uvw-winchSite;
   pad.x=mod(pad.x+C*.5,C)-C*.5;
   terr.x=mix(winchGrade,terr.x,smoothstep(8.,24.,length(pad)));
 }
 if(s<=8.&&terr.x>1.){
   vec4 plot=plotAt(uvw,roads(uvw));
   if(plot.z>.0){
     vec2 edge=max(vec2(0.),abs(plot.xy)-vec2(8.88,6.18));
     float wt=1.-smoothstep(.18,6.16,length(edge));
     if(wt>.0)terr.x=mix(terr.x,elevation(uvw-plot.xy).x,wt);
   }
 }
 vec2 farm=vec2(mod(uvw.x+C*.5,C)-C*.5,uvw.y-home);
 if(abs(farm.x)<140.&&abs(farm.y+90.)<120.){
 float delta=0.;
 const vec4 lots[3]=vec4[3](${estate.map(([x, z, w, d]) => 'vec4(' + [x, z - homeZ, w, d].map((a) => a.toFixed(2)) + ')').join()});
 for(int i=0;i<3;i++){
    vec4 lot=lots[i];
    vec2 d=max(vec2(0.),abs(farm-lot.xy)-lot.zw);
    if(i==1)d*=vec2(.65,farm.y<lot.y?.35:1.);
    float f=1.-smoothstep(.6,18.4,length(d));
    delta+=f*(elevation(lot.xy+vec2(0.,home)).x+(i==1?${barnFill}:0.)-terr.x);
 }
 terr.x+=delta;
 }
 if(abs(uvw.y-(${park.centre}.))<132.){
   vec2 parkLocal=vec2(farm.x-(${park.x}.),uvw.y-(${park.centre}.));
   float radius=length(parkLocal);
   float mound=1.-smoothstep(.0,2.743,length(parkLocal+vec2(0.,38.56)));
   float u=abs(parkLocal.x),v=parkLocal.y+57.;
   float across=(v-u+23.406)*.70710678,along=abs((u+v-27.4)*.70710678);
   float dugout=${trenchDepth}*smoothstep(-1.,-.115,across)*(1.-smoothstep(3.39,5.862,across))*(1.-smoothstep(7.689,10.239,along));
   terr.x=mix(${park.y}+.254*mound-dugout,terr.x,smoothstep(101.,129.,radius));
 }
 // Meet the next lattice at the unaltered outer edge. The fit
 // is shared with the wheel support function on the CPU.
 if(s>0.&&s<=16.)terr.x=mix(embankment(uvw,terr.x),terr.x,s>=16.?fade:0.);
 float altitude=max(0.,terr.x);
 if(terr.x<-.057&&abs(s)<12.1&&eye.y<313.){
   vec2 delta=uvw-eye.xz;
   float distance2=dot(delta,delta)+eye.y*eye.y;
   if(distance2<52000.){
     float scale=1.-smoothstep(84.*84.,51200.,distance2);
     altitude=scale*lakeAt(uvw,terr.x).z;
   }
 }
 if(abs(eye.z-(-25922.))<480.&&abs(eye.x-458.)<480.&&eye.y<370.){
   float nearPatch=1.-smoothstep(202.,354.,distance(eye,vec3(458.,14.,-25922.)));
   vec2 q=uvw-vec2(458.,-25922.);
   float pole=max(abs(q.x)-124.,max(-q.y-122.,q.y-158.));
   if(s<0.)altitude-=80.*(1.-smoothstep(.0,.41,nearPatch)*(1.-smoothstep(-5.6,-.05,pole)));
   else altitude-=80.*smoothstep(.46,.95,nearPatch)*(1.-smoothstep(-34.,-12.,pole));
 }
 project(vec3(uvw.x,altitude,uvw.y));
 // Keep sub-millimetre variation in the interpolant over close ground.
 // Reconstruct the survey coordinates only where maps need them.
 uvw-=eye.xz;
 }`
  const field = mesh(
    g,
    shader(
      vertex,
      landCover +
        waterSurface +
        canalWater +
        (compact
          ? quickTerrain
          : surfaces +
            cityFinish +
            `
 varying vec2 terr;
 uniform sampler2D mirrorMap;
 uniform float reflectance;
 uniform vec2 pixels;
 uniform sampler2D grass_ground,aerial_rocks_01,asphalt_02;
 ${paving}
 ${streetFinish}
 ${privateSurface}
 ${reflections}
 ${dishShade}
 void main(){
 vec2 p=uvw+eye.xz;
 if(abs(p.x)>.5*C)p.x-=sign(p.x)*C;
 float d=length(vPos);
 vec3 ray=normalize(vPos);
 vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(normal,ray)>0.)normal=-normal;
 float h=terr.x;
 if(mirroring&&h<=0.&&d<970.)discard;
 vec4 mirrorCol=vec4(0.);
 float realReflection=0.;
 vec2 r=roads(p),waypoint=pavement(p);
 vec3 survey=aerial(p);
 vec3 clumps=canopyUV(p);
 vec2 detail=elevation(p);
 float indirect=townShade(p,r,d);
 if(d>1840.){finish(atmos(min(civilShade(p,detail.x,d),min(indirect,linenShade(vPos)))*distantLand(p,detail,r,waypoint,survey,clumps,normal,ray,d)+nightRoutes(p,r,waypoint,detail.x,d),vPos),1.);return;}
 float dist=min(abs(waypoint.x),abs(waypoint.y));
 float vergeDist=min(dist,laneHit.x+1.375);
 lawnFibre=clippedGrass(p,d,h,dist);
 float haze=noise(p*.00043+clock*.001);
 float n=noise(p*.012);
 float n2=noise(p*.002);
 vec2 q=fieldGrid(p);
 float k=fieldID(q);
 float sunlit=clamp(.62+.73*dot(normal,sun),.62,1.18);
 float forest=smoothstep(.525,.635,terr.y+.09*(n-.5));
 float a=groundTex(grass_ground,p,42.).a;
 float grass=groundTex(grass_ground,p,6.).g;
 float grain=(a-.42)*.52+(grass-.345)*.85;
 vec3 c=landCrop(k);

 c*=.78+.24*n2+.15*n+.09*noise(p*.067);

 c=mix(c,vec3(.17,.26,.13)*(.63+.59*n+.27*n2),forest);
 c=mix(c,survey*(.92+.16*n),smoothstep(55.,366.,d)*.955);
 c=cultivation(c,p,q,k,h,terr.y,vergeDist,d,clumps);
 float season=autumn(p);
 if(abs(p.x-14655.)<340.&&abs(p.y+28125.)<340.&&abs(waypoint.x)>13.&&abs(waypoint.y)>14.)c=vec3(.79,.68,.35)*(.89+.22*n+.12*n2);
 c=mix(c,c*vec3(1.28,.85,.67)+vec3(.049,.025,.0),season);
 c=wooded(c,p,detail,n,clumps,vergeDist,d);
 float rock=smoothstep(225.,510.,h);
 c=mix(c,groundTex(aerial_rocks_01,p,44.).rgb*vec3(.85,.94,1.),rock);
 c=mix(c,vec3(.63,.57,.4),1.-smoothstep(.5,4.,h));
 c*=1.+grain+.04*sin(mix(p.x,p.y,step(.5,k))*2.8)*(1.-smoothstep(80.,195.,d));
 float snow=frost(h+72.*(n-.5)+.37*grain);
 vec3 snowColor=vec3(.76,.835,.911)*(.92+.19*grain+.074*noise(p*.14));
 c=mix(c,snowColor,snow*.95);
 float verge=dist+(n-.5)*1.8+grain;
 float aa=clamp(fwidth(dist),.018,20.);
 c=mix(c,vec3(.43,.47,.175)*(1.+grain*1.7),1.-smoothstep(8.,15.,verge));
 c*=mix(1.,lawnFibre,(.716-.424*forest)*(1.-rock));
 c=mix(c,groundTex(gravel_road,p,5.).rgb*vec3(1.19,1.37,1.45),1.-smoothstep(5.,6.7,verge));
 vec3 tar=groundTex(asphalt_02,p,6.).rgb*.81+.064;
 c=mix(c,snowColor,snow*(1.-smoothstep(10.,14.,dist)));
 if(abs(p.y-(${park.centre}.))<104.&&abs(p.x-(${park.x}.))<104.)
   c=ballpark(p,c,grain,groundTex(grass_ground,p,3.16).rgb,d);
 c=grazingLand(p,c,grain,d,snow);
 reserveGround(p,h,c,grain,normal);
 dressGround(c,tar,p,d,h,forest,season,snow,vergeDist,normal,k);
 groundVariety(c,p,q,k,vergeDist,terr.y,h,d,normal,grass_ground);
 c=yardGround(p,c,grain,d);
 c=driveway(p,c,grain,d);
 c=alderWay(c,p,h,d,grain);
 if(p.y< -38299.&&p.y> -39094.)erodedVerge(c,p,d,h,normal);
 if(h>510.)c=snowTracks(c,p,grain,d);
 if(abs(r.x)<392.&&h>2.1)c=villageGround(p,r,c,grain,d);
 vec3 junctionTar=tar;
 tar*=.92+.14*smoothstep(.38,.77,abs(abs(dist-2.)-1.));
 float edgeAlpha=pave(tar,c,p,waypoint,dist,aa,d,normal,ray);
 c=mix(c,tar,edgeAlpha);
 c=bellMouth(c,junctionTar,p,r,d,aa,grain);
 c*=sunlit*(.68+.4*smoothstep(.2,.64,haze));
 if(h<=.296){
 vec3 bankBed=c;
 float ripple=texture2D(grass_ground,p*vec2(.021,.104)+clock*.017).a;
 float f1=noise(p*vec2(.48,1.88)-clock*.68)-.5;
 float f2=noise(p*vec2(.19,.77)+clock*.31)-.5;
 float f3=noise(p*vec2(.09,.27)+clock*.1)-.5;
 float f4=noise(p*vec2(2.6,5.75)-clock*1.47)-.5;
 f1+=.44*f4*(1.-smoothstep(10.,74.,d));
 ripple+=(.34*f1+.46*f2+.38*f3)*(1.-smoothstep(225.,1240.,d));
 
 vec3 shiver=raindropRing(p,d);
 ripple+=shiver.z;
  vec3 swell=vec3(0.);
 if(d<567.)swell=lakeAt(p,h)*(1.-smoothstep(186.,567.,d));
 float breeze=windForce();
 float scale=.69+breeze*.292;
 float crosswind=f3*.47+f1*.68+f2*.73;
 vec2 capillary=vec2(.086*f2+.061*f4,.137*f1+.021*f4)*scale;
 vec2 slope=capillary-swell.xy+shiver.xy*.063;
 float f;
 vec3 water=mix(vec3(.065,.3,.36),vec3(.36,.69,.64),smoothstep(-17.,0.,h));
 vec3 up=normalize(vec3(-vPos.x,R-vPos.y-eye.y,0.));
 vec3 surfaceNormal=normalize(up+vec3(slope.x*up.y,-slope.x*up.x,slope.y));
 vec3 reflection=reflect(ray,surfaceNormal);
 vec3 reflected=vec3(.54,.74,.91)+vec3(.3,.24,.14)*noise(reflection.xz*22.+clock*.012);
 reflected+=.33*smoothstep(.4,.76,noise(reflection.xy*13.));
 reflected=mix(reflected,air(reflection)*vec3(.94,1.,1.07),.45*day);
 float face=clamp(abs(dot(ray,surfaceNormal))+.108*(ripple-.4),0.,1.);
 f=.018+.982*pow(1.-face,3.78);
 // The troughs absorb more red light than foam and thin wave crests.
 float crest=smoothstep(-.016,.123,swell.z+.048*crosswind);
 water*=(.841+.133*crest+.192*max(.0,dot(sun,surfaceNormal)));
 water+=vec3(.016,.048,.022)*crest*(1.-smoothstep(93.,393.,d));
 if(reflectance>0.&&d<580.){
   vec2 screen=gl_FragCoord.xy/pixels;
   screen.y=1.-screen.y;
   vec2 rippleUV=vec2(f2*.009+f4*.003,f1*.035+f2*.012+f3*.018);
   vec2 motion=(mat3(viewMatrix)*vec3(swell.x,0.,swell.y)).xy;
   rippleUV+=vec2(-.123*motion.x,.312*dot(swell.xy,ray.xz)-.3*swell.z/max(1.5,d));
   screen+=rippleUV*(.546+.369*scale);
   mirrorCol=texture2D(mirrorMap,clamp(screen,.001,.999))*vec4(.81,.906,.96,1.);
   float edge=smoothstep(.0,.032,min(min(screen.x,screen.y),min(1.-screen.x,1.-screen.y)));
   realReflection=reflectance*(.12+.703*f)*(1.-smoothstep(152.,580.,d))*edge;
 }
 c=mix(water,reflected,f*.76)+.089*(ripple-.37);
 if(d<160.){
   float spray=smoothstep(1.5,2.82,breeze)*smoothstep(.053,.192,swell.z);
   float scum=smoothstep(.494,.967,f4+.48+.315*f3+.417*f1);
   float peak=.684*spray*scum*(1.-smoothstep(65.,160.,d));
   c=mix(c,vec3(.767,.873,.907),peak);
   realReflection*=1.-peak;
 }
 c+=vec3(1.,.94,.75)*pow(max(0.,dot(reflection,sun)),270.)*(.7+3.4*abs(ripple-.35));

 c+=vec3(1.,.87,.69)*pow(max(0.,dot(ray,reflect(sun,vec3(0,1,0)))),90.)*(.36+2.*(ripple-.3));
 if(d<170.){
   if(abs(boat.z)>.09){
     float speed=smoothstep(.15,13.,abs(boat.z));
     float trail=-dot(vPos.xz-skiff.xy,boat.xy)*sign(boat.z);
     float side=abs(dot(vPos.xz-skiff.xy,vec2(-boat.y,boat.x)));
     float line=side-1.2-.28*trail+.26*f1+.38*f3;
     float foam=exp(-abs(line)*2.44/(.78+.079*max(0.,trail)));
     float wake=(1.-smoothstep(1.,2.35+.13*trail,side))*step(.0,trail);
     float plume=(foam+wake*.8)*smoothstep(-4.,.14,trail)*(1.-smoothstep(12.,46.+51.*speed,trail));
     plume*=1.-skiff.z*smoothstep(1.3,9.,trail);
     float foamLight=clamp(plume*speed*(.47+f1*.41+f2*.59+f4*.46),0.,.93);
     c=mix(c,vec3(.86,.97,1.),foamLight);
     realReflection*=1.-foamLight;
   }
 }
 quayWater(p,d,f1,swell.z,c,realReflection);
 impact(p,c,realReflection);
 // Small wavelets advance a little way up the wet beach. The shallows
 // retain a view of sand below the water, even at the edge of reflections.
 if(h> -1.426){
   lapping(c,realReflection,bankBed,p,h,d,swell,f,f1,f2);
 }
 }
 if(h>1.){
 float bank=noise(p*.00022+vec2(clock*.0016,0.));
 float penumbra=mix(.87,1.04,smoothstep(.21,.61,bank));
 c*=penumbra*mix(1.,cloudCover(p,h),smoothstep(134.,727.,d));
 }
 vec2 city=abs(r);
 float street=max(city.x,city.y);
 vec2 district=floor((p-vec2(laneShift(p.y),0.))/vec2(X,Z)+.5);
 float districtFlag=step(.5,siteAt((district+.5)/64.+.5).r);
 vec4 way=districtFlag>.5?boulevards(district,r,d):vec4(500.,500.,0.,-1.);
 float nearCity=(1.-smoothstep(7.23,8.44,max(city.x-352.,city.y-308.)))*districtFlag;
 vec2 blocks=abs(mod(r+vec2(64.,56.),vec2(64.,56.))-vec2(32.,28.));
 float nearestStreet=min(vergeDist,mix(88.,min(blocks.x,blocks.y),smoothstep(.04,.94,nearCity)));
 if(h>1.&&dist>5.){
 float sideStreet=min(blocks.x,blocks.y);
 float pavement=1.-smoothstep(8.,8.3,sideStreet);
 vec2 joints=abs(fract(p*.66)-.5);
 float seam=smoothstep(.481,.495,max(joints.x,joints.y))*(1.-smoothstep(12.,59.,d));
 vec3 stone=vec3(.56,.55,.52)*(.94-.19*seam+.08*hash(floor(p*.66)))+grain*.41;
 vec3 urbanGround=mix(vec3(.28,.36,.19)+grain,stone,pavement);
 urbanGround=mix(urbanGround,tar,1.-smoothstep(4.7,4.9,sideStreet));
 urbanGround=mix(urbanGround,stone,1.-smoothstep(22.,23.,dist));
 urbanGround=mix(urbanGround,vec3(.89,.84,.72),1.-smoothstep(.08,.15,abs(dist-5.21)));
 urbanGround*=.71+.29*smoothstep(0.,1.7,abs(dist-10.89));
 if(nearCity>.0){
   urbanGround=courtyard(urbanGround,stone,p,r,d,dist,grain);
   urbanGround=sideRoads(urbanGround,stone,tar,r,p,blocks,d,dist,grain);
   urbanGround=localCover(urbanGround,p,r,d,normal,blocks);
 }
 c=mix(c,urbanGround,nearCity);
 }
 if(nearCity>.0&&h>1.&&dist<=5.&&d<260.){
   float across=abs(r.x)>abs(r.y)?r.y:r.x;
   vec2 other=abs(mod(r+vec2(64.,56.),vec2(64.,56.))-vec2(32.,28.));
   float gap=street<51.?street:min(other.x,other.y);
   float mask=1.-smoothstep(.89,1.09,abs(gap-7.85));
   float zebra=1.-smoothstep(.22,.26,abs(fract(across+.5)-.5));
   float stop=1.-smoothstep(.075,.125,abs(gap-10.2));
   c=mix(c,vec3(.89,.86,.74)*(.94+grain*.43),max(zebra*mask,stop)*nearCity*(1.-smoothstep(50.,185.,d))*.93);
 }
 if(h>1.&&nearCity>.0){
    vec2 junction=abs(mod(r,vec2(64.,56.))-vec2(32.,28.));
    float joinPath=dist<5.?1.:smoothstep(4.77,6.211,min(junction.x,junction.y));
    c=streetwear(c,r,p,d,dist,nearCity*joinPath,grain,junctionTar);
 }
 if(h>1.)c=serviceWalk(c,p,dist,d,aa,grain);
 if(h>1.&&laneTag>=0)c=branchStreet(c,junctionTar,p,dist,d,grain,normal,ray);
 if(h>1.&&privatePage!=0)c=privateGround(c,p,h,d,grain,vergeDist,normal,ray);
 MillWay village=millSurvey(district,p,r);
 if(h>1.&&village.edge<46.)c=millPaving(c,village,p,d,length(fwidth(uvw)),grain,junctionTar,nearestStreet,grass_ground);
 if(village.green.z>.0&&h>1.)c=greenGround(c,village.green,p,grain,d,grass_ground);
 if(h>1.&&way.w>0.)c=boulevardGround(c,way,p,r,dist,d,aa,junctionTar,grain,nearestStreet,grass_ground);
 if(h>1.&&districtFlag>.5)c=esplanade(c,district,r,p,d,dist,grain,way,grass_ground);
 vec2 aurora=p-vec2(-21653.647,29596.5);
 vec2 towers=p-vec2(38216.851,5113.5);
 if(h>1.&&dist>5.5&&(length(aurora)<71.||(abs(towers.x)<132.&&abs(towers.y)<38.))){
   bool port=abs(aurora.x)<72.;
   vec2 v=port?aurora:towers;
   float radius=port?length(v):max(abs(v.x)-94.,abs(v.y));
   float edge=port?67.:36.;
   float rim=1.-smoothstep(.15,.29,abs(radius-edge+6.));
   float grout=smoothstep(.486,.5,max(abs(fract(v.x*.5)-.5),abs(fract(v.y*.5)-.5)))*(1.-smoothstep(55.,135.,d));
   vec3 paver=mix(vec3(.62,.59,.53),vec3(.51,.31,.2),rim);
   paver*=.97-.36*grout+.36*grain;
   c=mix(c,paver,1.-smoothstep(edge,edge+1.,radius));
 }
 if(rainAir.y>.001&&h>0.&&h<371.&&nearestStreet<4.6){
 float wet=smoothstep(.25,.69,noise(p*.41)+grain*.63);
 c=mix(c,c*.53+vec3(.27,.35,.41)*pow(1.-abs(ray.y),6.),wet*.82*rainAir.y);
 }
 if((nearCity>.0||privatePage!=0||vergeDist<9.3||way.w>0.||village.edge<9.)&&d<73.&&autoCount>0)c*=roadContact(vPos);
 c*=tractorAO(p);
 if(d<15.25&&shoeCount>0)c=pressSoles(c,uvw,d,grain);
 vec3 unlit=c;
 float bridgeShade=civilShade(p,mix(h,detail.x,smoothstep(775.,1840.,d)),d);
 c=lit(c)*min(min(receiverShadow(vPos),bridgeShade),min(direct(vPos),linenShade(vPos)));
 if(h>1.&&day<.812)c+=frontYard(p,r,unlit,d);
 if(h>1.&&(privatePage!=0||vergeDist<19.||way.w>0.||village.edge<17.)&&day<.9)c+=passingLights(vPos)*(.56+.53*unlit.r);
 if(day<.9&&abs(p.y-home+33.)<52.&&abs(p.x-23.)<43.){
   vec2 gate1=p-vec2(laneShift(home-4.)+9.6,home-4.);
   vec2 gate2=p-vec2(laneShift(home-12.)+9.6,home-12.);
   vec2 porch=p-vec2(32.,home-31.);
   vec2 lantern=p-vec2(40.,home-64.);
   float g=exp(-.219*min(dot(gate1,gate1),dot(gate2,gate2)));
   float l=exp(-.076*dot(porch,porch))+.89*exp(-.074*dot(lantern,lantern));
   c+=vec3(1.,.621,.224)*(.264+unlit)*(.582*g+.57*l)*(1.-smoothstep(.05,.9,day));
 }
 if(day<.82&&abs(p.y-(${park.centre}.))<108.)c+=unlit*vec3(.739,.757,.771)*pitchLights(p);
 // Linear samples of geometry against transparent black are premultiplied.
 c=c*(1.-mirrorCol.a*realReflection)+mirrorCol.rgb*realReflection;
 if(day<.89&&nearCity>.0&&h>1.){
   // Match the lamp spacings and junction corners of the civic meshes.
   float twilight=1.-smoothstep(.0,.89,day);
   float x=p.x-district.x*X-laneShift(district.y*Z);
   float s=r.y<0.?-1.:1.;
   float t=clamp(round((x-1.45*s)/43.8),-6.,6.);
   vec2 north=vec2(abs(r.x)-7.28,mod(p.y+16.,32.)-16.);
   vec2 east=vec2(x-t*43.8-1.45*s,abs(r.y)-3.65);
   vec2 corner=abs(r)-vec2(7.36,8.03);
   vec2 shop=vec2(x-round(x/64.)*64.,abs(r.y)-11.21);
   float across=step(.5,abs(t))*exp(-dot(east,east)*.0127);
   float along=exp(-dot(north,north)*.0187);
   float pool=exp(-dot(corner,corner)*.0158);
   float spill=exp(-dot(shop*vec2(.54,1.),shop*vec2(.54,1.))*.054)*step(32.,abs(x))*step(abs(x),211.);
   float litRoad=across*.95+along*.86+pool*.98;
   float damp=1.-.74*rainAir.y;
   c+=(vec3(.483,.335,.212)*litRoad+vec3(.548,.295,.145)*spill+.064)
      *twilight*nearCity*(.33+.84*max(.0,unlit.r))*mix(.67,1.,damp);
   c+=vec3(.033,.039,.061)*twilight*nearCity;
   if(rainAir.y>.001&&d<170.){
     vec2 tang=normalize(ray.xz+vec2(.0001,0.));
     vec2 side=vec2(-tang.y,tang.x);
     vec2 loc=dot(east,east)<dot(north,north)&&abs(t)>.5?east:north;
     if(dot(corner,corner)<dot(loc,loc))loc=corner;
     float width=abs(dot(loc,side)+grain*.74+.43*(n-.5));
     float lengthwise=-dot(loc,tang);
     float film=smoothstep(-.58,.5,grain*2.+noise(p*vec2(1.2,3.1))-.47);
     c+=vec3(.75,.48,.24)*rainAir.y*film*twilight*nearCity*exp(-1.82*width-.145*abs(lengthwise))*smoothstep(-2.,.2,lengthwise);
   }
 }
 if(village.edge<26.&&h>1.)c+=millGlow(village,d,grain);
 // A kerb lamp casts across boundaries between plots, towns and
 // farm roads. Count the actual pool once, even at a junction.
 if(day<.89&&streetLights.x>.5&&d<96.&&h>1.){
   float wet=rainAir.y*smoothstep(-.39,.51,grain*3.+noise(p*vec2(.62,1.27))-.44);
   vec3 local=kerbSpill(d,wet);
   float guard=1.-.78*nearCity*(1.-smoothstep(6.,21.,min(abs(r.x),abs(r.y))));
   if(abs(p.y)>49840.)guard=1.;
   c+=guard*local*(.128+.904*unlit);
 }
 if(way.w>0.&&h>1.)c+=pavementSpill(way,p,d,grain,unlit);
 if(districtFlag>.5&&city.x<444.&&city.y<390.&&h>1.)c+=downtownSpill(way,p,r,d,grain,unlit);
 if(wetMirror>.001&&h>2.)c=wetPaving(c,p,ray,normal,nearestStreet,nearCity,d,grain,h);
 if(d<89.)c*=wardContact(p);
 if(d<19.6)c+=wetRear(vPos);
 if(d>775.)c=mix(c,bridgeShade*distantLand(p,detail,r,waypoint,survey,clumps,normal,ray,d),smoothstep(775.,1840.,d));
 finish(atmos(indirect*c+nightRoutes(p,r,waypoint,detail.x,d),vPos),1.);
 }`),
    ),
    -5,
  )
  const select = fieldSelection(g, tiles, levels)
  field.onBeforeRender = () => select(U.eye.value, frustum, U.landCull.value)
  field.userData.always = true
  field.userData.kind = 'surface'
  return field
}
export function sky() {
  uni('stencil', stencil())
  // The two pressure windows are physical limits of the playable world.
  // Setting depth here trims any stretches of procedurally generated road
  // or prairie that continue past the rim, even when looking sideways
  // through the last few metres of a bend or through a cabin mirror.
  const walls = []
  for (const sign of [-1, 1])
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      walls.push(16640 * x, 16640 * y, sign * 49999.25)
    }
  const g = geo({ position: [walls, 3] }, [0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7])
  const back = mesh(
    g,
    shader(
      `void main(){
 vPos=position-vec3(0.,eye.y-R,eye.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
 }`,
      `
 ${astronomy}
 // Filter the line in its continuous coordinate, before folding it
 // into cells. Subpixel glazing bars then converge to their true area.
 float band(float r,float w){
   float pixel=max(.000001,.58*fwidth(r));
   float o=abs(r);
   return (min(o+pixel,w)-clamp(o-pixel,-w,w))/(pixel*2.);
 }
 float panes(float id,float halfWidth){
   float pixel=max(.0002,1.09*fwidth(id));
   if(pixel>1.18)return 2.*halfWidth;
   vec2 ends=id-.5+halfWidth+pixel*vec2(-.5,.5);
   vec2 area=floor(ends)*(2.*halfWidth)+min(fract(ends),2.*halfWidth);
   return (area.y-area.x)/pixel;
 }
 ${architecturalSkin}
 void main(){
 vec3 ray=normalize(vPos);
 vec3 c=air(ray);
 float dist=length(vPos);
 vec2 p=(ray.xy*dist+vec2(0,eye.y-R))/R;
 float r=length(p);
 float a=atan(p.y,p.x)+eye.x/R;
 float spokes=.125*sin(8.*a)*r;
 // The girders behind the glass have depth. Match the 16 braces and
 // circular collars visible when flying outside the station.
 vec2 back=p+ray.xy*(.0131/max(.006,abs(ray.z)));
 float br=length(back);
 float ba=atan(back.y,back.x)+eye.x/R;
 float bk=.125*sin(8.*ba)*br;
 float backWall=band(bk,.00641)+band(br-.695,.0113)+band(br-.948,.021)+band(br,.14);
 float meridian=panes(a*20.37183272,.023);
 float parallel=panes(r*24.,.014);
 float grid=meridian+parallel*(1.-meridian);
 vec3 glass=mix(vec3(.78,.9,1.),vec3(.32,.53,.72),smoothstep(0.,1.,r));
 glass+=.15*noise(p*7.)+.053*noise(p*38.);
  // Distant ringed giant as seen through the polar glazing. Rotate direction
 // into the inertial frame, giving the rings a fixed orientation in space.
 float phi=eye.x/R;
 vec2 uv=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*ray.xy;
 vec3 celestial=vec3(uv,ray.z);
 vec3 space=vec3(.013,.022,.048);
 if(r<1.02&&dist<76500.)space=universe(celestial);
 float observatory=(1.-smoothstep(210.,1920.,dist))*smoothstep(3000.,6400.,eye.y);
 float transparency=mix(mix(.98,.54,day)*(1.-.18*r),.996,observatory);
 glass=mix(glass,space,transparency);
 // A small variation in the coating carries across each pane.
 vec2 panel=vec2(a*20.37183272,r*24.);
 float glint=hash(vec2(mod(floor(panel.x+.5),128.),floor(panel.y+.5)))-.5;
 float sharp=1.-smoothstep(.13,1.13,length(fwidth(panel)));
 glass+=vec3(.049,.058,.066)*glint*day*sharp*(1.-observatory);
 ${architecturalGlass}
 vec3 cap=frameFinish(glass,ray,dist,r,a,spokes,bar);
 ${windowHaze}
 finish(c,1.);
 }`,
      { depthWrite: true, depthTest: true },
    ),
    -4,
  )
  backdrop = back
  back.userData.sky = true
  back.userData.always = true
  back.userData.kind = 'sky'
}
