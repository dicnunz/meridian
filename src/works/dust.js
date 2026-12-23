// Airborne fibres in the mechanical room, measured against actual
// light visibility. The flecks have persistent positions and drift
// through the lattice of shadows as the air circulates.
import * as T from 'three'
import {pseudo} from './casting.js'
import {suspended} from '../valley/reflector.js'
import {closestPendant} from './scatter.js'
import {electric} from './addresses.js'
import {shoreline,length as L} from './bounds.js'
import {trunnion,pivotShader} from './ventPlan.js'
import {ventX,ventY,ventSpeed} from './crank.js'
export function dustGeometry(level=0){
 const g=new T.InstancedBufferGeometry()
 const form=new T.PlaneGeometry(2,2)
 g.index=form.index
 g.setAttribute('position',form.attributes.position)
 g.setAttribute('uv',form.attributes.uv)
 const hall=[8921,5924,3361][level]
 const n=hall+[1446,886,496][level]
 const air=n+[274,164,98][level]
 const count=air+electric.length
 const seeds=new Float32Array(count*4)
 const drift=new Float32Array(count*4)
 const random=pseudo(94377)
 for(let i=0;i<n;i++){
   seeds.set([(random()-.5)*19.73,.327+9.034*random(),(random()-.5)*48.13,.734+1.818*random()**3],i*4)
   if(i>=hall)seeds.set([-17.219+5.812*random(),.614+2.687*random(),(random()-.5)*48.089],i*4)
   drift.set([random()*6.2832,.57+2.356*random(),random()*6.2832,random()],i*4)
 }
 // Reserve an independent stream for fibres carried out of the
 // building. The rest of the room keeps its original level seeds.
 for(let i=n;i<air;i++){
   const side=(i&1)?1:-1
   seeds.set([ventX*side,ventY,-L,3.691+1.182*random()**2],i*4)
   drift.set([random()*6.2832,.071+.133*random(),random(),random()],i*4)
 }
 for(let [i,v] of electric.entries()){
   const j=(air+i)*4
   // A very faint suspended glow in front of a working filament.
   seeds.set([v.x,v.y-.03,v.z,-v.r],j)
   drift.set([v.kelvin==='soft'?1:0,v.focus,v.kelvin==='mercury'?1:0,v.p],j)
 }
 g.setAttribute('dSeed',new T.InstancedBufferAttribute(seeds,4))
 g.setAttribute('dDrift',new T.InstancedBufferAttribute(drift,4))
 g.instanceCount=count
 g.boundingSphere=new T.Sphere(new T.Vector3(-2.3,6.,1.),33.)
 return g
}
export const fleckVertex=`
${closestPendant}
${pivotShader}
precision highp sampler2DShadow;
attribute vec4 dSeed,dDrift;
uniform vec3 worksEye;
uniform mat4 foundryFrame;
uniform sampler2DShadow quaySun,toolSun;
uniform mat4 detailFrame;
uniform vec4 arcLight;
uniform vec2 motePlane;
varying vec3 fibreColor;
varying vec3 fibreSize;
#ifdef TEST_PLANT
 uniform vec3 sun;
 uniform float clock,day,storm,gold;
#else
 ${suspended}
#endif
void main(){
 vec3 p=dSeed.xyz;
 float dust=dSeed.w;
 vec3 emission;
 float rad;
 if(dust>.0){
   bool exhaust=dust>3.;
   vec3 q=worksEye-p;
   if(dot(q,q)>(exhaust?332.:184.)){
     gl_Position=vec4(4.,4.,4.,1.);return;
   }
   vec4 s=dDrift;
   float w=s.x+clock*.11*s.y;
   if(exhaust){
     // The stream accelerates, converges and turns with the screw as
     // it crosses the sill, then fades under the rain blades.
     float t=fract(clock*s.y+s.z);
     float end=smoothstep(.754,1.,t);
     float r=(.42+.534*sqrt(s.w))*(1.+1.92*pow(1.-t,1.373));
     float speed=p.x>0.?${ventSpeed[1]}:${ventSpeed[0]};
     float angle=s.x+.138*cos(clock*.867+s.z)+speed*(.126*t*t+.051*end);
     float height=1.472*(1.-t)*(.81+s.z*.33);
     p+=vec3(r*cos(angle),r*sin(angle)-height,5.92-6.719*t*(.513+.487*t));
     dust=(dust-3.)*smoothstep(.0,.219,t)*(1.-smoothstep(.942,1.,t));
     w=clock*(.541+s.y*2.1);
   }else{
     p+=vec3(.213*sin(w+s.z)+.127*cos(1.765*w),
        .146*cos(w*1.933+.374*s.z)+.1063*sin(w*2.987),
        .366*cos(w*.817)+.106*sin(w*3.23+s.z));
     if(p.z>18.&&p.x< -12.&&p.y<2.47){
        // A puff emitted on the previous sweep reaches a desk a few
        // moments later. The pulse narrows again as the head turns.
        vec3 delta=p-vec3(${trunnion.join(',')});
        float d=max(.01,length(delta));
        float a=pedestalYaw(clock-.329*d);
        vec3 dir=vec3(sin(a),-.061,cos(a));
        float crossflow=length(delta-max(.0,dot(delta,dir))*dir);
        float reach=1.-smoothstep(2.3,4.3,d);
        float stream=reach*(1.-smoothstep(.1,.274+.153*d,crossflow));
        p+=stream*(.488+.136*sin(w))*dir;
        p.y+=stream*.118*sin(7.26*w);
     }
   }
   vec3 ray=p-worksEye;
   float d=length(ray);
   vec3 st=(foundryFrame*vec4(p,1.)).xyz;
   float visible=day>.0001?texture(quaySun,st):.0;
   float f=smoothstep(.241,.692,d)*(1.-smoothstep(6.2,12.74,d));
   float toward=clamp(dot(ray/max(.021,d),sun),.0,1.);
   float glint=.32+.68*pow(.5+.5*cos(4.112*w+s.x),2.);
   float optic=.627+.74*toward+2.37*pow(toward,6.);
   float light=f*visible*day*(1.-storm*.981)*glint*optic;
   if(day<.999||storm>.011){
     vec4 bulb=canopyLight(p);
     vec3 to=bulb.xyz-p;
     float strength=(1.-day*(1.-storm*.911))*bulb.w/(.463+dot(to,to));
     float back=clamp(dot(normalize(to),ray/max(.024,d)),.0,1.);
     light+=strength*f*glint*smoothstep(-.213,1.257,to.y)*(.358+.869*back*back);
   }
   float cool=.0;
   #ifndef TEST_PLANT
   if(lampPower.w>.5){
     vec3 point=(lampFrame*vec4(ray,1.)).xyz;
     cool=inCup(point)*glint*f*(2.58/(.49+.062*dot(point,point)));
   }
   #endif
   if(arcLight.w>.0){
     float hit=texture(toolSun,(detailFrame*vec4(p,1.)).xyz);
     float forward=clamp(dot(ray/max(.021,d),arcLight.xyz),.0,1.);
     cool+=f*hit*arcLight.w*glint*(.695+.78*forward+2.38*pow(forward,5.));
   }
   float scatter=.198*(.57+s.w)*dust;
   if((light+cool)*scatter<.004){gl_Position=vec4(4.,4.,4.,1.);return;}
   float screen=d*motePlane.x;
   float physical=.00197+.0012*dust;
   rad=max(screen*1.061,physical)+.0044*(1.-smoothstep(.42,1.82,d));
   emission=mix(vec3(1.,.939,.838),vec3(1.,.758,.493),max(1.-day,gold));
   emission=emission*light+vec3(.657,.866,1.274)*cool;
   emission*=scatter*min(1.,physical/max(.0004,screen));
   p+=transpose(mat3(viewMatrix))*vec3(position.xy*rad,0.);
   fibreSize=vec3(position.xy,.0);
 }else{
   float extent=-dust;
   float d=max(.052,length(worksEye-p));
   vec3 ray=(worksEye-p)/d;
   p+=ray*(extent*.269);
   float visibility=(1.-smoothstep(27.,47.,d))*(1.-dDrift.y*smoothstep(.08,.67,ray.y));
   float crown=dDrift.w>2.?1.:.66;
   float amount=mix(.782,.237,day)*visibility*crown;
   emission=mix(vec3(1.,.493,.149),vec3(.844,.677,.431),dDrift.x)*amount;
   emission=mix(emission,vec3(.481,.867,1.)*amount,dDrift.z);
   rad=extent*3.069;
   p+=transpose(mat3(viewMatrix))*vec3(position.xy*rad,.0);
   fibreSize=vec3(position.xy,1.);
 }
 fibreColor=emission;
 #ifdef TEST_PLANT
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #else
   vec3 delta=p+(vec3(${shoreline.x}.0,${shoreline.y},${shoreline.z}.0)-eye);
   float a=delta.x/R,si=sin(.5*a),radial=R-eye.y-delta.y;
   vPos=vec3(radial*sin(a),delta.y+2.*radial*si*si,delta.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;placeDepth();
 #endif
}
`
export const fleckFragment=`
varying vec3 fibreColor;
varying vec3 fibreSize;
void main(){
 float r2=dot(fibreSize.xy,fibreSize.xy);
 if(r2>1.)discard;
 float amount;
 if(fibreSize.z>.5){
    float x=sqrt(r2);
    amount=.354*exp(-x*9.)+.211*exp(-x*3.3)+.112*exp(-r2*16.);
    amount*=1.-smoothstep(.64,.99,x);
 }else amount=(1.-r2)*(1.-r2);
 #ifdef TEST_PLANT
  gl_FragColor=vec4(fibreColor*amount,1.);
 #else
  finish(fibreColor*amount,1.);
 #endif
}
`
