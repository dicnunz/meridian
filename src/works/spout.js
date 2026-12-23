// A freely falling stream retains the cross-section of the conductor
// at release. After that the line of flight bends, drawing the section
// down under gravity. Reuse the same mouths as the ironwork.
import * as T from 'three'
import {drains,conditions} from './conductors.js'
import {shoreline} from './bounds.js'
const {min,max,sqrt,sin,cos,PI}=Math

export function dischargeMesh(level=0){
 const g=new T.BufferGeometry()
 const vertices=[],indices=[]
 const gauges=drains.map(pipe=>({pipe,live:false}))
 const discharge={value:new Float32Array(gauges.length*4)}
 const sectors=[28,19,13][level],steps=[24,17,12][level]
 const sample=(count,mode,d)=>{
   // A sharp wet edge separates the basin of the section from its
   // horizontal chord. Keep the two normals distinct there.
   const base=vertices.length/3
   for(let k=0;k<=steps;k++){
      for(let j=0;j<=count;j++){
         vertices.push(j/count+mode,1.235*k/steps,d.i)
         if(k===steps||j===count)continue
         const a=base+k*(count+1)+j,b=a+count+1
         indices.push(a,b,a+1,a+1,b,b+1)
      }
   }
 }
 const spans=[]
 for(const d of drains){
   const start=indices.length
   if(d.kind===0){
     sample(sectors,0,d)
     sample(Math.ceil(sectors*.62),2,d)
   }else sample(sectors,4,d)
   spans.push([start,indices.length])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices)
 g.boundingSphere=new T.Sphere(new T.Vector3(0,0,-2),32)
 const {value:state}=discharge
 let start=0,end=0
 function update(eye,now,rain,water){
   start=indices.length;end=0
   for(const c of gauges){
     const d=c.pipe,o=d.i*4
     const dx=eye.x-d.x,dz=eye.z-d.z,dy=eye.y-d.y
     const r2=dx*dx+dy*dy+dz*dz
     c.live=false
     state[o+3]=0
     if(r2>343||rain+water<.002)continue
     conditions(now,rain,water,d,c)
     const gain=c.gain*(1-T.MathUtils.smoothstep(sqrt(r2),9.63,18.352))
     if(gain<.007)continue
     c.live=true
     state[o]=c.velocity;state[o+1]=c.chord
     state[o+2]=c.flight;state[o+3]=gain
     start=min(start,spans[d.i][0])
     end=max(end,spans[d.i][1])
   }
   g.setDrawRange(start,max(0,end-start))
 }
 return {geometry:g,discharge,gauges,update}
}
// A stable sequence of short flights. Each renewed particle takes the
// current flow from the corresponding mouth. Its time parameter is
// absolute, so there is no integration to catch up on a slow frame.
function motes(){
 const data=[]
 let s=234587
 const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<191;j++){
   const a=rnd()*PI*2
   data.push({x:sin(a),z:cos(a),u:rnd()-.5,v:rnd()-.5,phase:rnd(),
      spread:rnd(),jump:rnd(),depth:rnd(),rate:rnd(),mass:rnd(),show:rnd()})
 }
 return data
}
const particles=motes()
export function eject(out,eye,now,line,pieces){
 for(const c of line){
   if(!c.live)continue
   const d=c.pipe
   const r2=(eye.x-d.x)**2+(eye.z-d.z)**2+(eye.y-d.y)**2
   if(r2>61)continue
   const scale=c.gain*(1-T.MathUtils.smoothstep(sqrt(r2),2.5,7.7))
   const count=Math.ceil((d.kind===0?5.7:2.41)*pieces)
   const speed=c.speed
   const half=d.kind===0?sqrt(max(0,c.chord*(2*d.bore-c.chord))):c.chord
   const across=2*half*sqrt(c.velocity/speed)
   for(let j=0;j<count;j++){
     const q=particles[(j+51*d.i)%191]
     const k=now*(2.7+q.rate*2.54)+q.phase
     const n=Math.floor(k)
     const a=particles[((n*17+31*d.i+j*59)%191+191)%191]
     if(a.show>scale)continue
     const duration=1/(2.7+q.rate*2.54)
     const t=(k-n)*duration
     const lift=(.142+.649*a.jump*a.jump)*speed
     const h=(lift-4.905*t)*t
     if(h<-.004)continue
     const vr=(.112+.53*q.spread)*speed
     const vx=a.x*vr,vz=a.z*vr+.342*c.vz
     const x=d.x+across*q.u+vx*t,z=c.hit+c.chord*q.v+vz*t
     const r=(.00037+.0018*a.mass*a.mass)*(.52+.455*c.gain)
     out(x,d.grate+h,z,r,vx,lift-9.81*t,vz,scale)
   }
   if(r2>12)continue
   // At the contact patch, short-lived air pockets collect along
   // the leading bevel of a bar and break up in the discharge.
   const n=d.kind===0?11:8,bar=(d.width-.06)/n
   const w=across+(n===8?.027:.009)
   const skim=Math.ceil((n===11?3.34:1.26)*pieces)
   for(let j=0;j<skim;j++){
     const q=particles[(83+31*d.i+j)%191]
     const k=now*(5.719+4.183*q.rate)+q.phase
     const step=Math.floor(k),t=k-step
     const a=particles[((step*19+53*d.i+j*23)%191+191)%191]
     if(a.show>scale)continue
     const post=Math.round(q.u*w/bar+(n===8?.5:0))-(n===8?.5:0)
     const amp=Math.sin(PI*t)
     const v=q.depth-.45
     const px=d.x+post*bar+a.x*.007+.012*t*a.u
     const pz=c.hit+v*(.02+c.chord)+(.043*c.vz+.021*a.v)*t
     const py=d.grate+.0011+amp*(.0011+a.mass*.0073)
     const radius=(.0011+.00353*q.mass*q.mass)*sqrt(amp)
     out(px,py,pz,radius,a.x*.043,(.54-t)*.158,c.vz*.417,scale*.711)
   }
 }
}

