// Condensation on the beam flanges. An arrival time drives the drop,
// its recoil and the stone wave solver, also when a frame is skipped.
import * as T from 'three'
import {shoreline} from './bounds.js'
import {eject} from './spout.js'
import {weeps} from './seepage.js'
import {pulses} from './filmFlow.js'
import {pseudo} from './casting.js'
const {abs,tanh,log,cosh,cos,sin,min,max,sqrt}=Math
const limit=496
const random=pseudo(92871351)
const fragments=Array.from({length:127},(_,i)=>{
 const a=random()*Math.PI*2
 return {x:cos(a),z:sin(a),power:.357+.643*random(),rise:random(),radius:random(),delay:random(),index:i}
})
export function trajectory({y,vt,fall},remaining){
 const t=max(0,fall-remaining)
 const a=t*9.81/vt
 return {height:max(0,y-vt*vt/9.81*log(cosh(a))),speed:vt*tanh(a)}
}
export function condensate(level=0){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2)
 const seed=new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage)
 const drift=new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage)
 g.setIndex(quad.index)
 g.setAttribute('position',quad.attributes.position)
 g.setAttribute('dropSite',seed)
 g.setAttribute('dropSpeed',drift)
 g.boundingSphere=new T.Sphere(new T.Vector3(0,5,0),24)
 g.instanceCount=0
 let time=0,eye,used=0
 const pieces=[21,15,10][level]
 function put(x,y,z,r,vx,vy,vz,intensity=1){
   if(used===limit||y<.0||r<.00024)return
   seed.setXYZW(used,x,y,z,r)
   drift.setXYZW(used,vx,vy,vz,intensity)
   used++
 }
 function burst(x,z,age,id,gain,scale,s=0,c=0,forward=0){
   if(gain<.013||age<.0||age>.526)return
   for(let j=0;j<pieces;j++){
     const q=fragments[(id*23+j)%127]
     const t=age-.019*q.delay
     if(t<0)continue
     const v=(j===0?1.464:.192+.994*q.rise)*gain
     const h=.004+t*(v-4.905*t)
     if(h<.002)continue
     const flux=(j===0?.096:.783*q.power)*gain
     const vx=q.x*flux+forward*s,vz=q.z*flux-forward*c
     const radius=scale*(j===0?.69:.176+.263*q.radius)
     put(x+vx*t+q.x*.008,h,z+vz*t+q.z*.008,radius,vx,v-9.81*t,vz)
   }
 }
 function emit(d,at,index){
   const age=time-at
   const id=(d.id*31+abs(index))%127
   if(age>=0){
     const gain=.58+.484*min(1,d.fall*.754)
     burst(d.x,d.z,age,id,gain,d.radius)
     return
   }
   // The next bead grows at the contact line, then the neck gives way.
   if(-age>d.fall){
     const t=max(0,1-(-age-d.fall)*2.971)
     put(d.x,d.y-d.radius*t,d.z,d.radius*sqrt(t),0,0,0,.73)
     return
   }
   const r=d.radius
   const q=trajectory(d,-age)
   put(d.x,max(q.height,.005),d.z,r,0,-q.speed,0)
 }
 function update(cam,t,film,line){
   time=t;eye=cam;used=0
   for(let d of weeps){
      const x=d.x-eye.x,z=d.z-eye.z
      if(x*x+z*z>24*24)continue
      pulses(d,time-.453,time+d.fall+.337,emit)
   }
   for(let i=0;i<film.kicks.length;i++){
     const {x,z,s,c,t,side,power,speed}=film.kicks[i]
     const age=time-t,id=abs(Math.round(73*t)+331*side)%127
     const boost=.412+.873*power
     burst(x-s*.067,z+c*.067,age,id,boost,.00353,s,c,.054*speed)
     burst(x+s*.094,z-c*.094,age-min(.092,.269/(3+speed)),id+1,boost,.00423,s,c,.153*speed)
   }
   if(line)eject(put,eye,time,line,pieces)
   g.instanceCount=used
   if(!used)return
   for(let attr of [seed,drift]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,used*4)
     attr.needsUpdate=true
   }
 }
 return {geometry:g,update}
}
export const beadVertex=`
precision highp sampler2DShadow;
attribute vec4 dropSite,dropSpeed;
uniform vec3 worksEye;
uniform mat4 foundryFrame;
uniform sampler2DShadow quaySun,toolSun;
uniform mat4 detailFrame;
uniform vec4 arcLight;
uniform vec2 motePlane;
varying vec4 beadUV;
varying vec3 beadFlux;
#ifdef TEST_PLANT
 uniform vec3 sun;
 uniform float day,storm,gold;
#endif
void main(){
 vec3 p=dropSite.xyz;
 vec3 ray=p-worksEye;
 float d=length(ray);
 float pixel=max(.00011,d*motePlane.x);
 float r=max(.868*pixel,dropSite.w);
 vec3 v=mat3(viewMatrix)*dropSpeed.xyz;
 float speed=length(v.xy);
 vec2 dy=speed>.001?v.xy/speed:vec2(.0,1.);
 vec2 dx=vec2(dy.y,-dy.x);
 float blur=min(.032,speed*.00317);
 float reach=blur+r;
 float fade=dropSpeed.w*(1.-smoothstep(10.3,23.97,d))*smoothstep(.109,.297,d);
 float gain=fade*min(1.,dropSite.w/r)*inversesqrt(1.+blur/r);
 float visible=day>.002?texture(quaySun,(foundryFrame*vec4(p,1.)).xyz):.0;
 vec3 sunlight=mix(vec3(1.31,1.276,1.167),vec3(1.573,.879,.572),gold);
 vec3 light=mix(vec3(.151,.178,.21),vec3(.567,.719,.807),day);
 beadFlux=light+visible*day*(1.-storm*.936)*sunlight*(.7+.653*max(.0,dot(normalize(ray),sun)));
 if(arcLight.w>.0){
   float hit=texture(toolSun,(detailFrame*vec4(p,1.)).xyz);
   beadFlux+=vec3(.717,.853,1.17)*arcLight.w*(.15+hit*(1.31+max(0.,dot(normalize(ray),arcLight.xyz))));
 }
 vec2 plane=dx*r*position.x+dy*reach*position.y;
 p+=transpose(mat3(viewMatrix))*vec3(plane,.0);
 beadUV=vec4(position.xy,blur/r,gain);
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
export const beadFragment=`
varying vec4 beadUV;
varying vec3 beadFlux;
void main(){
 vec2 q=vec2(beadUV.x,max(.0,abs(beadUV.y)*(1.+beadUV.z)-beadUV.z));
 float d=dot(q,q);
 if(d>1.)discard;
 float rim=smoothstep(.329,.874,d);
 vec2 g=beadUV.xy+vec2(.312,-.374);
 float glint=exp(-dot(g,g)*18.);
 float streak=max(.0,1.-beadUV.x*beadUV.x*4.22);
 float flare=mix(glint,streak,.274+.476*smoothstep(.0,3.,beadUV.z));
 vec3 tint=beadFlux*(.58+1.33*flare+.41*rim);
 float alpha=(.527+.262*rim+.186*flare)*(1.-smoothstep(.239,1.,d))*beadUV.w;
 alpha*=1.-.46*beadUV.y*beadUV.y;
 #ifdef TEST_PLANT
   gl_FragColor=vec4(tint,alpha);
 #else
   if(lampPower.x+lampPower.y>.001)tint+=photometric(vPos)*(.367+.892*flare);
   finish(tint,alpha);
 #endif
}
`
