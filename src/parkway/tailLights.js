// Out in the valley. Low silhouettes still have a separate bonnet,
// glass, lorry cabs and coach bands. The paired lamps resolve into one
// point per end with distance, and lay a pool down the actual gradient.
import * as T from 'three'
import { U, mesh, shader } from '../render.js'
import { autoColours } from '../vehicles.js'
import { roofs } from './roster.js'

const attach = `
attribute vec4 hull;       // world position, forward x
attribute vec4 attitude;   // forward z, grade, crossfall, type
attribute vec4 bounds;     // half width, half length, roof, stop
vec3 location(vec3 p){
    vec2 f=vec2(hull.w,attitude.x);
    return hull.xyz+vec3(f.y*p.x+f.x*p.z,p.y+dot(p.zx,vec2(attitude.y,-attitude.z)),f.y*p.z-f.x*p.x);
}
void ticket(){
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;placeDepth();
}
`
const bodyVertex =
  attach +
  `
attribute vec3 bodyDye;
varying vec3 finishPaint;
varying vec3 mark;
void main(){
    float type=attitude.w;
    bool big=type>=7.5;
    bool bus=type==8.;
    bool milk=type==10.;
    bool van=type==11.;
    bool high=type==1.||type==4.;
    float w=bounds.x,b=bounds.y,h=bounds.z;
    float f=position.y;
    vec3 p=vec3(position.x*w,.071,position.z*b);
    float waist=big?(bus?1.72:van?1.36:1.89):high?1.11:.993;
    p.y=f<.5?(big?.375:.074):f<2.5?waist:h;
    if(f>1.5){
       if(big){
          if(f>2.5){
             p.x*=bus?.941:.936;
             p.z-=position.z>.0?(bus?.184:van?.821:.414):-.121;
             if(!bus&&!van)p.y-=.272;
          }
       }else{
          float rear=type==0.?1.729:type==1.?.831:1.967;
          p.z=position.z>.0?1.234:-rear;
          if(f>2.5){
             p.x*=.762;
             p.z=position.z>.0?(high?.677:.415):.638*p.z;
          }
       }
    }
    mark=vec3(step(1.55,f),p.y,0.);
    if(f>=3.5){
       if(type==9.||milk){
         // Box behind the cab. The milk bowser has rounded shoulders.
         p.z=position.z>.0?b-2.267:-b;
         p.y=f<4.5?1.09:h;
         p.x*=milk?.864:1.;
         mark=vec3(.0,p.y,1.);
       }else p=vec3(0.);
    }else if(!bus&&big&&!van&&f>=1.5){
       if(position.z<.0)p.z=b-2.415;
    }
    finishPaint=bodyDye;
    if(bus&&p.y<1.84)finishPaint=vec3(.831,.805,.721);
    finishPaint=mix(finishPaint,vec3(.771,.764,.7),mark.z);
    vPos=bend(location(p));
    ticket();
}
`
const bodyColour = `
varying vec3 finishPaint,mark;
void main(){
    vec3 N=cross(dFdx(vPos),dFdy(vPos));
    N*=inversesqrt(max(1.e-12,dot(N,N)));
    vec3 I=normalize(vPos);
    if(dot(I,N)>.0)N=-N;
    float top=max(.0,N.y);
    float windowBand=smoothstep(.832,.973,mark.x)*(1.-smoothstep(.89,.988,top));
    vec3 clad=mix(finishPaint,vec3(.111,.159,.199)+top*.087,windowBand);
    clad*=.636+.36*smoothstep(.2,.81,mark.y);
    vec3 c=lit(clad*(.7+.181*top+.44*max(.0,dot(N,sun))));
    float glint=pow(max(.0,dot(reflect(I,N),sun)),62.);
    c+=vec3(1.,.912,.798)*glint*day*(1.-storm)*(.32+.55*windowBand);
    c+=vec3(.018,.013,.007)*(1.-day);
    finish(atmos(c,vPos),1.);
}
`
const lampVertex =
  attach +
  `
varying vec2 rad;
varying vec3 watt;
void main(){
   float side=sign(position.z);
   float hand=mod(abs(position.z),2.)>.5?1.:-1.;
   bool pool=position.z>2.5;
   vec2 fg=vec2(hull.w,attitude.x);
   rad=position.xy;
   float lampY=attitude.w>7.5?.826:.773;
   vec3 rel=vec3(hand*bounds.x*.698,lampY,side*(bounds.y+.061));
   vec3 pt=bend(location(rel));
   float d=max(1.,length(pt));
   float toward=smoothstep(-.3,.875,side*dot(fg,-pt.xz/d));
   float merge=smoothstep(370.,1990.,d);
   float fade=(1.-smoothstep(4336.,9817.,d))*(1.-smoothstep(.07,.916,day));
   float litLens=.288+.712*toward;
   if(pool){
      vPos=bend(location(vec3(rad.x*(3.77+1.72*rad.y),.14,bounds.y+7.1+7.*rad.y)));
      watt=vec3(.168,.165,.138)*fade*(1.-.921*merge);
   }else{
      float k=.895+.00577*d;
      vPos=pt*(1.-.41/d)+vec3(rad*k,0.)*mat3(viewMatrix);
      vec3 colour=side>.0?vec3(1.613,1.58,1.382):vec3(1.623,.168,.045)*(.688+bounds.w);
      float attenuation=.047+.953/(1.+pow(d/788.,1.68));
      watt=colour*fade*litLens*(1.-.647*merge)*attenuation;
   }
   ticket();
}
`
const lens = `
varying vec2 rad;
varying vec3 watt;
void main(){
   float d=dot(rad,rad);
   float glow=(.836*exp(-23.*d)+.136*exp(-6.5*d))*(1.-smoothstep(.67,1.,d));
   glow+=.095*exp(-abs(rad.y)*43.-abs(rad.x)*4.);
   finish(watt,glow);
}
`
function kit(pos, tri, attrs) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(tri)
  for (let [name, value] of Object.entries(attrs)) g.setAttribute(name, value)
  g.instanceCount = 0
  return g
}
function shell(attrs) {
  const pos = [],
    tri = []
  for (let k = 0; k < 6; k++) {
    pos.push(-1, k, -1, 1, k, -1, 1, k, 1, -1, k, 1)
    if (k === 3 || k === 5) {
      const x = k * 4
      tri.push(x, x + 1, x + 2, x, x + 2, x + 3)
      continue
    }
    for (let j = 0; j < 4; j++) {
      if (k === 1 && (j === 1 || j === 3)) continue
      const a = k * 4 + j,
        b = k * 4 + ((j + 1) % 4)
      tri.push(a, b, b + 4, a, b + 4, a + 4)
    }
  }
  return kit(pos, tri, attrs)
}
function bulbs(attrs) {
  const pos = [],
    tri = []
  for (let z of [-2, -1, 1, 2, 3]) {
    const k = pos.length / 3
    pos.push(-1, -1, z, 1, -1, z, 1, 1, z, -1, 1, z)
    tri.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  return kit(pos, tri, attrs)
}
export function distantTraffic() {
  const max = 5312
  const vector = (k = 4) =>
    new T.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(T.DynamicDrawUsage)
  const hull = vector(),
    attitude = vector(),
    bounds = vector(),
    shade = vector(3)
  const attrs = { hull, attitude, bounds }
  const b = shell({ ...attrs, bodyDye: shade }),
    l = bulbs(attrs)
  const twins = shader(lampVertex, lens, {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  })
  const low = mesh(b, shader(bodyVertex, bodyColour), 0.63),
    high = mesh(l, twins, 7.922)
  for (let o of [low, high]) {
    o.userData.kind = o === low ? 'motorway-fleet' : 'motorway-lamps'
    o.userData.bays = () => (o.layers.mask = o.visible ? 1 : 0)
  }
  let count = 0
  function put(car) {
    if (count >= max) return
    const paint = autoColours[car.id & 15]
    hull.setXYZW(count, car.x, car.y, car.z, car.fx)
    attitude.setXYZW(count, car.fz, car.pitch, car.camber, car.variant)
    shade.setXYZ(count, ((paint >> 16) & 255) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255)
    bounds.setXYZW(count, car.width * 0.5, car.length * 0.5, roofs[car.variant], +car.brake)
    count++
  }
  function end() {
    low.visible = !!count
    high.visible = !!count && U.day.value < 0.91
    b.instanceCount = l.instanceCount = count
    if (count)
      for (let a of [hull, shade, attitude, bounds]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a.itemSize * count)
        a.needsUpdate = true
      }
    count = 0
  }
  return { put, end }
}
