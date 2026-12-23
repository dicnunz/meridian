// A single sweep across the port windscreen. The arm and the
// wet arcs are evaluated in the same inclined glass plane.
import * as T from 'three'
import {Frame} from '../../airframe.js'
import {mesh,shader,U} from '../../render.js'
import {paneInputs,rainGlass} from '../rainGlass.js'
import {paneOptics} from '../caustic.js'
import {screenAt,bladeSpindle,bladeTilt,finish as F} from './pattern.js'
import {clamp,smooth} from '../../land.js'

const gauge=1.341,axis=bladeSpindle[0],span=.39514
const paneVertex=`
varying vec3 plain,filmNormal;
varying vec2 sheet;
void main(){
 vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*position;
 float a=rel.x/R,hs=sin(.5*a),r=R-rel.y-eye.y;
 vPos=vec3(r*sin(a),rel.y+2.*r*hs*hs,rel.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=gl_Position.w+1.;
 placeDepth();
 sheet=uv;plain=position;
 filmNormal=mat3(modelMatrix)*normal;
}`
const paneLight=`
${paneOptics}
varying vec2 sheet;
varying vec3 plain,filmNormal;
uniform vec4 marineWiper;
float fromBlade(vec2 p){
 if(marineWiper.y<=.01)return 3.;
 const float turn=6.2831853;
 float a=atan(p.x,p.y);
 float r=length(p);
 if(abs(a)>${gauge}||r<.051||r>.34)return 3.;
 float pass=acos(-a/${gauge});
 return min(mod(marineWiper.x-pass,turn),mod(marineWiper.x+pass,turn))/marineWiper.y;
}
vec4 refracted(vec4 colour,vec3 I,vec3 N,vec2 q,float rim,float d){
 vec2 ax=dFdx(sheet),ay=dFdy(sheet);
 vec3 dx=dFdx(vPos),dy=dFdy(vPos);
 vec2 uv=vec2(sheet.x*1.572+.227,q.y*.878+.621);
 float size=max(length(dFdx(uv)),length(dFdy(uv)));
 if(paneLevel.x<.001||size>.041||d>7.29)return colour;
 vec3 cap=readCap(uv,size);
 float ago=fromBlade(q);
 float clear=mix(.071,1.,smoothstep(.063,1.422,ago));
 float edge=abs(length(q)-.341);
 float streak=exp(-678.*edge)*smoothstep(.09,.291,q.y);
 float weight=smoothstep(.007,.146,cap.z+streak*marineWiper.z*.423);
 weight*=paneLevel.x*clear*rim*(1.-smoothstep(.009,.038,size));
 if(weight<.001)return colour;
 vec3 T=normalize(dx*ay.y-dy*ax.y+vec3(1.e-14,0.,0.));
 vec3 B=normalize(dy*ax.x-dx*ay.x+vec3(0.,1.e-14,0.));
 float side=sign(ax.x*ay.y-ax.y*ay.x);
 vec3 grad=side*(T*cap.x+B*cap.y);
 vec3 inWater;
 vec3 transmitted=throughBead(I,N,grad,side>0.,inWater);
 vec3 ray=normalize(I+grad*2.053);
 float turn=dot(transmitted,transmitted)>.045?0.:1.;
 vec3 c=colour.rgb;
 if(turn<.5&&paneLevel.z>.0)c=underPane(projectDeflection(I,transmitted)*.457,sheet,ax,ay);
 float sparkle=pow(max(.0,dot(inWater,sun)),133.);
 float high=smoothstep(-.39,.221,ray.y);
 vec3 sky=mix(vec3(.071,.109,.119),vec3(.813,.878,.912),high)*(.12+.832*day);
 c=mix(c,sky,min(.93,.102+.601*turn+.304*min(1.,length(grad))));
 c+=vec3(1.,.813,.647)*(1.-.913*storm)*day*sparkle;
 return beadLayer(colour,c,weight);
}
void main(){
 vec3 I=normalize(vPos);
 vec3 N=normalize(filmNormal);
 N=faceforward(N,I,N);
 vec3 reflected=reflect(I,N);
 float fresh=pow(1.-clamp(-dot(I,N),.0,1.),4.);
 vec2 q=vec2(plain.x-(${axis.toFixed(6)}),sheet.y*${span}-.0256);
 float lower=smoothstep(-.27,.49,reflected.y);
 float veil=.371+.43*noise(plain.xy*vec2(51.,4.73));
 float salt=smoothstep(.677,1.016,veil);
 float border=min(min(sheet.x,1.-sheet.x)*1.661,min(sheet.y,1.-sheet.y)*.371);
 float size=length(vPos);
 float gasket=1.-smoothstep(.009,.018,border);
 float rim=1.-smoothstep(.012,.047,border);
 float scan=pow(max(.0,dot(reflected,sun)),311.)*day*(1.-storm*.948);
 vec3 glass=mix(vec3(.083,.153,.144),vec3(.698,.786,.841),lower)*(.17+.813*day);
 glass*=.827+.108*noise(plain.xz*7.19);
 glass+=vec3(1.,.989,.848)*scan*2.354;
 glass=mix(glass,vec3(.071,.109,.112),.531*gasket);
 float alpha=min(.69,.066+.069*lower+.264*fresh+gasket*.41+.112*rim+.061*salt+.181*scan);
 vec4 c=vec4(glass,alpha);
 if(!mirroring&&!casting)c=refracted(c,I,N,q,1.-gasket,size);
 finish(atmos(c.rgb,vPos),c.a);
}`

