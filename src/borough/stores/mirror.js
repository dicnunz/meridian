import { drape } from '../../valley/people/drape.js'
import * as T from 'three'
import { tailored } from '../../townwear.js'
import { tailoring } from '../../wardrobe.js'
import { cornea, motionShader, channels, blinkAt } from '../../expression.js'
import { hikePose } from '../../hiking.js'
import { tableLight, varyings } from './varnish.js'

// The fitting mirror uses the actual travel rig and its two-joint
// garment weights. The softboxes share the counter's shadow passes.
const smoothTags = (s) =>
  s.replace('flat varying vec4 mark,facetInfo;', 'centroid varying vec4 mark; flat varying vec4 facetInfo;')
const vertex =
  smoothTags(varyings) +
  motionShader +
  drape +
  `
attribute vec4 tint,alternate;
attribute float joint;
uniform mat4 joints[15],lampSpace;
varying vec3 vPos;
void main(){
  point=position;
  if(tint.w>8.002&&tint.w<8.5)point.y+=.0035-(tint.w-8.)/64.;
  mark=tint;
  facetInfo=vec4(0.);
  st=uv;
  int j=int(joint+.5);
  mat4 A=joints[j];
  vec3 local=j==2?changeFace(position,tint.w):position;
  vec3 p=(A*vec4(local,1.)).xyz;
  vec3 n=mat3(A)*normal;
  if(tint.w>=15.){
     mat4 B=joints[int(floor(alternate.w))];
     p=mix(p,(B*vec4(alternate.xyz,1.)).xyz,fract(alternate.w));
     n=mix(n,mat3(B)*normal,fract(alternate.w));
  }
  if(tint.w>9.&&tint.w<9.5){
    float w=clamp((tint.w-9.)/.431,.0,1.);
    vec3 neck=(joints[0]*vec4(local+vec3(.0,.56,.022),1.)).xyz;
    p=mix(p,neck,w);
    n=mix(n,mat3(joints[0])*normal,w);
  }
  if(j==2&&hanging(tint.w,local))drapeHair(p,n,local,normal,joints[0],tint.w,vec4(.0));
  vec4 P=modelMatrix*vec4(p,1.);
  centre=P.xyz;
  hint=mat3(modelMatrix)*n;
  lampPoint=(lampSpace*P).xyz*.5+.5;
  vPos=centre-cameraPosition;
  gl_Position=projectionMatrix*viewMatrix*P;
}`
const cutout = `
uniform sampler2D locks;
vec4 strand(float id,vec2 uv){
  if(id==14.){
    float lock=cos(uv.x*46.74+.61*sin(uv.y*6.283));
    if(abs(uv.x-.5)>.134)discard;
    return vec4(vec3(.36+.17*lock),1.);
  }
  vec4 a=texture(locks,uv);
  if(a.a<(id==11.?.35:id==12.?.26:.42))discard;
  return a;
}`
const depth =
  smoothTags(varyings) +
  cutout +
  `
void main(){
  float id=floor(mark.w+.5);
  if(id>=11.&&id<=14.)strand(id,st);
  gl_FragColor=vec4(1.);
}`
const fragment =
  smoothTags(tableLight) +
  `
const float day=.79;
varying vec3 vPos;
uniform sampler2D complexion;
` +
  cornea +
  cutout +
  tailoring +
  `
void main(){
   vec3 N=normalize(hint+vec3(1.e-8)), V=normalize(-vPos);
   if(dot(N,V)<.0) N=-N;
   float id=floor(mark.w+.5);
   vec3 base=mark.rgb;
   float gloss=.054;
   float ao=1.;
   float conductor=.0;
   vec3 emission=vec3(.0);
   if(id==15.||id==16.||id>=18.){
      base=fabric(id,base,st,N,1.52,mark.w-15.);
      gloss=id==16.?.162:.044;
   }else if(id==1.||id==9.||id==17.){
      if(id==9.&&st.x>.0001){
         vec3 sampleC=texture(complexion,st).rgb*1.819;
         float f=smoothstep(.007,.059,point.y+max(.0,point.z-.031)*.44);
         vec3 depthCol=vec3(dot(sampleC,vec3(.29,.608,.102)));
         base*=mix(vec3(1.),clamp(mix(depthCol,sampleC,.82),.138,1.54),f);
         float flush=length((abs(point.xy)-vec2(.044,.102))/vec2(.028,.026));
         base+=vec3(.069,.011,.004)*exp(-flush*flush)*f;
         ao*=.719+.281*smoothstep(-.029,.012,point.y);
      }
      base*=.972+.061*field3(point*619.);
      float warmth=1.-max(.0,dot(N,lampDir));
      base+=vec3(.064,.012,.004)*warmth;
      emission=base*base*vec3(.113,.089,.069);
      float lift=smoothstep(.0,.749,dot(V,N))*.073;
      emission+=base*vec3(.39,.51,.62)*lift;
      gloss=.082;
      if(id==9.&&st.x<.0001&&st.y>.99)base*=vec3(.208,.086,.072);
   }else if(id==6.){
      base*=.065+.287*expression.z;
      gloss=.03;
   }else if(id>=11.&&id<=14.){
      vec4 lock=strand(id,st);
      base*=.329+lock.r*1.279;
      gloss=id==11.?.129:.051;
   }else if(id==8.){
      base=irisColor(base,point,1.3,st);
      gloss=.165;
      ao=1.21;
   }else if(id==5.){
      gloss=.712;
      conductor=.821;
   }else if(id>2.&&id<8.){
      float angle=atan(point.z,point.x);
      vec2 q=vec2(angle*.13,length(point.xz)+point.y*1.01);
      float weave=noise(q*vec2(207.6,141.7));
      base*=.91+.196*weave;
      if(id==6.)base*=.934+.072*sin(q.y*1041.);
   }
   gl_FragColor=vec4(studio(base,N,V,gloss,vec3(1.),conductor,ao,emission),1.);
}`
function borrowed(U, k) {
  // A smaller copy for the mirror. Leave game texture residency and
  // the large wardrobe atlas untouched on the world renderer.
  const source = U[k].value
  const image = source.image
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.floor(image.width * 0.5))
  c.height = Math.max(1, Math.floor(image.height * 0.5))
  const ctx = c.getContext('2d', { alpha: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, c.width, c.height)
  const copy = new T.CanvasTexture(c)
  copy.flipY = source.flipY
  copy.anisotropy = 2
  return { value: copy }
}
export function fittingMirror(U, light) {
  const expression = new T.Vector4(0.055, 0.413, 0, 0.156)
  const joints = Array.from({ length: 15 }, () => new T.Matrix4())
  const atlas = ['complexion', 'locks', 'wardrobe', 'creases', 'printer']
  const uniforms = {
    ...light,
    expression: { value: expression },
    fixation: { value: new T.Vector4(-0.11, 0.026, 1, 0.35) },
    variation: { value: new T.Vector4() },
    joints: { value: joints },
  }
  for (let id of atlas) uniforms[id] = borrowed(U, id)
  function weave(source, isDepth) {
    const m = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: source,
      uniforms,
      colorWrite: !isDepth,
      side: T.DoubleSide,
    })
    m.defaultAttributeValues.alternate = [0, 0, 0, 0]
    for (let name of channels) m.defaultAttributeValues[name] = [0, 0, 0]
    return m
  }
  const material = weave(fragment, false),
    silhouette = weave(depth, true)
  const model = { yaw: 0.062, pitch: -0.093, vy: 0 }
  function pose(t) {
    const s = Math.sin(t * 1.16)
    model.yaw = 0.087 + 0.173 * s
    hikePose(joints, model, t)
    expression.x = 0.057 + 0.927 * blinkAt(128, t + 0.58)
    expression.y = 0.464 + 0.12 * s
  }
  function mount(outfit) {
    const subject = new T.Mesh(tailored(outfit), material)
    subject.frustumCulled = false
    subject.position.y = -0.891
    pose(1.25)
    return subject
  }
  function dispose() {
    material.dispose()
    silhouette.dispose()
    for (let id of atlas) uniforms[id].value.dispose()
  }
  return { mount, pose, silhouette, dispose }
}