const make=(list)=>'vec4('+list.map(a=>a.toFixed(8)).join(',')+')'
const mouths=drains.map(d=>make([d.x,d.Y,d.Z,d.bore]))
const vectors=drains.map(d=>make([d.dy,d.dz,d.shoe,d.grate]))
const bars=drains.map(d=>((d.width-.06)/(d.kind===0?11:-8)).toFixed(9))
const n=drains.length
export const spoutVertex=`
uniform vec4 discharge[${n}];
const float gratePitch[${n}]=float[${n}](${bars.join(',')});
uniform vec3 worksEye;
const vec4 mouths[${n}]=vec4[${n}](${mouths.join(',')});
const vec4 outVec[${n}]=vec4[${n}](${vectors.join(',')});
varying vec3 fallPoint,fallNormal;
varying vec4 eddy;
flat varying vec4 shoe;
flat varying float abundance;
void main(){
 int i=int(position.z);
 vec4 f=discharge[i];
 vec4 o=mouths[i];
 vec4 b=outVec[i];
 abundance=f.w;
 if(abundance<.001){
   gl_Position=vec4(3.,3.,3.,1.);
   return;
 }
 float u=position.x;
 float g=position.y;
 float t=f.z*g;
 // A wet chord sliding off the lip on the wide, horizontal outfall.
 float layer=.436*f.y;
 float widthAtLip=sqrt(max(.0,f.y*(2.*o.w-f.y)));
 float arc=acos(clamp(1.-f.y/o.w,-1.,1.));
 vec2 off,nrm;
 if(u<1.5){
   float a=arc*(u*2.-1.);
   nrm=vec2(sin(a),-cos(a));
   off=o.w*nrm+vec2(.0,o.w-layer);
   if(u==0.||u==1.)off=vec2((u*2.-1.)*widthAtLip,f.y-layer);
 }else if(u<3.5){
   float ag=(5.-u*2.);
   float ca=t-mod(clock,64.);
   float pulse=6.2831853*ca*9.+ag*7.;
   float cap=(1.-ag*ag)*sin(pulse);
   nrm=normalize(vec2(-.134*cos(pulse)*(1.-ag*ag),1.));
   off=vec2(ag*widthAtLip,f.y-layer+.048*f.y*cap);
 }else{
   float a=6.2831853*fract(u);
   nrm=vec2(sin(a),-cos(a));
   off=f.y*nrm;
 }
 vec3 loc=o.xyz;
 if(i<2)loc.y+=layer-o.w;
 vec2 vel=b.xy*f.x;
 loc.yz+=t*(vel-vec2(4.905*t,.0));
 vel.x-=9.81*t;
 float speed=max(.001,length(vel));
 vec3 down=vec3(0.,vel/speed);
 vec3 lateral=vec3(0.,-down.z,down.y);
 float width=sqrt(f.x/speed);
 float adv=t-mod(clock,64.);
 float phi=adv*6.28318530718;
 float a=phi*11.+float(i)*2.12,beta=phi*19.+off.x*128.+off.y*171.;
 // Small travelling rolls, decreasing in diameter with the section.
 // The points on both halves of the chord receive identical offsets.
 float w=smoothstep(.0,.377,g);
 float shift=w*(.041*sin(a)+.031*sin(beta)+.034*cos(phi*6.+off.x*72.));
 off=width*(off*(1.+shift)+min(f.y,.035)*w*vec2(.063*cos(a),.051*sin(a*.5+2.6)));
 loc+=vec3(off.x,.0,.0)+lateral*off.y;
 float contact=1.-smoothstep(.001,.029,loc.y-b.w);
 loc.xz+=(loc.xz-vec2(o.x,o.z+f.x*b.y*f.z))*contact*(.131+.071*sin(beta));
 fallNormal=normalize(vec3(nrm.x,.0,.0)+nrm.y*lateral);
 fallPoint=loc;
 eddy=vec4(off*26.,adv,g);
 shoe=vec4(o.x,b.zw,gratePitch[i]);
 vec3 delta=loc+(vec3(${shoreline.x}.0,${shoreline.y},${shoreline.z}.0)-eye);
 float bendAngle=delta.x/R,si=sin(.5*bendAngle),radius=R-eye.y-delta.y;
 vPos=vec3(radius*sin(bendAngle),delta.y+2.*radius*si*si,delta.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;placeDepth();
}
`

