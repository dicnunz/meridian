// A camera-aligned volume of dust between the receiver and the window.
// Integrate the actual shadow map in 32 quadratic depth intervals. Store
// four intervals in each texel of an eight-tile sheet. A prefix sum runs
// at the volume's resolution, then every solid sees its own true depth.
import * as T from 'three'
import {hotAir} from './scatter.js'
const vertex=`
varying vec2 vScreen;
void main(){
 vScreen=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
// Keep the volume continuous through the three shop entrances. The
// terrace above the shop remains clear, including the outdoor stairs.
export const shopMedium=`
float roomAir(vec3 p){
 vec3 cell=abs(p-vec3(-14.10,1.954,0.));
 float s=1.-smoothstep(3.204,3.829,cell.x);
 return s*(1.-smoothstep(1.858,2.209,cell.y))*(1.-smoothstep(24.371,25.427,cell.z));
}
`
const depth=62
export const volumeSection=`
precision highp sampler2DShadow;
uniform sampler2DShadow quaySun,toolSun;
uniform vec4 arcLight,arcMetric;
uniform mat4 detailFrame;
uniform vec4 hazeStep;
uniform mat4 foundryFrame;
uniform mat3 inverseFlight;
uniform vec3 worksEye,sun;
uniform vec4 siteMetric;
uniform float clock,day,storm;
varying vec2 vScreen;
${shopMedium}
${hotAir}
float windSalt(vec2 p){
 vec3 c=fract(p.xyx*vec3(.1031,.1030,.0973));c+=dot(c,c.yzx+33.33);
 return fract((c.x+c.y)*c.z);
}
float turbulence(vec2 p){
 vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
 return mix(mix(windSalt(i),windSalt(i+vec2(1.,0.)),q.x),
      mix(windSalt(i+vec2(0.,1.)),windSalt(i+1.),q.x),q.y);
}
void main(){
 vec2 tile=vScreen*vec2(4.,2.);
 vec2 q=floor(tile);
 vec2 screen=2.*fract(tile)-1.;
 float section=(q.y*4.+q.x)*4.;
 vec3 D=normalize(inverseFlight*vec3(screen,1.));
 // Evenly distribute the camera samples in each cell. Pinned to the
 // projection rather than animating a full-screen noise pattern.
 vec2 pixel=floor(fract(tile)*hazeStep.xy);
 float phase=fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))+section*.09171));
 vec3 a=(foundryFrame*vec4(worksEye,1.)).xyz;
 vec3 b=mat3(foundryFrame)*D;
 // A finite emitter subtends half a degree. Cover its projected disc
 // across the successive shadow tests along the ray. A mullion close
 // to the sunward pane casts a fine line that softens into the room.
 vec2 offset=vec2(cos(phase*6.28318),sin(phase*6.28318));
 const mat2 rotate=mat2(-.737369,.67549,-.67549,-.737369);
 vec2 solar=siteMetric.xy*(.00524/max(.001,siteMetric.z));
 vec3 ray=1./max(vec3(.14),abs(sun));
 float front=(section*section)*${depth}.0/1024.;
 float sum=0.;
 float daylight=day*(1.-.881*storm);
 float artificial=.216*(1.-daylight);
 float electric=arcLight.w*1.055;
 float solarWeight=daylight+electric;
 vec3 arcA=(detailFrame*vec4(worksEye,1.)).xyz;
 vec3 arcB=mat3(detailFrame)*D;
 vec4 value=vec4(.0);
 for(int i=0;i<4;i++){
   float n=section+float(i+1);
   float back=n*n*${depth}.0/1024.;
   float span=back-front;
   vec3 m=worksEye+D*(front+.5*span);
   float wisp=turbulence(m.xz*.462+vec2(m.y*.161+clock*.017,m.y*.214));
   float sag=.702+.361*wisp+.261*exp(-.294*abs(m.y));
   vec3 edge=(vec3(10.91,13.91,25.26)-m*sign(sun))*ray;
   float through=min(min(edge.x,edge.y),edge.z);
   if(m.x< -10.92)through=min(abs(m.x+14.1)+2.4,through+6.9);
   vec2 cone=solar*clamp(through,.0,18.);
   // Weight photon density by the radiance of both light paths. Use
   // the common dust at each sample, not another volume or full pass.
   float dense=.0;
   if(solarWeight>.0001)for(int j=0;j<QUALITY;j++){
     float t=front+span*(float(j)+phase)/float(QUALITY);
     vec3 p=worksEye+D*t;
     vec3 s=a+b*t;
     offset=rotate*offset;
     float u=fract(phase+float(j)*.618034);
     float ring=j==0?12.63:(j==1&&QUALITY>4?4.163:1.469);
     s.xy+=offset*cone*(ring*sqrt(u));
     float lo=texture(quaySun,s)*daylight;
     if(electric>.0){
       vec3 r=arcA+arcB*t;
       r.xy+=offset*arcMetric.xy*(.73+2.167*u);
       lo+=texture(toolSun,r)*electric;
     }
     float main=(1.-smoothstep(10.38,11.22,abs(p.x)))*(1.-smoothstep(24.78,25.98,abs(p.z)));
     float top=1.-smoothstep(10.9,12.46,p.y-.43*(10.8-abs(p.x)));
     float dust=max(main*top,roomAir(p)*.817);
     dense+=dust*lo;
   }
   float gas=0.;
   if(daylight<.9999)gas=lampDepth(m,D,span);
   sum+=sag*(gas*artificial+span*dense/float(QUALITY))/(solarWeight+artificial);
   value[i]=sum;
   phase=fract(phase+.381966+n*.174);
   front=back;
 }
 #ifdef COMPACT_AIR
   value=sqrt(value*(1./24.));
 #endif
 gl_FragColor=value;
}
`
const integrate=`
varying vec2 vScreen;
uniform sampler2D layerSum;
vec4 accumulate(vec2 p){
 vec4 v=texture2D(layerSum,p);
 #ifdef COMPACT_AIR
   return v*v*24.;
 #else
   return v;
 #endif
}
void main(){
 vec2 tile=vScreen*vec2(4.,2.);
 vec2 q=floor(tile);
 int k=int(q.y)*4+int(q.x);
 float value=0.;
 for(int i=0;i<7;i++){
    if(i>=k)break;
    vec2 o=vec2(i%4,i/4);
    value+=accumulate((o+fract(tile))*vec2(.25,.5)).a;
 }
 vec4 m=accumulate(vScreen)+value;
 // A square-root encoding keeps sub-centimetre changes near the eye
 // even on mobile chips with no renderable float attachments.
 #ifdef COMPACT_AIR
    m=sqrt(m*(1./89.));
 #endif
 gl_FragColor=m;
}
`
export const sampleAir=`
uniform vec4 hazeStep;
uniform mat3 flight;
uniform sampler2D localHaze;
uniform float hazePacking;
vec4 accumulatedAir(vec2 uv,float f){
 vec2 tile=vec2(mod(f,4.),floor(f*.25));
 vec2 w=1.04*hazeStep.zw;
 vec2 st=(tile+clamp(uv,w,1.-w))*vec2(.25,.5);
 // Smooth normals in the shafts while allowing a hard cut at each
 // receiver. There is no leak between the near and far silhouettes.
 vec2 offset=vec2(.168,.336)*hazeStep.zw;
 vec4 s=texture2D(localHaze,st-offset)+texture2D(localHaze,st+offset);
 #ifdef ECONOMY
    s*=.5;
 #else
    offset.y=-offset.y;
    s=(s+texture2D(localHaze,st-offset)+texture2D(localHaze,st+offset))*.25;
 #endif
 if(hazePacking>.5)return 89.*s*s;
 return s;
}
float densityThrough(vec3 I,float d){
 vec3 canonical=flight*I;
 vec2 uv=canonical.xy/(2.*max(.001,canonical.z))+.5;
 float edge=clamp(32.*sqrt(d/${depth}.0),.0,31.9999);
 float cell=floor(edge);
 float t=(min(d,${depth}.0)*1024./${depth}.0-cell*cell)/(2.*cell+1.);
 float layer=floor(cell*.25);
 int tap=int(mod(cell,4.));
 vec4 row=accumulatedAir(uv,layer);
 float a=.0;
 if(tap>0)a=row[tap-1];
 else if(layer>.0)a=accumulatedAir(uv,layer-1.).a;
 return mix(a,row[tap],clamp(t,.0,1.));
}
`
export function plantAtmosphere(u,width=304,height=174,quality=5,hdr=true){
 const packing=hdr?{}:{COMPACT_AIR:1}
 u.hazePacking={value:hdr?0:1}
 const w=width*4,h=height*2
 const options={minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:hdr?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:false}
 const sections=new T.WebGLRenderTarget(w,h,options),haze=new T.WebGLRenderTarget(w,h,options)
 const cam=new T.Camera(),geom=new T.PlaneGeometry(2,2)
 const step=u.hazeStep={value:new T.Vector4(width,height,1/width,1/height)}
 u.localHaze={value:haze.texture}
 u.flight={value:new T.Matrix3()}
 const inv=new T.Matrix3()
 const layer=new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:volumeSection,uniforms:{
     arcLight:u.arcLight,arcMetric:u.arcMetric,detailFrame:u.detailFrame,toolSun:u.toolSun,
     foundryFrame:u.foundryFrame,quaySun:u.quaySun,worksEye:u.worksEye,
     clock:u.clock,day:u.day,storm:u.storm,sun:u.sun,siteMetric:u.siteMetric,hazeStep:step,inverseFlight:{value:inv}
   },defines:{...packing,QUALITY:quality},
   depthWrite:false,depthTest:false
 })
 const sum=new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:integrate,defines:packing,uniforms:{layerSum:{value:sections.texture}},
   depthWrite:false,depthTest:false
 })
 const mesh=new T.Mesh(geom,layer)
 mesh.frustumCulled=false
 const matrix=new T.Matrix3(),k=new T.Matrix3()
 function update(renderer,eye){
   const prev=renderer.getRenderTarget()
   const projection=eye.projectionMatrix.elements
   matrix.setFromMatrix4(eye.matrixWorld)
   k.set(1/projection[0],0,projection[8]/projection[0],0,1/projection[5],projection[9]/projection[5],0,0,-1)
   inv.multiplyMatrices(matrix,k)
   u.flight.value.copy(inv).invert()
   mesh.material=layer
   renderer.setRenderTarget(sections)
   renderer.render(mesh,cam)
   mesh.material=sum
   renderer.setRenderTarget(haze)
   renderer.render(mesh,cam)
   renderer.setRenderTarget(prev)
 }
 function dispose(){
   sections.dispose();haze.dispose();geom.dispose();layer.dispose();sum.dispose()
 }
 function prepare(sun){
   sun.set(layer,geom)
   sun.set(sum,geom)
 }
 return {update,prepare,dispose}
}
