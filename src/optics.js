import { exposureMeter, darkAdaptation } from './afterdark.js'
import { photographicPlate } from './negative.js'
import * as T from 'three'
import { mobileClouds } from './cloudShell.js'
import { volumePass } from './cumulus.js'

// Work in the same display-referred space as the hand-authored lighting.
// The ground and buildings share the selected depth convention. Recovering
// perspective distance lets us shade contacts with a size in metres.
const quad = `
varying vec2 st;
void main(){
  st=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const lightPass = `
varying vec2 st;
uniform sampler2D colour,depthMap;
uniform vec2 texel,tanHalf;
uniform float day,occlusion;
float linearZ(vec2 xy){
  return max(.013,decodeZ(texture2D(depthMap,xy).r));
}
vec3 point(vec2 xy){
  // The AO buffer is half size. Its centre falls on full-resolution texel
  // boundaries. Snap both the depth sample and the reconstructed ray.
  xy=(floor(xy/texel+.25)+.5)*texel;
  return vec3((2.*xy-1.)*tanHalf,-1.)*linearZ(xy);
}
vec3 derivative(vec3 p,vec2 delta){
  vec3 up=point(st+delta)-p,down=p-point(st-delta);
  return abs(up.z)<abs(down.z)?up:down;
}
float visibility(){
  vec3 p=point(st);
  float d=-p.z;
  if(d>430. || occlusion<=0.) return 1.;
  vec3 basis=cross(derivative(p,vec2(texel.x,0.)),derivative(p,vec2(0.,texel.y)));
  vec3 n=basis*inversesqrt(max(1.e-17,dot(basis,basis)));
  float radius=clamp(d*.067,.56,5.2);
  float pixels=clamp(radius/(texel.y*2.*tanHalf.y*d),5.,36.);
  float angle=6.283185*fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
  vec2 dir=vec2(cos(angle),sin(angle));
  float total=0.;
  for(int i=0;i<14;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    float fi=(float(i)+.34)/14.;
    vec2 offset=dir*(1.6+pixels*fi*fi);
    vec3 v=point(st+offset*texel)-p;
    float r2=dot(v,v);
    float cosine=dot(n,v)*inversesqrt(r2+.00001);
    float range=1.-smoothstep(.07,1.,r2/(radius*radius*2.25));
    total+=max(0.,cosine-.078)*range;
  }
  float relief=min(.59,total*(2.74/14.));
  return 1.-relief*(1.-smoothstep(115.,430.,d))*occlusion;
}
vec3 bright(vec2 p){
  vec3 c=texture2D(colour,p).rgb;
  float strength=max(c.r,max(c.g,c.b));
  return c*smoothstep(mix(.51,.814,day),mix(.96,1.,day),strength);
}
void main(){
  vec2 d=texel*.74;
  vec3 b=bright(st+d)+bright(st-d)+bright(st+vec2(-d.x,d.y))+bright(st+vec2(d.x,-d.y));
  gl_FragColor=vec4(b*.25,visibility());
}`

const displayPass =
  darkAdaptation +
  `
