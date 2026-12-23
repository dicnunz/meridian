import { travelHistory, travelPrint, resolveHistory } from './travelLens.js'
import { reconstruction } from './reconstruction.js'
import {shoreline} from './works/bounds.js'
import {breathing} from './valley/accommodation.js'
import { closeFocus } from './macroLens.js'
import { gatherLight, printResponse, indirectResolve, opticalResolve } from './photometry.js'
import { homeZ, smooth } from './land.js'
import { exposureMeter, darkAdaptation } from './afterdark.js'
import { photographicPlate } from './negative.js'
import * as T from 'three'
import { mobileClouds } from './cloudShell.js'
import { sprayTexture } from './valley/spectrum.js'
import { volumePass } from './cumulus.js'

// Keep the authored light response and preserve over-range highlights.
// The ground and buildings share the selected depth convention. Recovering
// perspective distance lets us shade contacts with a size in metres.
const quad = `
varying vec2 st;
void main(){
  st=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const displayPass =
  'uniform float day;' +
  darkAdaptation +
  `
varying vec2 st;
uniform sampler2D colour,light,volumeColor,depthMap;
uniform vec2 volumeTexel;
uniform float volume;
uniform bool underLights;
uniform vec2 texel;
uniform float gold,storm,bloom,filterEdge;
uniform vec3 spray;
uniform bool panoramic;
${printResponse}
${reconstruction}
${resolveHistory}
${breathing}