function bladeMesh(){
 const b=new Frame()
 const boot=0x171c1b,iron=0x434d4d,alloy=0xa6ada8
 b.box(0,.195,-.0049,.009,.288,.009,boot,F.tyre)
 b.box(0,.195,-.0127,.014,.291,.008,iron,F.iron)
 b.box(0,.192,-.0199,.012,.173,.007,boot,F.tyre)
 for(let v of [.088,.284]){
    b.box(0,v,-.018,.014,.019,.008,iron,F.iron)
    b.rod([0,v,-.017],[0,.198,-.027],.0047,iron,F.iron,7)
 }
 b.rod([0,0,-.038],[0,.198,-.029],.0072,alloy,F.lead,11,.005)
 for(let v of [0,.198]){
   b.rod([0,v,-.023],[0,v,-.042],.011,boot,F.tyre,11)
   b.rod([0,v,-.042],[0,v,-.045],.0078,alloy,F.chrome,6)
 }
 const g=b.build(),n=g.getAttribute('position').count
 g.setAttribute('reach',new T.BufferAttribute(new Uint8Array(2*n).fill(227),2,true))
 const t=g.attributes.tint.array
 const bytes=Uint8Array.from(t,(v,i)=>Math.round(i%4===3?v:v*255))
 g.setAttribute('tint',new T.BufferAttribute(bytes,4,true))
 return g
}
export function windscreen(paint){
 const body=new Frame()
 body.patch(46,1,(u,v)=>screenAt((2*u-1)*2.373,v),0xffffff)
 const clear=shader(paneVertex,paneLight,{transparent:true,forceSinglePass:true,depthWrite:false})
 const screen=mesh(body.build(),clear,6)
 const arm=mesh(bladeMesh(),paint,1)
 const drive=new T.Vector4()
 const u=Object.assign(Object.create(U),paneInputs(),{marineWiper:{value:drive}})
 clear.uniforms=clear.economy.uniforms=u
 const film=rainGlass(u,(navigator.deviceMemory||8)<4?2:0,6421)
 const pivot=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler()
 screen.userData.kind='marine-glass'
 arm.userData.kind='marine-blade'
 screen.userData.noCast=true
 screen.userData.rigidRadius=2.85;arm.userData.rigidRadius=.48
 let rain=0,last=0,phase=0,rate=0,active=false
 screen.onBeforeRender=(r,s,cam,g,m)=>{
    if(m.uniforms!==u||U.mirroring.value||U.casting.value)return
    const d=U.eye.value.distanceTo(arm.position)
    film.show(r,cam,m,d,U.clock.value,rain)
 }
 return (boat,p,t)=>{
   const dt=clamp(t-last,0,.18)
   last=t
   const d=U.eye.value.distanceTo(boat.position)
   screen.visible=arm.visible=boat.visible&&d<45
   if(!screen.visible){
     if(u.rainFilm.value)film.release()
     phase=rate=0;active=false
     return
   }
   const age=t-(p.boat?.fender?.t??-10)
   const peak=p.boat?.fender?.speed||0
   const strike=smooth(1.34,11,peak)*Math.exp(-4.46*Math.max(0,age))
   const fast=smooth(13,24,Math.abs(p.v))*clamp((p.boat?.spray||0)*.811)
   rain=clamp((p.rainLevel||0)+.877*strike+.388*fast)
   const run=p.mode==='boat'&&rain>.067
   if(run){active=true;rate=3.181+3.189*rain}
   if(active){
      phase+=dt*rate
      if(phase>=Math.PI*2&&!run){phase=rate=0;active=false}
      phase%=Math.PI*2
   }
   drive.set(phase,rate,rain,0)
   screen.position.copy(boat.position)
   screen.quaternion.copy(boat.quaternion)
   arm.position.copy(boat.position).add(pivot.set(...bladeSpindle).applyQuaternion(boat.quaternion))
   q.setFromEuler(e.set(bladeTilt,0,gauge*Math.cos(phase),'XYZ'))
   arm.quaternion.copy(boat.quaternion).multiply(q)
 }
}