varying vec2 st;
uniform sampler2D colour,light,volumeColor,depthMap;
uniform vec2 volumeTexel;
uniform float volume;
uniform vec2 texel;
uniform float day,gold,storm,bloom,filterEdge;
uniform vec3 spray;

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
  vec3 c=texture2D(colour,st).rgb;
  if(filterEdge>.5)c=edgeFilter(c);
  vec2 d=1.79*texel;
  vec4 centre=texture2D(light,st);
  vec4 nearLight=.25*(texture2D(light,st+d)+texture2D(light,st-d)+texture2D(light,st+vec2(-d.x,d.y))+texture2D(light,st+vec2(d.x,-d.y)));
  float contact=.48*centre.a+.52*nearLight.a;
  vec3 b=centre.rgb*.09+nearLight.rgb*.16;
  // Smooth a small halo around the brightest surfaces. Split radii keep
  // the energy local and make distant lights read even in motion.
  vec2 ray=vec2(1.,0.);
  for(int i=0;i<12;i++){
    ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
    float r=1.34+1.26*float(i);
    b+=.0625*texture2D(light,st+ray*texel*r).rgb;
  }
  if(volume>.0){
    vec2 u=volumeTexel*.799;
    vec4 over=texture2D(volumeColor,st)*.323;
    over+=.16925*(texture2D(volumeColor,st+u)+texture2D(volumeColor,st-u)+
          texture2D(volumeColor,st+vec2(-u.x,u.y))+texture2D(volumeColor,st+vec2(u.x,-u.y)));
    float eyeDepth=decodeZ(texture2D(depthMap,st).r);
    float mask=smoothstep(3.,76.,eyeDepth);
    c=c*(1.-over.a*mask)+over.rgb*mask;
  }
  c*=mix(vec3(.975,.993,1.),vec3(1.),contact)*contact;
  c+=b*(1.-c)*mix(.44,.165,day)*bloom;
  // Preserve detail on dark platforms, lower contrast through rainy air.
  c=max(c,vec3(0.));
  c=lowLight(c);
  c+=c*(1.-c)*vec3(.09,.087,.063)*(1.-day);
  c+=c*(1.-c)*(c-.405)*.17*(1.-.54*storm);
  if(spray.y>.008){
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
  vec2 q=st*(1.-st);
  float edge=1.-smoothstep(.01,.0625,q.x*q.y);
  c*=1.-.048*edge;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  gl_FragColor=vec4(c+grain/285.,1.);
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
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, floatDepth ? T.FloatType : T.UnsignedIntType),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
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
    eye: U.eye,
    clock: U.clock,
    sun: U.sun,
    cloudNoise: U.cloudNoise,
    volume: U.volume,
    uplight: U.uplight,
    viewToWorld: { value: new T.Matrix3() },
    volumeTexel: { value: new T.Vector2() },
    strata: { value: 1 },
    volumeColor: { value: volume.texture },
    colour: { value: buffer.texture },
    depthMap: { value: buffer.depthTexture },
    light: { value: light.texture },
    occlusion: { value: 0.95 },
    spray: { value: new T.Vector3() },
    bloom: { value: 1 },
    filterEdge: { value: 0 },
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
  const mobile = material(mobileClouds)
  const expose = exposureMeter(uniforms, material)
  const shade = material(lightPass),
    display = material(displayPass),
    atmosphere = material(volumePass)
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), shade)
  screen.frustumCulled = false
  film.add(screen)
  const still = photographicPlate(renderer, uniforms, quad, decodeDepth)
  return {
    uniforms,
    still,
    captureMotion(cam) {
      const { width, height } = renderer.domElement
      moving.setSize(width, height)
      uniforms.compactDepth.value = true
      uniforms.inverseZ.value = false
      uniforms.colour.value = moving.texture
      uniforms.depthMap.value = moving.depthTexture
      uniforms.tanHalf.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
      uniforms.viewToWorld.value.setFromMatrix4(cam.matrixWorld)
      const k = Math.min(0.204, 258 / width, 153 / height)
      volume.setSize(Math.ceil(width * k), Math.ceil(height * k))
      uniforms.volumeTexel.value.set(1 / volume.width, 1 / volume.height)
      uniforms.strata.value = 0.47
      U.coverage.value = false
      renderer.setRenderTarget(moving)
    },
    finishMotion() {
      renderer.info.autoReset = false
      screen.material = atmosphere
      renderer.setRenderTarget(volume)
      renderer.render(film, camera)
      screen.material = mobile
      renderer.setRenderTarget(null)
      renderer.render(film, camera)
      renderer.info.autoReset = true
      uniforms.compactDepth.value = false
      uniforms.colour.value = buffer.texture
      uniforms.depthMap.value = buffer.depthTexture
    },
    capture(cam, balanced, inverse = false) {
      uniforms.inverseZ.value = inverse
      const { width, height } = renderer.domElement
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
      renderer.info.autoReset = false
      screen.material = shade
      renderer.setRenderTarget(light)
      renderer.render(film, camera)
      if (U.volume.value) {
        screen.material = atmosphere
        renderer.setRenderTarget(volume)
        renderer.render(film, camera)
      }
      expose(renderer, screen, film, camera)
      screen.material = display
      renderer.setRenderTarget(still.target())
      renderer.render(film, camera)
      renderer.info.autoReset = true
    },
  }
}
