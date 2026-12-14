import {
  Scene,
  Camera,
  Vector2,
  Vector4,
  ShaderMaterial,
  Mesh,
  DoubleSide,
  BufferGeometry,
  WebGLRenderTarget,
  DepthTexture,
  UnsignedIntType,
  RedFormat,
  NearestFilter,
} from 'three'
import { bell } from '../bell/survey.js'
const { abs, min, max } = Math
// An oblique orthographic projection onto a local plane 40 m above
// mean water. Depth is absolute altitude. Moving the player, changing
// lens or riding the tram does not invalidate it. Render only when
// the sun has moved far enough or a new portion has been registered.
const vertex = `
uniform vec2 steer;
void main(){
 vec2 flatRoad=position.xz-steer*(position.y-40.);
 gl_Position=vec4((flatRoad+vec2(205.,.0))/vec2(1280.,960.),(92.-position.y)/160.,1.);
}`
export function shadowPlate(renderer, U) {
  const limit = renderer.capabilities.maxTextureSize
  const width = limit >= 3072 ? 3072 : 2048,
    height = width * 0.75
  const scene = new Scene(),
    camera = new Camera()
  const shift = new Vector2(),
    state = new Vector4(0, 0, 2560 / width, 0)
  const stamp = new ShaderMaterial({
    uniforms: { steer: { value: shift } },
    vertexShader: vertex,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    side: DoubleSide,
    colorWrite: false,
  })
  const target = new WebGLRenderTarget(width, height, {
    format: RedFormat,
    depthTexture: new DepthTexture(width, height, UnsignedIntType),
    magFilter: NearestFilter,
    minFilter: NearestFilter,
    generateMipmaps: false,
  })
  target.depthTexture.name = 'Bellwether solar plate'
  U.highCity = { value: null }
  U.cityRay = { value: state }
  let changed = true
  function add(source) {
    const g = new BufferGeometry()
    g.setAttribute('position', source.attributes.position)
    g.setIndex(source.index)
    const m = new Mesh(g, stamp)
    m.frustumCulled = false
    scene.add(m)
    changed = true
  }
  function update() {
    const {
      eye: { value: p },
      sun: { value: s },
    } = U
    const outside = abs(p.x - bell.x + 205) > 6800 || abs(p.z - bell.z) > 6200 || p.y > 5180
    if (!scene.children.length || outside || s.y < 0.03 || U.day.value < 0.071) {
      state.w = 0
      return
    }
    const x = s.x / s.y,
      y = s.z / s.y
    const error = abs(x - shift.x) + abs(y - shift.y)
    if (changed || error > 0.00891) {
      const current = renderer.getRenderTarget()
      shift.set(x, y)
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(current)
      U.highCity.value = target.depthTexture
      changed = false
    }
    const fade = min(1, max(0.0, (U.day.value - 0.075) * 3.617))
    state.set(shift.x, shift.y, state.z, fade * (1 - U.storm.value * 0.691))
  }
  return { add, update, scene }
}
export const skylinePlate = `
uniform highp sampler2D highCity;
uniform vec4 cityRay;
float roofStamp(ivec2 i,float y,vec2 bias,vec2 offset){
   float h=92.+(.5-texelFetch(highCity,i,0).r)*320.;
   float delta=h-y-dot(bias,offset);
   return smoothstep(.097,.532,delta);
}
float skylineShade(vec3 q,vec3 n,float d){
   if(cityRay.w<.001||d>4301.)return 1.;
   vec2 p=q.xz-cityRay.xy*(q.y-40.);
   vec2 st=(p+vec2(1485.,960.))/cityRay.z-.5;
   if(any(lessThan(st,vec2(1.)))||any(greaterThan(st,vec2(2560.,1920.)/cityRay.z-2.)))return 1.;
   float denom=dot(n.xz,cityRay.xy)+n.y;
   vec2 slope=clamp(-n.xz/max(.071,abs(denom))*sign(denom),vec2(-3.),vec2(3.))*cityRay.z;
   ivec2 ix=ivec2(floor(st));
   vec2 f=fract(st);
   float a=roofStamp(ix,q.y,slope,-f);
   float b=roofStamp(ix+ivec2(1,0),q.y,slope,vec2(1.,.0)-f);
   float c=roofStamp(ix+ivec2(0,1),q.y,slope,vec2(.0,1.)-f);
   float e=roofStamp(ix+ivec2(1,1),q.y,slope,vec2(1.)-f);
   float occ=mix(mix(a,b,f.x),mix(c,e,f.x),f.y);
   return 1.-.465*occ*cityRay.w*(1.-smoothstep(2257.,4301.,d));
}
// Horizontal streets know their unrolled location. Reconstruct
// elevation from the stable half-angle cylinder projection.
vec3 streetPoint(vec2 p){
  float x=vPos.x;
  float a=R-eye.y-vPos.y;
  float h=eye.y+vPos.y-x*x/max(1.,sqrt(x*x+a*a)+a);
  return vec3(p.x,h,p.y);
}
float streetShade(vec3 q,vec3 n,float d){
   float shadow=d<173.?direct(vPos):1.;
   float blend=fast?smoothstep(29.,43.,d):smoothstep(53.,82.,d);
   if(blend>.0001){
      float town=skylineShade(q,n,d);
      shadow=min(shadow,mix(1.,town,blend));
   }
   return shadow;
}
`