// On the balanced tier, interpolate along only the highest-contrast
// diagonal edges instead of allocating four full-size depth buffers.
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float sampleLuma(vec2 offset){return luma(texture2D(colour,st+offset*texel).rgb);}
vec3 edgeFilter(vec3 c){
  float a=sampleLuma(vec2(-1.,-1.)),b=sampleLuma(vec2(1.,-1.));
  float f=sampleLuma(vec2(-1.,1.)),g=sampleLuma(vec2(1.,1.));
  float h=luma(c);
  float lo=min(h,min(min(a,b),min(f,g))),hi=max(h,max(max(a,b),max(f,g)));
  if(hi-lo<max(.046,.156*hi))return c;
  vec2 dir=vec2(f+g-a-b,a+f-b-g);
  float scale=1./(min(abs(dir.x),abs(dir.y))+.026*(a+b+f+g)+.014);
  vec2 stepUV=clamp(dir*scale,vec2(-6.),vec2(6.))*texel;
  vec3 centre=.5*(texture2D(colour,st+stepUV*.167).rgb+texture2D(colour,st-stepUV*.167).rgb);
  vec3 wide=centre*.5+.25*(texture2D(colour,st+stepUV*.5).rgb+texture2D(colour,st-stepUV*.5).rgb);
  float level=luma(wide);
  return mix(c,level<lo||level>hi?centre:wide,.72);
}
void main(){
  vec2 src=st+motionPhase;
  vec4 image=texture2D(colour,src);
  // At the intermediate settings retain the sky, planar reflections
  // and moving shadow maps. Exchange the single-frame edge blur for
  // subpixel samples as soon as the camera has a continuous path.
  vec3 baseColour=writeHistory?enlarge(src,vec4(.883,.267,1.,.33)):image.rgb;
  vec3 c=baseColour;
  if(!writeHistory){
    if(filterEdge>.5)c=edgeFilter(c);
    c=microContrast(c);
  }
  if(!panoramic)c=nearImage(c,src,decodeZ(texture2D(depthMap,src).r));
  ${indirectResolve.replace(/\bst\b/g, 'src')}
  if(volume>.0){
    vec2 u=volumeTexel*.799;
    vec4 over=texture2D(volumeColor,st)*.323;
    over+=.16925*(texture2D(volumeColor,st+u)+texture2D(volumeColor,st-u)+
          texture2D(volumeColor,st+vec2(-u.x,u.y))+texture2D(volumeColor,st+vec2(u.x,-u.y)));
    float eyeDepth=decodeZ(texture2D(depthMap,src).r);
    float mask=smoothstep(3.,76.,eyeDepth);
    // In front of the first cloud shell, emitters painted into the
    // sky carry their own subpixel coverage in the unused alpha channel.
    if(underLights&&eyeDepth>412.)mask*=clamp(image.a,.0,1.);
    c=c*(1.-over.a*mask)+over.rgb*mask;
  }
  ${opticalResolve}
  if(!panoramic && spray.y>.008){
    // Condensation in the spray cone. Each bead slowly slides and
    // refracts its own copy of the scene. Clear the middle first.
    float aspect=texel.y/texel.x;
    vec2 eye=(st-.5)*vec2(aspect,1.);
    float rim=smoothstep(.129,.608,length(eye));
    float damp=spray.y*(.184+.816*rim)+spray.z*.44;
    float blink=smoothstep(.15,.92,spray.z);
    vec3 fogged=vec3(.0);
    if(blink>.0){
      float offset=.004+.019*blink;
      for(int i=0;i<5;i++){
        float phase=float(i)*1.256637+.483*spray.x;
        fogged+=.2*texture2D(colour,st+offset*vec2(sin(phase),cos(phase))).rgb;
      }
      c=mix(c,fogged*vec3(.74,.934,1.)+vec3(.14,.164,.191),blink);
    }
    for(int k=0;k<2;k++){
      float size=k==1?29.73:13.21;
      vec2 cell=eye*size+vec2(0.,.153*spray.x);
      vec2 id=floor(cell);
      vec3 rnd=fract(vec3(id.xyx)*vec3(.1031,.11369,.13787));
      rnd+=dot(rnd,rnd.yzx+19.19);
      rnd=fract((rnd.xxy+rnd.yzz)*rnd.zyx);
      float phase=fract(spray.x*(.172+.097*rnd.y)+rnd.x);
      float amp=smoothstep(.0,.081,phase)*(1.-smoothstep(.71,1.,phase));
      vec2 q=fract(cell)-.244-.512*rnd.xy;
      q.y+=phase*phase*.127;
      q.x*=1.+.62*phase*phase;
      float radius=(.069+.153*rnd.z)*amp;
      float inside=1.-smoothstep(radius*.76,radius+.0001,length(q));
      float drop=inside*smoothstep(.038,.236,damp-rnd.x*.617);
      if(drop>.02){
        vec2 n=q/max(.0001,radius);
        vec2 uv=st-n*vec2(1./aspect,1.)*(.598/size);
        vec3 bounce=texture2D(colour,clamp(uv,.001,.999)).rgb;
        float spec=max(.0,1.-5.26*length(n-vec2(-.34,.51)));
        bounce+=vec3(.47,.49,.51)*spec+vec3(.042,.061,.083)*(.57+n.y);
        c=mix(c,bounce,.832*drop);
      }
    }
  }
  // A sphere has no frame edges. Keep all six faces on one exposure.
  c=stock(c,panoramic?vec2(.5):st);
  if(writeHistory){
    float z=decodeZ(texture2D(depthMap,src).r);
    c=stableMotion(c,c-baseColour,z);
    gl_FragColor=vec4(c,packDistance(z));
    return;
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  gl_FragColor=vec4(c+grain/285.,nativeExposure?packDistance(decodeZ(texture2D(depthMap,src).r)):1.);
}`

const decodeDepth = `
  uniform bool inverseZ,compactDepth;
  float decodeZ(float z){
    if(compactDepth)return .18/max(.00000119,1.000001192093-z);
    return inverseZ?.061/max(z,.000000404):exp2(z/.0581575)-1.;
  }
`
export function optics(renderer, U, floatDepth = false) {
  const postAA = new URLSearchParams(location.search).has('postaa')
  const gl = renderer.getContext()
  const floatColour =
    !new URLSearchParams(location.search).has('ldr') &&
    renderer.extensions.has('EXT_color_buffer_float') &&
    gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES).includes(4) &&
    (navigator.deviceMemory || 8) >= 4
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: floatColour ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, floatDepth ? T.FloatType : T.UnsignedIntType),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, count: 2 })
  light.textures[0].generateMipmaps = true
  light.textures[0].minFilter = T.LinearMipmapLinearFilter
  const travelLight = light.clone()
  const volume = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const moving = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const film = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    inverseZ: { value: false },
    compactDepth: { value: false },
    tanHalf: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    day: U.day,
    gold: U.gold,
    storm: U.storm,
    stormPulse: U.stormPulse,
    rainAir: U.rainAir,
    waterArc: { value: sprayTexture() },
    eye: U.eye,
    clock: U.clock,
    sun: U.sun,
    cloudNoise: U.cloudNoise,
    volume: U.volume,
    motionFilter: U.motionResolve,
    motionClouds: U.motionClouds,
    underLights: U.underLights,
    motionHarbour: U.motionHarbour,
    motionWater: U.motionWater,
    movingLens: U.movingLens,
    fastFrame: { value: new T.Matrix3() },
    fastOrigin: { value: new T.Vector4(0, 0, 0, 0) },
    floorEye: U.floorEye,
    motionTuning: { value: new T.Vector4(0.838, 0.31, 1, 0.39) },
    uplight: U.uplight,
    viewToWorld: { value: new T.Matrix3() },
    volumeTexel: { value: new T.Vector2() },
    strata: { value: 1 },
    volumeColor: { value: volume.texture },
    colour: { value: buffer.texture },
    depthMap: { value: buffer.depthTexture },
    light: { value: light.texture },
    exchange: { value: light.textures[1] },
    lampFrame: U.lampFrame,
    lampShape: U.lampShape,
    lampPower: U.lampPower,
    lampMap: U.lampMap,
    lampDepth: U.lampDepth,
    detailShade: U.detailShade,
    inspectionMist: {value:0},
    mistGain: {value:1.84},
    solarDepth: U.shade,
    sunProjection: U.sunProjection,
    shafts: { value: 1 },
    dust: { value: 0 },
    printWeight: { value: 1 },
    latitude: { value: 1 },
    accommodate: { value: true },
    accommodation: { value: 0 },
    pupilRadius: { value: 1 },
    chromaticity: { value: 0.956 },
    clarity: { value: 0.304 },
    indirect: { value: 1 },
    habitat: { value: 1 },
    reduced: { value: false },
    occlusion: { value: 0.95 },
    spray: { value: new T.Vector3() },
    panoramic: { value: false },
    bloom: { value: 1 },
    filterEdge: { value: 0 },
    macroPlane: { value: 0 },
    macroIris: { value: 0.019 },
    proof: { value: null },
  }
  function material(source) {
    return new T.ShaderMaterial({
      vertexShader: quad,
      fragmentShader: decodeDepth + source,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
  }
  let proof, adapter
  const history = travelHistory(uniforms, U)
  const mobile = material(mobileClouds),
    present = material(travelPrint)
  const expose = exposureMeter(uniforms, material)
  const shade = material(gatherLight),
    display = material(displayPass),
    atmosphere = material(volumePass)
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), shade)
  screen.frustumCulled = false
  film.add(screen)
  const still = photographicPlate(renderer, uniforms, quad, decodeDepth)
  function dust(habitat) {
    const eye = U.eye.value
    function room(x, y, z, a, b, h) {
      if (Math.abs(eye.y - y - h * 0.5) > h * 0.5 + 1) return 0
      const edge = Math.min(a - Math.abs(eye.x - x), b - Math.abs(eye.z - z), h + y - eye.y)
      return smooth(-1, 0.66, edge)
    }
    const house = U.focusHouse.value,
      shop = U.arcade.value,
      span = U.hallSpan.value
    uniforms.dust.value = habitat
      ? Math.max(
          0.62 * room(house.x, house.y, house.z, 4.6, 6.33, 4.34),
          0.69 * room(shop.x, shop.y, shop.z, span.x, span.y, shop.w),
          0.77 * room(32, 135.785, homeZ - 37, 5.4, 4.4, 3.61),
          0.87 * room(40, 132.1, homeZ - 76, 7.1, 12.2, 10.7),
          U.airDust?.value || 0,
        )
      : 0
    // Do not duplicate the hall's own sun volume. Its warm scattering
    // and the cold backscatter from the hand lamp are independent.
    let aerosols=0
    if(habitat&&U.lampPower.value.w>.5){
      const {x,y,z}=shoreline
      const depth=Math.max(uniforms.dust.value,
        room(x,y,z,10.8,25.2,12.8),room(x-14.10,y,z,3.69,25.2,4.06))
      aerosols=.00089+.0034*U.storm.value**2+.00545*depth
    }
    uniforms.inspectionMist.value = uniforms.mistGain.value * aerosols
  }
  return {
    uniforms,
    still,
    track: history.track,
    firstExposure(fast, volume) {
      const view = new Map(),
        sun = new Map()
      if (volume) sun.set(atmosphere, screen.geometry)
      if (fast) {
        if (U.motionResolve.value && U.motionLens.value) {
          sun.set(shade, screen.geometry)
          sun.set(expose.pass, screen.geometry)
        }
        if (volume || U.motionResolve.value) view.set(mobile, screen.geometry)
        if (U.motionHistory.value && U.motionResolve.value) {
          sun.set(mobile, screen.geometry)
          view.set(present, screen.geometry)
        }
      } else {
        sun.set(shade, screen.geometry)
        sun.set(expose.pass, screen.geometry)
        view.set(display, screen.geometry)
        if (U.motionResolve.value && U.motionHistory.value && U.balancedHistory.value) {
          sun.set(display, screen.geometry)
          view.set(present, screen.geometry)
        }
      }
      // Meter, haze and half-resolution lighting are offscreen programs.
      // The two display responses are always drawn with ordinary depth.
      return { view, sun, display: true }
    },
    captureMotion(cam) {
      const { x: width, y: height } = U.pixels.value
      const samples =
        U.motionResolve.value && U.motionSamples.value ? Math.min(4, renderer.capabilities.maxSamples) : 0
      if (moving.samples !== samples) {
        moving.dispose()
        moving.samples = samples
      }
      moving.setSize(width, height)
      uniforms.accommodation.value = uniforms.accommodate.value ? 1 : 0
      U.movingLens.value = U.motionResolve.value && U.motionLens.value
      if (U.movingLens.value) {
        travelLight.setSize(Math.ceil(width * 0.5), Math.ceil(height * 0.5))
        uniforms.light.value = travelLight.texture
        uniforms.exchange.value = travelLight.textures[1]
        uniforms.reduced.value = true
        uniforms.habitat.value = 1
        uniforms.fastFrame.value.copy(U.fastFrame.value)
        uniforms.fastOrigin.value.copy(U.fastOrigin.value)
        dust(true)
      }
      uniforms.texel.value.set(1 / width, 1 / height)
      uniforms.compactDepth.value = true
      uniforms.inverseZ.value = false
      uniforms.colour.value = moving.texture
      uniforms.depthMap.value = moving.depthTexture
      uniforms.tanHalf.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
      uniforms.viewToWorld.value.setFromMatrix4(cam.matrixWorld)
      // A few more actual rays in the narrow motion frame preserve
      // smaller cloud edges. Keep the same upper limit on laptops.
      const minimum = U.motionClouds.value ? Math.min(0.35, 160 / width, 118 / height) : 0
      const k = Math.min(Math.max(0.204, minimum), 258 / width, 153 / height)
      volume.setSize(Math.ceil(width * k), Math.ceil(height * k))
      uniforms.volumeTexel.value.set(1 / volume.width, 1 / volume.height)
      uniforms.strata.value = U.motionClouds.value ? 0.541 : 0.47
      U.coverage.value = !!samples
      history.prepare(cam, renderer.domElement.width, renderer.domElement.height, samples)
      renderer.setRenderTarget(moving)
    },
    finishMotion() {
      history.restore()
      renderer.info.autoReset = false
      if (U.movingLens.value) {
        screen.material = shade
        renderer.setRenderTarget(travelLight)
        renderer.render(film, camera)
      }
      if (U.volume.value) {
        screen.material = atmosphere
        renderer.setRenderTarget(volume)
        renderer.render(film, camera)
      }
      // Both the eye and the solar disc see this frame's weather.
      if (U.movingLens.value) expose(renderer, screen, film, camera)
      screen.material = mobile
      renderer.setRenderTarget(history.target())
      renderer.render(film, camera)
      if (history.swap()) {
        screen.material = present
        renderer.setRenderTarget(null)
        renderer.render(film, camera)
      }
      renderer.info.autoReset = true
      U.movingLens.value = false
      uniforms.light.value = light.texture
      uniforms.exchange.value = light.textures[1]
      uniforms.compactDepth.value = false
      uniforms.colour.value = buffer.texture
      uniforms.depthMap.value = buffer.depthTexture
    },
    floatColour,
    exposure: () => expose.meter(),
    capture(cam, balanced, inverse = false, habitat = true) {
      const { width, height } = renderer.domElement
      if (
        habitat &&
        !still.active &&
        U.balancedHistory.value &&
        U.motionResolve.value &&
        U.motionHistory.value &&
        !uniforms.macroPlane.value &&
        uniforms.spray.value.y < 0.008 &&
        width * height <= 3120000
      ) {
        // Distinct from both travel sample counts. Reject the previous
        // image on a tier transition even if the dimensions happen to agree.
        history.prepare(cam, width, height, balanced ? 17 : 23, !balanced)
      } else history.reset()
      uniforms.viewToWorld.value.setFromMatrix4(cam.matrixWorld)
      uniforms.reduced.value = !!balanced
      uniforms.habitat.value = habitat ? 1 : 0
      dust(habitat)
      uniforms.accommodation.value = uniforms.accommodate.value && !still.active && !uniforms.macroPlane.value && habitat ? 1 : 0
      uniforms.inverseZ.value = inverse
      const samples =
        balanced || postAA || width * height > 4350000 ? 0 : Math.min(4, renderer.capabilities.maxSamples)
      uniforms.filterEdge.value = samples ? 0 : 1
      U.coverage.value = !!samples
      if (samples !== buffer.samples) {
        buffer.dispose()
        buffer.samples = samples
      }
      buffer.setSize(width, height)
      light.setSize(Math.ceil(width * 0.5), Math.ceil(height * 0.5))
      uniforms.tanHalf.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
      uniforms.texel.value.set(1 / width, 1 / height)
      if (U.volume.value) {
        const k = Math.min(balanced ? 0.294 : 0.49, 1260 / width, 856 / height)
        volume.setSize(Math.ceil(width * k), Math.ceil(height * k))
        uniforms.volumeTexel.value.set(1 / volume.width, 1 / volume.height)
        uniforms.strata.value = balanced ? 0.67 : Math.min(1.88, 1.19 + Math.max(0, width - 1080) * 0.00049)
        uniforms.viewToWorld.value.setFromMatrix4(cam.matrixWorld)
      }
      renderer.setRenderTarget(buffer)
    },
    resolve() {
      history.restore()
      renderer.info.autoReset = false
      screen.material = shade
      renderer.setRenderTarget(light)
      renderer.render(film, camera)
      if (U.volume.value) {
        screen.material = atmosphere
        renderer.setRenderTarget(volume)
        renderer.render(film, camera)
      }
      uniforms.panoramic.value = still.spherical
      if (!still.spherical) expose(renderer, screen, film, camera)
      screen.material = display
      if (uniforms.macroPlane.value > 0 && uniforms.macroIris.value > 0) {
        if (!proof) {
          proof = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
          proof.texture.generateMipmaps = true
          proof.texture.minFilter = T.LinearMipmapLinearFilter
          uniforms.proof.value = proof.texture
          adapter = material(closeFocus)
        }
        proof.setSize(buffer.width, buffer.height)
        renderer.setRenderTarget(proof)
        renderer.render(film, camera)
        screen.material = adapter
      } else if (proof?.width > 1) {
        proof.setSize(1, 1)
      }
      renderer.setRenderTarget(history.target() || still.target())
      renderer.render(film, camera)
      if (history.swap()) {
        screen.material = present
        renderer.setRenderTarget(null)
        renderer.render(film, camera)
      }
      renderer.info.autoReset = true
    },
  }
}