export const spoutFragment=`
precision highp sampler3D;
precision highp sampler2DShadow;
uniform vec3 worksEye;
uniform vec4 worksState,arcLight;
uniform mat4 foundryFrame,detailFrame,quayProject;
uniform sampler3D cloudNoise;
uniform sampler2DShadow quaySun,toolSun;
uniform sampler2D basinImage;
varying vec3 fallPoint,fallNormal;
varying vec4 eddy;
flat varying vec4 shoe;
flat varying float abundance;
vec3 outside(vec3 p,vec3 dir,float rough){
 float face=smoothstep(-.428,.33,dir.y);
 vec3 air=mix(vec3(.005,.011,.019),vec3(.59,.764,.96),day);
 air=mix(air,air*vec3(1.6,.801,.483),gold*.8);
 air*=1.-storm*.51;
 vec3 tint=mix(vec3(.051,.044,.039)*(.09+.952*day),air,face);
 tint+=vec3(.815,.916,1.31)*face*arcLight.w;
 float behind=smoothstep(-.18,.38,dir.z*sign(-p.z))*(1.-smoothstep(.74,1.,dir.y));
 tint=mix(tint,vec3(.061,.036,.021)*(.157+.873*day),behind);
 if(worksState.w>.014){
    vec4 q=quayProject*vec4(p+dir*2.83,1.);
    vec2 ndc=q.xy/max(q.w,.0003);
    float k=worksState.w*(1.-smoothstep(.87,.997,max(abs(ndc.x),abs(ndc.y))));
    if(k>.002)tint=mix(tint,textureLod(basinImage,ndc*.5+.5,rough).rgb,k);
 }
 return tint;
}
void main(){
 vec3 p=fallPoint;
 vec3 V=normalize(worksEye-p);
 float h=p.y-shoe.z;
 float hit=1.-smoothstep(.001,.039,h);
 float outer=1.-smoothstep(.849,1.208,eddy.w);
 // Two populations of shear rolls carried by the same Lagrangian
 // coordinates. Keep the submillimetre texture stable on approach.
 vec3 q=eddy.xyz*vec3(.355,.355,4.375);
 vec3 a=textureLod(cloudNoise,q,.0).rgb-.5;
 vec3 b=textureLod(cloudNoise,q*vec3(3.472,3.472,2.5)+.423*a,.0).rgb-.5;
 float cover=1.-smoothstep(.0024,.011,length(fwidth(p)));
 vec3 N=normalize(fallNormal+(.317+.462*eddy.w)*(a+.583*cover*b));
 vec3 reflected=reflect(-V,N);
 vec3 transmitted=refract(-V,N,.7519);
 float mu=clamp(dot(N,V),.0,1.);
 float loss=1.-mu;
 float refl=.022+.967*loss*loss*loss*loss*loss;
 float lod=clamp(.229+.394*log2(1.+2379.*dot(fwidth(N),fwidth(N))),.19,4.);
 float depthToBar=max(.0,h)/max(.071,-transmitted.y);
 float land=p.x-shoe.x+transmitted.x*depthToBar;
 float travel=p.z-shoe.y+transmitted.z*depthToBar;
 float bar=abs(shoe.w),phase=shoe.w<.0?.0:.5;
 float channel=abs(fract(land/bar+phase)-.5);
 float sharp=1.-smoothstep(.002,.015,fwidth(land));
 float grate=mix(.54,1.-smoothstep(.211,.289,channel),sharp);
 float edge=smoothstep(.133,.187,max(abs(travel),abs(land)));
 vec3 incoming=outside(p,reflected,lod);
 vec3 bed=mix(vec3(.004,.007,.008),vec3(.066,.089,.093),grate);
 bed=mix(bed,vec3(.103,.069,.046),edge)*(.043+.957*day);
 float caustic=pow(1.-clamp(length(a+vec3(.052,-.131,.267)),.0,1.),5.);
 vec3 sunLamp=vec3(1.211,1.153,1.004)*day*(1.-.857*storm);
 float sunlit=day>.002?texture(quaySun,(foundryFrame*vec4(p+.009*sun,1.)).xyz):.0;
 vec3 source=sunLamp*sunlit;
 float specWidth=1./(.00521+.139*dot(fwidth(N),fwidth(N)));
 vec3 spec=source*pow(max(.0,dot(sun,reflected)),specWidth)*(.026*specWidth);
 if(arcLight.w>.001){
   vec3 bolt=vec3(.741,.853,1.07)*arcLight.w*texture(toolSun,(detailFrame*vec4(p,1.)).xyz);
   spec+=bolt*pow(max(.0,dot(arcLight.xyz,reflected)),98.)*3.26;
   source+=bolt;
 }
 float barCentre=abs(fract((p.x-shoe.x)/bar+phase)-.5);
 float ripple=1.-smoothstep(.107,.433,barCentre);
 float foam=smoothstep(.309,.493,a.x+.591*b.x+.401*hit+.268*eddy.w);
 float milk=smoothstep(.114,.714,.382*ripple+.294+1.31*b.z+.557*a.z)*hit;
 float splash=milk*(.291+.72*abs(a.y)+.49*abs(b.x));
 vec3 bounce=vec3(.392,.504,.591)*(.026+.971*day)+source*.541;
 vec3 through=bed*vec3(.807,1.06,1.121)+bounce*(.027+.214*caustic+.221*foam+.657*splash);
 float edgeRoll=.147+.733*refl;
 vec3 c=mix(through,incoming,edgeRoll)+spec;
 c+=splash*vec3(.122,.158,.167)*(.011+day);
 if(lampPower.x+lampPower.y>.001)c+=photometric(vPos)*(.12+.792*refl+.831*foam);
 float opacity=.414+.386*refl+.183*outer+.139*foam+.264*milk;
 opacity*=smoothstep(-.016,.0005,h)*abundance;
 finish(c,min(opacity,.98));
}
`
